-- All file operations go through the authenticated photo function. No browser
-- role gets bucket access, even when the user is a review operator.
insert into storage.buckets(id,name,public,file_size_limit) values
 ('bird-user-photos','bird-user-photos',false,1000000),
 ('bird-contributions','bird-contributions',false,1000000);

create table bird_private.photo_budget (
 singleton boolean primary key default true check(singleton),
 rollout text not null default 'off' check(rollout in ('off','trial','open')),
 submissions boolean not null default false,
 checked timestamptz, other_bytes bigint check(other_bytes>=0),
 other_egress bigint check(other_egress>=0),
 cycle date not null default date_trunc('month',now() at time zone 'UTC')::date,
 delivered bigint not null default 0,
 library_limit bigint not null default 300000000 check(library_limit between 0 and 300000000),
 pending_limit bigint not null default 50000000 check(pending_limit between 0 and 50000000),
 accepted_limit bigint not null default 50000000 check(accepted_limit between 0 and 50000000)
);
insert into bird_private.photo_budget default values;
create table bird_private.photo_testers(user_id uuid primary key references auth.users(id) on delete cascade);
create table bird_private.photos (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check(kind in ('private','bird','feather')),
 species text not null, label text not null,
 bytes int not null check(bytes between 1 and 1000000),
 thumb int not null check(thumb between 1 and 32000),
 width int not null check(width between 1 and 1800),
 height int not null check(height between 1 and 1800),
 state text not null default 'uploading' check(state in ('uploading','saved','pending','question','flagged','approved','staged','published','declined','withdrawn','deleted')),
 replaces uuid, credit text, source_url text, region text, evidence text,
 consent text, consent_at timestamptz, message text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 purge_at timestamptz,
 unique(owner_id,id,species),
 check(kind='private' or (consent is not null and consent_at is not null and length(trim(credit))>0))
);
create index photos_owner on bird_private.photos(owner_id,state);
create index photos_review on bird_private.photos(state,created_at) where kind<>'private';
create table bird_private.photo_links (
 owner_id uuid not null, period text not null check(length(period) between 1 and 150),
 card text not null check(length(card) between 1 and 200), species text not null,
 photo_id uuid not null, framed boolean not null,
 primary key(owner_id,period,card,species),
 foreign key(owner_id,photo_id,species) references bird_private.photos(owner_id,id,species) on delete cascade
);
create table bird_private.photo_history (
 photo_id uuid references bird_private.photos(id) on delete cascade,
 event text not null, actor uuid references auth.users(id) on delete set null,
 recorded_at timestamptz not null default now(), note text
);
alter table bird_private.photos enable row level security;
alter table bird_private.photo_links enable row level security;
alter table bird_private.photo_history enable row level security;
alter table bird_private.photo_testers enable row level security;
alter table bird_private.photo_budget enable row level security;
revoke all on bird_private.photos,bird_private.photo_links,bird_private.photo_history,
 bird_private.photo_testers,bird_private.photo_budget from public,anon,authenticated;

