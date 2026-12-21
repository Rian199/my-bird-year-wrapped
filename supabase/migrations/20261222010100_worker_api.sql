-- Narrow operations for the server worker. No SQL, object names or other
-- accounts' data are accepted from a browser. No database password on the PC.
create function bird_private.worker_task(task text, params jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb; who uuid; affected int;
begin
 case task
 when 'claim' then
   with candidate as (
     select id from public.bird_imports b where (status='queued' or (status='processing' and lease_until<now())) and attempts<3
       and (retry_at is null or retry_at<=now())
       and (not (params->>0)::boolean or (base_id is null and exists (
         select 1 from storage.objects o where o.bucket_id='bird-imports'
         and o.name=b.owner_id::text||'/'||b.id::text and (o.metadata->>'size')::bigint<=1000000)))
     order by created_at,id for update skip locked limit 1
   ) update public.bird_imports j set status='processing',attempts=attempts+1,lease=gen_random_uuid(),lease_until=now()+interval '10 minutes'
    from candidate where j.id=candidate.id
    returning jsonb_build_object('id',j.id,'lease',j.lease,'attempts',j.attempts,'base_id',j.base_id,'owner_id',j.owner_id) into result;
 when 'base' then
   select jsonb_build_object('object_path',object_path) into result from public.bird_imports
    where owner_id=(params->>0)::uuid and id=(params->>1)::uuid;
 when 'complete' then
   update public.bird_imports set status='preview',error_message=null,source_hash=params->>2,preview=params->3,
    object_path=params->>4,lease=null,lease_until=null,expires_at=now()+interval '24 hours'
    where id=(params->>0)::uuid and status='processing' and lease=(params->>1)::uuid;
   get diagnostics affected = row_count;
   return to_jsonb(affected);
 when 'failure' then
   update public.bird_imports set status=params->>2,error_message=params->>3,
    retry_at=case when params->>2='queued' then now()+attempts*interval '10 seconds' end,lease=null,lease_until=null
    where id=(params->>0)::uuid and status='processing' and lease=(params->>1)::uuid and params->>2 in ('failed','queued');
   get diagnostics affected = row_count;
   return to_jsonb(affected);
 when 'cleanup' then
   update public.bird_imports set status='discarded',lease=null,lease_until=null where
    (status in ('previous','preview') and expires_at<=now()) or (status in ('uploading','queued','processing') and created_at<now()-interval '23 hours');
   update public.bird_imports set status='failed',error_message='Processing timed out. Import again.',lease=null where status='processing' and lease_until<now() and attempts>=3;
   delete from public.bird_imports where status in ('failed','discarded') and created_at<now()-interval '7 days';
   select coalesce(jsonb_agg(to_jsonb(f)),'[]'::jsonb) into result from (
     select o.bucket_id,o.name from storage.objects o
      where (o.bucket_id='bird-imports' and (o.created_at<now()-interval '23 hours' or not exists(
        select 1 from public.bird_imports j where o.name=j.owner_id::text||'/'||j.id::text and j.status in ('uploading','queued','processing'))))
      or (o.bucket_id='bird-snapshots' and o.created_at<now()-interval '15 minutes' and not exists(
        select 1 from public.bird_imports j where j.object_path=o.name and j.status in ('active','preview','previous')))
     limit 500) f;
 when 'delete' then
   with candidate as (
     select owner_id from bird_private.account_deletions where retry_after<=now()
     order by retry_after for update skip locked limit 1
   ) update bird_private.account_deletions d set retry_after=now()+interval '30 seconds'
    from candidate where d.owner_id=candidate.owner_id returning d.owner_id into who;
   if who is null then return null; end if;
   select jsonb_build_object('owner_id',who,'files',coalesce(jsonb_agg(to_jsonb(f)),'[]'::jsonb)) into result from (
    select bucket_id,name from storage.objects
    where bucket_id in ('bird-imports','bird-snapshots') and split_part(name,'/',1)=who::text limit 100) f;
 when 'continue_delete' then
   update bird_private.account_deletions set retry_after=now() where owner_id=(params->>0)::uuid;
 when 'health' then
   update bird_private.capacity set heartbeat=now() where singleton;
   select jsonb_build_object(
     'queued',count(*) filter(where status='queued'),
     'processing',count(*) filter(where status='processing'),
     'failed_last_day',count(*) filter(where status='failed' and finished_at>now()-interval '24 hours'),
     'oldest_queued_seconds',coalesce(extract(epoch from now()-min(queued_at) filter(where status='queued'))::int,0),
     'pending_deletions',(select count(*) from bird_private.account_deletions),
     'check_mail',(select email_checked is null or email_checked<now()-interval '5 minutes' from bird_private.capacity)
   ) into result from public.bird_imports where status in ('queued','processing','failed');
 when 'backlog' then
   select to_jsonb(count(*)) into result from (select 1 from public.bird_imports where status='queued' limit 12) q;
 when 'quota' then
   update bird_private.capacity set email_day=(params->>0)::integer,email_month=(params->>1)::integer,email_checked=now() where singleton;
 else raise exception 'Unknown worker operation';
 end case;
 return result;
end $$;
create function public.bird_worker_task(task text, params jsonb) returns jsonb language sql security invoker set search_path='' as $$
 select bird_private.worker_task(task,params)
$$;
revoke all on function bird_private.worker_task(text,jsonb),public.bird_worker_task(text,jsonb) from public,anon,authenticated;
grant usage on schema bird_private to service_role;
grant execute on function bird_private.worker_task(text,jsonb),public.bird_worker_task(text,jsonb) to service_role;
