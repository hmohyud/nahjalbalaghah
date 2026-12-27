import type { Metadata } from 'next';
import { API_BASE_URL } from '@/api/api';
import { isSeparatelyNumbered } from '@/api/manuscripts';
import { toText } from '@/api/posts';
import { textPreview } from '@/app/utils/cms-text';
import { editionInfo } from '@/app/utils/editions';
import { linkPreview } from '@/app/utils/link-preview';
import { requestOrigin } from '@/app/utils/request-origin';
import TextPage from './text-page';

const NAMES: Record<string, string> = { orations: 'Oration', letters: 'Letter', sayings: 'Saying' };

/** What the text is called and how it opens. Kept for an hour, and done without if the CMS is slow to answer */
async function getText(id: string) {
  const query = new URLSearchParams({
    'filters[id][$eq]': id,
    'fields[0]': 'sermonNumber',
    'fields[1]': 'type',
    'fields[2]': 'title',
    'populate[post_base][fields][0]': 'heading',
    'populate[post_base][fields][1]': 'TocEnglish',
    'populate[post_base][fields][2]': 'TocArabic',
    'populate[translations][fields][0]': 'type',
    'populate[translations][fields][1]': 'text',
    'populate[editions][fields][0]': 'title',
  });
  try {
    const response = await fetch(`${API_BASE_URL}api/posts?${query}`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(4000),
    });
    const { data } = await response.json();
    return data?.[0] ? toText(data[0]) : null;
  } catch {
    return null;
  }
}

/** As much of a line as fits, to the end of a word */
const cut = (line: string, most: number) =>
  line.length <= most ? line : `${line.slice(0, most).replace(/[\s,;:.]+\S*$/, '')}…`;

/** "Oration 1: Creation of sky, earth, angels, …", for a browser's tab and for links to the text */
export async function generateMetadata({ params }: { params: Promise<{ params: string[] }> }): Promise<Metadata> {
  const { params: [type, id, part] } = await params;
  const name = NAMES[type];
  if (!name) return {};
  const preview = linkPreview(await requestOrigin());
  const text = /^\d+$/.test(id ?? '') ? await getText(id) : null;
  if (!text) return { ...preview, title: name };

  const edition = text.editions?.[0]?.title ?? '';
  const ofEdition = isSeparatelyNumbered(edition) ? ` in ${editionInfo(edition).name}’s edition` : '';
  const numbered = `${name} ${text.sermonNumber?.split('.').pop() ?? ''}`.trim();
  if (part) return { ...preview, title: `${part === 'sources' ? 'Sources' : 'Contents'} of ${numbered}${ofEdition}` };

  const { heading, english, arabic } = textPreview(text);
  const opening = cut(english || arabic, 180);
  return {
    ...preview,
    title: heading ? `${numbered}: ${cut(heading, 110)}` : `${numbered}${ofEdition}`,
    description: `${opening ? `“${opening}” ` : ''}${numbered} of Nahj al-Balaghah${ofEdition}, in Arabic${editionInfo(edition).english ? ' and English' : ''}.`,
  };
}

export default function Page() {
  return <TextPage />;
}
