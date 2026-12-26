-- CivicPie open data layer. Lives in the `civicpie` schema of the Master Supabase project.
-- Tables are private; the site reads them only through the two public.civicpie_* functions below.
create schema if not exists civicpie;
create table if not exists civicpie.od_officials(id int primary key, name text, level text, branch text, office text, state text, district text, locality text, party text, email text, phone text, website text, source_url text);
create table if not exists civicpie.od_governments(id int primary key, name text, unit_type text, function text, state text, county text, city text, website text, population int);
create table if not exists civicpie.od_places(id int primary key, type text, geoid text, state text, name text, lat real, lon real, land_sqmi real);
create table if not exists civicpie.od_meetings(id int primary key, gov_name text, state text, body text, title text, starts_at text, location text, agenda_url text, platform text, unconfirmed boolean);
create table if not exists civicpie.od_bills(id int primary key, level text, state text, session text, identifier text, title text, classification text, latest_action_date date, latest_action text, sponsors text, url text);
create table if not exists civicpie.od_votes(id int primary key, bill int, motion text, date text, result text, yes int, no int, other int);
create table if not exists civicpie.od_hearings(id int primary key, level text, state text, title text, starts_at text, status text);
create table if not exists civicpie.od_directories(id int primary key, gov_name text, state text, kind text, title text, url text, emails text, phone text);
create table if not exists civicpie.od_programs(id int primary key, category text, state text, title text, url text, phone text);
create table if not exists civicpie.od_candidates(id int primary key, name text, party text, election_year int, state text, office text, district text, status text);
create table if not exists civicpie.od_stats(dataset text, state text, n int, primary key(dataset, state));
do $$ declare t text; begin
  foreach t in array array['od_officials','od_governments','od_places','od_meetings','od_bills','od_votes','od_hearings','od_directories','od_programs','od_candidates','od_stats'] loop
    execute format('alter table civicpie.%I enable row level security', t);
    execute format('revoke all on civicpie.%I from anon, authenticated', t);
  end loop;
end $$;
