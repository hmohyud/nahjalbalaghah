import { api } from '@/api';
import { cleanText, tocLine } from './cms-text';
import { indexDocs, normalizeQuery, searchDocs, wordsApart, type IndexedDoc, type SearchDoc, type SearchField, type SearchType } from './search';
import { filterByWords } from './word-filter';

const POST_TYPES: Record<SearchType, string> = { orations: 'Oration', letters: 'Letter', sayings: 'Saying' };
export const SEARCH_TYPES: SearchType[] = ['orations', 'letters', 'sayings'];

const isArabic = (text: string) => /[؀-ۿ]/.test(text) && !/[A-Za-z]/.test(text);
const english = (translations: any[] | undefined) => (translations || []).find(t => t?.type === 'en' && t?.text)?.text || '';

/** Only the fields search needs, and only the edition's own posts, so a whole type comes down in a few hundred KB per 100 texts */
const params = (type: SearchType, edition: string, page: number) => ({
  'filters[posts][type][$eq]': POST_TYPES[type],
  'filters[posts][editions][title][$eqi]': edition,
  'pagination[page]': page,
  'pagination[pageSize]': 100,
  'fields[0]': 'heading',
  'fields[1]': 'TocEnglish',
  'fields[2]': 'TocArabic',
  // A base holds every edition's posts of a text: the others would be sent only to be thrown away
  'populate[posts][filters][editions][title][$eqi]': edition,
  'populate[posts][fields][0]': 'title',
  'populate[posts][fields][1]': 'sermonNumber',
  'populate[posts][fields][2]': 'type',
  'populate[posts][populate][paragraphs][fields][0]': 'number',
  'populate[posts][populate][paragraphs][fields][1]': 'arabic',
  'populate[posts][populate][paragraphs][populate][translations][fields][0]': 'text',
  'populate[posts][populate][paragraphs][populate][translations][fields][1]': 'type',
  'populate[posts][populate][translations][fields][0]': 'text',
  'populate[posts][populate][translations][fields][1]': 'type',
  'populate[posts][populate][editions][fields][0]': 'title',
});

// A table-of-contents line quotes the opening of a text (some are cut short with "..."), so it is
// known by its first 40 letters or so
const quotedIn = (line: string, texts: string[]) => {
  const start = normalizeQuery(line).slice(0, 40).trim();
  return !!start && texts.some(text => text.includes(start));
};

/**
 * One document for each of the edition's posts in a base. A base can hold several posts of one
 * edition (one heading over Orations 73, 78 and 83, say); each is a text of its own, and they share
 * the base's heading, which each shows as its title. The table-of-contents lines quote only one of
 * them, though, so where there are several they go only with the text whose own words they are.
 */
function toDocs(base: any, type: SearchType, edition: string): SearchDoc[] {
  const wanted = edition.toLowerCase();
  // All of the edition's posts in the base, of every type: one base holds orations and sayings
  const ofEdition = (base.posts || []).filter((p: any) =>
    (p.editions || []).some((e: any) => String(e?.title || '').toLowerCase() === wanted)
  );
  const posts = ofEdition.filter((p: any) => !p.type || p.type === POST_TYPES[type]);
  const shared = ofEdition.length > 1;
  const heading = cleanText(base.heading && base.heading !== 'Untitled' ? base.heading : '');
  const tocEnglish = cleanText(base.TocEnglish);
  const tocArabic = tocLine(base.TocArabic);

  return posts.map((post: any) => {
    const fields: SearchField[] = [];
    const add = (text: string, lang: 'ar' | 'en', extra: Partial<SearchField> = {}) => {
      const value = cleanText(text);
      if (value) fields.push({ text: value, lang, ...extra });
    };
    add(post.title, 'ar');
    add(english(post.translations), 'en');
    for (const paragraph of post.paragraphs || []) {
      add(paragraph.arabic, 'ar', { paragraph: paragraph.number || undefined });
      add(english(paragraph.translations), 'en', { paragraph: paragraph.number || undefined });
    }

    // The headings go first
    const own = shared ? fields.map(field => normalizeQuery(field.text)) : [];
    const headings: SearchField[] = [];
    if (heading) headings.push({ text: heading, lang: isArabic(heading) ? 'ar' : 'en', heading: true });
    if (tocEnglish && (!shared || quotedIn(tocEnglish, own))) headings.push({ text: tocEnglish, lang: 'en', heading: true });
    if (tocArabic && (!shared || quotedIn(tocArabic, own))) headings.push({ text: tocArabic, lang: 'ar', heading: true });
    return { id: post.id, type, number: (post.sermonNumber || '').trim(), heading, fields: [...headings, ...fields] };
  });
}

