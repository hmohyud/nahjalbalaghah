// How the words of the indexes are found in the texts they point to: on an entry's own page, where
// each reference shows the passage, and on the text's page, where the word is marked.
import { findMatches, normalizeQuery } from './search';
import { isArabicText } from './text-formatting';

// An ending index words give in brackets: "column(s)", "child(ren)"
const OPTIONAL_ENDING = /(\p{L})\((\p{L}+)\)/gu;
// A leading article the text may not have: names are indexed as "al-ʿAbbās ibn Mirdās al-Sulamī"
// where the text reads "ʿAbbās ibn Mirdās al-Sulamī", and "the Prophet" may be "his Prophet"
const LEADING_ARTICLE = /^(?:al[-\s']+|the\s+)/i;

// How a plural's singular is made of it: "calamities", "thieves", "branches", "desires". Only words of their own are
// looked for, so what isn't one ("thieve") does no harm.
const PLURALS: [ending: RegExp, singular: string][] = [[/ies$/, 'y'], [/ves$/, 'f'], [/([sxh])es$/, '$1'], [/([^siu])s$/, '$1']];

/**
 * What the text may have where it hasn't the index's own words: one of what the index gives as many, or part of a name it
 * gives in full ("Ṭalḥah" for "Ṭalḥah ibn ʿUbaydallāh", "the Messenger" for "Messenger of God")
 */
function lesserForms(item: string): string[] {
  if (/^\p{L}\p{Ll}{3,}$/u.test(item)) return PLURALS.filter(([ending]) => ending.test(item)).map(([ending, singular]) => item.replace(ending, singular));
  if (!/\p{Lu}/u.test(item)) return [];
  const names = item.replace(/\s+of\s.*$/, '').split(/\s+(?:ibn|bint)\s+|(?<!ʿAbd)\s+(?=al-)/);
  // (Not a part as short as "Age" or "Ibn")
  return names[0] === item ? [] : names.filter((name) => name.length > 3);
}

/** A form of a linked word to look for in the text */
export interface WordForm {
  text: string;
  /**
   * Another name for the word, found only as a word of its own: "the Prophet" is not "the prophets",
   * nor النبي the start of النبيين. Other forms are found as search finds them, at the start of a
   * longer word too ("fear" in "fearing").
   */
  whole?: boolean;
}

// A letter, or a mark that goes with one; not the ʿayn and hamza signs, which search reads as apostrophes
const isLetter = (ch: string | undefined) => !!ch && /[\p{L}\p{M}]/u.test(ch) && !/[\u02BB\u02BC\u02BE\u02BF]/u.test(ch);

/** Where a form of the word is in a text, as [start, end) in the text as written */
export function findForm(text: string, form: WordForm): [number, number][] {
  const found = findMatches(text, form.text);
  if (!form.whole) return found;
  // A word of its own: no letter follows it, nor (but for the article and particles an Arabic word
  // has joined to it) comes before it
  const arabic = isArabicText(form.text);
  return found.filter(([start, end]) => !isLetter(text[end]) && (arabic || !isLetter(text[start - 1])));
}

/**
 * The forms of a linked word to look for in the text, most exact first: those of the word as linked
 * (`phrase`), and after them the words it lists and the other names it gives in brackets (`forms` has
 * them all). Search links with the words as the text has them. Index pages link with the index word as
 * written, which may give an ending in brackets ("column(s)"), list several words ("complain,
 * complaint"), add a note in brackets ("covenant (Ar. ʿahd)", "(The) Book", "كتاب الجمل (للواقديّ)") or
 * put the main word first ("God, mercy of").
 */
export function wordForms(word: string): { phrase: WordForm[]; forms: WordForm[] } {
  // Notes in brackets are left out. A note after a word glosses it or gives another name for it
  // ("Kirman (or Kerman)"), and is tried last; one that opens the word or an item of its list
  // ("(The) Book", "God, (no) attributes of") is only left out.
  const glosses: string[] = [];
  const bare = word
    .replace(/(?:^|\s+)\(([^)]*)\)/g, (_, note: string, offset: number, whole: string) => {
      if (/[^,،]$/.test(whole.slice(0, offset))) {
        glosses.push(...note.replace(/^(?:Ar\.|sing\.|Latin:|or\b|by\b)\s*/i, '').split(/[,،]/).map((gloss) => gloss.trim()));
      }
      return ' ';
    })
    .replace(/\s+/g, ' ')
    .replace(/ (?=[,،])/g, '')
    .trim();
  const [head = '', ...rest] = bare.split(/[,،]/).map((part) => part.trim()).filter(Boolean);
  // "God, mercy of" is the mercy of God; "Camel, the Battle of" the Battle of the Camel
  const under = rest.filter((part) => /\s(?:of|to)$/i.test(part));
  const phrase = [word, bare, ...under.flatMap((part) => [`${part} ${head}`, `${part} the ${head}`])];

  // Then the words of the list on their own. Those under a heading are looked for without it, as
  // "God" is in too many paragraphs to say where "God, mercy of" is. A list headed by a name gives
  // other names for it, and is tried from the first ("Muḥammad, the Prophet, …"); the rest of it, and
  // a list of common words, from the longest, the most particular ("virtuous" before "good", which
  // the text has in other senses too). A word that search finds in another of the list comes after it
  // ("Badr" after "Battle of Badr", "martyr" after "martyrdom"), so that the longer is marked whole.
  const isName = (item: string) =>
    isArabicText(item) || /^[\u02BB\u02BC\u02BE\u02BF]?\p{Lu}/u.test(item.replace(LEADING_ARTICLE, ''));
  const longestFirst = (list: string[]) => [...list].sort((a, b) => b.length - a.length);
  const items = under.length
    ? longestFirst(under.map((part) => part.replace(/\s+(?:of|to)$/i, '')))
    : isName(head) ? [head, ...longestFirst(rest)] : longestFirst([head, ...rest]);
  const foundIn = (item: string, other: string) =>
    normalizeQuery(item) !== normalizeQuery(other) &&
    findMatches(item.replace(OPTIONAL_ENDING, '$1$2'), other.replace(OPTIONAL_ENDING, '$1')).length > 0;
  const ordered: string[] = [];
  for (const item of items) {
    const at = ordered.findIndex((other) => foundIn(item, other));
    ordered.splice(at === -1 ? ordered.length : at, 0, item);
  }
  // Another name for the word, in the list or a gloss, is found only as a word of its own: a name
  // that isn't a form of the first ("the Prophet" for "Muḥammad", but not "Kufan" for "Kufa", whose
  // "Kufans" is a form of it too)
  const stem = (item: string) =>
    normalizeQuery(item.replace(OPTIONAL_ENDING, '$1').replace(LEADING_ARTICLE, '')).replace(/^ال/, '');
  const sameWord = (a: string, b: string) => {
    const [x, y] = [stem(a), stem(b)];
    return !!x && !!y && (x.includes(y) || y.includes(x) || x.slice(0, 3) === y.slice(0, 3));
  };
  const whole = (item: string) => isName(item) && !sameWord(item, head);

  // Each with its ending and without, and "mercy of God" also as "God's mercy"
  const spellings = (form: string) => {
    const possessive = form.match(/^(?:the\s+)?([^,،]+?)\s+of\s+([^,،]+)$/i);
    return (possessive ? [form, `${possessive[2]}’s ${possessive[1]}`] : [form])
      .flatMap((f) => [f.replace(OPTIONAL_ENDING, '$1$2'), f.replace(OPTIONAL_ENDING, '$1')]);
  };
  const spelled = (texts: string[], how: (text: string) => WordForm['whole']) =>
    texts.flatMap((text) => spellings(text).map((form): WordForm => ({ text: form, whole: how(text) })));
  const linked = spelled(phrase, () => undefined);
  const listed = spelled(ordered, whole);
  const glossed = spelled(glosses.filter(Boolean), whole);
  const lesser = ordered.flatMap((item) => lesserForms(item.replace(OPTIONAL_ENDING, '$1$2')))
    .map((form): WordForm => ({ text: form.replace(LEADING_ARTICLE, ''), whole: true }));
  // The forms as written come before those without their article, the glosses after them all, and last the lesser ones
  const withoutArticle = (form: WordForm) => ({ ...form, text: form.text.replace(LEADING_ARTICLE, '') });
  // Forms that search would read the same way are looked for once
  const unique = (forms: WordForm[]) => {
    const seen = new Set<string>();
    return forms.filter(({ text }) => {
      const key = normalizeQuery(text);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };
  return {
    phrase: unique([...linked, ...linked.map(withoutArticle)]),
    forms: unique([
      ...linked, ...listed, ...linked.map(withoutArticle), ...listed.map(withoutArticle),
      ...glossed, ...glossed.map(withoutArticle), ...lesser,
    ]),
  };
}
