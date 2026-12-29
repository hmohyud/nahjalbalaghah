// What the search box of a list finds: in the indexes, the lists of texts, the reader's own notes. Letters are read
// as the book's search reads them (see search.ts), so a name typed plainly finds it as it is written: "uthman" finds
// ʿUthmān, "muawiya" Muʿāwiyah, and "عثمان" عُثْمَان. Each entry comes with where the words are in it, to be marked.

import { findFolded, isArabicQuery, normalizeQuery, normalizeWithMap, singulars, toOriginal, wordsApart } from './search';

type Text = string | null | undefined;
type Range = [start: number, end: number];

/** The texts of an entry in which words are looked for */
export interface Searched {
  /** What it is called, in each language it is given in */
  names: Text[];
  /** What is said of it, or the text itself */
  texts?: Text[];
}

export interface Found<T> {
  item: T;
  /** Whether what it is called has the words, or only what is said of it */
  by: 'name' | 'text';
  /** It doesn't have what was typed, only something spelled close to it */
  close: boolean;
  /** Where the words are in one of its texts */
  marks: (text: Text) => Range[];
}

interface Folded {
  text: string;
  norm: string;
  map: number[];
}

/** Where something is in a text */
type Find = (folded: Folded) => Range[];

// The texts as they are searched. They are kept with their entry, so that only the first search has to read them.
const foldedOf = new WeakMap<object, Map<string, Folded>>();

function fold(item: object, text: string): Folded {
  let texts = foldedOf.get(item);
  if (!texts) foldedOf.set(item, (texts = new Map()));
  let folded = texts.get(text);
  if (!folded) texts.set(text, (folded = { text, ...normalizeWithMap(text) }));
  return folded;
}

/** A function of a word that remembers its answers: a book's words come again and again */
function kept<T>(answer: (word: string) => T) {
  const answers = new Map<string, T>();
  return (word: string): T => {
    if (!answers.has(word)) answers.set(word, answer(word));
    return answers.get(word)!;
  };
}

// The article as names are typed with it (al-, el-, ul-), and run into the name's first letter (as-Siddiq, ash-Sharif)
const ARTICLE = /^(?:the|[aeu]l)$/;
const JOINED_ARTICLE = /^(?:a[rstnzd]|a[sdt]h)$/;
const ARABIC_ARTICLE = /^ال(?=..{2})/;

/**
 * The words of a query to look for one by one, without the articles, which an entry may not have ("al-Kufa" for
 * "Kufa, Kufan"). One that ends the query is the name itself, as in ʿAmr ibn al-ʿĀṣ.
 */
function apart(query: string, phrase: string): string[] {
  const words = wordsApart(query);
  const telling = words
    .filter((word, i) => !ARTICLE.test(word) && !(JOINED_ARTICLE.test(word) && i < words.length - 1))
    .map((word) => word.replace(ARABIC_ARTICLE, ''));
  return telling.length ? telling : words.length ? words : [phrase];
}

// ── As it was typed ──

// "brother(s)" is found by "brothers" too. The brackets give way to signs that aren't read, so that every place in
// the text stays the same.
const ENDING = /(?<=\p{L})\((\p{L}+)\)/gu;

/** A word or phrase as it is written, or with the ending that is given in brackets */
const written = (word: string): Find => (folded) => {
  const found = findFolded(folded, word);
  const { text } = folded;
  if (found.length || !text.includes('(')) return found;
  const whole = text.replace(ENDING, '\u200B$1\u200B');
  if (whole === text) return found;
  return findFolded({ text: whole, ...normalizeWithMap(whole) }, word)
    .map(([from, to]) => [from, text[to] === ')' ? to + 1 : to]);
};

/** The words one after another, whether or not each has the article: "ibn abbas" is in Ibn al-ʿAbbās */
function inOrder(words: string[]): Find {
  const phrase = new RegExp(isArabicQuery(words[0]) ? words.join(' (?:ال)?') : `(?<![^ ])${words.join('s? (?:al |the )?')}`, 'g');
  return (folded) => Array.from(folded.norm.matchAll(phrase), ({ 0: found, index }) =>
    toOriginal(folded, [index, index + found.length]));
}

