// Data helpers for the local front pages (homepage, state, city and county).
import { loadServices, type GovService } from '@/lib/services';
import { Dataset, Row, searchData } from '@/lib/civic/open';

export const PER_PAGE = 6;
export type Paged<T = Row> = { rows: T[]; total: number; capped: boolean };

// The database answers 25 rows at a time; the front page shows 6 per page.
export async function paged(dataset: Dataset, o: { state?: string; q?: string; level?: string }, page: number): Promise<Paged> {
  const offset = (page - 1) * PER_PAGE;
  const dbPage = Math.floor(offset / 25) + 1;
  const start = offset % 25;
  const first = await searchData(dataset, { ...o, page: dbPage });
  if (!first?.rows) return { rows: [], total: 0, capped: false };
  let rows = first.rows.slice(start, start + PER_PAGE);
  if (rows.length < PER_PAGE && dbPage * 25 < first.total) {
    const next = await searchData(dataset, { ...o, page: dbPage + 1 });
    rows = rows.concat(next?.rows?.slice(0, PER_PAGE - rows.length) || []);
  }
  return { rows, total: first.total, capped: first.capped };
}

export const pageSlice = <T>(all: T[], page: number): Paged<T> => ({
  rows: all.slice((page - 1) * PER_PAGE, page * PER_PAGE), total: all.length, capped: false,
});

// Place names in URLs: "Cook County" <-> cook-county, "Winston-Salem" <-> winston--salem.
export const toSlug = (name: string) => name.trim().toLowerCase().replace(/-/g, '--').replace(/\s+/g, '-');
export const fromSlug = (slug: string) =>
  decodeURIComponent(slug).replace(/--/g, '\u0000').replace(/-/g, ' ').replace(/\u0000/g, '-')
    .slice(0, 60).replace(/(^|[\s-])([a-z])/g, (_, a, b) => a + b.toUpperCase());

const RANK: Record<string, number> = { city: 0, county: 1, state: 2, federal: 3 };
const same = (a?: string, b?: string) => !!a && !!b && a.toLowerCase() === b.toLowerCase();

// GovServ services that apply to a location: local first, then statewide, then federal.
export function servicesFor(state?: string, place?: string, category?: string): GovService[] {
  const county = place?.replace(/\s+county$/i, '');
  const isCounty = !!place && county !== place;
  return loadServices()
    .filter((s) => {
      if (category && s.category !== category) return false;
      const { level, state: st, city, county: co } = s.scope;
      if (level === 'federal') return true;
      if (!state) return level === 'state' || level === 'city';
      if (st !== state) return false;
      if (level === 'state') return true;
      if (!place) return true;
      return isCounty ? level === 'county' && same(co?.replace(/\s+county$/i, ''), county) : same(city, place);
    })
    .sort((a, b) => RANK[a.scope.level] - RANK[b.scope.level]);
}

const LINE = /\b3-?1-?1\b|non-emergency/i;
export type Line = { id: string; label: string; phone?: string; url?: string; where: string; kind: string };

// 311 and non-emergency entries already verified in the GovServ registry.
export function registryLines(state?: string, place?: string): Line[] {
  return servicesFor(state, place)
    .filter((s) => (s.scope.level === 'city' || s.scope.level === 'county') && LINE.test(`${s.name} ${s.agency}`))
    .map((s) => ({
      id: s.id,
      label: s.name,
      phone: s.contacts.find((c) => c.kind === 'phone')?.value,
      url: s.applyLinks[0]?.url,
      where: [s.scope.city || s.scope.county, s.scope.state].filter(Boolean).join(', '),
      kind: '311',
    }));
}

export const serviceCategories = () => {
  const n = new Map<string, number>();
  for (const s of loadServices()) n.set(s.category, (n.get(s.category) || 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([c]) => c);
};
export const serviceCount = () => loadServices().length;

// The database search is a substring match ("Chicago" also finds West Chicago),
// so a town page keeps only rows whose government is exactly that town.
const gov = (v: unknown) =>
  String(v || '').toLowerCase().replace(/^(city|town|village) of /, '').replace(/\s+(city|town|village|borough|municipality|cdp)$/, '').trim();

export async function inPlace(dataset: Dataset, state: string, place: string, field: string, page: number): Promise<Paged> {
  const want = gov(place);
  const rows: Row[] = [];
  for (let p = 1; p <= 4; p++) {
    const res = await searchData(dataset, { state, q: place, page: p });
    if (!res?.rows) break;
    rows.push(...res.rows.filter((r) => gov(r[field]) === want));
    if (p * 25 >= res.total) break;
  }
  return pageSlice(rows, page);
}
