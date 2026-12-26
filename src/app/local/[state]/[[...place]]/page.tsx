import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import FrontPage, { type Params } from '@/components/front/FrontPage';
import { STATES } from '@/lib/civic/open';
import { fromSlug } from '@/lib/civic/front';

type Props = { params: Promise<{ state: string; place?: string[] }>; searchParams: Promise<Params> };

async function read(params: Props['params']) {
  const p = await params;
  const state = p.state.toUpperCase();
  if (!STATES[state] || (p.place?.length || 0) > 1) notFound();
  return { state, place: p.place?.[0] ? fromSlug(p.place[0]) : undefined };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { state, place } = await read(params);
  const where = place ? `${place}, ${state}` : STATES[state];
  return { title: `What's going on in ${where}`, description: `Public meetings, bills, officials, services and help lines for ${where}.` };
}

export default async function Page({ params, searchParams }: Props) {
  const { state, place } = await read(params);
  return <FrontPage state={state} place={place} params={await searchParams} />;
}
