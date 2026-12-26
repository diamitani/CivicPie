import { notFound, redirect } from 'next/navigation';
import { STATES } from '@/lib/civic/open';

// State overviews moved to the local front pages.
export default async function StatePage({ params }: { params: Promise<{ state: string }> }) {
  const state = (await params).state.toLowerCase();
  if (!STATES[state.toUpperCase()]) notFound();
  redirect(`/local/${state}`);
}
