import HomeClient from './HomeClient';
import { getStats } from '@/lib/civic/open';

export const revalidate = 3600;

export default async function Page() {
  const stats = await getStats();
  return <HomeClient totals={stats?.totals ?? null} />;
}
