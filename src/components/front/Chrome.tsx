import Link from 'next/link';
import { PieLogo } from '@/components/Logo';

export const GOVSERV_URL = 'https://gov.longlivemonarch.com';

export function SiteHeader() {
  return (
    <header className="bg-navy text-white sticky top-0 z-50 border-b border-white/[0.08]">
      <div className="container-main flex items-center justify-between gap-3" style={{ height: 60 }}>
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <PieLogo size={22} />
          <span className="font-display text-xl font-black tracking-[-0.5px]">Civic<span className="text-red">Pie</span></span>
        </Link>
        <nav className="flex items-center gap-4 sm:gap-6 font-display text-[13px] font-semibold text-white/70">
          <Link href="/data" className="text-gold">Database</Link>
          <Link href="/meetings" className="hover:text-white">Meetings</Link>
          <Link href="/events" className="hidden sm:inline hover:text-white">Events</Link>
          <Link href="/deadlines" className="hover:text-white">Deadlines</Link>
          <Link href="/services" className="hidden md:inline hover:text-white">Services</Link>
          <Link href="/officials" className="hidden md:inline hover:text-white">Officials</Link>
          <Link href="/elections" className="hidden md:inline hover:text-white">Elections</Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const links = [
    ['/data', 'Database'], ['/services', 'Government services'], ['/officials', 'Officials'], ['/meetings', 'Meetings'],
    ['/events', 'Events'], ['/deadlines', 'Deadlines'], ['/elections', 'Elections'], ['/resources', 'Resources'], ['/explore', 'Explore'],
    ['/about', 'About'], ['/privacy', 'Privacy'], ['/terms', 'Terms'],
  ];
  return (
    <footer className="bg-navy text-white">
      <div className="container-main py-10">
        <nav className="flex flex-wrap gap-x-5 gap-y-2 font-body text-sm text-white/60 mb-5">
          {links.map(([href, label]) => <Link key={href} href={href} className="hover:text-white">{label}</Link>)}
          <a href={GOVSERV_URL} target="_blank" rel="noopener noreferrer" className="hover:text-white">GovServ portal ↗</a>
        </nav>
        <p className="font-body text-xs text-white/40 leading-relaxed max-w-3xl">
          Nonpartisan and free. Compiled from public sources; records are sourced, not individually verified, and coverage varies
          by place. Check the official source before relying on a date or contact. For emergencies, call 911.
        </p>
      </div>
    </footer>
  );
}