async function fetchType(type: SearchType, edition: string): Promise<SearchDoc[]> {
  const first = await api.get('/api/post-bases', { params: params(type, edition, 1) });
  const pageCount = first.data?.meta?.pagination?.pageCount || 1;
  const rest = await Promise.all(
    Array.from({ length: pageCount - 1 }, (_, i) => api.get('/api/post-bases', { params: params(type, edition, i + 2) }))
  );
  return [first, ...rest]
    .flatMap(res => res.data?.data || [])
    .flatMap((base: any) => toDocs(base, type, edition));
}

// One corpus per edition for the life of the page; the API layer also caches the requests
const corpora = new Map<string, Promise<IndexedDoc[]>>();
// The same corpora once loaded, so a return to the search page (Back from a result) shows its
// results in the first render, at the length the reader left it
const loadedCorpora = new Map<string, IndexedDoc[]>();

/** Every oration, letter and saying of an edition, ready to search */
export function loadSearchCorpus(edition: string): Promise<IndexedDoc[]> {
  const key = edition.toLowerCase();
  let corpus = corpora.get(key);
  if (!corpus) {
    corpus = Promise.all(SEARCH_TYPES.map(type => fetchType(type, edition)))
      .then(groups => {
        const docs = indexDocs(groups.flat());
        loadedCorpora.set(key, docs);
        return docs;
      });
    // A failed load is tried again next time
    corpus.catch(() => corpora.delete(key));
    corpora.set(key, corpus);
  }
  return corpus;
}

/** An edition's corpus, if it has been loaded already during this visit */
export const cachedSearchCorpus = (edition: string): IndexedDoc[] | undefined => loadedCorpora.get(edition.toLowerCase());

// ---------------------------------------------------------------------------
// The indexes of names and places and of terms. Their words are written with vowel marks and
// transliteration signs ('Busr ibn Abī Arṭāt', 'الطّائيّ'), so they are matched here the way the
// texts are, rather than by the CMS's own filter, which needs them typed exactly.
// ---------------------------------------------------------------------------

export type IndexKind = 'names-places' | 'terms';

export interface IndexEntry {
  kind: IndexKind;
  id: number;
  documentId: string;
  english: string;
  arabic: string;
  /**
   * The English and Arabic words normalised as search normalises them, in each form they are found
   * by: "devil(s)" as "devil s", "devils" and "devil"; "Abraham (Ar. Ibrāhīm)" also as "abraham"
   */
  forms: string[];
}

// Index words write an optional ending in brackets ("devil(s)", "child(ren)"), and some add a gloss
// ("Abraham (Ar. Ibrāhīm)", "(The) Book")
const OPTIONAL_ENDING = /(\p{L})\((\p{L}+)\)/gu;
const GLOSS = /\([^()]*\)/g;

/** A word as written, with its optional ending and without it, each also without its glosses */
const wordForms = (word: string) => {
  const written = [word, word.replace(OPTIONAL_ENDING, '$1$2'), word.replace(OPTIONAL_ENDING, '$1')];
  return [...written, ...written.map(form => form.replace(GLOSS, ' '))];
};

const INDEX_LISTS: { kind: IndexKind; path: string }[] = [
  { kind: 'names-places', path: '/api/name-and-places' },
  { kind: 'terms', path: '/api/index-terms' },
];

/** Every entry of an index, words only (about 10 KB per 100 entries; the index page fetches the rest) */
async function fetchIndexList(kind: IndexKind, path: string): Promise<IndexEntry[]> {
  const listParams = (page: number) => ({
    'fields[0]': 'word_english',
    'fields[1]': 'word_arabic',
    'pagination[page]': page,
    'pagination[pageSize]': 100,
  });
  const first = await api.get(path, { params: listParams(1) });
  const pageCount = first.data?.meta?.pagination?.pageCount || 1;
  const rest = await Promise.all(
    Array.from({ length: pageCount - 1 }, (_, i) => api.get(path, { params: listParams(i + 2) }))
  );
  return [first, ...rest]
    .flatMap(res => res.data?.data || [])
    .map((item: any): IndexEntry => {
      const englishWord = String(item.word_english || '').trim();
      const arabicWord = String(item.word_arabic || '').trim();
      const forms = [...wordForms(englishWord), ...wordForms(arabicWord)].map(normalizeQuery).filter(Boolean);
      return {
        kind,
        id: item.id,
        documentId: item.documentId,
        english: englishWord,
        arabic: arabicWord,
        forms: Array.from(new Set(forms)),
      };
    })
    .filter(entry => entry.english || entry.arabic);
}

