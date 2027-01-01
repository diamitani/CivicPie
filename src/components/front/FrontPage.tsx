import Link from 'next/link';
import { getWards, wardPage } from '@/lib/civic/wards';
import FindYourReps from '@/components/FindYourReps';
import { GOVSERV_URL, SiteFooter, SiteHeader } from '@/components/front/Chrome';
import { STATES, Row, fmt, fmtDate, getDemographics, getStats } from '@/lib/civic/open';
import { PER_PAGE, Paged, inPlace, paged, pageSlice, registryLines, serviceCategories, serviceCount, servicesFor, toSlug, type Line } from '@/lib/civic/front';

export type Params = { [k: string]: string | string[] | undefined };
type Props = { state?: string; place?: string; params: Params };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || '';
const card = 'rounded-2xl border border-gray-200 bg-white p-5 flex flex-col gap-1.5 min-w-0 break-words';
const grid = 'grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';
const title = 'font-display text-[15px] font-bold text-navy leading-snug line-clamp-3';
const meta = 'font-body text-xs text-stone';
const tag = 'self-start rounded-full bg-cream text-navy font-display text-[10px] font-bold uppercase tracking-[1px] px-2.5 py-1';
const chip = 'shrink-0 rounded-full border border-gray-200 bg-white px-3.5 py-2 font-body text-[13px] text-navy hover:border-navy';
const join = (...p: unknown[]) => p.filter(Boolean).join(' · ');
const Ext = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="font-body text-xs font-semibold text-red mt-auto pt-2">{children} ↗</a>
);
const FACTS = [
  ['population', 'Residents', ''], ['median_age', 'Median age', ''], ['households', 'Households', ''],
  ['median_household_income', 'Median household income', '$'], ['pct_poverty', 'Living in poverty', '%'],
  ['pct_bachelors_or_higher', "Bachelor's degree or higher", '%'], ['pct_owner_occupied', 'Homes owner-occupied', '%'],
  ['median_home_value', 'Median home value', '$'], ['median_gross_rent', 'Median monthly rent', '$'],
  ['pct_under_18', 'Under 18', '%'], ['pct_65_plus', '65 and older', '%'], ['pct_broadband', 'With broadband', '%'],
] as const;
const TERMS = ['housing', 'schools', 'zoning', 'budget', 'police', 'transit', 'water', 'property tax', 'parks', 'small business'];