-- Keep the previous worker interface. Both direct Postgres and hosted RPC
-- workers get the same erasure queue, including interrupted uploads.
alter function bird_private.worker_task(text,jsonb) rename to journal_worker_task;
create function bird_private.worker_task(task text, params jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb; extra jsonb;
begin
 result:=bird_private.journal_worker_task(task,params);
 if task='delete' and result is not null then
   select coalesce(jsonb_agg(to_jsonb(t)),'[]') into extra from (
     select bucket_id,name from storage.objects where bucket_id in ('bird-user-photos','bird-contributions')
     and split_part(name,'/',1)=result->>'owner_id' limit 100-jsonb_array_length(result->'files')
   ) t;
   result:=jsonb_set(result,'{files}',(result->'files')||extra);
 elsif task='cleanup' then
   delete from bird_private.photos where (state='uploading' and created_at<now()-interval '24 hours')
     or state='deleted';
   select coalesce(jsonb_agg(to_jsonb(t)),'[]') into extra from (
     select o.bucket_id,o.name from storage.objects o
     where o.bucket_id in ('bird-user-photos','bird-contributions')
     and not exists(select from bird_private.photos p
       where o.name in (p.owner_id::text||'/'||p.id::text||'.webp',p.owner_id::text||'/'||p.id::text||'-thumb.webp')
       and (p.purge_at is null or p.purge_at>now())) limit 500
   ) t;
   result:=result||extra;
 end if;
 return result;
end $$;
revoke all on function bird_private.worker_task(text,jsonb) from public,anon,authenticated;
grant execute on function bird_private.worker_task(text,jsonb) to service_role;
create or replace function public.bird_worker_task(task text,params jsonb) returns jsonb
language sql security invoker set search_path='' as $$select bird_private.worker_task(task,params)$$;

create function bird_private.photo_task(op text, actor uuid, sid uuid, arg jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 b bird_private.photo_budget; p bird_private.photos; old_photo bird_private.photos;
 is_admin boolean:=false; enabled boolean; current_cycle date:=date_trunc('month',now() at time zone 'UTC')::date;
 used_library bigint; used_pending bigint; used_accepted bigint; actual bigint; reserved bigint;
 size_needed int; target uuid:=(arg->>'id')::uuid; next_state text; response jsonb; entries jsonb;
 contribution boolean:=arg->>'kind' in ('bird','feather'); allowed boolean;
begin
 if op not in ('release','asset','confirm') then
   if actor is null or not exists(select from auth.sessions s join auth.users u on u.id=s.user_id
     where s.id=sid and u.id=actor and u.email_confirmed_at is not null)
     or exists(select from bird_private.account_deletions d where d.owner_id=actor)
     then raise exception 'Sign in again.'; end if;
   is_admin:=exists(select from bird_private.operators where user_id=actor);
 end if;

 -- Serialize allocations, status changes and byte accounting. Never hold a
 -- lock while transferring a file.
 select * into strict b from bird_private.photo_budget for update;
 if b.cycle<>current_cycle then
   update bird_private.photo_budget set cycle=current_cycle,delivered=0,checked=null where singleton returning * into b;
 end if;
 if op='configure' and is_admin then
   update bird_private.photo_budget set rollout=arg->>'rollout',submissions=(arg->>'submissions')::boolean,
     checked=now(),other_bytes=(arg->>'external')::bigint,other_egress=(arg->>'egress')::bigint
     where singleton returning * into b;
   return to_jsonb(b);
 end if;
 enabled:=b.rollout='open' or (b.rollout='trial' and (is_admin or exists(select from bird_private.photo_testers where user_id=actor)));
 select coalesce(sum(bytes+thumb) filter(where kind='private'),0),
   coalesce(sum(bytes+thumb) filter(where kind<>'private' and state not in ('approved','staged','published')),0),
   coalesce(sum(bytes+thumb) filter(where state in ('approved','staged','published')),0),
   coalesce(sum(bytes+thumb) filter(where state='uploading'),0)
 into used_library,used_pending,used_accepted,reserved from bird_private.photos
 where purge_at is null or purge_at>now();
 select coalesce(sum((metadata->>'size')::bigint),0) into actual from storage.objects;
 allowed:=coalesce(enabled and b.checked>now()-interval '7 days' and b.other_bytes>=0 and b.other_egress>=0
   and actual+reserved+b.other_bytes<800000000 and pg_database_size(current_database())<400000000
   and b.delivered<1000000000 and b.delivered+b.other_egress<4000000000,false);

 if op='list' then
   return jsonb_build_object('owner',actor,'admin',is_admin,'enabled',enabled,
     'canSave',allowed and used_library<b.library_limit,'canSubmit',allowed and b.submissions and used_pending<b.pending_limit,
     'items',(select coalesce(jsonb_agg(to_jsonb(f) order by f.created_at desc),'[]') from (
        select id,kind,species,label,state,bytes,width,height,credit,source_url,region,evidence,
          consent,consent_at,message,created_at,updated_at,coalesce(purge_at<=now(),false) as expired
        from bird_private.photos where owner_id=actor and state not in ('uploading','deleted')) f),
     'links',(select coalesce(jsonb_agg(to_jsonb(l)-'owner_id'),'[]') from bird_private.photo_links l where owner_id=actor));
 elsif op='queue' and is_admin then
   return jsonb_build_object('budget',to_jsonb(b),'actual',actual,'reserved',reserved,'library',used_library,
     'pending',used_pending,'accepted',used_accepted,'writable',allowed,
     'items',(select coalesce(jsonb_agg(to_jsonb(f) order by f.created_at),'[]') from (
       select id,kind,species,label,state,bytes,credit,source_url,region,evidence,consent,consent_at,message,created_at,updated_at
       from bird_private.photos where kind<>'private' and state not in ('uploading','declined','deleted','withdrawn')
       and owner_id not in (select owner_id from bird_private.account_deletions)) f));
 elsif op in ('release','confirm') then
   select coalesce(jsonb_agg(to_jsonb(f) order by f.id),'[]') into entries from (
     select id,species,label,kind,credit,source_url from bird_private.photos
     where state in ('staged','published') and kind<>'private' and owner_id not in (select owner_id from bird_private.account_deletions)
   ) f;
   if op='release' then return entries; end if;
   if entries is distinct from arg->'entries' then raise exception 'Publication list changed. Rebuild the release.'; end if;
   with done as (update bird_private.photos set state='published',updated_at=now() where state='staged' returning id)
     insert into bird_private.photo_history(photo_id,event) select id,'published' from done;
   return 'true';
 elsif op='reserve' then
   size_needed:=(arg->>'bytes')::int+(arg->>'thumb')::int;
   if not allowed or actual+reserved+b.other_bytes+size_needed>800000000 then
     raise exception 'Cloud saves are paused. You can still use photos on this device.'; end if;
   if contribution then
     if not b.submissions or used_pending+size_needed>b.pending_limit then raise exception 'Photo submissions are paused.'; end if;
     if (select count(*) from bird_private.photos where owner_id=actor and kind<>'private'
        and state in ('uploading','pending','question','flagged','approved','staged'))>=3 then raise exception 'You have three open contributions.'; end if;
     if arg->>'consent' is distinct from 'mby-photo-v1' or nullif(trim(arg->>'credit'),'') is null then raise exception 'Permission and photographer credit are required.'; end if;
   else
     if used_library+size_needed>b.library_limit then raise exception 'Photo storage is full. Use this device instead.'; end if;
     if target is not null then
       select * into old_photo from bird_private.photos where id=target and owner_id=actor and state='saved' and species=arg->>'species';
       if not found or exists(select from bird_private.photos where replaces=target and state='uploading') then raise exception 'Photo changed. Refresh your library.'; end if;
     end if;
     if target is null and (select count(*) from bird_private.photos where owner_id=actor and kind='private'
       and (state='saved' or (state='uploading' and replaces is null)))>=10 then raise exception 'Your ten photo slots are full.'; end if;
   end if;
   insert into bird_private.photos(owner_id,kind,species,label,bytes,thumb,width,height,replaces,credit,source_url,region,evidence,consent,consent_at)
    values(actor,arg->>'kind',arg->>'species',arg->>'label',(arg->>'bytes')::int,(arg->>'thumb')::int,
     (arg->>'width')::int,(arg->>'height')::int,old_photo.id,arg->>'credit',arg->>'source_url',arg->>'region',arg->>'evidence',
     arg->>'consent',case when contribution then now() end) returning * into p;
   return jsonb_build_object('id',p.id);
 end if;
 if op='unlink' then
   delete from bird_private.photo_links where owner_id=actor and period=arg->>'period' and card=arg->>'card' and species=arg->>'species';
   return 'true';
 end if;
 select * into p from bird_private.photos where id=target and
   (owner_id=actor or (kind<>'private' and (is_admin or op='asset')))
   and owner_id not in (select owner_id from bird_private.account_deletions) for update;
 if not found then raise exception 'Photo unavailable.'; end if;
 if op in ('read','asset') then
   if p.state in ('uploading','deleted') or p.purge_at<=now()
      or (op='asset' and p.state not in ('staged','published'))
      or (p.owner_id is distinct from actor and p.state in ('declined','withdrawn'))
     then raise exception 'Photo unavailable.'; end if;
   size_needed:=case when arg->>'thumb'='true' then p.thumb else p.bytes end;
   if b.delivered+size_needed>1000000000 or b.delivered+size_needed+coalesce(b.other_egress,0)>4000000000
     then raise exception 'Photo downloads are paused for this billing period.'; end if;
   update bird_private.photo_budget set delivered=delivered+size_needed where singleton;
   return jsonb_build_object('owner',p.owner_id,'kind',p.kind,'id',p.id);
 elsif op='finish' and p.state='uploading' and p.owner_id=actor then
   if not exists(select from storage.objects where bucket_id=case when p.kind='private' then 'bird-user-photos' else 'bird-contributions' end
       and name=actor::text||'/'||target::text||'.webp' and (metadata->>'size')::bigint=p.bytes)
     or not exists(select from storage.objects where bucket_id=case when p.kind='private' then 'bird-user-photos' else 'bird-contributions' end
       and name=actor::text||'/'||target::text||'-thumb.webp' and (metadata->>'size')::bigint=p.thumb)
   then raise exception 'Photo upload is incomplete.'; end if;
   if p.replaces is not null then
     update bird_private.photos set state='deleted',purge_at=now() where id=p.replaces and state='saved' and owner_id=actor;
     if not found then raise exception 'Original photo was removed.'; end if;
     update bird_private.photo_links set photo_id=target where photo_id=p.replaces;
   end if;
   next_state:=case when p.kind='private' then 'saved' else 'pending' end;
 elsif op='cancel' and p.owner_id=actor and p.state='uploading' then next_state:='deleted';
 elsif op='link' and p.owner_id=actor and p.state='saved' and p.species=arg->>'species' then
   insert into bird_private.photo_links(owner_id,period,card,species,photo_id,framed)
     values(actor,arg->>'period',arg->>'card',p.species,p.id,(arg->>'framed')::boolean)
     on conflict(owner_id,period,card,species) do update set photo_id=excluded.photo_id,framed=excluded.framed;
   return 'true';
 elsif op='remove' and p.owner_id=actor and p.state='saved' then
   delete from bird_private.photo_links where photo_id=p.id;
   next_state:='deleted';
 elsif op='withdraw' and (p.owner_id=actor or is_admin) and p.kind<>'private'
   and p.state not in ('deleted','uploading','withdrawn','declined') then next_state:='withdrawn';
 elsif op='reply' and p.owner_id=actor and p.state='question' and length(trim(arg->>'message'))>0 then
   update bird_private.photos set evidence=left(coalesce(evidence,'')||E'\n'||(arg->>'message'),4000) where id=target;
   next_state:='pending';
 elsif op='review' and is_admin and p.kind<>'private' and p.state in ('pending','question','flagged','approved') then
   next_state:=arg->>'state';
   if next_state is null or next_state not in ('question','flagged','declined','approved','staged')
      or (next_state='staged' and p.state<>'approved') then raise exception 'Invalid review action.'; end if;
   if next_state in ('question','declined') and nullif(trim(arg->>'message'),'') is null then raise exception 'Include a short message.'; end if;
   if next_state='approved' and p.state<>'approved' and used_accepted+p.bytes+p.thumb>b.accepted_limit then raise exception 'Approved photo space is full.'; end if;
   if p.state='approved' and next_state not in ('staged','approved') and used_pending+p.bytes+p.thumb>b.pending_limit then raise exception 'Review queue is full.'; end if;
 else raise exception 'Photo unavailable.'; end if;
 update bird_private.photos set state=next_state,updated_at=now(),
   message=case when op='review' then nullif(left(arg->>'message',500),'') end,
   purge_at=case when next_state in ('deleted','withdrawn') then now() when next_state='declined' then now()+interval '7 days' end
 where id=target;
 insert into bird_private.photo_history(photo_id,event,actor,note) values(target,next_state,actor,left(arg->>'message',500));
 return jsonb_build_object('id',target,'state',next_state);
end $$;
create function public.bird_photo_task(op text, actor uuid, sid uuid, arg jsonb) returns jsonb
language sql security invoker set search_path='' as $$select bird_private.photo_task(op,actor,sid,arg)$$;
revoke all on function bird_private.photo_task(text,uuid,uuid,jsonb),public.bird_photo_task(text,uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function bird_private.photo_task(text,uuid,uuid,jsonb),public.bird_photo_task(text,uuid,uuid,jsonb) to service_role;
