import type { Metadata } from 'next';

export const metadata: Metadata = {
  // Each index goes by its own name, in the form the other pages have
  title: { default: 'Indexes', template: '%s | Nahj al-Balaghah' },
  description: 'Indexes to Nahj al-Balaghah: names and places, terms, the Qurʾan and hadith, religious and ethical concepts, and a glossary.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
