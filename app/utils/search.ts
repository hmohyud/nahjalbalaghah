// Full-text search over the orations, letters and sayings, in English and Arabic.
//
// Arabic is matched without its vowel marks (with the alif, tāʾ marbūṭa and alif maqṣūra forms
// unified, and the Persian forms of yeh, kaf and heh read as the Arabic letters), and English without
// accents, apostrophes (so ʿayn and hamza need not be typed) or other punctuation, so a query typed
// plainly finds fully vowelled text. Normalising keeps a map back to the original characters, so
// matches can be highlighted in the text as it is written.
//
// English is matched where a word starts ("adder" finds "adders", not "ladder"). Where a text has the
// word itself ("war", "wars"), only that counts, and such texts come first; longer words it starts
// ("warned") count where it has none. Arabic is matched anywhere in a word, as و, ب, ال and the like
// are written joined to it.

import { textAfter } from './cms-text';

export type SearchType = 'orations' | 'letters' | 'sayings';

export interface SearchField {
  text: string;
  lang: 'ar' | 'en';
  /** The paragraph it belongs to ("1.12.3"), when it is one */
  paragraph?: string;
  /** Headings count for more than body text */
  heading?: boolean;
}

export interface SearchDoc {
  /** Post id, for /content/details/<type>/<id> */
  id: number;
  type: SearchType;
  /** "1.12" */
  number: string;
  heading: string;
  fields: SearchField[];
}

interface IndexedField extends SearchField {
  norm: string;
  map: number[];
}

export interface IndexedDoc extends Omit<SearchDoc, 'fields'> {
  fields: IndexedField[];
}

export interface SearchHit {
  doc: IndexedDoc;
  score: number;
  /** Whether the query was found whole, as a phrase (rather than as words found apart) */
  phrase: boolean;
  /**
   * Whether its words were found as words of their own ("war", "wars", "God’s"), rather than only at
   * the start of longer ones ("warned")
   */
  whole: boolean;
  /** The field the snippet comes from */
  field: IndexedField;
  /** Matched ranges in the field's original text */
  ranges: [number, number][];
  /** The match to show: the phrase, or the longest of the words */
  focus: [number, number];
  /**
   * Where the result opens the text: the best match outside the headings (which are at the top of
   * the page anyway), when the text itself has one. When only a heading has the words as words of
   * their own, it is where the text has them at the start of longer ones ("fighting" for "fight"),
   * though those don't count towards the score.
   */
  link?: { field: IndexedField; focus: [number, number] };
}

// Vowel marks and other signs over or under Arabic letters, tatweel, and invisible joiners and
// direction marks are left out
const ARABIC_SKIP = /[\u{0610}-\u{061A}\u{064B}-\u{065F}\u{0670}\u{06D6}-\u{06ED}\u{0640}\u{200B}-\u{200F}\u{061C}]/u;
// So are apostrophes, and the ʿayn and hamza signs of transliteration: "Qur'an" finds "Qurʾan"
const APOSTROPHES = /['`\u{2018}\u{2019}\u{00B4}\u{02BB}\u{02BC}\u{02BE}\u{02BF}]/u;
// Any other punctuation or symbol separates words, as a space does
const PUNCTUATION = /[\p{P}\p{S}]/u;
const ALIF = /[أإآٱ]/;
// Digits of the Arabic and the Persian keyboards, whose last four bits are the number they stand for
const ARABIC_DIGIT = /[\u{0660}-\u{0669}\u{06F0}-\u{06F9}]/u;
const LATIN_MARKS = /[\u{0300}-\u{036F}]/gu;
// Letters read as another: tāʾ marbūṭa as hāʾ, alif maqṣūra as yāʾ, and the Persian and Urdu forms
// of yeh, kaf and heh (which the CMS's Arabic sometimes uses) as the Arabic letters
const HEH = '\u{0647}';
const YEH = '\u{064A}';
const SAME_LETTER: Record<string, string> = {
  '\u{0629}': HEH, // tāʾ marbūṭa
  '\u{0649}': YEH, // alif maqṣūra
  '\u{06CC}': YEH, // Persian yeh
  '\u{06D0}': YEH, // yeh with two dots below
  '\u{06A9}': '\u{0643}', // keheh, the Persian kaf
  '\u{06C1}': HEH, // heh goal
  '\u{06D5}': HEH, // ae
  '\u{06BE}': HEH, // heh doachashmee
  '\u{06C0}': HEH, // heh with yeh above
};
// What follows a matched letter and belongs with it in a highlight: its vowel marks, tatweel, joiners
const TRAILING = /[\p{M}\u{0640}\u{200C}\u{200D}]/u;

/** What a character is read as: nothing, a space, or its plain letter */
function readAs(ch: string): string {
  if (ARABIC_SKIP.test(ch) || APOSTROPHES.test(ch)) return '';
  if (/\s/.test(ch) || PUNCTUATION.test(ch)) return ' ';
  if (ALIF.test(ch)) return 'ا';
  if (ARABIC_DIGIT.test(ch)) return String(ch.charCodeAt(0) & 15);
  return SAME_LETTER[ch] ?? ch.normalize('NFD').replace(LATIN_MARKS, '').toLowerCase();
}

// Every character of the book goes through this, and there are only some hundreds of them
const read = new Map<string, string>();

/** Lower-cased, unvowelled, accent-free text, and for each of its characters the original index */
export function normalizeWithMap(text: string): { norm: string; map: number[] } {
  let norm = '';
  const map: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    let out = read.get(ch);
    if (out === undefined) read.set(ch, (out = readAs(ch)));
    if (out === ' ' && (norm.length === 0 || norm.endsWith(' '))) continue;
    for (const c of out) {
      norm += c;
      map.push(i);
    }
  }
  return { norm, map };
}

