# Chicago City Council meetings from the City Clerk eLMS public API -> civicpie.od_meetings (platform='elms').
# Idempotent: replaces its own rows only. Undo: delete from civicpie.od_meetings where platform='elms';
import json,urllib.request,datetime,zoneinfo,sys
tz=zoneinfo.ZoneInfo('America/Chicago')
since=(datetime.date.today()-datetime.timedelta(days=62)).isoformat()
u=f'https://api.chicityclerkelms.chicago.gov/meeting?top=500&filter=date%20ge%20{since}T00:00:00Z&sort=date%20asc'
d=json.load(urllib.request.urlopen(u,timeout=30))['data']
rows=[]
for m in d:
    if m['status'].lower().startswith('cancel'): continue
    t=datetime.datetime.fromisoformat(m['date']).astimezone(tz).strftime('%Y-%m-%dT%H:%M:%S')
    f=[x['path'] for x in (m.get('files') or []) if x.get('attachmentType') in ('Agenda','Notice') and x.get('path','').startswith('https://occprodstoragev1.blob.core.usgovcloudapi.net/')]
    rows.append(dict(body=m['body'],title=m['body'],starts_at=t,location=m.get('location'),agenda_url=f[0] if f else None))
j=json.dumps(rows); tag='$cpelms7q$'; assert tag not in j and len(rows)>0
sql=f"""begin;
delete from civicpie.od_meetings where platform='elms';
insert into civicpie.od_meetings(id,gov_name,state,body,title,starts_at,location,agenda_url,platform,unconfirmed)
select (select max(id) from civicpie.od_meetings)+row_number() over (), 'Chicago city','IL',r.body,r.title,r.starts_at,r.location,r.agenda_url,'elms',false
from jsonb_to_recordset({tag}{j}{tag}::jsonb) r(body text,title text,starts_at text,location text,agenda_url text);
update civicpie.od_stats s set n=(select count(*) from civicpie.od_meetings where state='IL') where dataset='meetings' and state='IL';
commit;"""
json.dump({'query':sql},sys.stdout)