export default async function FrontPage({ state, place, params }: Props) {
  const stateName = state ? STATES[state] : '';
  const where = place ? `${place}, ${state}` : stateName || 'the United States';
  const base = state ? `/local/${state.toLowerCase()}${place ? `/${toSlug(place)}` : ''}` : '/';
  const num = (k: string) => Math.min(Math.max(parseInt(one(params[k])) || 1, 1), 1500);
  const pages = { m: num('m'), b: num('b'), o: num('o'), s: num('s'), l: num('l'), d: num('d'), w: num('w') };
  const cats = serviceCategories();
  const cat = cats.includes(one(params.cat)) ? one(params.cat) : '';

  const loc = { state, q: place };
  const today = new Date().toISOString().slice(0, 10);
  const town = (d: 'meetings' | 'officials' | 'directories' | 'services', field: string, page: number) =>
    inPlace(d, state!, place!, field, page);
  const [stats, localMeetings, bills, officials, offices, lineRows, demo] = await Promise.all([
    getStats(),
    place ? town('meetings', 'gov_name', pages.m) : paged('meetings', loc, pages.m),
    paged('bills', loc.q ? { state, q: loc.q, level: 'local' } : { state }, pages.b),
    state ? (place ? town('officials', 'locality', pages.o) : paged('officials', { state }, pages.o)) : null,
    state ? (place ? town('directories', 'gov_name', pages.d) : paged('directories', { state }, pages.d)) : null,
    place ? town('services', 'locality', pages.l) : paged('services', { state }, pages.l),
    place && state ? getDemographics(state, place) : null,
  ]);
  // Fall back to the whole state when a town has nothing of its own yet, and say so.
  // Upcoming meetings sort first, so a past date at the top means the town has none ahead.
  const firstMeeting = place ? (pages.m === 1 ? localMeetings : await town('meetings', 'gov_name', 1)).rows[0] : null;
  const meetingsFallback = !!place && !(String(firstMeeting?.starts_at || '') >= today);
  const billsFallback = !!place && bills.total === 0;
  const meetings = meetingsFallback ? await paged('meetings', { state }, pages.m) : localMeetings;
  // City bill titles rarely name the city, so a place page shows the state's measures.
  const billList = billsFallback ? await paged('bills', { state }, pages.b) : bills;
  const services = pageSlice(servicesFor(state, place, cat || undefined), pages.s);
  const lines: Paged<Line> = lineRows.total
    ? { ...lineRows, rows: lineRows.rows.map((r: Row) => ({ id: String(r.id), label: r.label, phone: r.phone, url: r.url || r.source_url, where: join(r.locality, r.state), kind: r.kind })) }
    : pageSlice(registryLines(state, place), pages.l);
  const wards = state === 'IL' && place?.toLowerCase() === 'chicago' ? await getWards() : [];
  const myWard = wards.find((w) => w.ward === one(params.ward));
  const wardList = pageSlice(myWard ? [myWard, ...wards.filter((w) => w !== myWard)] : wards, num('w'));
  const counts = state ? stats?.states[state] : stats?.totals;

  const href = (o: Record<string, string | number>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...pages, cat, ward: myWard?.ward || '', ...o })) if (v && v !== 1) p.set(k, String(v));
    return `${base}${p.size ? `?${p}` : ''}`;
  };
  const dataHref = (dataset: string, q = place || '') =>
    `/data?${new URLSearchParams({ dataset, ...(state ? { state } : {}), ...(q ? { q } : {}) })}`;

  const pager = (key: keyof typeof pages, anchor: string, p: Paged<unknown>) => {
    const page = pages[key];
    const last = Math.max(1, Math.ceil(p.total / PER_PAGE));
    if (last === 1) return null;
    const btn = 'rounded-lg border border-gray-200 bg-white px-4 py-2 font-display text-xs font-bold text-navy';
    return (
      <nav aria-label={`${anchor} pages`} className="flex items-center justify-between mt-4">
        {page > 1 ? <Link href={`${href({ [key]: page - 1 })}#${anchor}`} className={btn}>← Previous</Link> : <span />}
        <span className={meta}>Page {fmt(page)} of {fmt(last)}{p.capped ? '+' : ''}</span>
        {page < last ? <Link href={`${href({ [key]: page + 1 })}#${anchor}`} className={btn}>Next →</Link> : <span />}
      </nav>
    );
  };

  const head = (eyebrow: string, heading: string, body: string, link?: [string, string]) => (
    <div className="flex items-end justify-between flex-wrap gap-2 mb-4">
      <div>
        <p className="font-display text-[10px] font-bold uppercase tracking-[3px] text-red">{eyebrow}</p>
        <h2 className="font-display text-2xl md:text-3xl font-black tracking-tight text-navy">{heading}</h2>
        <p className="font-body text-sm text-stone mt-1">{body}</p>
      </div>
      {link && <Link href={link[0]} className="font-display text-xs font-bold text-red">{link[1]} →</Link>}
    </div>
  );
  const empty = (text: string, action?: React.ReactNode) => (
    <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-6 font-body text-sm text-stone">{text} {action}</div>
  );
  const section = 'py-9 scroll-mt-24';

  const jump = [
    ['meetings', 'Meetings'], ['bills', 'Bills'], ...(wards.length ? [['council', 'City Council']] : []), ['officials', 'Officials'], ['help', '311 & support'],
    ['services', 'Services'], ...(place ? [['people', 'Who lives here']] : []), ['states', 'Browse states'],
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <SiteHeader />

      <section className="bg-navy text-white">
        <div className="container-main pt-10 pb-9 md:pt-14">
          {state && (
            <nav className="font-body text-xs text-white/55 mb-3">
              <Link href="/" className="hover:text-white">All states</Link>
              {place && <> / <Link href={`/local/${state.toLowerCase()}`} className="hover:text-white">{stateName}</Link></>}
            </nav>
          )}
          <h1 className="font-display text-[34px] md:text-5xl font-black tracking-tight leading-[1.05] mb-3">
            {state ? <>What&apos;s going on in <span className="text-gold">{place || stateName}</span></> : <>What&apos;s going on in <span className="text-gold">your local government</span></>}
          </h1>
          <p className="font-body text-white/65 max-w-2xl mb-6">
            {state ? `Meetings, bills, officials, services and help lines for ${where}.` : 'Your town’s front page: meetings, bills, officials, services and help lines, from public records.'} Free and nonpartisan.
          </p>

          <form action="/local/go" className="grid gap-2 sm:grid-cols-[1fr_200px_auto] max-w-3xl">
            <input name="place" defaultValue={place} aria-label="ZIP code, city or county" placeholder="ZIP code, city or county" className="min-w-0 rounded-xl bg-white text-navy px-4 py-3.5 text-[15px] outline-none" />
            <select name="state" defaultValue={state?.toLowerCase() || ''} aria-label="State" className="rounded-xl bg-white text-navy px-3 py-3.5 text-[15px]">
              <option value="">State (or use ZIP)</option>
              {Object.entries(STATES).map(([k, v]) => <option key={k} value={k.toLowerCase()}>{v}</option>)}
            </select>
            <button className="rounded-xl bg-red hover:bg-red-hover px-6 py-3.5 font-display text-sm font-bold">Show my area</button>
          </form>
          {params.notfound && <p role="alert" className="font-body text-sm text-gold mt-2">We couldn&apos;t place that. Try a 5-digit ZIP, or type a city and pick its state.</p>}

          <form action="/data" className="flex gap-2 max-w-3xl mt-2">
            <input type="hidden" name="dataset" value="bills" />
            {state && <input type="hidden" name="state" value={state} />}
            <input name="q" aria-label="Search bills" placeholder="Find a topic or bill number" className="flex-1 min-w-0 rounded-xl bg-white/[0.08] border border-white/20 px-4 py-3 text-sm text-white outline-none focus:border-gold" />
            <button className="rounded-xl border border-white/25 px-5 py-3 font-display text-sm font-bold hover:border-white">Search</button>
          </form>
          <div className="flex flex-wrap gap-2 mt-3">
            {TERMS.map((t) => (
              <Link key={t} href={dataHref('bills', t)} className="rounded-full border border-white/15 px-3 py-1.5 font-body text-xs text-white/75 hover:border-gold hover:text-gold">{t}</Link>
            ))}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mt-8">
            {([['meetings', 'Meetings'], ['bills', 'Bills'], ['officials', 'Officials'], ['governments', 'Local governments']] as const).map(([k, label]) => (
              <Link key={k} href={dataHref(k, '')} className="rounded-xl border border-white/[0.12] px-4 py-3 hover:border-gold">
                <div className="font-display text-xl font-black text-gold">{counts?.[k] ? fmt(counts[k]) : '—'}</div>
                <div className="font-body text-xs text-white/65">{label}{state ? ` in ${state}` : ''}</div>
              </Link>
            ))}
            <Link href="/services" className="rounded-xl border border-white/[0.12] px-4 py-3 hover:border-gold col-span-2 md:col-span-1">
              <div className="font-display text-xl font-black text-gold">{fmt(serviceCount())}</div>
              <div className="font-body text-xs text-white/65">Government services</div>
            </Link>
          </div>
        </div>
      </section>

      <nav aria-label="On this page" className="sticky top-[84px] md:top-[60px] z-40 bg-gray-50/95 backdrop-blur border-b border-gray-200">
        <div className="container-main py-2.5 flex gap-2 overflow-x-auto">
          {jump.map(([id, label]) => <a key={id} href={`#${id}`} className={chip}>{label}</a>)}
          <Link href="/data" className="shrink-0 rounded-full bg-navy text-white px-3.5 py-2 font-display text-[13px] font-bold">Full database →</Link>
        </div>
      </nav>

      <main className="container-main pb-12">
        <section id="meetings" className={section}>
          {head('Public meetings', meetingsFallback ? `Meetings around ${stateName}` : 'Coming up', meetingsFallback ? `No upcoming meetings listed for ${place} yet, so these are from around the state.` : 'Where decisions get made. Most are open to the public.', [dataHref('meetings', meetingsFallback ? '' : place || ''), 'All meetings'])}
          {meetings.rows.length ? (
            <div className={grid}>
              {meetings.rows.map((r) => (
                <article key={r.id} className={card}>
                  <span className={tag}>{fmtDate(r.starts_at)}{String(r.starts_at || '') < today ? ' · past' : ''}</span>
                  <h3 className={title}>{r.title || r.body}</h3>
                  <p className={meta}>{join(r.gov_name, r.state)}</p>
                  {r.location && <p className={`${meta} line-clamp-2`}>{r.location}</p>}
                  {r.agenda_url && <Ext href={r.agenda_url}>Agenda</Ext>}
                </article>
              ))}
            </div>
          ) : empty('No meetings listed here yet.')}
          {pager('m', 'meetings', meetings)}
        </section>

        <section id="bills" className={section}>
          {head('Legislation', 'On the docket', billsFallback ? `No measures mention ${place}, so these are from ${stateName}.` : place ? `Local measures whose title mentions ${place}. Some come from nearby or county bodies.` : 'Latest and upcoming action on federal, state and city measures.', [dataHref('bills', billsFallback ? '' : place || ''), 'All bills'])}
          {billList.rows.length ? (
            <div className={grid}>
              {billList.rows.map((r) => (
                <Link key={r.id} href={`/data/bills/${r.id}`} className={`${card} hover:border-navy`}>
                  <span className={tag}>{r.identifier || 'Measure'} · {r.level === 'federal' ? 'U.S.' : r.level === 'local' && r.session ? `${r.session}, ${r.state}` : r.state}</span>
                  <h3 className={title}>{r.title || r.identifier}</h3>
                  <p className={`${meta} line-clamp-2`}>{join(r.latest_action_date && `${String(r.latest_action_date) > today ? 'Scheduled ' : ''}${fmtDate(r.latest_action_date)}`, r.latest_action)}</p>
                </Link>
              ))}
            </div>
          ) : empty('No bills listed here yet.')}
          {pager('b', 'bills', billList)}
        </section>

        {wards.length > 0 && (
          <section id="council" className={section}>
            {head('City Council', myWard ? `Your alderperson: Ward ${myWard.ward}` : 'All 50 wards', myWard ? 'Matched from your ZIP code, which can cross ward lines. Enter a street address below to be sure.' : 'Office contacts from the City of Chicago’s open data.', ['/coverage', 'Find your ward by address'])}
            <div className={grid}>
              {wardList.rows.map((w) => (
                <article key={w.ward} className={`${card} ${w === myWard ? 'border-red' : ''}`}>
                  <span className={tag}>Ward {w.ward}</span>
                  <h3 className={title}>{w.name}</h3>
                  <p className={meta}>{w.address}</p>
                  {w.phone && <a className={meta} href={`tel:${w.phone.replace(/[^\d+]/g, '')}`}>{w.phone}</a>}
                  {w.email && <a className={`${meta} break-all`} href={`mailto:${w.email}`}>{w.email}</a>}
                  <div className="flex flex-wrap gap-x-4 mt-auto">
                    {w.website && <Ext href={w.website}>Ward website</Ext>}
                    <Ext href={wardPage(w.ward)}>City ward page</Ext>
                  </div>
                </article>
              ))}
            </div>
            {pager('w', 'council', wardList)}
          </section>
        )}

        <section id="officials" className={section}>
          {head('Your officials', state ? `Who represents ${place || stateName}` : 'Find who represents you', state ? 'Names, offices and official contacts.' : 'Enter an address or ZIP to see who holds office for you.', state ? [dataHref('officials'), 'All officials'] : undefined)}
          {!officials ? (
            <div className="rounded-2xl bg-white border border-gray-200 p-4 md:p-6"><FindYourReps /></div>
          ) : officials.rows.length ? (
            <div className={grid}>
              {officials.rows.map((r) => (
                <article key={r.id} className={card}>
                  <span className={tag}>{r.office}{r.district ? ` · ${r.district}` : ''}</span>
                  <h3 className={title}>{r.name}</h3>
                  <p className={meta}>{join(r.locality, r.state, r.party)}</p>
                  <p className={meta}>{join(r.phone, r.email)}</p>
                  <div className="flex flex-wrap gap-x-4 mt-auto">
                    {r.website && <Ext href={r.website}>Website</Ext>}
                    {r.source_url && r.source_url !== r.website && <Ext href={r.source_url}>Official source</Ext>}
                  </div>
                </article>
              ))}
            </div>
          ) : empty(`Named officials for ${place || stateName} are still being added.`, <Link href={`/local/${state!.toLowerCase()}#officials`} className="text-red font-semibold">See statewide officials →</Link>)}
          {officials && pager('o', 'officials', officials)}
          {offices && offices.rows.length > 0 && (
            <>
              <h3 className="font-display text-base font-bold text-navy mt-8 mb-3">Council and election offices</h3>
              <div className={grid}>
                {offices.rows.map((r) => (
                  <article key={r.id} className={card}>
                    <h4 className={title}>{r.gov_name}</h4>
                    <p className={`${meta} line-clamp-2`}>{join(r.kind?.replace(/_/g, ' '), r.title)}</p>
                    <p className={meta}>{r.phone}</p>
                    <Ext href={r.url}>Official page</Ext>
                  </article>
                ))}
              </div>
              <div id="offices">{pager('d', 'offices', offices)}</div>
            </>
          )}
        </section>

        <section id="help" className={section}>
          {head('311 & support', 'Report a problem or get help', 'City and county non-emergency and constituent lines. For emergencies, call 911.')}
          {lines.rows.length ? (
            <div className={grid}>
              {lines.rows.map((r) => (
                <article key={r.id} className={card}>
                  <span className={tag}>{r.kind.replace(/_/g, ' ')}</span>
                  <h3 className={title}>{r.label}</h3>
                  <p className={meta}>{r.where}</p>
                  {r.phone && <a href={`tel:${r.phone.replace(/[^\d+]/g, '')}`} className="font-display text-lg font-black text-navy">{r.phone}</a>}
                  {r.url && <Ext href={r.url}>Open official page</Ext>}
                </article>
              ))}
            </div>
          ) : empty(`We don't have a verified 311 or non-emergency line for ${place || stateName} yet. Your city or county website lists it.`, <a href="https://www.usa.gov/local-governments" target="_blank" rel="noopener noreferrer" className="text-red font-semibold">Find your local government ↗</a>)}
          {pager('l', 'help', lines)}
        </section>

        <section id="services" className={section}>
          {head('Government services', 'Apply, renew, get help', `Benefits, permits, records and more${state ? ` for ${where}, plus federal programs` : ''}. Each listing links to the official page.`, ['/services', 'Search all services'])}
          <div className="flex gap-2 overflow-x-auto pb-3">
            {['', ...cats].map((c) => (
              <Link key={c || 'all'} href={`${href({ cat: c, s: 1 })}#services`} scroll={false} aria-current={c === cat ? 'true' : undefined}
                className={c === cat ? 'shrink-0 rounded-full bg-navy text-white px-3.5 py-2 font-body text-[13px]' : chip}>{c || 'All'}</Link>
            ))}
          </div>
          {services.rows.length ? (
            <div className={grid}>
              {services.rows.map((s) => {
                const phone = s.contacts.find((c) => c.kind === 'phone')?.value;
                const apply = s.applyLinks[0]?.url || s.sources[0];
                return (
                  <article key={s.id} className={card}>
                    <span className={tag}>{s.category}</span>
                    <h3 className={title}><Link href={`/services/${encodeURIComponent(s.id)}`} className="hover:underline">{s.name}</Link></h3>
                    <p className={meta}>{join(s.agency, s.scope.level === 'federal' ? 'Federal' : s.scope.city || s.scope.county || STATES[s.scope.state] || s.scope.state)}</p>
                    <p className={`${meta} line-clamp-2`}>{s.description}</p>
                    {phone && <p className={meta}>{phone}</p>}
                    <div className="flex flex-wrap gap-x-4 mt-auto">
                      {apply && <Ext href={apply}>Official page</Ext>}
                      <Link href={`/services/${encodeURIComponent(s.id)}`} className="font-body text-xs font-semibold text-red pt-2">Full details →</Link>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : empty('No services in this category here yet.')}
          {pager('s', 'services', services)}
          <div className="rounded-2xl bg-navy text-white p-6 mt-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-black">Government services portal</h3>
              <p className="font-body text-sm text-white/65 max-w-xl">GovServ helps you work out what you qualify for and track applications and deadlines.</p>
            </div>
            <a href={GOVSERV_URL} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-red hover:bg-red-hover px-5 py-3 font-display text-sm font-bold">Open GovServ ↗</a>
            <div className="w-full flex flex-wrap gap-x-5 gap-y-1 font-body text-xs text-white/70">
              <Link href={state ? `/data?dataset=programs&state=${state}` : '/data?dataset=programs'} className="hover:text-gold">Assistance programs database →</Link>
              <a href="https://www.usa.gov/benefits" target="_blank" rel="noopener noreferrer" className="hover:text-gold">USA.gov benefits ↗</a>
              <a href={state ? `https://www.usa.gov/states/${toSlugUsa(stateName)}` : 'https://www.usa.gov/state-governments'} target="_blank" rel="noopener noreferrer" className="hover:text-gold">{state ? `${stateName} on USA.gov` : 'State governments'} ↗</a>
              <a href="https://www.usa.gov/local-governments" target="_blank" rel="noopener noreferrer" className="hover:text-gold">Local governments ↗</a>
            </div>
          </div>
        </section>

        {place && (
          <section id="people" className={section}>
            {head('Who lives here', `${place} at a glance`, 'Population, age, income and housing from the U.S. Census.')}
            {demo?.population ? (
              <>
                <dl className="grid gap-3 grid-cols-2 md:grid-cols-4">
                  {FACTS.filter(([k]) => demo[k] != null).map(([k, label, unit]) => (
                    <div key={k} className={card}>
                      <dd className="font-display text-2xl font-black text-navy">{unit === '$' ? '$' : ''}{Number(demo[k]).toLocaleString('en-US')}{unit === '%' ? '%' : ''}</dd>
                      <dt className={meta}>{label}</dt>
                    </div>
                  ))}
                </dl>
                <p className={`${meta} mt-3`}>{demo.name}. US Census ACS 2020-2024 5-year estimates. Small places have wide margins of error.</p>
              </>
            ) : empty('Census figures for this place are being added.', <a href="https://data.census.gov/" target="_blank" rel="noopener noreferrer" className="text-red font-semibold">Look them up at data.census.gov ↗</a>)}
          </section>
        )}

        <section id="how" className={section}>
          {head('New here?', 'How to follow your local government', 'Three things worth doing.')}
          <div className={grid}>
            {[
              ['Watch the meetings', 'Councils, boards and commissions vote in public. Read the agenda, then show up or comment.', '#meetings'],
              ['Follow what is moving', 'Search a topic you care about and open the bill to see its latest action and votes.', '/data?dataset=bills'],
              ['Know who to contact', 'Find the office that handles your issue. For street-level problems, start with 311.', '#help'],
            ].map(([h, b, to]) => (
              <Link key={h} href={to} className={`${card} hover:border-navy`}><h3 className={title}>{h}</h3><p className="font-body text-sm text-stone">{b}</p></Link>
            ))}
          </div>
        </section>

        <section id="states" className={section}>
          {head('Browse', 'Every state has a front page', 'Pick a state, then search your city or county.')}
          <div className="grid gap-2 grid-cols-2 sm:grid-cols-4 lg:grid-cols-6">
            {Object.entries(STATES).map(([k, v]) => (
              <Link key={k} href={`/local/${k.toLowerCase()}`} className={`rounded-xl border px-3 py-2.5 font-body text-[13px] ${k === state ? 'bg-navy text-white border-navy' : 'bg-white border-gray-200 text-navy hover:border-navy'}`}>{v}</Link>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

const toSlugUsa = (name: string) => name.toLowerCase().replace(/\s+/g, '-');
