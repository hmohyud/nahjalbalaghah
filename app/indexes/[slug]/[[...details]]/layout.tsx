import type { Metadata } from 'next';
import { linkPreview } from '@/app/utils/link-preview';
import { requestOrigin } from '@/app/utils/request-origin';

const INDEXES: Record<string, { title: string; description: string }> = {
  'names-places': {
    title: 'Index of Names & Places',
    description: 'The people, tribes, and places named in Nahj al-Balaghah, and where each is mentioned.',
  },
  terms: {
    title: 'Index of Terms',
    description: 'The key terms of Nahj al-Balaghah in English, and the sermons, letters, and sayings that use them.',
  },
  'quran-hadith': {
    title: 'Index of Qurʾan & Hadith',
    description: 'The verses of the Qurʾan, the hadith, and the poetry quoted in Nahj al-Balaghah, and where.',
  },
  'religious-concepts': {
    title: 'Index of Religious & Ethical Concepts',
    description: 'Justice, piety, and the other religious and ethical concepts of Nahj al-Balaghah, and where they are spoken of.',
  },
  glossary: {
    title: 'Glossary',
    description: 'The terms, names, and places of Nahj al-Balaghah explained.',
  },
};

type Props = { children: React.ReactNode; params: Promise<{ slug: string; details?: string[] }> };

/** An index by its name, or an entry of it by its word (also at its old address, /indexes/details/<index>/<word>) */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, details = [] } = await params;
  const [index, word] = slug === 'details' ? details : [slug, details[0]];
  const info = INDEXES[index];
  const preview = linkPreview(await requestOrigin());
  if (!info || !word) return { ...preview, ...info };
  let entry = word;
  try {
    entry = decodeURIComponent(word);
  } catch {
    // Not an encoded word: shown as it stands
  }
  return {
    ...preview,
    title: `${entry} · ${info.title}`,
    description: index === 'glossary'
      ? `What “${entry}” means in Nahj al-Balaghah, and where it is found.`
      : `Where Nahj al-Balaghah speaks of “${entry}”: the sermons, letters, and sayings, with the passages themselves.`,
  };
}

export default function Layout({ children }: Props) {
  return children;
}
