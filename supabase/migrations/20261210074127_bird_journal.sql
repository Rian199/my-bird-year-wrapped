create schema if not exists bird_private;
revoke all on schema bird_private from public;
grant usage on schema bird_private to authenticated, anon;

create table public.bird_imports (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users on delete cascade,
  base_id uuid, status text not null default 'uploading' check (status in ('uploading','queued','processing','preview','active','previous','discarded','failed')),
  source_hash text, preview jsonb, object_path text, error_message text,
  attempts smallint not null default 0, lease uuid, lease_until timestamptz,
  created_at timestamptz not null default now(), expires_at timestamptz
);
create index bird_jobs_by_owner on public.bird_imports(owner_id,created_at);
create index bird_jobs_by_status on public.bird_imports(status,lease_until,created_at);
create unique index one_active_per_birder on public.bird_imports(owner_id) where status='active';
create unique index one_previous_per_birder on public.bird_imports(owner_id) where status='previous';
create table public.bird_settings (
  owner_id uuid primary key references auth.users on delete cascade,
  revision integer not null default 1, payload jsonb not null check(octet_length(payload::text)<=8000000)
);
create table bird_private.shares (
  id uuid primary key default gen_random_uuid(),owner_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),story jsonb not null
);
create index bird_shares_by_owner on bird_private.shares(owner_id);
alter table public.bird_imports enable row level security;
alter table public.bird_settings enable row level security;
alter table bird_private.shares enable row level security;
revoke all on public.bird_imports,public.bird_settings from public,anon,authenticated;
grant select on public.bird_imports,public.bird_settings to authenticated;
create policy "Read own jobs" on public.bird_imports for select to authenticated using (owner_id=(select auth.uid()));
create policy "Read own settings" on public.bird_settings for select to authenticated using (owner_id=(select auth.uid()));

insert into storage.buckets(id,name,public,file_size_limit) values
('bird-imports','bird-imports',false,100000000),('bird-snapshots','bird-snapshots',false,150000000);
create policy "Upload reserved bird file" on storage.objects for insert to authenticated
with check (bucket_id='bird-imports' and exists(select 1 from public.bird_imports j where j.owner_id=(select auth.uid()) and j.status='uploading' and j.created_at>now()-interval '1 hour' and name=j.owner_id::text||'/'||j.id::text));
create policy "Read own validated bird snapshot" on storage.objects for select to authenticated
using (bucket_id='bird-snapshots' and exists(select 1 from public.bird_imports j where j.owner_id=(select auth.uid()) and j.object_path=name and j.status in ('active','previous','preview') and (j.expires_at is null or j.expires_at>now())));

