-- Preserve the original list endpoint for clients already open.
create function bird_private.share_summary()
returns table(id uuid, created_at timestamptz, year text, card_count integer)
language sql stable security definer set search_path = '' as $$
  select s.id, s.created_at, s.story->>'year', jsonb_array_length(s.story->'cards')
  from bird_private.shares s where s.owner_id = (select auth.uid())
  order by s.created_at desc
$$;
create function public.bird_share_summary()
returns table(id uuid, created_at timestamptz, year text, card_count integer)
language sql stable security invoker set search_path = '' as $$
  select * from bird_private.share_summary()
$$;
revoke all on function bird_private.share_summary(), public.bird_share_summary() from public, anon, authenticated;
grant execute on function bird_private.share_summary(), public.bird_share_summary() to authenticated;
