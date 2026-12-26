"""Load the CivicPie open-data CSVs into civicpie.od_* tables.
Needs SURL, SKEY (service role), SBM (management token) in the environment and the CSV folder as argv[1]."""
import csv, gzip, json, os, sys, urllib.request, re
from urllib.parse import urlparse
csv.field_size_limit(10**9)
D = sys.argv[1]; REF = os.environ['SURL'].split('//')[1].split('.')[0]

def http(url, body, headers):
    req = urllib.request.Request(url, json.dumps(body).encode(), {**headers, 'Content-Type': 'application/json', 'User-Agent': 'civicpie-loader'})
    with urllib.request.urlopen(req, timeout=90) as r:
        t = r.read().decode(); return json.loads(t) if t else None

def sql(q): return http(f'https://api.supabase.com/v1/projects/{REF}/database/query', {'query': q}, {'Authorization': 'Bearer ' + os.environ['SBM']})

def read(name):
    with gzip.open(f'{D}/{name}.csv.gz', 'rt') as f: yield from csv.DictReader(f)

def t(v, n=300):
    v = (v or '').replace('\x00', '').strip()
    return (v[:n-1] + '\u2026' if len(v) > n else v) or None
def num(v, f=int):
    try: return f(float(v))
    except (TypeError, ValueError): return None
def web(v):
    v = t(v, 400)
    if not v: return None
    if not re.match(r'^https?://', v, re.I):
        if re.match(r'^[\w-]+(\.[\w-]+)+(/\S*)?$', v): v = 'https://' + v
        else: return None
    return v

gov_domains = {r['domain'].lower() for r in read('gov_domains')}
def is_gov(host):
    host = (host or '').lower().split(':')[0]
    if host.endswith(('.gov', '.mil')) or host.endswith('.us'): return True
    return any('.'.join(host.split('.')[i:]) in gov_domains for i in range(len(host.split('.'))))

def officials():
    for r in read('officials'):
        yield dict(name=t(r['name']), level=t(r['level']), branch=t(r['branch']), office=t(r['office']), state=t(r['state']), district=t(r['district']), locality=t(r['locality']), party=t(r['party']), email=t(r['email']), phone=t(r['phone'], 40), website=web(r['website']), source_url=web(r['source_url']))
def governments():
    for r in read('government_units'):
        yield dict(name=t(r['name']), unit_type=t(r['unit_type']), function=t(re.sub(r'^\d+\s*-\s*', '', r['function'])), state=t(r['state']), county=t(r['county_area']), city=t(r['city']), website=web(r['website']), population=num(r['population']))
def places():
    for r in read('jurisdictions'):
        yield dict(type=t(r['type']), geoid=t(r['geoid']), state=t(r['state']), name=t(r['name']), lat=num(r['lat'], float), lon=num(r['lon'], float), land_sqmi=num(r['land_sqmi'], float))
def meetings():
    for r in read('meetings'):
        yield dict(gov_name=t(r['gov_name']), state=t(r['state']), body=t(r['body'], 200), title=t(r['title'], 240), starts_at=t(r['starts_at'], 25), location=t(r['location'], 160), agenda_url=web(r['agenda_url']), platform=t(r['platform']), unconfirmed=r['match_confidence'] == 'state_unconfirmed')

BILL_IDS = {}
def bills():
    n = 0
    for f in ['legislation_federal', 'legislation_state_A-L', 'legislation_state_M-Z', 'legislation_local']:
        for r in read(f):
            n += 1; BILL_IDS[r['bill_id']] = n
            yield dict(level=t(r['level']), state=t(r['state']), session=t(r['session'], 60), identifier=t(r['identifier'], 40), title=t(r['title'], 280), classification=t(r['classification'], 40), latest_action_date=(r['latest_action_date'][:10] if re.match(r'^(19|20)\d\d-\d\d-\d\d', r['latest_action_date'] or '') else None), latest_action=t(r['latest_action'], 120), sponsors=t(r['primary_sponsors'], 80), url=web(r['url']))
