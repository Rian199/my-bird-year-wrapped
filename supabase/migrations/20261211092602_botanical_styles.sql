create or replace function bird_private.publish(story jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare who uuid:=auth.uid(); new_id uuid; card jsonb; item jsonb;
begin
 if who is null or jsonb_typeof(story) is distinct from 'object' or jsonb_typeof(story->'year') is distinct from 'number' or jsonb_typeof(story->'style') is distinct from 'string' or jsonb_typeof(story->'version') is distinct from 'number' or not (story ?& array['version','year','style','cards']) or story-array['version','year','style','cards']<>'{}'::jsonb or story->>'version'<>'1' or not (story->>'year' ~ '^[0-9]{4}$') or story->>'style' not in('Poster','Field Journal','Calendar','Leafy Journal','Watercolour') or jsonb_typeof(story->'cards') is distinct from 'array' or jsonb_array_length(story->'cards') not between 1 and 50 or octet_length(story::text)>45000 then raise exception 'Invalid recap'; end if;
 perform pg_advisory_xact_lock(hashtextextended(who::text,0));
 if (select count(*) from bird_private.shares where owner_id=who)>=100 then raise exception 'Revoke an older recap first'; end if;
 for card in select value from jsonb_array_elements(story->'cards') loop
   if not (card ?& array['key','title','figure','detail']) or card-array['key','title','figure','detail','rows','art','monthlyDays','periodLabel','photoSpecies','featherSpecies']<>'{}'::jsonb or card->>'key' not in('cover','checklists','top','five','lifers','minutes','distance','days','places','patches','recordings','media','rank','season','least','regional-rarity','big-day','streak','thanks') or (card?'art' and card->>'art' not in('galah','raven','plate')) then raise exception 'Unexpected card fields'; end if;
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
