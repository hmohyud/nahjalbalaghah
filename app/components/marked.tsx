import React from 'react';
import { snippet, type SnippetPart } from '@/app/utils/search';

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
