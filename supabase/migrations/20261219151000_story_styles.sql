-- Keep the existing function permissions and payload checks. Only the style allowlist changes.
create or replace function bird_private.publish(story jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare who uuid:=auth.uid(); new_id uuid; entry jsonb; card jsonb; item jsonb;
begin
 if who is null or jsonb_typeof(story) is distinct from 'object' or jsonb_typeof(story->'year') is distinct from 'number' or jsonb_typeof(story->'style') is distinct from 'string' or jsonb_typeof(story->'version') is distinct from 'number' or not (story ?& array['version','year','style','cards']) or story-array['version','year','style','cards']<>'{}'::jsonb or story->>'version' not in ('1','2') or not (story->>'year' ~ '^[0-9]{4}$') or story->>'style' not in('Poster','Field Journal','Calendar','Leafy Journal','Watercolour','Air Mail','High Contrast','In the Wild','Instant Print') or jsonb_typeof(story->'cards') is distinct from 'array' or jsonb_array_length(story->'cards') not between 1 and 50 or octet_length(story::text)>45000 then raise exception 'Invalid recap'; end if;
 perform pg_advisory_xact_lock(hashtextextended(who::text,0));
 if (select count(*) from bird_private.shares where owner_id=who)>=100 then raise exception 'Revoke an older recap first'; end if;
 for card in select value from jsonb_array_elements(story->'cards') loop
   if story->>'version'='2' then
     if jsonb_typeof(card)<>'object' or not (card ?& array['key','title','figure','detail'])
        or card-array['key','title','figure','detail','layout','stats','days','rows','monthlyDays','periodLabel','photoSpecies','featherSpecies','caption']<>'{}'::jsonb
        or card->>'key' not in ('cover','milestone','firsts-day','big-day','memory','regional-rarity','lifers','trip','best','five','effort','calendar','rank','patch','photography','recordings','media','favourite','keepsake')
        or (card?'layout' and card->>'layout' not in ('summary','effort','calendar','standing','portrait','gallery'))
        or (card?'caption' and card->>'key' not in ('trip','patch'))
        or (card?'monthlyDays' and card->>'key' not in ('cover','calendar'))
        or (card?'days' and card->>'key'<>'calendar')
        or (card?'stats' and card->>'key' not in ('cover','effort','calendar','rank'))
     then raise exception 'Unexpected card fields'; end if;
     if card?'stats' then
       if jsonb_typeof(card->'stats')<>'array' or jsonb_array_length(card->'stats')>3 then raise exception 'Invalid statistics'; end if;
       for item in select value from jsonb_array_elements(card->'stats') loop
         if jsonb_typeof(item)<>'object' or item-array['value','label']<>'{}'::jsonb
            or jsonb_typeof(item->'value') is distinct from 'string' or jsonb_typeof(item->'label') is distinct from 'string' or length(item::text)>180
         then raise exception 'Invalid statistic'; end if;
       end loop;
     end if;
     if card?'days' then
       if jsonb_typeof(card->'days')<>'array' or jsonb_array_length(card->'days')<>12 then raise exception 'Invalid dates'; end if;
       for item in select value from jsonb_array_elements(card->'days') loop
         if jsonb_typeof(item)<>'array' or jsonb_array_length(item)>31 then raise exception 'Invalid dates'; end if;
         for entry in select value from jsonb_array_elements(item) loop
           if jsonb_typeof(entry)<>'number' or entry::text !~ '^([1-9]|[12][0-9]|3[01])$' then raise exception 'Invalid date'; end if;
         end loop;
       end loop;
     end if;
   elsif not (card ?& array['key','title','figure','detail']) or card-array['key','title','figure','detail','rows','art','monthlyDays','periodLabel','photoSpecies','featherSpecies']<>'{}'::jsonb or card->>'key' not in('cover','checklists','top','five','lifers','minutes','distance','days','places','patches','recordings','media','rank','season','least','regional-rarity','big-day','streak','thanks') or (card?'art' and card->>'art' not in('galah','raven','plate')) then raise exception 'Unexpected card fields'; end if;
   for item in select value from jsonb_each(card-array['rows','monthlyDays','days','stats']) loop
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
