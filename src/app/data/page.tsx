import type { Metadata } from 'next';
import Link from 'next/link';
import DataShell from '@/components/data/DataShell';
import Records from '@/components/data/Records';
import { DATASETS, Dataset, STATES, fmt, getStats, isDataset, searchData } from '@/lib/civic/open';

export const metadata: Metadata = {
  title: 'Civic Database',
  description: 'Search bills, public meetings, officials, local governments and more across all 50 states.',
};

type SP = { [k: string]: string | string[] | undefined };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || '';
const field = 'rounded-lg bg-white/[0.06] border border-white/[0.14] px-3 py-3 font-body text-sm text-white outline-none focus:border-gold';

export default async function DataPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const dataset: Dataset = isDataset(one(sp.dataset)) ? (one(sp.dataset) as Dataset) : 'bills';
  const meta = DATASETS[dataset];
  const state = STATES[one(sp.state).toUpperCase()] ? one(sp.state).toUpperCase() : '';
  const q = one(sp.q).slice(0, 80);
  const level = meta.level && ['federal', 'state', 'local'].includes(one(sp.level)) ? one(sp.level) : '';
  const page = Math.min(Math.max(parseInt(one(sp.page)) || 1, 1), 400);
  const [stats, result] = await Promise.all([getStats(), searchData(dataset, { state, q, level, page })]);
  const href = (o: Record<string, string | number>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ dataset, state, q, level, ...o })) if (v) p.set(k, String(v));
    return `/data?${p}`;
  };

  return (
    <DataShell>
      <div className="font-display text-[11px] font-bold tracking-[3px] uppercase text-gold mb-3">The Civic Database</div>
      <h1 className="font-display text-4xl md:text-5xl font-black tracking-tight mb-3">Look up your government.</h1>
      <p className="font-body text-white/60 mb-8">Bills, meetings, officials and local governments across all 50 states. Free, no account.</p>

      <div className="flex gap-2 overflow-x-auto pb-3 mb-5">
        {(Object.keys(DATASETS) as Dataset[]).filter((d) => d === dataset || !stats || stats.totals[d]).map((d) => (
          <Link key={d} href={href({ dataset: d, level: '', page: '', q: '' })}
            className={`shrink-0 rounded-xl border px-4 py-3 ${d === dataset ? 'bg-red border-red' : 'border-white/[0.12] hover:border-white/40'}`}>
            <div className="font-display text-lg font-black">{stats ? fmt(stats.totals[d]) : '—'}</div>
            <div className="font-body text-xs text-white/70">{DATASETS[d].label}</div>
          </Link>
        ))}
      </div>

      <form action="/data" className="grid gap-2 md:grid-cols-[1fr_200px_auto_auto] mb-6">
        <input type="hidden" name="dataset" value={dataset} />
        <input name="q" defaultValue={q} placeholder={meta.hint} aria-label="Search" className={field} />
        <select name="state" defaultValue={state} aria-label="State" className={`${field} [&>option]:text-navy`}>
          <option value="">All states</option>
          {Object.entries(STATES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        {meta.level ? (
          <select name="level" defaultValue={level} aria-label="Level" className={`${field} [&>option]:text-navy`}>
            <option value="">All levels</option><option value="federal">Federal</option><option value="state">State</option><option value="local">Local</option>
          </select>
        ) : <span className="hidden md:block" />}
        <button className="rounded-lg bg-red hover:bg-red-hover px-6 py-3 font-display text-sm font-bold">Search</button>
      </form>

      {!result?.rows ? (
        <p className="font-body text-white/60">The database did not answer in time. Try a narrower search or reload.</p>
      ) : (
        <>
          <div className="flex justify-between flex-wrap gap-2 font-body text-xs text-white/45 mb-3">
            <span>{result.capped ? 'More than 10,000' : fmt(result.total)} {meta.one}{state && ` in ${STATES[state]}`}{q && ` matching "${q}"`}</span>
            {state && <Link href={`/local/${state.toLowerCase()}`} className="text-gold">{STATES[state]} front page →</Link>}
          </div>
          {result.rows.length ? <Records dataset={dataset} rows={result.rows} /> : <p className="font-body text-white/60">Nothing matched. Try fewer words or another state.</p>}
          <div className="flex justify-between mt-6 font-display text-sm font-bold">
            {page > 1 ? <Link href={href({ page: page - 1 })} className="text-gold">← Previous</Link> : <span />}
            {page < 400 && page * result.per_page < result.total ? <Link href={href({ page: page + 1 })} className="text-gold">Next →</Link> : <span />}
          </div>
        </>
      )}
    </DataShell>
  );
}