export const normalizeQuery = (query: string) => normalizeWithMap(query).norm.trim();

export const isArabicQuery = (query: string) => /[؀-ۿ]/.test(query);

export function indexDocs(docs: SearchDoc[]): IndexedDoc[] {
  return docs.map(doc => ({
    ...doc,
    fields: doc.fields
      .filter(field => field.text && field.text.trim())
      .map(field => ({ ...field, ...normalizeWithMap(field.text) })),
  }));
}

interface Occurrences {
  /** Where the needle is a word of its own, or that word with a plural or possessive ending */
  whole: [number, number][];
  /** Where it only starts a longer word */
  part: [number, number][];
}

/** Whether the word starting at a match of `needle` ends where it does, or with an s ("wars", "God’s", "boxes") */
function endsWord(hay: string, end: number, needle: string) {
  const space = hay.indexOf(' ', end);
  const rest = hay.slice(end, space === -1 ? hay.length : space);
  return !rest || rest === 's' || (rest === 'es' && /(?:s|x|z|ch|sh|o)$/.test(needle));
}

/**
 * Whether a match at `at` starts a word. In Arabic the oath's و may also come after the conjunctions
 * ف and و, and nothing else, written with it ("فَوَ اللَّهِ"); another letter after them is part of the
 * word they start (the ل of "فَوَلِّ", "so appoint").
 */
function startsWord(hay: string, at: number, english: boolean) {
  if (at === 0 || hay[at - 1] === ' ') return true;
  return !english && hay[at] === 'و' && /^[فو]+$/.test(hay.slice(hay.lastIndexOf(' ', at - 1) + 1, at));
}

/**
 * Every place `needle` occurs in `hay`, as [start, end) in the normalised text. English is found
 * where a word starts; Arabic anywhere (all of it counted whole), except that a letter typed as a
 * word of its own ("و الله") starts one, or follows only ف or و ("فَوَ اللَّهِ"), rather than ending
 * another ("عدو الله"). A number is found only as a whole: "3" isn't in "37", nor "1" in "102".
 */
function occurrences(hay: string, needle: string): Occurrences {
  const found: Occurrences = { whole: [], part: [] };
  if (!needle) return found;
  const english = !isArabicQuery(needle[0]);
  const atWordStart = english || needle[1] === ' ';
  const digit = /\p{Nd}/u;
  const startsNumber = digit.test(needle[0]);
  const endsNumber = digit.test(needle[needle.length - 1]);
  let at = hay.indexOf(needle);
  while (at !== -1 && found.whole.length + found.part.length < 50) {
    if ((atWordStart && !startsWord(hay, at, english))
      || (startsNumber && at > 0 && digit.test(hay[at - 1]))
      || (endsNumber && at + needle.length < hay.length && digit.test(hay[at + needle.length]))) {
      at = hay.indexOf(needle, at + 1);
      continue;
    }
    const end = at + needle.length;
    (english && !endsWord(hay, end, needle) ? found.part : found.whole).push([at, end]);
    at = hay.indexOf(needle, end);
  }
  return found;
}

/**
 * Where `needle` is found in each of a document's fields: as a word of its own, when it is so
 * anywhere in them (`whole`), or else at the start of longer words
 */
