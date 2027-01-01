import type { Metadata } from 'next';
import ContentShell, { ContentSection, P, PageLink } from '@/components/ContentShell';
import { commentWindows, day, today } from '@/lib/civic/feeds';
import { STATES, getElections } from '@/lib/civic/open';

export const metadata: Metadata = {
  title: 'Deadlines · CivicPie',
  description: 'Election, voter registration and public comment deadlines from official sources, each with its source.',
};

const card = 'rounded-xl border border-white/[0.08] bg-white/[0.03] p-5';
const small = 'font-body text-[13px]';
const field = 'rounded-lg border border-white/[0.12] bg-navy px-3 py-2 font-body text-[14px] text-white';

const CBOE_CAL = 'https://cboeprod.blob.core.usgovcloudapi.net/prod/2026-08/2027%20Election%20Calendar-REV%2001-ADOPTED%2007-28-2026%20typo%20corrected.pdf';
const CBOE_EARLY = 'https://www.chicagoelections.gov/voting/early-votingvote-centers';
const ISBE = 'https://www.elections.il.gov/Downloads/ElectionOperations/PDF/2027ElectionandCampaignFinanceCalendar.pdf';

type Item = [date: string, what: string, source: string];

// Checked January 1, 2027 against the calendars linked on each row. Dates can be revised by the election authority.
const CHICAGO: Item[] = [
  ['2027-01-06', 'Vote-by-mail applications open for the April 6 runoff', CBOE_CAL],
  ['2027-01-14', 'Vote-by-mail ballots for February 23 can start going out', 'https://chicagoelections.gov/voting/vote-mail'],
  ['2027-01-21', 'Early voting opens downtown for the February 23 election', CBOE_EARLY],
  ['2027-01-26', 'Last day of regular voter registration for February 23', CBOE_CAL],
  ['2027-01-27', 'Grace period registration and voting starts (in person)', CBOE_CAL],
  ['2027-02-08', 'Early voting opens in all 50 wards', CBOE_EARLY],
  ['2027-02-16', 'Write-in candidates: declaration of intent due by 5:00 PM', CBOE_CAL],
  ['2027-02-18', 'Vote-by-mail application due by 5:00 PM', 'https://chicagoelections.gov/voting/vote-mail'],
  ['2027-02-22', 'Last day of early voting', CBOE_CAL],
  ['2027-02-23', 'Election Day: Mayor, Clerk, Treasurer, alderpersons, police district councils. Polls 6 AM to 7 PM', CBOE_CAL],
  ['2027-03-09', 'Last day of regular voter registration for the April 6 runoff', CBOE_CAL],
  ['2027-04-01', 'Vote-by-mail application due for the April 6 runoff', CBOE_CAL],
  ['2027-04-05', 'Last day of early voting for the runoff', CBOE_CAL],
  ['2027-04-06', 'Municipal runoff and supplementary election, if needed', CBOE_CAL],
];

// Suburban and downstate Illinois.
const ILLINOIS: Item[] = [
  ['2027-02-07', 'Online voter registration closes for the February 23 consolidated primary', ISBE],
  ['2027-02-23', 'Consolidated primary (only where your area holds one)', ISBE],
  ['2027-02-25', 'Early voting and voting by mail begin for April 6 (later where a primary was held)', ISBE],
  ['2027-03-09', 'Regular voter registration closes for April 6', ISBE],
  ['2027-03-21', 'Online voter registration closes for April 6', ISBE],
  ['2027-04-05', 'Last day of early voting', ISBE],
  ['2027-04-06', 'Consolidated election: municipal, school, library and park offices', ISBE],
];

