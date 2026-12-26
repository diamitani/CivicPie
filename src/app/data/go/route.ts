import { NextRequest, NextResponse } from 'next/server';
import { STATES } from '@/lib/civic/open';

// Plain-form state picker on the homepage: /data/go?state=il -> /data/il
export function GET(req: NextRequest) {
  const s = (req.nextUrl.searchParams.get('state') || '').toLowerCase();
  return NextResponse.redirect(new URL(STATES[s.toUpperCase()] ? `/local/${s}` : '/data', req.url));
}
