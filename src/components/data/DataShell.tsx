import { SiteHeader, SiteFooter } from '@/components/front/Chrome';
import Link from 'next/link';

export default function DataShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-navy text-white">
      <SiteHeader />
      <main className="container-main py-10">{children}</main>
      <p className="container-main py-8 font-body text-xs text-white/35 leading-relaxed">
          Compiled Dec 25, 2026 from public sources: Open States, unitedstates/congress-legislators, U.S. Census, FEC, CISA .gov registry,
          Legistar, CivicClerk and PrimeGov portals, and government web pages. Records are sourced, not individually verified, and coverage
          varies by place. Check the official source before relying on a date or contact.
      </p>
      <SiteFooter />
    </div>
  );
}
