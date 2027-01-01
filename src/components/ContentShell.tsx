import { SiteHeader, SiteFooter } from '@/components/front/Chrome';
import Link from 'next/link';

// Shared shell for CivicPie's editorial content pages (About, Meetings,
// Resources, Events, Elections, Officials, Services, Explore). Matches the
// Privacy/Terms page treatment: navy ground, gold eyebrow, white headlines.
export default function ContentShell({
  eyebrow,
  title,
  dateline,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  dateline?: string;
  intro: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-navy text-white">
      <SiteHeader />

      <main className="max-w-[800px] mx-auto pad-x py-16">
        <div className="font-display text-[11px] font-bold tracking-[3px] uppercase text-gold mb-4">
          {eyebrow}
        </div>
        <h1 className="font-display text-5xl font-black tracking-tight mb-3">{title}</h1>
        {dateline && <p className="font-body text-sm text-white/40 mb-12">{dateline}</p>}
        {!dateline && <div className="mb-12" />}

        <p className="font-body text-[17px] leading-relaxed text-white/70 mb-12">{intro}</p>

        {children}
      </main>

      <SiteFooter />
    </div>
  );
}

// A titled content section inside a ContentShell page.
export function ContentSection({
  heading,
  children,
}: {
  heading: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-10">
      <h2 className="font-display text-xl font-bold text-white mb-4">{heading}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

export function P({ children }: { children: React.ReactNode }) {
  return <p className="font-body text-[15px] leading-relaxed text-white/60">{children}</p>;
}

export function PageLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="text-gold hover:text-gold-light transition-colors">
      {children}
    </Link>
  );
}