let indexEntries: Promise<IndexEntry[]> | null = null;
let loadedIndexEntries: IndexEntry[] | null = null;

/** Both indexes (about 1,000 short entries, some 100 KB), loaded once for the visit */
export function loadIndexEntries(): Promise<IndexEntry[]> {
  if (!indexEntries) {
    const loading = Promise.all(INDEX_LISTS.map(({ kind, path }) => fetchIndexList(kind, path)))
      .then(lists => (loadedIndexEntries = lists.flat()));
    // A failed load is tried again next time
    loading.catch(() => { indexEntries = null; });
    indexEntries = loading;
  }
  return indexEntries;
}

/** Both indexes, if they have been loaded already during this visit */
export const cachedIndexEntries = (): IndexEntry[] | null => loadedIndexEntries;

/**
 * Index entries whose English or Arabic word contains the query (or, failing that, all its words),
 * in any of its forms, best first: the word itself, then words that start with the query, then the rest.
 */
export function searchIndexEntries(entries: IndexEntry[], query: string): IndexEntry[] {
  const phrase = normalizeQuery(query);
  if (phrase.length < 2) return [];
  const words = phrase.split(' ').filter(word => word.length > 1);
  const rank = (word: string) => {
    if (!word) return Infinity;
    if (word === phrase) return 0;
    if (word.startsWith(phrase)) return 1;
    if (word.includes(` ${phrase}`)) return 2;
    if (word.includes(phrase)) return 3;
    if (words.length > 1 && words.every(w => word.includes(w))) return 4;
    return Infinity;
  };
  const label = (entry: IndexEntry) => entry.english || entry.arabic;
  return entries
    .map(entry => ({ entry, rank: Math.min(...entry.forms.map(rank)) }))
    .filter(match => match.rank !== Infinity)
    .sort((a, b) =>
      a.rank - b.rank ||
      label(a.entry).length - label(b.entry).length ||
      label(a.entry).localeCompare(label(b.entry))
    )
    .map(match => match.entry);
}

/**
 * A query that finds nothing, as the book spells it: whole ("ali bin abi talib" as "ʿAlī ibn Abī Ṭālib"), or with the
 * closest word there is for each that is nowhere in it ("abu bakar" as "abu Bakr"), whichever finds more
 */
export function respelled(query: string, docs: IndexedDoc[], entries: IndexEntry[]): string | null {
  /** What comes most often of what these words find: themselves, if they are there as they were typed */
  const nearest = (words: string): string | undefined => {
    const found = [
      ...filterByWords(docs, words, ({ fields }) => ({ names: [], texts: fields.map(({ text }) => text) })),
      ...filterByWords(entries, words, ({ english, arabic }) => ({ names: [english, arabic] })),
    ];
    if (found.some(({ close }) => !close)) return words;
    const times = new Map<string, number>();
    for (const { item, marks } of found) {
      for (const text of 'fields' in item ? item.fields.map(field => field.text) : [item.english]) {
        const spellings = marks(text).map(([from, to]) => text.slice(from, to).replace(/[’']s$/, ''));
        // (Several words may be apart in a name: "omar khattab" in ʿUmar ibn al-Khaṭṭāb)
        for (const spelling of words.includes(' ') && spellings.length ? [Array.from(new Set(spellings)).join(' ')] : spellings) {
          times.set(spelling, (times.get(spelling) ?? 0) + 1);
        }
      }
    }
    return Array.from(times).sort((a, b) => b[1] - a[1])[0]?.[0];
  };

  const words = wordsApart(query);
  const apart = words.length > 1 ? words.map(nearest) : [];
  let best: string | null = null;
  let most = 0;
  for (const spelling of [nearest(query), apart.every(Boolean) && apart.join(' ')]) {
    if (!spelling || normalizeQuery(spelling) === normalizeQuery(query)) continue;
    const times = searchDocs(docs, spelling).length + searchIndexEntries(entries, spelling).length;
    if (times > most) [best, most] = [spelling, times];
  }
  return best;
}