function findInFields(fields: { norm: string }[], needle: string): { whole: boolean; found: [number, number][][] } {
  const all = fields.map(field => occurrences(field.norm, needle));
  const whole = all.some(found => found.whole.length > 0);
  return { whole, found: all.map(found => (whole ? found.whole : found.part)) };
}

/**
 * A range of the normalised text as a range of the original, taking in the last letter's vowel marks,
 * the ʿayn or hamza sign the first word opens with ("ʿAlī"), and the h that closes a name, which is
 * often left out ("muawiya" for "Muʿāwiyah")
 */
export function toOriginal({ text, map }: { text: string; map: number[] }, [start, end]: [number, number]): [number, number] {
  let from = map[start];
  let to = map[end - 1] + 1;
  while (to < text.length && TRAILING.test(text[to])) to++;
  if (text[to] === 'h' && /[aāe]/.test(text[to - 1]) && !/\p{L}/u.test(text[to + 1] ?? '')) to++;
  if (/(?<![\p{L}\p{M}])[\u{02BB}\u{02BC}\u{02BE}\u{02BF}]$/u.test(text.slice(Math.max(0, from - 2), from))) from--;
  return [from, to];
}

/**
 * A word that is one letter and a common ending ("hate", "test", "king", "nation"), or an ending itself
 * ("ship", "less"): at the end of a longer word it is more often that word's own ending ("caliphate",
 * "slightest", "speaking", "condemnation", "friendship", "countless") than a word joined to it
 */
const ENDING_LIKE = /^(?:[a-z](?:ate|est|ing|ion|ation|ure|ity|ive|ish|ist|ism|ess|ent|ant|ance|ence|able|ible|age)|ship|hood|less|ness|ment|ward|wise|like|some)(?:e?s)?$/;

/**
 * Where an English word of four letters or more ends a closed compound ("span" in "lifespan", "fire"
 * in "hellfire"), after a word of four letters or more joined to it. A shorter beginning is more
 * often a prefix that makes another word ("cure" in "secure", "mission" in "submission"), and a word
 * shaped like an ending more often that word's ending (see ENDING_LIKE).
 */
function compoundEnds(hay: string, needle: string): [number, number][] {
  const found: [number, number][] = [];
  if (needle.length < 4 || needle.includes(' ') || isArabicQuery(needle) || ENDING_LIKE.test(needle)) return found;
  for (let at = hay.indexOf(needle, 4); at !== -1 && found.length < 50; at = hay.indexOf(needle, at + 1)) {
    if (at - (hay.lastIndexOf(' ', at - 1) + 1) >= 4 && endsWord(hay, at + needle.length, needle)) {
      found.push([at, at + needle.length]);
    }
  }
  return found;
}

/**
 * Every place the query occurs in `text`, as [start, end) in the text as written. It matches as the
 * search does, so the reading page can mark what a result was found by: where the text has the
 * words as words of their own, only there, or else where they start longer words. Failing both, it
 * finds a word where it ends a closed compound ("span" in "lifespan"), as the indexes can link to a
 * word there; search itself doesn't look for words there.
 */
export function findMatches(text: string, query: string): [number, number][] {
  const needle = normalizeQuery(query);
  if (!needle || !text) return [];
  return findFolded({ text, ...normalizeWithMap(text) }, needle);
}

/** The same, for a text and a query that are normalised already */
export function findFolded(normalized: { text: string; norm: string; map: number[] }, needle: string): [number, number][] {
  const [found] = findInFields([normalized], needle).found;
  return (found.length ? found : compoundEnds(normalized.norm, needle)).map(range => toOriginal(normalized, range));
}

// How a plural's singular is made of it: "calamities", "thieves", "branches", "desires". What isn't a word of its own
// ("thieve") is found nowhere.
const PLURALS: [ending: RegExp, singular: string][] = [[/ies$/, 'y'], [/ves$/, 'f'], [/([sxh])es$/, '$1'], [/([^siu])s$/, '$1']];

export const singulars = (word: string) =>
  PLURALS.filter(([ending]) => ending.test(word)).map(([ending, singular]) => word.replace(ending, singular));

/**
 * The words of a query to look for apart. A one-letter English word ("O believers", "a covenant") is
 * left out, though not a number ("Saying 5"); a one-letter Arabic one is a prefix typed apart
 * ("و الله"), joined to the next word as the text writes them: "والله", and ل with the article as لل
 * ("ل الناس" as "للناس", "ل الله" as "لله"), though not where the alif has a hamza or madda
 * ("ل إله" as "لإله"), nor where ال starts a short word ("ل اله", لإله typed without its hamza).
 */