def votes():
    for r in read('vote_events'):
        b = BILL_IDS.get(r['bill_id'])
        if b: yield dict(bill=b, motion=t(r['motion'], 140), date=t(r['date'], 10), result=t(r['result'], 10), yes=num(r['yes']), no=num(r['no']), other=num(r['other']))
def hearings():
    for r in read('hearings'):
        yield dict(level=t(r['level']), state=t(r['state']), title=t(r['title'], 200), starts_at=t(r['starts_at'], 25), status=t(r['status'], 20))
def directories():
    # Only pages on government domains are published, and only emails on government domains or the page's own domain.
    for r in read('local_directories'):
        u = web(r['url']); host = urlparse(u).netloc.lower() if u else ''
        if not u or not is_gov(host): continue
        base = '.'.join(host.split('.')[-2:])
        em = [e.strip() for e in re.split(r'[;,\s]+', r['emails'] or '') if '@' in e]
        em = [e for e in em if is_gov(e.split('@')[1]) or e.lower().endswith(base)]
        yield dict(gov_name=t(r['gov_name']), state=t(r['state']), kind=t(r['kind'], 30), title=t(r['title'], 160), url=u, emails=t('; '.join(em[:12]), 600), phone=t(r['phone'], 40))
def programs():
    for r in read('programs'):
        u = web(r['url'])
        if u and is_gov(urlparse(u).netloc): yield dict(category=t(r['category']), state=t(r['state']), title=t(r['title'], 200), url=u, phone=t(r['phone'], 40))
def candidates():
    for r in read('candidates'):
        yield dict(name=t(r['name']), party=t(r['party']), election_year=num(r['election_year']), state=t(r['state']), office=t(r['office']), district=t(r['district']), status=t(r['incumbent_status']))

sql("""create or replace function public.civicpie_load(p_table text, p_rows jsonb) returns void language plpgsql security definer set search_path='' as $f$
begin
  if p_table !~ '^od_[a-z]+$' then raise 'bad table'; end if;
  execute format('insert into civicpie.%I select * from jsonb_populate_recordset(null::civicpie.%I, $1) on conflict (id) do nothing', p_table, p_table) using p_rows;
end $f$;
revoke all on function public.civicpie_load(text,jsonb) from public, anon, authenticated;
grant execute on function public.civicpie_load(text,jsonb) to service_role;
notify pgrst, 'reload schema';""")
import time; time.sleep(4)
H = {'apikey': os.environ['SKEY'], 'Authorization': 'Bearer ' + os.environ['SKEY']}
from concurrent.futures import ThreadPoolExecutor
def send(tbl, batch):
    for a in range(4):
        try: return http(os.environ['SURL'] + '/rest/v1/rpc/civicpie_load', {'p_table': tbl, 'p_rows': batch}, H)
        except Exception as e:
            if a == 3: raise RuntimeError(f'{tbl}: {e} {getattr(e, "read", lambda: b"")()[:300]}')
            time.sleep(3 * (a + 1))
ONLY = sys.argv[2:]
for name, gen in [p for p in [('officials', officials), ('governments', governments), ('places', places), ('meetings', meetings), ('bills', bills), ('votes', votes), ('hearings', hearings), ('directories', directories), ('programs', programs), ('candidates', candidates)] if not ONLY or p[0] in ONLY]:
    with ThreadPoolExecutor(4) as ex:
        batch, futs, n = [], [], 0
        for row in gen():
            n += 1; batch.append({'id': n, **row})
            if len(batch) == 1500:
                futs.append(ex.submit(send, 'od_' + name, batch)); batch = []
                if len(futs) >= 8: futs.pop(0).result()
        if batch: futs.append(ex.submit(send, 'od_' + name, batch))
        for f in futs: f.result()
    size = sql('select pg_database_size(current_database()) b')[0]['b']
    print(name, n, 'db MB', round(size / 1e6), flush=True)
    if size > 420e6: sys.exit('STOP: database near the 500 MB free limit')
sql('drop function public.civicpie_load(text,jsonb); notify pgrst, \'reload schema\';')
print('done')
