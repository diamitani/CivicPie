-- 311, non-emergency and constituent-service lines. Run after functions.sql.
create table if not exists civicpie.od_services(
  id int primary key, state text, locality text, gov_type text, jid text, kind text, label text,
  phone text, email text, url text, hours text, source_url text, date_checked date);
alter table civicpie.od_services enable row level security;
revoke all on civicpie.od_services from anon, authenticated;
create index if not exists od_services_state on civicpie.od_services (state, locality);

-- Add the 'services' dataset to the search function without rewriting it.
do $do$
declare def text := pg_get_functiondef('public.civicpie_search(text,text,text,text,int,int)'::regprocedure);
  marker text := 'else return jsonb_build_object(''error'',''unknown dataset'');';
begin
  if position('od_services' in def) = 0 then
    if position(marker in def) = 0 then raise exception 'civicpie_search has changed; add the services case by hand'; end if;
    execute replace(def, marker,
      'when ''services'' then tbl:=''od_services''; ord:=''state, locality, kind, id''; hay:=''concat_ws('''' '''',locality,label,kind)'';' || chr(10) || '    ' || marker);
  end if;
end $do$;

-- Re-run after loading rows.
delete from civicpie.od_stats where dataset = 'services';
insert into civicpie.od_stats select 'services', coalesce(state,''), count(*) from civicpie.od_services group by 2;
analyze civicpie.od_services;
notify pgrst, 'reload schema';
