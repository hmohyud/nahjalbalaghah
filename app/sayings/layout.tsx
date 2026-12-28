import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sayings',
  description: 'The profound wisdom and timeless aphorisms of Imam Ali, offering guidance for daily life and spiritual reflection.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
