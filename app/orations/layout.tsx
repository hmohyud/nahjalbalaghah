import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Orations',
  description: 'The eloquent sermons of Imam Ali, covering themes of faith, justice, governance, and the human condition.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
