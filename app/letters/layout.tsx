import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Letters',
  description: 'The insightful letters of Imam Ali, addressing governance, administration, and spiritual guidance with wisdom and authority.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
