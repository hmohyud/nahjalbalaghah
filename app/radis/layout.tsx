import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Raḍī’s Introduction',
  description: 'The introduction by al-Sharīf al-Raḍī, compiler of Nahj al-Balaghah: why he gathered the words of Imam Ali, and how he arranged them.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
