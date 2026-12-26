import Link from 'next/link';
import { Dataset, Row, fmt, fmtDate } from '@/lib/civic/open';

const A = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="text-gold hover:text-gold-light">{children} ↗</a>
);
const search = (...q: unknown[]) => `https://www.google.com/search?q=${encodeURIComponent(q.filter(Boolean).join(' '))}`;
const join = (...p: unknown[]) => p.filter(Boolean).join(' · ');

function view(d: Dataset, r: Row) {
  switch (d) {
    case 'bills': return {
      title: <Link href={`/data/bills/${r.id}`} className="hover:text-gold">{r.title || r.identifier}</Link>,
      meta: join(r.identifier, r.level === 'local' ? `${r.session}, ${r.state}` : r.level === 'federal' ? 'U.S. Congress' : `${r.state} Legislature`, r.classification),
      detail: join(r.latest_action, r.latest_action_date && fmtDate(r.latest_action_date), r.sponsors), link: r.url && <A href={r.url}>Source record</A>,
    };
    case 'meetings': return {
      title: r.title || r.body, meta: join(r.gov_name, r.state, r.body !== r.title && r.body),
      detail: join(fmtDate(r.starts_at), r.location, r.unconfirmed && 'State match unconfirmed'), link: r.agenda_url && <A href={r.agenda_url}>Agenda</A>,
    };
    case 'officials': return {
      title: r.name, meta: join(r.office, r.district && `District ${r.district}`, r.locality, r.state, r.party), detail: join(r.email, r.phone),
      link: <span className="flex gap-3">{r.website && <A href={r.website}>Website</A>}{r.source_url && r.source_url !== r.website && <A href={r.source_url}>Official source</A>}{!r.website && !r.source_url && <A href={search(r.name, r.office, r.locality, r.state)}>Search</A>}</span>,
    };
    case 'governments': return {
      title: r.name, meta: join(r.function || r.unit_type, r.city, r.county && `${r.county} County`, r.state),
      detail: r.population ? `Population ${fmt(r.population)}` : '', link: r.website ? <A href={r.website}>Website</A> : <A href={search(r.name, r.state, 'official website')}>Search for official site</A>,
    };
    case 'directories': return {
      title: r.gov_name, meta: join(r.kind?.replace(/_/g, ' '), r.state, r.title), detail: join(r.emails, r.phone), link: <A href={r.url}>Official page</A>,
    };
    case 'hearings': return { title: r.title, meta: join(r.state, r.level), detail: join(fmtDate(r.starts_at), r.status), link: null };
    case 'programs': return { title: r.title, meta: join(r.category, r.state), detail: r.phone, link: <A href={r.url}>Official page</A> };
    case 'candidates': return { title: r.name, meta: join(r.office, r.state, r.district && r.district !== '00' && `District ${r.district}`, r.party), detail: r.status, link: null };
    case 'services': return {
      title: r.label, meta: join(r.kind?.replace(/_/g, ' '), r.locality, r.state), detail: join(r.phone, r.email, r.hours),
      link: (r.url || r.source_url) && <A href={r.url || r.source_url}>Official page</A>,
    };
    case 'places': return { title: r.name, meta: join(r.type?.replace(/_/g, ' '), r.state, `GEOID ${r.geoid}`), detail: r.land_sqmi ? `${fmt(Math.round(r.land_sqmi))} sq mi` : '', link: null };
  }
}

export default function Records({ dataset, rows }: { dataset: Dataset; rows: Row[] }) {
  return (
    <ul className="space-y-2">
      {rows.map((r) => {
        const v = view(dataset, r);
        return (
          <li key={r.id} className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-5 py-4 break-words">
            <div className="font-display text-[15px] font-bold text-white leading-snug">{v.title}</div>
            <div className="font-body text-xs text-white/55 mt-1 capitalize-first">{v.meta}</div>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 mt-1">
              <div className="font-body text-xs text-white/40">{v.detail}</div>
              <div className="font-body text-xs ml-auto">{v.link}</div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
