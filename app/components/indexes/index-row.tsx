import { ArrowRight } from 'lucide-react';
import { normalizeForSort } from '@/app/utils/text-formatting';
import { cleanReferences } from '@/app/utils/text-reference';

/** The letter an entry stands under: its section in the CMS where that is a letter, or else the
 *  first letter it is sorted by */
export function entryLetter(word?: string | null, section?: string | null) {
  const given = (section || '').trim();
  return given.length === 1 ? given : normalizeForSort(word || '').charAt(0).toUpperCase() || '–';
}

/** What part of a list is on the page: "Showing 21–40 of 258 entries", or "Showing all 3 entries" */
export function Showing({ page, pageSize, total, of: [one, many] }: { page: number; pageSize: number; total: number; of: [one: string, many: string] }) {
  const [first, last] = [(page - 1) * pageSize + 1, Math.min(page * pageSize, total)];
  const number = (text: string | number) => <span className="index-content__results-count-bold">{text}</span>;
  if (total <= pageSize) return total === 1 ? <>Showing {number(1)} {one}</> : <>Showing all {number(total)} {many}</>;
  return <>Showing {number(`${first}–${last}`)} of {number(total)} {many}</>;
}

/** An Arabic name as it is written in Arabic, whose comma is not the English one */
export const arabicName = (name?: string | null) => (name || '').replace(/\s*,\s*/g, '، ');

/** The end of an entry's row: how many places in the book it points to, and the arrow to its page */
export function RowEnd({ references, arabic = false }: { references?: { value: string }[] | null; arabic?: boolean }) {
  const places = cleanReferences((references || []).map(reference => reference.value)).length;
  return (
    <div className="index-content__arrow-cell">
      {places > 0 && (
        <span className="index-content__reference-count">
          {places}<span className="sr-only"> {places === 1 ? 'reference' : 'references'}</span>
        </span>
      )}
      <div className={`index-content__arrow-btn ${arabic ? 'rotate-180' : ''}`}>
        <ArrowRight className="w-4 h-4" />
      </div>
    </div>
  );
}
