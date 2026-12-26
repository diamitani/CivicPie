// District data loading utilities for CivicPie
// All data lives in public/data/ as static JSON files

export type DistrictType = 'ward' | 'city' | 'county' | 'state' | 'federal';

export const DISTRICT_TYPE_LABELS: Record<DistrictType, string> = {
  ward: 'Ward', city: 'City', county: 'County', state: 'State', federal: 'National',
};

export interface DistrictPageData {
  displayName: string;
  districtType: DistrictType;
  description: string;
  city?: string;
  state: string;
  stateAbbr?: string;
  neighborhoods?: string[];
  stats: Array<{ label: string; value: string }>;
  officials: any[];
  events: any[];
  elections: any[];
  agencies: any[];
  grants: any[];
  civicGroups: any[];
}

let _cache: Record<string, any> = {};

async function loadJson(filename: string): Promise<any> {
  if (_cache[filename]) return _cache[filename];
  const res = await fetch(`/data/${filename}`);
  if (!res.ok) return null;
  _cache[filename] = await res.json();
  return _cache[filename];
}

export async function loadDistrictPageData(
  type: DistrictType, id: string
): Promise<DistrictPageData | null> {
  try {
    if (type === 'ward') {
      // 'chicago-28' → 'il-chicago-ward-28'. Every ward page renders its OWN
      // ward's live officials from the API. The deep curated dataset in
      // public/data/ward_data.json exists ONLY for the 48th Ward — using it
      // for other wards was leaking Ward 48 content (alderwoman, events,
      // agencies) onto every /ward/chicago-N page.
      const wm = id.match(/^chicago-(\d+)$/);
      const wardNum = wm ? parseInt(wm[1], 10) : null;
      const districtId = wardNum ? `il-chicago-ward-${wardNum}` : null;
      const is48 = wardNum === 48;

      let live: any = null;
      if (districtId) {
        try {
          const res = await fetch(`/api/districts/${encodeURIComponent(districtId)}`);
          if (res.ok) live = (await res.json())?.data || null;
        } catch {
          live = null;
        }
      }
      if (!live && !is48) return null;

      // Curated deep data exists only for the 48th Ward.
      const wd = is48 ? await loadJson('ward_data.json') : null;
      const meta = wd?.districtMeta;
      // Ordinals computed from the number — never trust the seed's
      // "1th/42th" typos in district_name.
      const ord = (n: number) => {
        const v = n % 100;
        const sfx = v >= 11 && v <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[v % 10] || 'th';
        return `${n}${sfx}`;
      };
      const displayName = wardNum ? `${ord(wardNum)} Ward` : live?.district_name || id;

      // API officials → page card shape ({name,title,level,party,contact}).
      const liveOfficials = (live?.officials || []).map((o: any) => ({
        id: o.id || `${districtId}-${o.name}`,
        name: o.name,
        title: o.office_title || 'Alderperson',
        level: o.level === 'local' ? 'Local' : o.level || 'Local',
        party: o.party || undefined,
        contact: {
          email: o.email || undefined,
          phone: o.phone || undefined,
          website: o.website || o.source_url || undefined,
          office: o.office_address || undefined,
          source: o.source_url || undefined,
        },
      }));
      // Curated extras (events, agencies, civicGroups, quickStats) exist
      // only for the 48th Ward. Other wards get their real officials and
      // honest empty sections — never 48's content.
      return {
        displayName,
        districtType: 'ward',
        description: meta?.description || `The ${displayName} of Chicago, Illinois.`,
        city: 'Chicago',
        state: 'Illinois',
        stateAbbr: 'IL',
        neighborhoods: meta?.neighborhoods || [],
        stats: is48
          ? (wd?.quickStats || []).slice(0, 5).map((s: any) => ({ label: s.label, value: s.value }))
          : [],
        officials: is48 ? wd?.officials || liveOfficials : liveOfficials,
        events: is48 ? wd?.events || [] : [],
        elections: [
          { name: '2026 General Election', election_type: 'General', schedule: 'Nov 3, 2026', next_date: 'Nov 3, 2026', level: 'all' },
        ],
        agencies: is48 ? wd?.agencies || [] : [],
        grants: [
          { program: 'Community Development Block Grant', agency: 'City of Chicago', type: 'Housing', amount_range: 'Up to $50K', deadline_note: 'Rolling' },
          { program: 'Small Business Improvement Fund', agency: 'City of Chicago', type: 'Business', amount_range: 'Up to $150K', deadline_note: 'Quarterly' },
        ],
        civicGroups: is48 ? wd?.civicGroups || [] : [],
      };
    }

    if (type === 'state') {
      const states = await loadJson('states.json');
      const state = states?.find((s: any) =>
        s.id === id || s.abbreviation?.toLowerCase() === id.toLowerCase()
      );
      if (!state) return null;
      return {
        displayName: state.name,
        districtType: 'state',
        description: `${state.name} — population ${(state.population / 1000000).toFixed(1)} million. Capital: ${state.capital}.`,
        state: state.name,
        stateAbbr: state.abbreviation,
        stats: [
          { label: 'Population', value: state.population?.toLocaleString() || 'N/A' },
          { label: 'Capital', value: state.capital || 'N/A' },
          { label: 'Legislature', value: state.legislature?.name || 'N/A' },
        ],
        officials: [
          state.governor ? {
            id: `gov-${state.id}`, name: state.governor.name, title: 'Governor',
            level: 'State', party: state.governor.party,
            contact: { website: state.governor.website },
          } : null,
          ...(state.senators || []).map((s: any, i: number) => ({
            id: `sen-${state.id}-${i}`, name: s.name, title: 'US Senator',
            level: 'Federal', party: s.party,
            contact: { website: s.website },
          })),
        ].filter(Boolean),
        events: [],
        elections: [],
        agencies: [],
        grants: [],
        civicGroups: [],
      };
    }

    if (type === 'city') {
      const cities = await loadJson('cities.json');
      const city = cities?.find((c: any) => c.id === id);
      if (!city) return loadSweptCity(id);
      // Pull live officials for cities that have a seed district (e.g. North Liberty).
      let officials: any[] = [];
      if (city.districtId) {
        try {
          const res = await fetch(`/api/officials?district_id=${encodeURIComponent(city.districtId)}&limit=50`);
          if (res.ok) {
            const body = await res.json();
            officials = (body.data || []).map((o: any) => ({
              id: o.id || `${city.districtId}-${o.name}`,
              name: o.name,
              title: o.office_title || 'Official',
              level: 'Local',
              party: o.party || null,
              contact: { email: o.email || null, website: null },
            }));
          }
        } catch { /* officials stay empty on API failure */ }
      }
      const pop = typeof city.population === 'number' ? city.population : 0;
      const popLabel = pop >= 1000000
        ? `${(pop / 1000000).toFixed(1)} million`
        : pop > 0 ? pop.toLocaleString() : 'N/A';
      return {
        displayName: city.name,
        districtType: 'city',
        description: `${city.name} — population ${popLabel}.${city.governmentType ? ` ${city.governmentType.replace(/-/g, ' ')} government.` : ''}`,
        state: city.stateAbbreviation || '',
        stateAbbr: city.stateAbbreviation,
        stats: [
          { label: 'Population', value: pop > 0 ? pop.toLocaleString() : 'N/A' },
          { label: 'Government', value: city.governmentType?.replace(/-/g, ' ') || 'N/A' },
          { label: 'Elected officials', value: officials.length ? String(officials.length) : 'N/A' },
        ],
        officials,
        events: [],
        elections: [],
        agencies: [],
        grants: [],
        civicGroups: [],
      };
    }

    if (type === 'county') {
      return {
        displayName: 'Cook County',
        districtType: 'county',
        description: 'Cook County, Illinois — population 5.2 million. The second-most populous county in the United States.',
        state: 'Illinois',
        stateAbbr: 'IL',
        stats: [
          { label: 'Population', value: '5,194,675' },
          { label: 'County Seat', value: 'Chicago' },
        ],
        officials: [
          { id: 'preckwinkle', name: 'Toni Preckwinkle', title: 'Cook County Board President', level: 'County', party: 'Democratic', contact: { website: 'https://www.cookcountyil.gov/agency/board-president' } },
        ],
        events: [],
        elections: [],
        agencies: [],
        grants: [],
        civicGroups: [],
      };
    }

    if (type === 'federal') {
      return {
        displayName: 'United States',
        districtType: 'federal',
        description: 'Federal government of the United States of America. Find your Congressional representatives, federal agencies, and national elections.',
        state: 'USA',
        stats: [
          { label: 'Population', value: '334 million' },
          { label: 'Congress', value: '535 members' },
        ],
        officials: [],
        events: [],
        elections: [
          { name: '2026 Midterm Elections', election_type: 'Midterm', schedule: 'Nov 3, 2026', next_date: 'Nov 3, 2026', level: 'federal' },
          { name: '2028 Presidential Election', election_type: 'Presidential', schedule: 'Nov 7, 2028', next_date: 'Nov 7, 2028', level: 'federal' },
        ],
        agencies: [],
        grants: [],
        civicGroups: [],
      };
    }

    return null;
  } catch (e) {
    console.error('loadDistrictPageData error:', e);
    return null;
  }
}