function List({ items }: { items: Item[] }) {
  const upcoming = items.filter(([d]) => d >= today());
  if (!upcoming.length) return <P>No upcoming dates listed.</P>;
  return (
    <ul className="space-y-3">
      {upcoming.map(([d, what, source]) => (
        <li key={d + what} className={card}>
          <div className="font-display text-[13px] font-bold text-gold">{day(d)}</div>
          <div className="font-body text-[15px] text-white mt-1">{what}</div>
          <a href={source} target="_blank" rel="noopener noreferrer" className={`${small} inline-block mt-1 text-white/50 underline`}>Official source ↗</a>
        </li>
      ))}
    </ul>
  );
}

export default async function DeadlinesPage({ searchParams }: { searchParams: Promise<{ q?: string; state?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q || '').slice(0, 80);
  const state = sp.state && STATES[sp.state.toUpperCase()] ? sp.state.toUpperCase() : '';
  const [comments, elections] = await Promise.all([commentWindows(q), state ? getElections(state) : Promise.resolve(null)]);
  const dates = (elections || []).filter((e) => e.election_date >= today());

  return (
    <ContentShell eyebrow="Civic life" title="Deadlines" intro="Dates you can act on, each linked to the official source. Confirm there before you rely on one.">
      <ContentSection heading="Chicago elections"><List items={CHICAGO} /></ContentSection>
      <ContentSection heading="Illinois outside Chicago"><List items={ILLINOIS} /></ContentSection>

      <ContentSection heading="Election dates in any state">
        <form action="/deadlines#states" id="states" className="flex flex-wrap gap-2 mb-5">
          <select name="state" defaultValue={state} aria-label="State" className={field}>
            <option value="">Choose a state</option>
            {Object.entries(STATES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <button className="rounded-lg bg-red px-4 py-2 font-display text-[14px] font-bold text-white">Show</button>
        </form>
        {state && (dates.length ? (
          <ul className="space-y-3">
            {dates.map((e) => (
              <li key={e.election_date + e.name} className={card}>
                <div className="font-display text-[13px] font-bold text-gold">{day(e.election_date)}</div>
                <div className="font-body text-[15px] text-white mt-1">{e.name}</div>
                {e.scope && <div className={`${small} text-white/40`}>{e.scope}</div>}
                <a href={e.source_url} target="_blank" rel="noopener noreferrer" className={`${small} inline-block mt-1 text-white/50 underline`}>Official source ↗</a>
              </li>
            ))}
          </ul>
        ) : (
          <P>No verified upcoming date on file for {STATES[state]}. Check your state election office at <PageLink href="https://vote.gov">vote.gov</PageLink>.</P>
        ))}
      </ContentSection>

      <ContentSection heading="Federal public comment windows">
        <P>Anyone can comment on a proposed federal rule. {q ? `Open windows matching "${q}".` : 'These close in the next two weeks.'}</P>
        <form action="/deadlines#comments" id="comments" className="flex flex-wrap gap-2 mb-5">
          <input name="q" defaultValue={q} placeholder="Search a topic, e.g. housing" aria-label="Topic" className={`${field} flex-1 min-w-0`} />
          <button className="rounded-lg bg-red px-4 py-2 font-display text-[14px] font-bold text-white">Search</button>
        </form>
        {!comments ? (
          <P>The Federal Register did not respond just now. Browse open comments at <PageLink href="https://www.regulations.gov">regulations.gov</PageLink>.</P>
        ) : comments.rows.length === 0 ? (
          <P>No open comment window matches.</P>
        ) : (
          <ul className="space-y-3">
            {comments.rows.map((c) => (
              <li key={c.html_url} className={card}>
                <div className="font-display text-[13px] font-bold text-gold">Comments close {day(c.comments_close_on)}</div>
                <div className="font-body text-[15px] text-white mt-1">{c.title}</div>
                <div className={`${small} text-white/40`}>{c.agencies?.map((a) => a.name).filter(Boolean).join(', ')}</div>
                <a href={c.html_url} target="_blank" rel="noopener noreferrer" className={`${small} inline-block mt-1 text-white/50 underline`}>Read and comment ↗</a>
              </li>
            ))}
          </ul>
        )}
      </ContentSection>
    </ContentShell>
  );
}
