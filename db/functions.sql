create index if not exists od_bills_date on civicpie.od_bills (latest_action_date desc nulls last, id);
create index if not exists od_bills_state on civicpie.od_bills (state, latest_action_date desc nulls last, id);
create index if not exists od_bills_fts on civicpie.od_bills using gin (to_tsvector('english', coalesce(title,'')));
create index if not exists od_votes_bill on civicpie.od_votes (bill);
create index if not exists od_meetings_state on civicpie.od_meetings (state, starts_at desc);
create index if not exists od_meetings_date on civicpie.od_meetings (starts_at desc);
create index if not exists od_gov_state on civicpie.od_governments (state, name);
create index if not exists od_places_state on civicpie.od_places (state, name);
insert into civicpie.od_stats
  select 'officials', coalesce(state,''), count(*) from civicpie.od_officials group by 2 union all
  select 'governments', coalesce(state,''), count(*) from civicpie.od_governments group by 2 union all
  select 'places', coalesce(state,''), count(*) from civicpie.od_places group by 2 union all
  select 'meetings', coalesce(state,''), count(*) from civicpie.od_meetings group by 2 union all
  select 'bills', coalesce(state,''), count(*) from civicpie.od_bills group by 2 union all
  select 'hearings', coalesce(state,''), count(*) from civicpie.od_hearings group by 2 union all
  select 'directories', coalesce(state,''), count(*) from civicpie.od_directories group by 2 union all
  select 'programs', coalesce(state,''), count(*) from civicpie.od_programs group by 2 union all
  select 'candidates', coalesce(state,''), count(*) from civicpie.od_candidates group by 2 union all
  select 'votes', coalesce(b.state,''), count(*) from civicpie.od_votes v join civicpie.od_bills b on b.id=v.bill group by 2
  on conflict (dataset,state) do update set n=excluded.n;
analyze civicpie.od_bills; analyze civicpie.od_meetings; analyze civicpie.od_governments; analyze civicpie.od_places; analyze civicpie.od_votes;

create or replace function public.civicpie_stats() returns jsonb language sql stable security definer set search_path = '' as $f$
  select jsonb_build_object(
    'totals', (select jsonb_object_agg(dataset, n) from (select dataset, sum(n) n from civicpie.od_stats group by 1) t),
    'states', (select jsonb_object_agg(state, d) from (select state, jsonb_object_agg(dataset, n) d from civicpie.od_stats where state <> '' group by 1) s))
$f$;

create or replace function public.civicpie_search(p_dataset text, p_state text default null, p_q text default null, p_level text default null, p_id int default null, p_page int default 1)
returns jsonb language plpgsql stable security definer set search_path = '' set work_mem = '24MB' as $f$
declare tbl text; ord text; hay text; w text[] := '{}'; wc text; q text := nullif(btrim(left(coalesce(p_q,''),80)),''); pat text;
  pg int := least(greatest(coalesce(p_page,1),1),400); rows jsonb; total int;
  -- upcoming dates first (soonest first), then past (newest first)
  upcoming text := '(starts_at < current_date::text), (case when starts_at >= current_date::text then starts_at end), starts_at desc nulls last, id';
begin
  case p_dataset
    when 'bills' then tbl:='od_bills'; ord:='latest_action_date desc nulls last, id'; hay:=null;
    when 'meetings' then tbl:='od_meetings'; ord:=upcoming; hay:='concat_ws('' '',title,body,gov_name)';
    when 'officials' then tbl:='od_officials'; ord:='state, level, name, id'; hay:='concat_ws('' '',name,office,locality)';
    when 'governments' then tbl:='od_governments'; ord:='state, name, id'; hay:='concat_ws('' '',name,county,city)';
    when 'places' then tbl:='od_places'; ord:='state, name, id'; hay:='name';
    when 'hearings' then tbl:='od_hearings'; ord:=upcoming; hay:='title';
    when 'directories' then tbl:='od_directories'; ord:='state, gov_name, id'; hay:='concat_ws('' '',gov_name,title)';
    when 'programs' then tbl:='od_programs'; ord:='state, title, id'; hay:='concat_ws('' '',title,category)';
    when 'candidates' then tbl:='od_candidates'; ord:='state, name, id'; hay:='concat_ws('' '',name,office)';
    when 'votes' then tbl:='od_votes'; ord:='date desc nulls last, id'; hay:='motion';
    else return jsonb_build_object('error','unknown dataset');
  end case;
  if p_state ~ '^[A-Za-z]{2}$' and p_dataset <> 'votes' then w := w || format('state = %L', upper(p_state)); end if;
  if p_level in ('federal','state','local') and p_dataset in ('bills','officials','hearings') then w := w || format('level = %L', p_level); end if;
  if p_id is not null then w := w || format('%s = %s', case when p_dataset='votes' then 'bill' else 'id' end, p_id); end if;
  if q is not null then
    pat := '%' || replace(replace(replace(q,'\','\\'),'%','\%'),'_','\_') || '%';
    if p_dataset='bills' then
      if q ~* '^[a-z]{1,6} ?[0-9]+$' then w := w || format('upper(identifier) = %L', upper(regexp_replace(q,'^([a-zA-Z]+) ?([0-9]+)$','\1 \2')));
      else w := w || format('to_tsvector(''english'', coalesce(title,'''')) @@ websearch_to_tsquery(''english'', %L)', q); end if;
    else w := w || format('%s ilike %L', hay, pat); end if;
  end if;
  wc := case when cardinality(w)>0 then ' where ' || array_to_string(w,' and ') else '' end;
  execute format('select count(*) from (select 1 from civicpie.%I%s limit 10001) c', tbl, wc) into total;
  -- Narrow searches sort the matches from the search index; broad ones walk the date index.
  if tbl='od_bills' and q is not null and total <= 10000 then ord := 'latest_action_date + 0 desc nulls last, id'; end if;
  execute format('select coalesce(jsonb_agg(to_jsonb(x)),''[]''::jsonb) from (select * from civicpie.%I%s order by %s limit 25 offset %s) x', tbl, wc, ord, (pg-1)*25) into rows;
  return jsonb_build_object('rows', rows, 'total', total, 'capped', total > 10000, 'page', pg, 'per_page', 25);
end $f$;
revoke all on function public.civicpie_stats() from public, authenticated;
revoke all on function public.civicpie_search(text,text,text,text,int,int) from public, authenticated;
grant execute on function public.civicpie_stats() to anon, service_role;
grant execute on function public.civicpie_search(text,text,text,text,int,int) to anon, service_role;
notify pgrst, 'reload schema';
