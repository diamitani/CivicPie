import type { Metadata } from 'next';
import ContentShell, { ContentSection, P, PageLink } from '@/components/ContentShell';
import { EVENT_TYPES, clock, day, libraryEvents } from '@/lib/civic/feeds';

export const metadata: Metadata = {
  title: 'Events · CivicPie',
  description: 'Upcoming community events from official sources in Chicago, with a link to each listing.',
};

const card = 'rounded-xl border border-white/[0.08] bg-white/[0.03] p-5';
const small = 'font-body text-[13px]';
const field = 'rounded-lg border border-white/[0.12] bg-navy px-3 py-2 font-body text-[14px] text-white';

export default async function EventsPage({ searchParams }: { searchParams: Promise<{ zip?: string; type?: string }> }) {
  const sp = await searchParams;
  const zip = /^\d{5}$/.test(sp.zip || '') ? sp.zip! : '';
  const type = sp.type === 'all' || EVENT_TYPES.includes(sp.type || '') ? sp.type! : '';
  const events = await libraryEvents({ zip, type });

  return (
    <ContentShell eyebrow="Civic life" title="Community events" intro="What's happening near you, taken from official public listings. Start with Chicago.">
      <ContentSection heading="Chicago Public Library events">
        <form action="/events" className="flex flex-wrap gap-2 mb-5">
          <select name="type" defaultValue={type} aria-label="Kind of event" className={`${field} min-w-0`}>
            <option value="">Work, money, health and learning</option>
            {EVENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            <option value="all">Every library event</option>
          </select>
          <input name="zip" defaultValue={zip} inputMode="numeric" maxLength={5} placeholder="ZIP code" aria-label="ZIP code" className={`${field} w-28`} />
          <button className="rounded-lg bg-red px-4 py-2 font-display text-[14px] font-bold text-white">Show</button>
        </form>
        {!events ? (
          <P>The city&apos;s data portal did not respond just now. Check chipublib.org for events.</P>
        ) : events.length === 0 ? (
          <P>No upcoming events match. Try another ZIP code or kind of event.</P>
        ) : (
          <>
            <p className={`${small} text-white/40 mb-4`}>From the City of Chicago data portal. Check the listing for changes before you go.</p>
            <div className="space-y-3">
              {events.map((e, i) => (
                <div key={i} className={card}>
                  <div className="font-display text-[16px] font-bold text-white">{e.title}</div>
                  <div className={`${small} text-white/60 mt-1`}>{day(e.start)}, {clock(e.start)}</div>
                  <div className={`${small} text-white/40`}>{[e.location_name && `${e.location_name} library`, e.location_address, e.location_zip].filter(Boolean).join(', ')}</div>
                  {e.event_page?.url && <a href={e.event_page.url} target="_blank" rel="noopener noreferrer" className={`${small} inline-block mt-2 text-gold`}>Official listing ↗</a>}
                </div>
              ))}
            </div>
          </>
        )}
      </ContentSection>

      <ContentSection heading="Government meetings and deadlines">
        <P>
          Council and committee meetings are on the <PageLink href="/meetings">meetings</PageLink> page. Election and
          public comment dates are on <PageLink href="/deadlines">deadlines</PageLink>.
        </P>
      </ContentSection>
    </ContentShell>
  );
}
