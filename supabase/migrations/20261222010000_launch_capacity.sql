-- No client-writable role flags. The database owner grants access to a verified UUID.
create table bird_private.operators (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table bird_private.capacity (
  singleton boolean primary key default true check (singleton),
  heartbeat timestamptz, email_checked timestamptz,
  email_day integer, email_month integer
);
alter table bird_private.operators enable row level security;
alter table bird_private.capacity enable row level security;
revoke all on bird_private.operators,bird_private.capacity from public,anon,authenticated;
insert into bird_private.capacity default values;

update storage.buckets set file_size_limit=50000000 where id in ('bird-imports','bird-snapshots');
alter table public.bird_imports add column queued_at timestamptz,
  add column started_at timestamptz, add column finished_at timestamptz,
  add column retry_at timestamptz;
create index bird_queue_order on public.bird_imports(created_at,id) where status='queued';
create index bird_recent_results on public.bird_imports(finished_at) where finished_at is not null;

create function bird_private.time_import() returns trigger language plpgsql set search_path='' as $$
begin
  if new.status='queued' then new.queued_at:=coalesce(old.queued_at,now());
  elsif new.status='processing' then new.started_at:=now();
  elsif new.status in ('preview','failed') then new.finished_at:=now();
  end if;
  return new;
end $$;
revoke all on function bird_private.time_import() from public,anon,authenticated;
create trigger bird_import_timing before update of status on public.bird_imports
for each row execute function bird_private.time_import();

-- Only an owner with a pending job can see their own position. Estimates
-- include jobs in progress and assume one worker, even during a burst.
create function bird_private.queue_progress() returns jsonb language sql stable security definer set search_path='' as $$
 with mine as (
   select id,created_at from public.bird_imports where owner_id=auth.uid() and status='queued'
 ), recent as (
   select case when count(*)>=3 then avg(extract(epoch from finished_at-started_at)) end seconds
   from (select finished_at,started_at from public.bird_imports
    where finished_at>now()-interval '24 hours' and started_at is not null and object_path is not null
    order by finished_at desc limit 50) s
 ), positions as (
   select m.id, (select count(*) from public.bird_imports j where j.status='processing'
       or (j.status='queued' and (j.created_at,j.id)<(m.created_at,m.id))) ahead
   from mine m
 )
 select coalesce(jsonb_object_agg(id,jsonb_build_object('ahead',ahead,
    'seconds',case when heartbeat>now()-interval '3 minutes' then ceil((ahead+1)*seconds) end,
    'online',coalesce(heartbeat>now()-interval '3 minutes',false))),'{}'::jsonb)
 from positions cross join recent cross join bird_private.capacity
$$;
create function public.bird_queue_progress() returns jsonb language sql stable security invoker set search_path='' as $$
 select bird_private.queue_progress()
$$;

create function bird_private.operations() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare who uuid:=auth.uid();
begin
 if who is null or not exists (
    select 1 from bird_private.operators o join auth.users u on u.id=o.user_id
    join auth.sessions s on s.user_id=u.id
    where o.user_id=who and u.email_confirmed_at is not null
      and s.id::text=current_setting('request.jwt.claims',true)::jsonb->>'session_id'
      and not exists(select from bird_private.account_deletions d where d.owner_id=who)
 ) then return null; end if;
 return (select jsonb_build_object(
    'checked',now(),'heartbeat',c.heartbeat,'mailChecked',c.email_checked,
    'daily',c.email_day,'monthly',c.email_month,
    'accounts',(select count(*) from auth.users where email_confirmed_at is not null),
    'today',(select count(*) from auth.users where email_confirmed_at is not null
       and created_at>=date_trunc('day',now(),'Australia/Perth')),
    'pending',(select count(*) from auth.users where email_confirmed_at is null),
    'deletions',(select count(*) from bird_private.account_deletions),
    'database',pg_database_size(current_database()),
    'storage',(select coalesce(sum((metadata->>'size')::bigint),0) from storage.objects),
    'queue',(select jsonb_build_object(
       'waiting',count(*) filter(where status='queued'),
       'processing',count(*) filter(where status='processing'),
       'oldest',extract(epoch from now()-min(coalesce(queued_at,created_at)) filter(where status='queued')),
       'success',count(*) filter(where finished_at>now()-interval '24 hours' and object_path is not null),
       'failed',count(*) filter(where finished_at>now()-interval '24 hours' and object_path is null),
       'average',avg(extract(epoch from finished_at-started_at))
          filter(where finished_at>now()-interval '24 hours' and object_path is not null)
      ) from public.bird_imports where status in ('queued','processing') or finished_at>now()-interval '24 hours')
 ) from bird_private.capacity c);
end $$;
create function public.bird_operations() returns jsonb language sql stable security invoker set search_path='' as $$
 select bird_private.operations()
$$;
revoke all on function bird_private.operations(), public.bird_operations(),
 bird_private.queue_progress(),public.bird_queue_progress() from public,anon,authenticated;
grant execute on function bird_private.operations(), public.bird_operations(),
 bird_private.queue_progress(),public.bird_queue_progress() to authenticated;
