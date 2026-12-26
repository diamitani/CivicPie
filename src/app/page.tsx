import FrontPage, { type Params } from '@/components/front/FrontPage';

export default async function Page({ searchParams }: { searchParams: Promise<Params> }) {
  return <FrontPage params={await searchParams} />;
}
