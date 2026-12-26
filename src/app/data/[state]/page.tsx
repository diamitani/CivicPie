import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import DataShell from '@/components/data/DataShell';
import Records from '@/components/data/Records';
import { DATASETS, Dataset, STATES, fmt, getStats, searchData } from '@/lib/civic/open';

type Props = { params: Promise<{ state: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const name = STATES[(await params).state.toUpperCase()];
  return { title: name ? `${name} civic data` : 'Civic Database' };
}

export default async function StatePage({ params }: Props) {
  const code = (await params).state.toUpperCase();
  const name = STATES[code];
  if (!name) notFound();
  const sections: Dataset[] = ['meetings', 'bills', 'officials', 'directories'];
  const [stats, ...results] = await Promise.all([getStats(), ...sections.map((d) => searchData(d, { state: code }))]);
  const counts = stats?.states[code] || {};
  return (
    <DataShell>
      <Link href="/data" className="font-body text-sm text-white/50 hover:text-white">← All states</Link>
      <h1 className="font-display text-4xl md:text-5xl font-black tracking-tight mt-3 mb-6">{name}</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-10">
        {(Object.keys(DATASETS) as Dataset[]).filter((d) => counts[d]).map((d) => (
          <Link key={d} href={`/data?dataset=${d}&state=${code}`} className="rounded-xl border border-white/[0.12] px-4 py-3 hover:border-gold">
            <div className="font-display text-2xl font-black text-gold">{fmt(counts[d])}</div>
            <div className="font-body text-xs text-white/65">{DATASETS[d].label}</div>
          </Link>
        ))}
      </div>
      {sections.map((d, i) => {
        const rows = results[i]?.rows?.slice(0, 6) || [];
        if (!rows.length) return null;
        return (
          <section key={d} className="mb-10">
            <div className="flex justify-between items-baseline mb-3">
              <h2 className="font-display text-xl font-bold">{DATASETS[d].label}</h2>
              <Link href={`/data?dataset=${d}&state=${code}`} className="font-body text-sm text-gold">See all →</Link>
            </div>
            <Records dataset={d} rows={rows} />
          </section>
        );
      })}
    </DataShell>
  );
}