// ── Spelled close to it ──

/** A word of a name as the book has it: "bin" is ibn there, "Abdul Malik" ʿAbd al-Malik, and Makkah Mecca */
const asNamed = (word: string) => word
  .replace(/^(?:bin|ibne|ebn)$/, 'ibn')
  .replace(/^abd[aeou][lrs]$/, 'abd')
  .replace(/^makk?ah?$/, 'mecca')
  .replace(/^mad(?:i|ee)nah?$/, 'medina');

const undoubled = kept((word: string) => word.replace(/(.)\1+/g, '$1'));

/** A name with the letters that are written in more than one way read as one: Qurʾan and Koran both have a k */
const plain = kept((word: string) => undoubled(word
  .replace(/kh/g, 'x')
  .replace(/th/g, 's')
  .replace(/dh/g, 'z')
  .replace(/[cq]/g, 'k')
  .replace(/v/g, 'w'))
  .replace(/(?<=[^aeiou])y$/, 'i')
  .replace(/(?<=[aeiou])h$/, ''));

/**
 * What the many English spellings of a name have in common: its consonants, the kind of vowel that comes first, and
 * whether it ends in one. "Hussein" and "Husayn" are both hUsn, "Omar" and "Umar" both Umr, "Kufah" and "Kufa" kUf-.
 */
const bones = kept((word: string) => {
  let first = true;
  return plain(word).replace(/[aeiou][aeiouy]*/g, (vowels, at: number, whole: string) => {
    const end = at + vowels.length === whole.length ? '-' : '';
    if (!first) return end;
    first = false;
    const kind = /^[ou]/.test(vowels) ? 'U' : /^[ae][iey]/.test(vowels) ? 'Y' : vowels[0] === 'a' ? 'A' : 'I';
    return kind + end;
  });
});

/** How many letters are to be added, left out, changed or swapped with the next to make one word of another */
function lettersApart(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) rows[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
    }
  }
  return rows[a.length][b.length];
}

/** Whether a word of a text, a name or not, is like the one looked for */
type Alike = (other: string, isName: boolean) => boolean;

/** The same but for doubled letters: "hassan" for Ḥasan */
const twin = (word: string): Alike => (other, isName) => other === word || (isName && undoubled(other) === undoubled(word));

/** Another spelling of it, if it is a name; of other words, its singular, or a longer word that is a letter off */
function near(word: string): Alike {
  const named = asNamed(word);
  const [letters, singular] = [plain(named), singulars(word).filter((one) => one.length > 2)];
  const name = kept((other) => letters.length > 1 && bones(other) === bones(named)
    && lettersApart(letters, plain(other)) * 2 < Math.max(letters.length, plain(other).length));
  const common = kept((other) => singular.includes(other)
    || (word.length > 5 && Math.abs(other.length - word.length) < 2 && other[0] === word[0] && lettersApart(word, other) === 1));
  return (other, isName) => other === word || other === named || (isName ? name : common)(other);
}

/** The start of a name, in another spelling, as it is being typed: "huss", "mohamm" */
function begun(word: string): Alike {
  const [letters, skeleton] = [plain(asNamed(word)), bones(asNamed(word)).replace(/-$/, '')];
  const starts = kept((other) => (word.length > 3 && undoubled(word).length > 2 && undoubled(other).startsWith(undoubled(word)))
    || (letters.length > 3 && bones(other).startsWith(skeleton) && lettersApart(letters, plain(other).slice(0, letters.length)) < 2));
  const whole = near(word);
  return (other, isName) => whole(other, isName) || other.startsWith(word) || (isName && starts(other));
}