// Old API preserved for backward compatibility
export async function getDistrict(type: string, id: string) {
  return loadDistrictPageData(type as DistrictType, id);
}

export async function loadStates() { return loadJson('states.json'); }
export async function loadCities() { return loadJson('cities.json'); }


// Swept cities (the ~1.5k+ municipalities loaded from official council pages) have no
// entry in public/data/cities.json. Their page is built live from /api/districts/[id].
// URL id 'ia-waukee' -> district 'ia-waukee-city' (or the id as-is for collision ids).
async function loadSweptCity(id: string): Promise<DistrictPageData | null> {
  let d: any = null;
  for (const candidate of [`${id}-city`, id]) {
    try {
      const res = await fetch(`/api/districts/${encodeURIComponent(candidate)}`);
      if (res.ok) {
        d = (await res.json())?.data || null;
        if (d && d.district_type === 'city') break;
        d = null;
      }
    } catch { /* try next */ }
  }
  if (!d) return null;

  const refs = d.refs || {};
  const stateAbbr = String(d.state_abbr || '').toUpperCase();
  const officials = (d.officials || []).map((o: any) => ({
    id: o.id || `${d.district_id}-${o.name}`,
    name: o.name,
    title: o.seat ? `${o.office_title} · ${o.seat}` : o.office_title || 'Official',
    level: 'Local',
    party: o.party || null,
    contact: {
      email: o.email || null,
      phone: o.phone || null,
      website: o.website || o.source_url || null,
      office: o.office_address || null,
      source: o.source_url || null, // the official page it came from
    },
  }));
  const pop = typeof refs.population === 'number' ? refs.population : 0;
  const verified = refs.confidence === 'page' ? 'Official city page' : 'Unverified';
  return {
    displayName: d.district_name || d.city,
    districtType: 'city',
    description:
      `${d.district_name || d.city}, ${stateAbbr}` +
      (pop > 0 ? ` — population ${pop.toLocaleString()}.` : '.') +
      ` Council and mayor information is taken from the city's official website.`,
    city: d.city || undefined,
    state: stateAbbr,
    stateAbbr,
    stats: [
      { label: 'Population', value: pop > 0 ? pop.toLocaleString() : 'N/A' },
      { label: 'Elected officials', value: officials.length ? String(officials.length) : 'N/A' },
      { label: 'Data source', value: verified },
    ],
    officials,
    events: [],
    elections: [],
    agencies: [],
    grants: [],
    civicGroups: [],
  };
}
