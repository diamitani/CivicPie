import Link from 'next/link';
import { PieLogo } from '@/components/Logo';

export default function DataShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-navy text-white">
      <header className="border-b border-white/[0.08]">
        <div className="container-main py-5 flex items-center justify-between gap-4 flex-wrap">
          <Link href="/" className="flex items-center gap-3">
            <PieLogo size={28} />
            <div className="font-display text-[22px] font-black tracking-[-0.5px] leading-none">Civic<span className="text-red">Pie</span></div>
          </Link>
          <nav className="flex gap-5 font-display text-[13px] font-semibold text-white/60">
            <Link href="/data" className="text-gold">Database</Link>
            <Link href="/officials" className="hover:text-white">Officials</Link>
            <Link href="/meetings" className="hover:text-white">Meetings</Link>
            <Link href="/services" className="hover:text-white">Services</Link>
          </nav>
        </div>
      </header>
      <main className="container-main py-10">{children}</main>
      <footer className="border-t border-white/[0.08]">
        <div className="container-main py-8 font-body text-xs text-white/35 leading-relaxed">
          Compiled Dec 25, 2026 from public sources: Open States, unitedstates/congress-legislators, U.S. Census, FEC, CISA .gov registry,
          Legistar, CivicClerk and PrimeGov portals, and government web pages. Records are sourced, not individually verified, and coverage
          varies by place. Check the official source before relying on a date or contact.
        </div>
      </footer>
    </div>
  );
}