export function wordsApart(query: string): string[] {
  const { norm, map } = normalizeWithMap(query);
  const words: string[] = [];
  let prefix = '';
  let at = 0;
  for (const word of norm.trim().split(' ')) {
    // (The alif forms are one letter once normalised, so the hamza is looked for as typed, with any
    // marks typed after the alif: a hamza or madda can be typed as a mark of its own)
    const article = word.startsWith('ال') && word.length > 3
      && !/[أإآ]/.test(query.slice(map[at], map[at + 1] ?? query.length).normalize('NFC'));
    at += word.length + 1;
    if (word.length > 1 || /^\p{Nd}$/u.test(word)) {
      words.push(prefix.endsWith('ل') && article ? prefix + word.slice(word[2] === 'ل' ? 2 : 1) : prefix + word);
      prefix = '';
    } else if (isArabicQuery(word)) prefix += word;
  }
  return Array.from(new Set(words));
}

/**
 * Where a text found by its headings alone opens, when they have the words as words of their own
 * and the text has them only at the start of longer ones ("fighting" under "Urging them to fight"):
 * at the first needle the text has (the phrase, or the longest word), where it is most often
 */
function startInText(doc: IndexedDoc, needles: string[]): SearchHit['link'] {
  for (const needle of needles) {
    let link: SearchHit['link'];
    let most = 0;
    for (const field of doc.fields) {
      if (field.heading) continue;
      const { part } = occurrences(field.norm, needle);
      if (part.length > most) {
        most = part.length;
        link = { field, focus: toOriginal(field, part[0]) };
      }
    }
    if (link) return link;
  }
  return undefined;
}

/**
 * Documents containing the whole query (as a phrase), or failing that every word of it.
 * Phrase matches rank first, then those with the words as words of their own (rather than only
 * starting longer ones), then matches in headings, then by how often the words occur.
 */
export function searchDocs(docs: IndexedDoc[], query: string): SearchHit[] {
  const phrase = normalizeQuery(query);
  if (phrase.length < 2) return [];
  const words = wordsApart(query);
  // Looked for apart unless they are the phrase itself: a single word with nothing left out
  const apart = words.length > 1 || (words.length === 1 && words[0] !== phrase);
  // The longest word says most about where the words were found
  const byLength = [...words].sort((a, b) => b.length - a.length);

  type Match = { field: IndexedField; ranges: [number, number][]; focus: [number, number]; score: number };
  const hits: SearchHit[] = [];
  for (const doc of docs) {
    // The best match anywhere, and the best outside the headings
    let best: Match | null = null;
    let body: Match | null = null;
    let total = 0;
    const consider = (field: IndexedField, score: number, match: () => Omit<Match, 'field' | 'score'>) => {
      total += score;
      const better = !best || score > best.score;
      const betterBody = !field.heading && (!body || score > body.score);
      if (!better && !betterBody) return;
      const found: Match = { field, score, ...match() };
      if (better) best = found;
      if (betterBody) body = found;
    };

    // The whole phrase, field by field: where it is made of words of their own, if it is anywhere in
    // the document, or else where it starts longer words
    const inPhrase = findInFields(doc.fields, phrase);
    let whole = inPhrase.whole;
    doc.fields.forEach((field, i) => {
      const found = inPhrase.found[i];
      if (!found.length) return;
      consider(field, 100 + found.length * 5 + (field.heading ? 40 : 0), () => {
        const ranges = found.map(range => toOriginal(field, range));
        return { ranges, focus: ranges[0] };
      });
    });
    const isPhrase = !!best;

    // Otherwise every word, anywhere in the document
    if (!best && apart) {
      const inWords = words.map(word => findInFields(doc.fields, word));
      if (inWords.every(({ found }) => found.some(ranges => ranges.length > 0))) {
        whole = inWords.every(word => word.whole);
        doc.fields.forEach((field, i) => {
          const matched = words.filter((_, w) => inWords[w].found[i].length > 0);
          if (!matched.length) return;
          const ranges = words.flatMap((_, w) => inWords[w].found[i]).map(range => toOriginal(field, range));
          consider(field, matched.length * 10 + ranges.length + (field.heading ? 20 : 0), () => {
            const longest = byLength.find(word => matched.includes(word))!;
            const focus = toOriginal(field, inWords[words.indexOf(longest)].found[i][0]);
            return { ranges: ranges.sort((a, b) => a[0] - b[0]), focus };
          });
        });
      }
    }

    // (TypeScript doesn't follow the assignments made inside `consider`)
    const top = best as Match | null;
    const inText = body as Match | null;
    if (top) {
      hits.push({
        doc,
        score: total,
        phrase: isPhrase,
        whole,
        field: top.field,
        ranges: top.ranges,
        focus: top.focus,
        link: inText ? { field: inText.field, focus: inText.focus } : startInText(doc, isPhrase ? [phrase] : byLength),
      });
    }
  }

  // All of them: the page counts them by type and shows them a page at a time
  return hits.sort((a, b) =>
    Number(b.phrase) - Number(a.phrase) ||
    Number(b.whole) - Number(a.whole) ||
    b.score - a.score ||
    compareNumbers(a.doc.number, b.doc.number)
  );
}

