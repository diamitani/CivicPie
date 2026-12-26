import { NextRequest, NextResponse } from 'next/server';
import { lookupAddress } from '@/lib/civic/db';
import { geocodeAddress } from '@/lib/civic/geo';
import { STATES } from '@/lib/civic/open';
import { toSlug } from '@/lib/civic/front';

// Location box on the front pages: ZIP, or city/county + state.
export async function GET(req: NextRequest) {
  const to = (path: string) => NextResponse.redirect(new URL(path, req.url));
  const place = (req.nextUrl.searchParams.get('place') || '').trim().slice(0, 60);
  let state = (req.nextUrl.searchParams.get('state') || '').toUpperCase();
  if (!STATES[state]) state = '';

  if (/^\d{5}(-\d{4})?$/.test(place)) {
    const g = await geocodeAddress(place).catch(() => null);
    const st = g?.state_abbr || '';
    if (STATES[st]) {
      // For Chicago, also say which ward the ZIP falls in.
      const ward = g?.city === 'Chicago' ? /ward-(\d+)$/.exec((await lookupAddress(place).catch(() => null))?.district_id || '')?.[1] : '';
      return to(`/local/${st.toLowerCase()}${g?.city ? `/${encodeURIComponent(toSlug(g.city))}` : ''}${ward ? `?ward=${ward}#council` : ''}`);
    }
    return to('/?notfound=1');
  }
  // "Naperville, IL" typed in one box
  const m = /^(.*?),\s*([A-Za-z]{2})$/.exec(place);
  const name = m && STATES[m[2].toUpperCase()] ? m[1] : place;
  if (m && STATES[m[2].toUpperCase()]) state = m[2].toUpperCase();
  if (!state) {
    const full = Object.entries(STATES).find(([, v]) => v.toLowerCase() === place.toLowerCase());
    return to(full ? `/local/${full[0].toLowerCase()}` : place ? '/?notfound=1' : '/');
  }
  return to(`/local/${state.toLowerCase()}${name ? `/${encodeURIComponent(toSlug(name))}` : ''}`);
}
