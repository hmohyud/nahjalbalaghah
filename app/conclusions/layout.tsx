import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Raḍī’s Conclusion',
  description: 'Al-Sharīf al-Raḍī’s closing words to his compilation of Nahj al-Balaghah.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
