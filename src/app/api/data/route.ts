import { NextRequest, NextResponse } from 'next/server';
import { getStats, isDataset, searchData } from '@/lib/civic/open';

// GET /api/data            -> counts by dataset and state
// GET /api/data?dataset=bills&state=IL&q=housing&level=state&page=2
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const dataset = p.get('dataset');
  if (dataset && !isDataset(dataset)) return NextResponse.json({ ok: false, error: 'unknown dataset' }, { status: 400 });
  const body = isDataset(dataset)
    ? await searchData(dataset, { state: p.get('state') || '', q: p.get('q') || '', level: p.get('level') || '', page: parseInt(p.get('page') || '1') || 1 })
    : await getStats();
  if (!body) return NextResponse.json({ ok: false, error: 'database unavailable' }, { status: 503 });
  return NextResponse.json({ ok: true, ...body }, { headers: { 'Cache-Control': 'public, s-maxage=3600' } });
}