/** Where words like these come one after another in a text, whether or not each has the article */
const like = (words: Alike[]): Find => (folded) => {
  const { text, norm, map } = folded;
  const found: Range[] = [];
  const dad = /[ḍḌ]/;
  const hasDad = dad.test(text);
  // Where each run of them that is under way began, and how many of them it has
  let runs: [from: number, length: number][] = [];
  for (const { 0: other, index } of norm.matchAll(/[a-z\d]+/g)) {
    if (ARTICLE.test(other)) continue;
    // A name has a capital, or a mark on its first letter. (A possessive's s is read with its word: "Muʿāwiyah’s")
    const isName = text[map[index]] !== other[0];
    const bare = other.length > 3 && other.endsWith('s') ? other.slice(0, -1) : '';
    // A ḍ is a z in Persian and Urdu: "Razi" for Raḍī
    const withZ = hasDad && isName ? Array.from(other, (letter, i) => (dad.test(text[map[index + i]]) ? 'z' : letter)).join('') : other;
    const going: typeof runs = [];
    for (const [from, length] of [...runs, [index, 0] as [number, number]]) {
      const part = [bare, other, withZ].find((read) => read && words[length](read, isName));
      if (!part) continue;
      if (length + 1 < words.length) going.push([from, length + 1]);
      else found.push(toOriginal(folded, [from, index + part.length]));
    }
    runs = going;
  }
  return found;
};

/**
 * The entries of a list that a query finds, in the list's order. They are those called what was typed, or having it
 * in their texts; failing those, the ones with a close spelling of it ("omar": ʿUmar), or with its words here and
 * there. When some have it as typed, any whose name is the same but for a doubled letter come after them, as it may
 * be who was meant ("hassan" finds Ḥassān, and then al-Ḥasan).
 */
export function filterByWords<T extends object>(items: T[], query: string, searched: (item: T) => Searched): Found<T>[] {
  const phrase = normalizeQuery(query);
  if (!phrase) return items.map((item) => ({ item, by: 'name', close: false, marks: () => [] }));

  /** Those whose names have it by the first of these ways that finds any, and those whose texts have it */
  const look = (names: Find[][], texts: Find[] | null, close: boolean): Found<T>[] => {
    const hasAll = (item: T, finds: Find[], given: Text[]) =>
      finds.every((find) => given.some((text) => text && find(fold(item, text)).length > 0));
    const found = (item: T, by: 'name' | 'text', finds: Find[]): Found<T> => ({
      item,
      by,
      close,
      // (The words together, where a text has them so)
      marks: (text) => {
        const folded = text && fold(item, text);
        if (!folded) return [];
        const together = names[0]?.flatMap((find) => find(folded)) ?? [];
        return (together.length ? together : finds.flatMap((find) => find(folded))).sort((a, b) => a[0] - b[0]);
      },
    });
    let way: Find[] = [];
    const named = new Set<T>();
    for (way of names) {
      for (const item of items) if (hasAll(item, way, searched(item).names)) named.add(item);
      if (named.size) break;
    }
    return items.flatMap((item) => {
      if (named.has(item)) return found(item, 'name', way);
      const { names: called, texts: said = [] } = searched(item);
      return texts && hasAll(item, texts, [...called, ...said]) ? found(item, 'text', texts) : [];
    });
  };

  const words = apart(query, phrase);
  const together = words.length > 1 ? inOrder(words) : written(phrase);
  const each = words.map(written);
  const typed = look([[together], each], [together], false);
  if (isArabicQuery(phrase)) return typed.length ? typed : look([], each, false);

  if (typed.length) {
    const twins = look([[like(words.map(twin))]], null, true);
    return [...typed, ...twins.filter(({ item }) => !typed.some((other) => other.item === item))];
  }
  const alike = words.map((word, i) => (i < words.length - 1 ? near(word) : begun(word)));
  const spelled = look([[like(alike)], alike.map((word) => like([word]))], [like(alike)], true);
  return spelled.length || words.length === 1 ? spelled : look([], each, false);
}
