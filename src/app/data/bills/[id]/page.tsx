import Link from 'next/link';
import { notFound } from 'next/navigation';
import DataShell from '@/components/data/DataShell';
import { STATES, fmtDate, searchData } from '@/lib/civic/open';

export default async function BillPage({ params }: { params: Promise<{ id: string }> }) {
  const raw = (await params).id;
  const id = Number(raw);
  if (!/^\d{1,7}$/.test(raw)) notFound();
  const [bill, votes] = await Promise.all([searchData('bills', { id }), searchData('votes', { id })]);
  const b = bill?.rows?.[0];
  if (bill && !b) notFound();
  if (!b) return <DataShell><p>The database did not answer. Reload to try again.</p></DataShell>;
  const rows: [string, string | null][] = [
    ['Number', b.identifier], ['Legislature', b.level === 'local' ? `${b.session}, ${b.state}` : b.level === 'federal' ? 'U.S. Congress' : `${STATES[b.state] || b.state} Legislature`],
    ['Session', b.level === 'local' ? null : b.session], ['Type', b.classification], ['Sponsors', b.sponsors],
    ['Latest action', [b.latest_action, b.latest_action_date && fmtDate(b.latest_action_date)].filter(Boolean).join(' · ')],
  ];
  return (
    <DataShell>
      <Link href={`/data?dataset=bills&state=${b.state}`} className="font-body text-sm text-white/50 hover:text-white">← Bills</Link>
      <h1 className="font-display text-2xl md:text-3xl font-black mt-3 mb-6 max-w-3xl break-words">{b.title}</h1>
      <dl className="max-w-3xl divide-y divide-white/[0.08] border-y border-white/[0.08]">
        {rows.filter((r) => r[1]).map(([k, v]) => (
          <div key={k} className="grid grid-cols-[130px_1fr] gap-4 py-3 font-body text-sm">
            <dt className="text-white/45">{k}</dt><dd className="break-words">{v}</dd>
          </div>
        ))}
      </dl>
      {b.url && <a href={b.url} target="_blank" rel="noopener noreferrer" className="inline-block mt-5 rounded-lg bg-red px-5 py-3 font-display text-sm font-bold">Open source record ↗</a>}
      {!!votes?.rows?.length && (
        <section className="mt-10 max-w-3xl">
          <h2 className="font-display text-xl font-bold mb-3">Votes</h2>
          <ul className="space-y-2">
            {votes.rows.map((v) => (
              <li key={v.id} className="rounded-xl border border-white/[0.08] px-5 py-3 font-body text-sm">
                <div>{v.motion}</div>
                <div className="text-xs text-white/50 mt-1">{fmtDate(v.date)} · {v.result} · Yes {v.yes ?? '—'} / No {v.no ?? '—'} / Other {v.other ?? '—'}</div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </DataShell>
  );
}
