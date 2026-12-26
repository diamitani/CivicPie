set statement_timeout='100s';
-- Upstream test rows and impossible dates from the source portals.
delete from civicpie.od_votes where bill in (select id from civicpie.od_bills where title ~* '^(this is a )?test( vote| matter| item| file)?[.]?$');
delete from civicpie.od_bills where title ~* '^(this is a )?test( vote| matter| item| file)?[.]?$';
update civicpie.od_bills set latest_action_date = null where latest_action_date > date '2027-01-31';
delete from civicpie.od_meetings where starts_at > '2027-12-31' or title ~* '^(zzz|test)\M';
create index if not exists od_bills_ident on civicpie.od_bills (upper(identifier));
delete from civicpie.od_stats;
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
delete from civicpie.od_hearings where starts_at > '2028';
delete from civicpie.od_stats where dataset='hearings';
insert into civicpie.od_stats select 'hearings', coalesce(state,''), count(*) from civicpie.od_hearings group by 2;
