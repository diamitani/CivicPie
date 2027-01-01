// Live reads from official sources. Every row keeps a link back to where it came from.
// A failed source returns null so the page can say so instead of showing an empty list as fact.
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(new Date());

// "2027-01-06T16:00" as listed by the publisher; no timezone conversion.
export function day(v: string) {
  const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(v);
  if (!m) return v;
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}
export function clock(v: string) {
  const m = /T(\d\d):(\d\d)/.exec(v);
  if (!m) return '';
  const h = +m[1];
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`;
}

async function json<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(12000) });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

export type CouncilMeeting = { body: string; starts_at: string; location: string | null; url: string | null };

// Chicago City Clerk eLMS: City Council and committee meetings.
export async function chicagoCouncil(): Promise<CouncilMeeting[] | null> {
  const d = await json<{ data: Array<{ body: string; date: string; status: string; location?: string; files?: Array<{ path?: string; attachmentType?: string }> }> }>(
    `https://api.chicityclerkelms.chicago.gov/meeting?top=100&filter=date%20ge%20${today()}T00:00:00Z&sort=date%20asc`,
  );
  if (!d?.data) return null;
  const local = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  return d.data
    .filter((m) => !/^cancel/i.test(m.status || ''))
    .map((m) => ({
      body: m.body,
      starts_at: local.format(new Date(m.date)).replace(' ', 'T'),
      location: m.location || null,
      url: m.files?.find((f) => (f.attachmentType === 'Agenda' || f.attachmentType === 'Notice') && f.path?.startsWith('https://'))?.path || null,
    }));
}

export const EVENT_TYPES = ['Business, Law and Money', 'Jobs and Careers', 'Computers and Technology', 'Continuing Education and College', 'Health and Science', 'Lectures'];
export type LibraryEvent = { title: string; start: string; location_name?: string; location_address?: string; location_zip?: string; event_types?: string; event_page?: { url?: string } };

// City of Chicago data portal: Chicago Public Library events.
export function libraryEvents(o: { zip?: string; type?: string }): Promise<LibraryEvent[] | null> {
  const where = [`start >= '${today()}'`, 'cancelled = false', "event_types != 'Library Closures'"];
  if (o.zip) where.push(`location_zip = '${o.zip}'`);
  if (o.type !== 'all') {
    const types = o.type && EVENT_TYPES.includes(o.type) ? [o.type] : EVENT_TYPES;
    where.push(`(${types.map((t) => `event_types like '%${t}%'`).join(' OR ')})`);
  }
  const p = new URLSearchParams({ $where: where.join(' AND '), $order: 'start', $limit: '40' });
  return json<LibraryEvent[]>(`https://data.cityofchicago.org/resource/vsdy-d8k7.json?${p}`);
}

export type CommentWindow = { title: string; comments_close_on: string; html_url: string; agencies: Array<{ name?: string }>; type: string };

// Federal Register: proposed rules and notices still open for public comment.
export async function commentWindows(q?: string): Promise<{ count: number; rows: CommentWindow[] } | null> {
  const p = new URLSearchParams({ per_page: '200', order: 'newest', 'conditions[comment_date][gte]': today() });
  if (q) p.set('conditions[term]', q);
  else {
    const end = new Date(`${today()}T00:00:00Z`);
    end.setUTCDate(end.getUTCDate() + 14);
    p.set('conditions[comment_date][lte]', end.toISOString().slice(0, 10));
  }
  for (const f of ['title', 'comments_close_on', 'html_url', 'agencies', 'type']) p.append('fields[]', f);
  const d = await json<{ count: number; results?: CommentWindow[] }>(`https://www.federalregister.gov/api/v1/documents.json?${p}`);
  if (!d) return null;
  const rows = (d.results || []).filter((r) => r.comments_close_on).sort((a, b) => a.comments_close_on.localeCompare(b.comments_close_on));
  return { count: d.count, rows: rows.slice(0, 20) };
}
