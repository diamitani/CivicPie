import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: '2026 Elections & Key Dates',
  description: 'Upcoming election dates, voter registration, and candidate filings from official sources.',
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
