import React from 'react';
import { Footnote } from '@/api/orations';
import { FootnoteTooltip } from '@/app/components/content-widgets';
import { quoteMarks } from './cms-text';
import { wrapTextReferences } from './text-ref-wrapper';

const applyItalicFormatting = (text: string): React.ReactNode => {
  // e.g. (ashnaqaha), (ashnaqa l-naqata), (Iṣlaḥ al-manṭiq)
  const regex = /\(([^()]*[āīūḥṣṭẓḍʿʾ]+[^()]*)\)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      // Wrap text references before adding italic
      parts.push(wrapTextReferences(text.slice(lastIndex, match.index)));
    }
    parts.push(
      <em key={`italic-${match.index}`}>
        ({match[1]})
      </em>
    );
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(wrapTextReferences(text.slice(lastIndex)));
  }

  return parts.length > 0 ? <>{parts}</> : wrapTextReferences(text);
};

// A quotation from the Qurʾan: ﴿…﴾ in the Arabic, «…» in the translation
const QURAN_QUOTE = /﴿[^﴾]*﴾|«[^»]*»/g;

/**
 * The words from `start` to `end`, as they are read: transliterations in italics, and what is quoted
 * from the Qurʾan in its own colour. The quotations are found in the whole text, since a footnote
 * within one (which divides the text there) would hide where it ends.
 */
const formatWords = (text: string, start: number, end: number, isArabic: boolean): React.ReactNode => {
  const words = (from: number, to: number) => {
    const part = quoteMarks(text.slice(from, to));
    return isArabic ? part : applyItalicFormatting(part);
  };
  const parts: React.ReactNode[] = [];
  let at = start;
  for (const match of text.matchAll(QURAN_QUOTE)) {
    const from = Math.max(match.index, start);
    const to = Math.min(match.index + match[0].length, end);
    if (from >= to) continue;
    if (from > at) parts.push(<React.Fragment key={at}>{words(at, from)}</React.Fragment>);
    parts.push(<span key={`quran-${from}`} className="quran-quote">{words(from, to)}</span>);
    at = to;
  }
  if (at < end) parts.push(<React.Fragment key={at}>{words(at, end)}</React.Fragment>);
  return parts;
};

export const formatTextWithFootnotes = (
  text: string,
  footnotes: Footnote[],
  isArabic: boolean = false,
  currentSection?: string,
  /** Marks get ids the list of footnotes links to; leave them out where a text can be on the page twice */
  { anchors = true }: { anchors?: boolean } = {}
): React.ReactNode => {
  if (!text) return text;
  if (!footnotes || footnotes.length === 0) return formatWords(text, 0, text.length, isArabic);

  const relevantFootnotes = currentSection
    ? footnotes.filter((footnote) => {
      const footnoteSection = footnote.section?.replace(/^"|"$/g, "") || "";
      if (currentSection === "main") {
        return (
          !footnoteSection ||
          footnoteSection === "main" ||
          footnoteSection === "" ||
          !footnoteSection.match(/^\d+(\.\d+)*$/)
        );
      }
      return footnoteSection === currentSection;
    })
    : footnotes;

  if (relevantFootnotes.length === 0) return formatWords(text, 0, text.length, isArabic);

  const result: React.ReactNode[] = [];
  let lastIndex = 0;

  interface WordOccurrence {
    word: string;
    position: number;
    footnote: Footnote;
    occurrenceIndex: number;
  }

  const allOccurrences: WordOccurrence[] = [];
  const wordOccurrenceCount: Record<string, number> = {};

  for (const fn of relevantFootnotes) {
    const wordToMatch = (isArabic ? fn.arabic_word : fn.english_word)?.trim();
    if (!wordToMatch) continue;

    const occurrenceKey = isArabic ? wordToMatch : wordToMatch.toLowerCase();

    // Escape regex chars
    const escapedWord = wordToMatch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    let regex: RegExp;
    if (isArabic) {
      // Arabic → direct exact match
      regex = new RegExp(`(?<!\\S)${escapedWord}(?!\\S)`, "g");
    } else {
      // English and symbols:
      // If word is alphanumeric → use \b boundaries (so "attribute" ≠ "attributes")
      // If word has special chars (like ?, >>, ,) → allow raw matching
      if (/^[a-zA-Z0-9]+$/.test(wordToMatch)) {
        regex = new RegExp(`\\b${escapedWord}\\b`, "gi");
      } else {
        regex = new RegExp(`${escapedWord}`, "gi");
      }
    }

    let match;
    while ((match = regex.exec(text)) !== null) {
      if (!wordOccurrenceCount[occurrenceKey]) {
        wordOccurrenceCount[occurrenceKey] = 0;
      }
      wordOccurrenceCount[occurrenceKey]++;

      allOccurrences.push({
        word: match[0],
        position: match.index,
        footnote: fn,
        occurrenceIndex: wordOccurrenceCount[occurrenceKey],
      });
    }
  }

  allOccurrences.sort((a, b) => a.position - b.position);

  const highlightedOccurrences: WordOccurrence[] = [];

  for (const occurrence of allOccurrences) {
    const fn = occurrence.footnote;
    const indexField = isArabic ? fn.arabic_word_index : fn.english_word_index;

    let shouldHighlight = false;

    if (indexField == null || indexField === "") {
      shouldHighlight = occurrence.occurrenceIndex === 1;
    } else {
      const parsed = parseInt(indexField.toString(), 10);

      if (!isNaN(parsed)) {
        // index = 0 or 3 → treat as 1
        if (parsed === 0 || parsed === 3) {
          shouldHighlight = occurrence.occurrenceIndex === 1;
        } else {
          const targetIndex = parsed + 1;
          shouldHighlight = occurrence.occurrenceIndex === targetIndex;
        }
      } else {
        shouldHighlight = occurrence.occurrenceIndex === 1;
      }
    }

    if (shouldHighlight) {
      highlightedOccurrences.push(occurrence);
    }
  }

  // Remove overlapping matches
  const finalOccurrences: WordOccurrence[] = [];
  for (const occurrence of highlightedOccurrences) {
    const endPosition = occurrence.position + occurrence.word.length;

    const hasOverlap = finalOccurrences.some((existing) => {
      const existingEnd = existing.position + existing.word.length;
      return (
        (occurrence.position >= existing.position &&
          occurrence.position < existingEnd) ||
        (endPosition > existing.position && endPosition <= existingEnd) ||
        (occurrence.position <= existing.position &&
          endPosition >= existingEnd)
      );
    });

    if (!hasOverlap) {
      finalOccurrences.push(occurrence);
    }
  }

  for (let i = 0; i < finalOccurrences.length; i++) {
    const occurrence = finalOccurrences[i];

    if (occurrence.position > lastIndex) {
      result.push(
        <React.Fragment key={`before-${occurrence.position}`}>
          {formatWords(text, lastIndex, occurrence.position, isArabic)}
        </React.Fragment>
      );
    }

    const fn = occurrence.footnote;
    result.push(
      <FootnoteTooltip
        key={`footnote-${occurrence.position}`}
        footnote={fn}
        matchedLanguage={isArabic ? "arabic" : "english"}
      >
        <span
          id={anchors ? `footnote-ref-${fn.id}-${isArabic ? "arabic" : "english"}` : undefined}
          className="scroll-mt-32"
        >
          {formatWords(text, occurrence.position, occurrence.position + occurrence.word.length, isArabic)}
          <sup className="footnote-sup">{fn.number}</sup>
        </span>
      </FootnoteTooltip>
    );

    lastIndex = occurrence.position + occurrence.word.length;
  }

  if (lastIndex < text.length) {
    result.push(
      <React.Fragment key="remaining">
        {formatWords(text, lastIndex, text.length, isArabic)}
      </React.Fragment>
    );
  }

  return result;
};

