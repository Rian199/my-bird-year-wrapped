create table bird_private.account_deletions (
  owner_id uuid primary key references auth.users on delete cascade,
  requested_at timestamptz not null default now(),
  retry_after timestamptz not null default now()
);
alter table bird_private.account_deletions enable row level security;
revoke all on bird_private.account_deletions from public, anon, authenticated;

create function bird_private.check_account_open() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text, 0));
  if exists (select from bird_private.account_deletions where owner_id=new.owner_id) then
    raise exception 'Account deletion is in progress';
  end if;
  return new;
end $$;
revoke all on function bird_private.check_account_open() from public, anon, authenticated;
create trigger reject_closed_account before insert on public.bird_imports
for each row execute function bird_private.check_account_open();
create trigger reject_closed_account before insert on public.bird_settings
for each row execute function bird_private.check_account_open();
create trigger reject_closed_account before insert on bird_private.shares
for each row execute function bird_private.check_account_open();

create function bird_private.request_deletion() returns void
language plpgsql security definer set search_path='' as $$
declare who uuid := auth.uid();
begin
  if who is null then raise exception 'Sign in first'; end if;
  perform pg_advisory_xact_lock(hashtextextended(who::text, 0));
  insert into bird_private.account_deletions(owner_id) values(who) on conflict do nothing;
  delete from bird_private.shares where owner_id=who;
  delete from public.bird_settings where owner_id=who;
  delete from public.bird_imports where owner_id=who;
end $$;
create function public.bird_delete_account() returns void
language sql security invoker set search_path='' as $$select bird_private.request_deletion()$$;

create function bird_private.account_export() returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object(
    'version',1,'exportedAt',now(),'accountId',auth.uid(),
    'settings',(select payload from public.bird_settings where owner_id=auth.uid()),
    'imports',coalesce((select jsonb_agg(jsonb_build_object(
      'id',id,'status',status,'createdAt',created_at,'expiresAt',expires_at,
      'sourceHash',source_hash,'preview',preview,'error',error_message,
      'snapshot',case when status in ('active','previous','preview')
        and (expires_at is null or expires_at>now()) then object_path end
    ) order by created_at) from public.bird_imports where owner_id=auth.uid()),'[]'::jsonb),
    'shares',coalesce((select jsonb_agg(jsonb_build_object(
      'id',id,'createdAt',created_at,'story',story
    ) order by created_at) from bird_private.shares where owner_id=auth.uid()),'[]'::jsonb)
  ) where auth.uid() is not null
$$;
create function public.bird_export_account() returns jsonb
language sql stable security invoker set search_path='' as $$select bird_private.account_export()$$;
revoke all on function bird_private.request_deletion(), bird_private.account_export(),
  public.bird_delete_account(), public.bird_export_account() from public, anon, authenticated;
grant execute on function bird_private.request_deletion(), bird_private.account_export(),
  public.bird_delete_account(), public.bird_export_account() to authenticated;
