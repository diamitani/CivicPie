import type { Metadata } from 'next';
import ContentShell, { ContentSection, P, PageLink } from '@/components/ContentShell';
import { STATES, searchData } from '@/lib/civic/open';
import { chicagoCouncil, clock, day, today } from '@/lib/civic/feeds';

export const metadata: Metadata = {
  title: 'Public meetings · CivicPie',
  description: 'Upcoming city council, county board and committee meetings, with a link to the official agenda.',
};

const card = 'rounded-xl border border-white/[0.08] bg-white/[0.03] p-5';
const small = 'font-body text-[13px]';
const field = 'rounded-lg border border-white/[0.12] bg-navy px-3 py-2 font-body text-[14px] text-white';

type Search = { state?: string; q?: string; page?: string };

export default async function MeetingsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const state = sp.state && STATES[sp.state.toUpperCase()] ? sp.state.toUpperCase() : 'IL';
  const q = (sp.q || '').slice(0, 80);
  const page = Math.max(1, parseInt(sp.page || '1') || 1);
  const [council, listed] = await Promise.all([chicagoCouncil(), searchData('meetings', { state, q, page })]);
  const now = today();
  const rows = (listed?.rows || []).filter((m) => String(m.starts_at) >= now);
  const more = !!listed && rows.length > 0 && page * listed.per_page < listed.total;

  return (
    <ContentShell
      eyebrow="Civic life"
      title="Public meetings"
      intro="City councils, county boards and committees decide things in public. Find the next one and read the agenda before you go."
    >
      <ContentSection heading="Chicago City Council and committees">
        {!council ? (
          <P>The City Clerk&apos;s calendar did not respond just now. <PageLink href="https://chicityclerkelms.chicago.gov">Check it directly</PageLink>.</P>
        ) : council.length === 0 ? (
          <P>The City Clerk lists no upcoming meetings right now.</P>
        ) : (
          <>
            <p className={`${small} text-white/40 mb-4`}>From the Chicago City Clerk&apos;s calendar. Chicago time.</p>
            <div className="space-y-3">
              {council.slice(0, 15).map((m) => (
                <div key={m.body + m.starts_at} className={card}>
                  <div className="font-display text-[16px] font-bold text-white">{m.body}</div>
                  <div className={`${small} text-white/60 mt-1`}>{day(m.starts_at)}, {clock(m.starts_at)}</div>
                  {m.location && <div className={`${small} text-white/40`}>{m.location}</div>}
                  {m.url && <a href={m.url} target="_blank" rel="noopener noreferrer" className={`${small} inline-block mt-2 text-gold`}>Notice or agenda ↗</a>}
                </div>
              ))}
            </div>
          </>
        )}
      </ContentSection>

      <ContentSection heading="Meetings in your state">
        <form action="/meetings#state" className="flex flex-wrap gap-2 mb-5" id="state">
          <select name="state" defaultValue={state} aria-label="State" className={field}>
            {Object.entries(STATES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <input name="q" defaultValue={q} placeholder="City, county or board" aria-label="City, county or board" className={`${field} flex-1 min-w-0`} />
          <button className="rounded-lg bg-red px-4 py-2 font-display text-[14px] font-bold text-white">Show</button>
        </form>
        {rows.length === 0 ? (
          <P>No upcoming meetings listed for this search. Your city or county website has the official calendar.</P>
        ) : (
          <>
            <p className={`${small} text-white/40 mb-4`}>Compiled from official government calendars, coverage varies by place. Open the agenda to confirm the date and time.</p>
            <div className="space-y-3">
              {rows.map((m) => (
                <div key={m.id} className={card}>
                  <div className="font-display text-[16px] font-bold text-white">{m.title || m.body}</div>
                  <div className={`${small} text-white/60 mt-1`}>{m.gov_name} · {day(String(m.starts_at))}</div>
                  {m.location && <div className={`${small} text-white/40`}>{m.location}</div>}
                  {m.agenda_url && <a href={m.agenda_url} target="_blank" rel="noopener noreferrer" className={`${small} inline-block mt-2 text-gold`}>Official listing or agenda ↗</a>}
                </div>
              ))}
            </div>
          </>
        )}
        {more && (
          <p className="mt-4"><PageLink href={`/meetings?state=${state}&q=${encodeURIComponent(q)}&page=${page + 1}#state`}>Next meetings →</PageLink></p>
        )}
      </ContentSection>

      <ContentSection heading="What happens at a council meeting">
        <P>
          A typical meeting opens with roll call and approval of the previous minutes, then
          moves through ordinances and resolutions — the actual laws and spending decisions —
          often with a public-comment period where residents can speak. Votes taken here set
          budgets, approve developments, and direct city services.
        </P>
        <P>
          Agendas are published in advance by the city clerk. If an item affects your block, the
          agenda is where you'll see it first — and the meeting is where you can be heard on it.
        </P>
      </ContentSection>

    </ContentShell>
  );
}
