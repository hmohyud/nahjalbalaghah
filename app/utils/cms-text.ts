// The CMS's texts, as they are to be read outside the text pages: in lists, headings, previews and search.
import type { Post } from '@/api/posts';

// Only real (lower-case) markup. The CMS also writes quotations between < and >, so "<I beg God’s
// forgiveness!>" is not a tag.
const HTML_TAG = /<\/?(?:center|span|p|div|br|b|i|em|strong|u)(?:\s+[a-z-]+=(?:"[^"]*"|'[^']*'))*\s*\/?>/g;

/**
 * Quotations other than the Qurʾan's (which has marks of its own, ﴿ ﴾ in the Arabic and « » in the
 * translation) stand between < and > in the CMS. These are the marks that are meant.
 */
export const quoteMarks = (text: string) => text.replace(/</g, '‹').replace(/>/g, '›');

/**
 * With the spaces the CMS has lost after a comma or a full stop ("governor of Egypt,lengthy
 * instructions"), and the line break after the words that introduce a text ("From an address by ʿAlī:Hark!")
 */
export const respaced = (text: string) => text
  .replace(/:(?=[ʿʾ]?\p{Lu})/gu, ':\n')
  .replace(/[,;:](?=\p{L})|(?<=\p{Ll})\.(?=[ʿʾ]?\p{Lu})/gu, '$& ');

/** Without markup, spaces written as entities, or footnote numbers; its lines are kept */
export const cleanText = (text: string | null | undefined) =>
  respaced(quoteMarks((text || '').replace(HTML_TAG, ' ').replace(/&nbsp;/gi, ' ').replace(/\[\d+\]/g, '')))
    .replace(/[ \t]+/g, ' ')
    .trim();

/** The same on one line */
export const oneLine = (text: string | null | undefined) => cleanText(text).replace(/\s+/g, ' ');

const isArabic = (text: string) => /[؀-ۿ]/.test(text) && !/[A-Za-z]/.test(text);

// "And he said, peace be upon him", with or without its vowels: al-Raḍī opens three sayings in four
// with it, so at the head of a preview it tells none of them from another.
const VOWELS = '[\\u064B-\\u0652\\u0670\\u0640]*';
const GAP = '[\\s\\u200C]*';
const spelled = (word: string) => Array.from(word, letter => letter + VOWELS).join('');
const HE_SAID = new RegExp(
  `^${GAP}(?:${spelled('و')}${GAP})?${spelled('قال')}${GAP}\\(?${GAP}${spelled('عليه')}${GAP}${spelled('السلام')}${GAP}\\)?${GAP}[:،\\n][:،\\s]*`
);

/** A table-of-contents line, which in the CMS may have a bracket that never closes, or stand in brackets as a whole */
export function tocLine(text: string | null | undefined): string {
  const line = oneLine(text);
  const opens = line.split('(').length - 1;
  const closes = line.split(')').length - 1;
  if (opens !== closes) return line.replace(/^\(|\)$/g, '').trim();
  return /^\([^()]*\)$/.test(line) ? line.slice(1, -1).trim() : line;
}

/** The text less the words that repeat the heading it stands under, if it starts with them */
function afterHeading(text: string, heading: string): string {
  const start = heading.replace(/[\s.…:;,]+$/, '');
  if (!start || !text.toLowerCase().startsWith(start.toLowerCase())) return text;
  return text.slice(start.length).replace(/^[\s.…:;,!?]+/, '');
}

/** What a text says after the words that introduce it, and any that repeat the heading it stands under */
export const textAfter = (text: string, heading: string) =>
  afterHeading(text.replace(HE_SAID, '').replace(/^ʿAlī said:\s*/, ''), heading);

export interface TextPreview {
  /** In English; empty in an edition whose headings are Arabic */
  heading: string;
  /** Opening words in translation that the heading doesn't have */
  english: string;
  arabic: string;
}

/**
 * How a list, or the way to the next text, shows a text: its heading and opening words. A saying is
 * little more than its opening words, so what follows its heading (most often its first sentence)
 * is shown as it is in the text; the others have a line for each language in the table of contents.
 */
export function textPreview(post: Post): TextPreview {
  const title = oneLine(post.heading || post.TocEnglish);
  const headingIsArabic = isArabic(title);
  const heading = headingIsArabic || title === 'Untitled' ? '' : title;

  const translation = oneLine(post.translations?.find(t => t.type === 'en' && t.text)?.text);
  const tocEnglish = oneLine(post.TocEnglish);
  const tocArabic = tocLine(post.TocArabic);
  const opening = oneLine((post.title || '').replace(HE_SAID, '')) || oneLine(post.paragraphs?.find(p => p.arabic)?.arabic);
  const saying = post.type === 'Saying';

  return {
    heading,
    english: saying || !tocEnglish || tocEnglish === heading ? textAfter(translation, heading) : tocEnglish,
    arabic: (saying && opening) || tocArabic || (headingIsArabic ? title : '') || opening,
  };
}
