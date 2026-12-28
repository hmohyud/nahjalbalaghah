import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Timeline',
  description: 'The orations and letters of Nahj al-Balaghah, in the order they stand in the book.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
