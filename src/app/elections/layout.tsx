import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Upcoming Elections & Key Dates',
  description: 'Upcoming election dates by state from official sources, plus how to check your registration.',
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
