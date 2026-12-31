// Read-only access to the CivicPie open database (schema `civicpie` in Supabase).
// Only two database functions are reachable; see db/. Server-side use only.
export const DATASETS = {
  bills: { label: 'Bills & legislation', one: 'bills', hint: 'Search titles or a bill number, e.g. HB 1', level: true },
  meetings: { label: 'Public meetings', one: 'meetings', hint: 'Body, title or city', level: false },
  officials: { label: 'Officials', one: 'officials', hint: 'Name, office or locality', level: true },
  governments: { label: 'Local governments', one: 'governments', hint: 'Name, county or city', level: false },
  directories: { label: 'Council & election offices', one: 'offices', hint: 'City or county', level: false },
  hearings: { label: 'Hearings', one: 'hearings', hint: 'Committee or topic', level: true },
  programs: { label: 'Assistance programs', one: 'programs', hint: 'e.g. liheap, snap, housing', level: false },
  candidates: { label: '2026 federal candidates', one: 'candidates', hint: 'Name', level: false },
  places: { label: 'Districts & places', one: 'places', hint: 'Place or district name', level: false },
  services: { label: '311 & service lines', one: 'service lines', hint: 'City or county', level: false },
} as const;
export type Dataset = keyof typeof DATASETS;
export const isDataset = (v: unknown): v is Dataset => typeof v === 'string' && Object.hasOwn(DATASETS, v);

export const STATES: Record<string, string> = {
  AL:'Alabama',AK:'Alaska',AZ:'Arizona',AR:'Arkansas',CA:'California',CO:'Colorado',CT:'Connecticut',DE:'Delaware',DC:'District of Columbia',FL:'Florida',GA:'Georgia',HI:'Hawaii',ID:'Idaho',IL:'Illinois',IN:'Indiana',IA:'Iowa',KS:'Kansas',KY:'Kentucky',LA:'Louisiana',ME:'Maine',MD:'Maryland',MA:'Massachusetts',MI:'Michigan',MN:'Minnesota',MS:'Mississippi',MO:'Missouri',MT:'Montana',NE:'Nebraska',NV:'Nevada',NH:'New Hampshire',NJ:'New Jersey',NM:'New Mexico',NY:'New York',NC:'North Carolina',ND:'North Dakota',OH:'Ohio',OK:'Oklahoma',OR:'Oregon',PA:'Pennsylvania',RI:'Rhode Island',SC:'South Carolina',SD:'South Dakota',TN:'Tennessee',TX:'Texas',UT:'Utah',VT:'Vermont',VA:'Virginia',WA:'Washington',WV:'West Virginia',WI:'Wisconsin',WY:'Wyoming',
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>;
export type Result = { rows: Row[]; total: number; capped: boolean; page: number; per_page: number };
export type Stats = { totals: Record<string, number>; states: Record<string, Record<string, number>> };

async function rpc<T>(fn: string, body: object): Promise<T | null> {
  const url = process.env.CIVICPIE_DB_URL;
  const key = process.env.CIVICPIE_DB_ANON_KEY;
  if (!url || !key) return null;
  try {
    const res = await fetch(`${url}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      next: { revalidate: 3600 },
    });
    if (!res.ok) {
      console.error(`[civicpie] ${fn} failed: ${res.status}`);
      return null;
    }
    return (await res.json()) as T;
  } catch (e) {
    console.error(`[civicpie] ${fn} unreachable`, e);
    return null;
  }
}

export const getStats = () => rpc<Stats>('civicpie_stats', {});
export function searchData(dataset: Dataset | 'votes', o: { state?: string; q?: string; level?: string; id?: number; page?: number } = {}) {
  const result = rpc<Result>('civicpie_search', {
    p_dataset: dataset, p_state: o.state || null, p_q: o.q || null,
    p_level: o.level || null, p_id: o.id ?? null, p_page: o.page || 1,
  });
  // Some official calendars ship placeholder entries ("Sample Board Meeting"); never show them.
  if (dataset !== 'meetings') return result;
  return result.then((r) => r && { ...r, rows: r.rows.filter((m) => !/^sample\b/i.test(String(m.title || m.body || ''))) });
}

export const getDemographics = (state: string, name: string) =>
  rpc<Row>('civicpie_demographics', { p_state: state, p_name: name });

export const fmt = (n?: number) => (n ?? 0).toLocaleString('en-US');
export function fmtDate(v?: string | null) {
  const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(v || '');
  if (!m) return v || '';
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

export type Election = { state: string; election_date: string; name: string; scope: string; source_url: string; date_checked: string };
export const getElections = (state?: string) => rpc<Election[]>('civicpie_elections', { p_state: state || null });
