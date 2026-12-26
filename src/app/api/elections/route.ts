import { NextRequest, NextResponse } from 'next/server';
import { getElections } from '@/lib/civic/open';

export async function GET(req: NextRequest) {
  const s = req.nextUrl.searchParams.get('state') || '';
  const data = await getElections(/^[A-Za-z]{2}$/.test(s) ? s.toUpperCase() : undefined);
  return NextResponse.json({ data: data || [] });
}
