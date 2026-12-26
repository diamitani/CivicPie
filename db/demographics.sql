-- Census ACS 5-year figures per county and place. The table is loaded by the data pipeline;
-- this adds the one read function the site uses.
create or replace function public.civicpie_demographics(p_state text, p_name text)
returns jsonb language sql stable security definer set search_path = '' as $f$
  select to_jsonb(d) from civicpie.od_demographics d
  where d.state = upper(p_state)
    and (d.geo_type = 'county') = (p_name ~* '\s(county|parish|borough)$')
    and lower(p_name) in (
      lower(split_part(d.name, ',', 1)),
      lower(regexp_replace(split_part(d.name, ',', 1), '\s+(city and borough|city|town|village|borough|municipality|CDP)$', '')))
  order by d.population desc nulls last
  limit 1
$f$;
revoke all on function public.civicpie_demographics(text, text) from public, authenticated;
grant execute on function public.civicpie_demographics(text, text) to anon, service_role;
notify pgrst, 'reload schema';