function escapeRegExp(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const isArabicText = (text: string): boolean => {
  if (!text) return false;
  const arabicRegex = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  return arabicRegex.test(text);
};

export const HighlightArabicText = ({ text }: any) => {
  // (ashnaqahā), (ashnaqa l-nāqata), (Iṣlāḥ al-manṭiq)
  const regex = /\(([^()]*[āīūḥṣṭẓḍʿʾ]+[^()]*)\)/g;
  const parts = [];
  let lastIndex = 0;
  let match;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    parts.push(
      <em key={match.index}>
        ({match[1]})
      </em>
    );
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return <span>{parts}</span>;
}
/**
 * Normalizes a string for alphabetical sorting by stripping leading "halfmoons"
 * (ʿ, ʾ, etc) and other common punctuation.
 */
/**
 * Normalizes a string for search by removing diacritics and special characters.
 */
export const normalizeTextForSearch = (text: string): string => {
  if (!text) return '';

  let normalized = text;
  if (isArabicText(text)) {
    normalized = normalizeArabic(text);
  }

  return normalized
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Remove common diacritics
    .replace(/[ḤḥṢṣṬṭẒẓḌḍʿʾ]/g, (match) => {
      // Map specific characters to their base counterparts
      const mapping: Record<string, string> = {
        'Ḥ': 'H', 'ḥ': 'h',
        'Ṣ': 'S', 'ṣ': 's',
        'Ṭ': 'T', 'ṭ': 't',
        'Ẓ': 'Z', 'ẓ': 'z',
        'Ḍ': 'D', 'ḍ': 'd',
        'ʿ': '', 'ʾ': ''
      };
      return mapping[match] || match;
    })
    .toLowerCase()
    .trim();
};

/**
 * Normalizes a string for search by removing diacritics and special characters.
 */
export const normalizeArabic = (text: string): string => {
  if (!text) return '';
  return text
    .replace(/[\u064B-\u0652]/g, '') // Remove Arabic diacritics (tashkeel)
    .replace(/[أإآٱ]/g, 'ا')        // Normalize Alif variations to plain Alif
    .replace(/ة/g, 'ه')              // Normalize Teh Marbuta to Heh
    .replace(/ى/g, 'ي')              // Normalize Alif Maqsura to Yeh
    .trim();
};

/**
 * Normalizes a string for alphabetical sorting by stripping leading "halfmoons"
 * (ʿ, ʾ, etc) and other common punctuation.
 */
export const normalizeForSort = (text: string): string => {
  if (!text) return '';
  
  // First normalize Arabic if it's Arabic text
  let normalized = text;
  if (isArabicText(text)) {
    normalized = normalizeArabic(text);
  }

  return normalized
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    // Neither an article nor an ʿayn counts: "(The) Book" is under B, and "al-ʿAbbās" under A
    .replace(/^\s*\(the\)/i, '')
    .replace(/^[\s'"‘“’ʿʾ]+/, '')
    .replace(/^al[\s\-']+/i, '')
    .replace(/^[\s'"‘“’ʿʾ]+/, '')
    .trim()
    .toLowerCase();
};