create function bird_private.change_import(action text,job uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare who uuid:=auth.uid(); target public.bird_imports; active_job public.bird_imports;
begin
 if who is null then raise exception 'Sign in first'; end if;
 perform pg_advisory_xact_lock(hashtextextended(who::text,0));
 select * into active_job from public.bird_imports where owner_id=who and status='active';
 if action='begin' then
   if (select count(*) from public.bird_imports where owner_id=who and status in ('uploading','queued','processing','preview') and created_at>now()-interval '24 hours')>=4 then raise exception 'Finish or cancel an earlier import'; end if;
   insert into public.bird_imports(owner_id,base_id) values(who,active_job.id) returning id into job;
   return job;
 end if;
 select * into target from public.bird_imports where owner_id=who and id=job for update;
 if target.id is null then raise exception 'Import unavailable'; end if;
 if action='queue' and target.status='uploading' then
   if not exists(select 1 from storage.objects where bucket_id='bird-imports' and name=who::text||'/'||job::text) then raise exception 'Upload has not finished'; end if;
   update public.bird_imports set status='queued' where id=job;
 elsif action='cancel' and target.status in ('uploading','queued','processing','preview','failed') then
   update public.bird_imports set status='discarded',lease=null,lease_until=null where id=job;
 elsif action='activate' and target.status='active' then return job;
 elsif action='activate' and target.status='preview' and target.expires_at>now() then
   if target.source_hash=active_job.source_hash and target.preview->'manifest'->>'taxonomy'=active_job.preview->'manifest'->>'taxonomy' and target.preview->'manifest'->>'version'=active_job.preview->'manifest'->>'version' then
     update public.bird_imports set status='discarded' where id=job;
     return active_job.id;
   end if;
   if target.base_id is distinct from active_job.id then raise exception 'Journal changed since preview. Import again.'; end if;
   update public.bird_imports set status='discarded' where owner_id=who and status='previous';
   update public.bird_imports set status='previous',expires_at=now()+interval '7 days' where id=active_job.id;
   update public.bird_imports set status='active',expires_at=null where id=job;
 elsif action='restore' and target.status='previous' and target.expires_at>now() then
   update public.bird_imports set status='discarded' where id=active_job.id;
   update public.bird_imports set status='active',expires_at=null where id=job;
 else raise exception 'Import is no longer in the expected state';
 end if;
 return job;
end $$;
create function public.bird_import(action text,job uuid default null) returns uuid language sql security invoker set search_path='' as $$select bird_private.change_import(action,job)$$;

create function bird_private.save_settings(expected integer,settings jsonb) returns integer language plpgsql security definer set search_path='' as $$
declare who uuid:=auth.uid(); revision_no integer;
begin
 if who is null or jsonb_typeof(settings) is distinct from 'object' then raise exception 'Invalid settings'; end if;
 perform pg_advisory_xact_lock(hashtextextended(who::text,0));
 select revision into revision_no from public.bird_settings where owner_id=who;
 if coalesce(revision_no,0)<>expected then raise exception 'Settings changed. Reload before saving.'; end if;
 insert into public.bird_settings(owner_id,revision,payload) values(who,expected+1,settings)
 on conflict(owner_id) do update set revision=excluded.revision,payload=excluded.payload;
 return expected+1;
end $$;
create function public.bird_save_settings(expected integer,settings jsonb) returns integer language sql security invoker set search_path='' as $$select bird_private.save_settings(expected,settings)$$;

create function bird_private.publish(story jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare who uuid:=auth.uid(); new_id uuid; card jsonb; item jsonb;
begin
 if who is null or jsonb_typeof(story) is distinct from 'object' or jsonb_typeof(story->'year') is distinct from 'number' or jsonb_typeof(story->'style') is distinct from 'string' or jsonb_typeof(story->'version') is distinct from 'number' or not (story ?& array['version','year','style','cards']) or story-array['version','year','style','cards']<>'{}'::jsonb or story->>'version'<>'1' or not (story->>'year' ~ '^[0-9]{4}$') or story->>'style' not in('Poster','Field Journal','Calendar') or jsonb_typeof(story->'cards') is distinct from 'array' or jsonb_array_length(story->'cards') not between 1 and 50 or octet_length(story::text)>45000 then raise exception 'Invalid recap'; end if;
 perform pg_advisory_xact_lock(hashtextextended(who::text,0));
 if (select count(*) from bird_private.shares where owner_id=who)>=100 then raise exception 'Revoke an older recap first'; end if;
 for card in select value from jsonb_array_elements(story->'cards') loop
   if not (card ?& array['key','title','figure','detail']) or card-array['key','title','figure','detail','rows','art','monthlyDays','periodLabel']<>'{}'::jsonb or card->>'key' not in('cover','checklists','top','five','lifers','minutes','days','places','patches','recordings','media','rank','season','thanks') or (card?'art' and card->>'art' not in('galah','raven','plate')) then raise exception 'Unexpected card fields'; end if;
   for item in select value from jsonb_each(card-array['rows','monthlyDays']) loop
     if jsonb_typeof(item)<>'string' or length(item::text)>250 then raise exception 'Invalid card text'; end if;
   end loop;
   if card?'monthlyDays' then
     if jsonb_typeof(card->'monthlyDays')<>'array' or jsonb_array_length(card->'monthlyDays')<>12 then raise exception 'Invalid calendar'; end if;
     for item in select value from jsonb_array_elements(card->'monthlyDays') loop
       if jsonb_typeof(item)<>'number' or (item::text !~ '^[0-9]{1,3}$') then raise exception 'Invalid calendar count'; end if;
     end loop;
   end if;
   if card?'rows' then
     if jsonb_typeof(card->'rows')<>'array' or jsonb_array_length(card->'rows')>5 then raise exception 'Invalid rows'; end if;
     for item in select value from jsonb_array_elements(card->'rows') loop
       if jsonb_typeof(item)<>'string' or length(item::text)>250 then raise exception 'Invalid row text'; end if;
     end loop;
   end if;
 end loop;
 insert into bird_private.shares(owner_id,story) values(who,story) returning id into new_id;
 return new_id;
end $$;
create function public.bird_publish(story jsonb) returns uuid language sql security invoker set search_path='' as $$select bird_private.publish(story)$$;
create function bird_private.read_share(token uuid) returns jsonb language sql stable security definer set search_path='' as $$select story from bird_private.shares where id=token$$;
create function public.bird_read_share(token uuid) returns jsonb language sql stable security invoker set search_path='' as $$select bird_private.read_share(token)$$;
create function bird_private.list_shares() returns table(id uuid,created_at timestamptz,year text) language sql stable security definer set search_path='' as $$select id,created_at,story->>'year' from bird_private.shares where owner_id=auth.uid() order by created_at desc$$;
create function public.bird_list_shares() returns table(id uuid,created_at timestamptz,year text) language sql stable security invoker set search_path='' as $$select * from bird_private.list_shares()$$;
create function bird_private.revoke_share(token uuid) returns void language sql security definer set search_path='' as $$delete from bird_private.shares where id=token and owner_id=auth.uid()$$;
create function public.bird_revoke_share(token uuid) returns void language sql security invoker set search_path='' as $$select bird_private.revoke_share(token)$$;
revoke all on all functions in schema bird_private from public,anon,authenticated;
grant execute on all functions in schema bird_private to authenticated;
grant execute on function bird_private.read_share(uuid) to anon;
revoke all on function public.bird_import(text,uuid),public.bird_save_settings(integer,jsonb),public.bird_publish(jsonb),public.bird_list_shares(),public.bird_revoke_share(uuid),public.bird_read_share(uuid) from public,anon,authenticated;
grant execute on function public.bird_import(text,uuid),public.bird_save_settings(integer,jsonb),public.bird_publish(jsonb),public.bird_list_shares(),public.bird_revoke_share(uuid),public.bird_read_share(uuid) to authenticated;
grant execute on function public.bird_read_share(uuid) to anon;
