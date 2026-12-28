import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About Nahj al-Balaghah',
  description: 'What Nahj al-Balaghah is, who compiled it, and the themes of its sermons, letters, and sayings.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
