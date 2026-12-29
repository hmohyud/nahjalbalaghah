import React from 'react';
import { snippet, type SnippetPart } from '@/app/utils/search';
import type { Found } from '@/app/utils/word-filter';

/** The parts of a passage, those that were looked for marked */
export function MarkedParts({ parts, className }: { parts: SnippetPart[]; className?: string }) {
  return (
    <>
      {parts.map((part, i) => part.mark
        ? <mark key={i} className={className}>{part.text}</mark>
        : <React.Fragment key={i}>{part.text}</React.Fragment>)}
    </>
  );
}

/** A whole text, with these places in it marked */
export function MarkedText({ text, ranges, className }: { text: string; ranges: [number, number][]; className?: string }) {
  if (!ranges.length) return <>{text}</>;
  return <MarkedParts parts={snippet({ text }, ranges, ranges[0], text.length)} className={className} />;
}

/** A text of an entry of a list, with what was searched for marked in it. With `around`, only that much of it on either side of the first mark. */
export function Marked({ text, found, around }: { text: string; found: Found<unknown>; around?: number }) {
  const ranges = found.marks(text);
  if (!around || !ranges.length) return <MarkedText text={text} ranges={ranges} className="highlight-word" />;
  return <MarkedParts parts={snippet({ text }, ranges, ranges[0], around)} className="highlight-word" />;
}

const onlyClose = (found: Found<unknown>[]) => found.length > 0 && found.every(({ close }) => close);

/** Said above a list that has nothing as it was typed, only what is spelled close to it */
export function ClosestNote({ query, found }: { query: string; found: Found<unknown>[] }) {
  if (!onlyClose(found)) return null;
  return <p className="closest-note" role="status">Nothing matches “{query.trim()}” exactly. These are spelled close to it.</p>;
}

/**
 * What to say where a new group of entries begins on the page, for each of its rows: those that are only spelled
 * close to what was typed, after those that have it, and any others that `label` tells apart
 */
export function groupLabels<T>(rows: Found<T>[], found: Found<T>[], query: string, label?: (row: Found<T>) => string | null) {
  const besides = !onlyClose(found);
  const labels = rows.map((row) => (row.close && besides ? `Spelled close to “${query.trim()}”` : label?.(row) ?? null));
  return labels.map((text, i) => (text !== labels[i - 1] ? text : null));
}
