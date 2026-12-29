// Searching a list of texts: the orations, letters or sayings of an edition
import type { Post } from '@/api/posts';
import { cleanText, textPreview } from './cms-text';
import { normalizeQuery } from './search';
import { filterByWords, type Found } from './word-filter';

interface Passage {
  text: string;
  lang: 'ar' | 'en';
  /** The paragraph it is, as its address has it ("1.12.3"); none for the main text */
  paragraph?: string;
}

const passagesOf = new WeakMap<Post, Passage[]>();

/** The words of a text, a language and a paragraph at a time, as they are read */
function passages(post: Post): Passage[] {
  let found = passagesOf.get(post);
  if (!found) {
    const english = (translations: Post['translations']) => translations?.find(({ type, text }) => type === 'en' && text)?.text;
    found = [
      { text: post.title, lang: 'ar' as const },
      { text: english(post.translations), lang: 'en' as const },
      ...(post.paragraphs || []).flatMap(({ number, arabic, translations }) => [
        { text: arabic, lang: 'ar' as const, paragraph: number || undefined },
        { text: english(translations), lang: 'en' as const, paragraph: number || undefined },
      ]),
    ].map((passage) => ({ ...passage, text: cleanText(passage.text) })).filter(({ text }) => text);
    passagesOf.set(post, found);
  }
  return found;
}

/** What a list shows of a text, and then the text itself */
const searched = (post: Post) => {
  const { heading, english, arabic } = textPreview(post);
  return { names: [heading, english, arabic], texts: passages(post).map(({ text }) => text) };
};

/**
 * The texts that a query finds, in the order they are given in; or, by relevance, those whose heading or opening
 * lines have the words first, and then by how often they come
 */
export function searchTexts(posts: Post[], query: string, byRelevance: boolean): Found<Post>[] {
  const found = filterByWords(posts, query, searched);
  if (!byRelevance) return found;
  const times = new Map(found.map((one) => [one, passages(one.item).reduce((sum, { text }) => sum + one.marks(text).length, 0)]));
  return found.sort((a, b) =>
    Number(a.close) - Number(b.close)
    || Number(a.by === 'text') - Number(b.by === 'text')
    || times.get(b)! - times.get(a)!);
}

/** Where the words are in the text itself: the passage with the most of them, and the first place in it */
export function foundPassage({ item, marks }: Found<Post>): (Passage & { word: string }) | null {
  let best: (Passage & { word: string }) | null = null;
  let most = 0;
  for (const passage of passages(item)) {
    const words = marks(passage.text).map(([from, to]) => passage.text.slice(from, to));
    const different = new Set(words.map(normalizeQuery)).size;
    if (different > most) [best, most] = [{ ...passage, word: words[0] }, different];
  }
  return best;
}
