import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: "Table of Contents",
  description: "Browse the complete table of contents for Nahj al-Balaghah with headings in English and Arabic, along with historical manuscript references.",
  openGraph: {
    title: "Table of Contents | Nahj al-Balaghah",
    description: "Browse the complete table of contents for Nahj al-Balaghah with headings in English and Arabic, along with historical manuscript references.",
  },
};

export default function TOCLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