export function compareNumbers(a: string, b: string) {
  const pa = a.split('.').map(n => parseInt(n, 10) || 0);
  const pb = b.split('.').map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  }
  return 0;
}

export interface SnippetPart {
  text: string;
  mark: boolean;
}

/** Every place the query occurs in `text`, whole or, failing that, word by word */
export function matchesIn(text: string, query: string): [number, number][] {
  const phrase = findMatches(text, query);
  if (phrase.length) return phrase;
  return wordsApart(query).flatMap(word => findMatches(text, word)).sort((a, b) => a[0] - b[0]);
}

export interface ResultLines {
  heading: SnippetPart[];
  /** A line of the text, and the field it is from; none when there is nothing to add to the heading */
  line: SnippetPart[];
  field?: Pick<SearchField, 'lang' | 'paragraph'>;
}

/**
 * A result as it is listed. Where the words are in the heading itself, they are marked there, and the
 * line under it is from the text: what it goes on to say, when it opens with the heading, as nearly
 * every saying does, or the same in the other language when it says no more.
 */
export function resultLines(hit: SearchHit, query: string): ResultLines {
  const { heading, fields } = hit.doc;
  if (!hit.field.heading || hit.field.text !== heading) {
    return { heading: [{ text: heading, mark: false }], line: snippet(hit.field, hit.ranges, hit.focus), field: hit.field };
  }
  const marked = snippet(hit.field, hit.ranges, hit.focus, heading.length);
  const body = fields.filter(field => !field.heading);
  const field = hit.link?.field ?? body.find(({ lang }) => lang === hit.field.lang) ?? body[0];
  if (!field) return { heading: marked, line: [] };

  const rest = textAfter(field.text, heading);
  if (rest === field.text) {
    return { heading: marked, line: snippet(field, matchesIn(rest, query), hit.link?.focus), field };
  }
  if (/\p{L}/u.test(rest)) return { heading: marked, line: snippet({ text: rest }, matchesIn(rest, query)), field };
  const other = body.find(({ lang }) => lang !== field.lang);
  return { heading: marked, line: other ? snippet({ text: textAfter(other.text, heading) }, []) : [], field: other };
}

/** A window of the field's text around a match (the first, unless another is given), with the matches marked */
export function snippet(
  field: { text: string },
  ranges: [number, number][],
  focus: [number, number] | undefined = ranges[0],
  radius = 110
): SnippetPart[] {
  const text = field.text;
  if (!ranges.length || !focus) {
    const opening = text.length <= radius * 2 ? text : `${text.slice(0, radius * 2).replace(/\s+\S*$/, '')} …`;
    return [{ text: opening, mark: false }];
  }
  const [firstStart] = focus;
  let start = Math.max(0, firstStart - radius);
  let end = Math.min(text.length, firstStart + radius);
  // Start and end on word boundaries
  if (start > 0) {
    const space = text.indexOf(' ', start);
    if (space !== -1 && space < firstStart) start = space + 1;
  }
  if (end < text.length) {
    const space = text.lastIndexOf(' ', end);
    if (space > firstStart) end = space;
  }

  const parts: SnippetPart[] = [];
  if (start > 0) parts.push({ text: '… ', mark: false });
  let cursor = start;
  for (const [from, to] of ranges) {
    if (to <= cursor || from >= end) continue;
    const a = Math.max(from, cursor);
    const b = Math.min(to, end);
    if (a > cursor) parts.push({ text: text.slice(cursor, a), mark: false });
    parts.push({ text: text.slice(a, b), mark: true });
    cursor = b;
  }
  if (cursor < end) parts.push({ text: text.slice(cursor, end), mark: false });
  if (end < text.length) parts.push({ text: ' …', mark: false });
  return parts;
}
