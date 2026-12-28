// Placeholders for the index listings and an index entry's page while their entries load from the
// CMS: the loaded page's own results bar, table, phone cards and result cards, with blocks of stone
// (skeleton.tsx) where the words will be, so the entries don't jump into place when they arrive.
import type { ReactNode } from 'react';
import { Skeleton, SkeletonRegion, SkeletonText } from '@/app/components/skeleton';

/** One of a few widths, varied from row to row as the words themselves are */
const pick = (widths: string[], index: number) => widths[index % widths.length];

const WORDS = ['58%', '76%', '42%', '66%', '50%', '84%', '62%', '46%'];
const CARD_WORDS = ['46%', '64%', '36%', '56%', '42%', '70%'];
const SOURCES = ['6rem', '7.5rem', '5rem', '6.75rem'];
const TITLES = ['52%', '36%', '60%'];
const LAST_LINES = ['62%', '38%', '74%', '50%'];

/** The square arrow at the end of a row or a card */
function ArrowSkeleton() {
  return <Skeleton width="2rem" height="2rem" style={{ flexShrink: 0 }} />;
}

/** The section badge before a word */
function BadgeSkeleton() {
  return <Skeleton width="2.5rem" height="2.5rem" style={{ flexShrink: 0 }} />;
}

/** A row of a word index: the section badge (where it has one), the word (in both languages, for the
 *  names), and the arrow */
function WordRowSkeleton({ index, badge, twoLanguages }: { index: number; badge: boolean; twoLanguages: boolean }) {
  return (
    <>
      {badge && (
        <td className="index-content__td">
          <BadgeSkeleton />
        </td>
      )}
      <td className="index-content__td">
        <Skeleton inline width={pick(WORDS, index)} />
      </td>
      {twoLanguages && (
        <td className="index-content__td index-content__td--end">
          <Skeleton inline width={pick(WORDS, index + 1)} />
        </td>
      )}
      <td className="index-content__td">
        <div className="index-content__arrow-cell">
          <ArrowSkeleton />
        </div>
      </td>
    </>
  );
}

/** A word index's phone card: the badge (on the terms), the word, and the arrow */
function WordCardSkeleton({ index, badge }: { index: number; badge: boolean }) {
  return (
    <>
      {badge && <BadgeSkeleton />}
      <div className="index-content__mobile-card-content">
        <div className="index-content__mobile-card-word">
          <Skeleton inline width={pick(CARD_WORDS, index)} />
        </div>
      </div>
      <ArrowSkeleton />
    </>
  );
}

/** A row of the Qur'an & Hadith table: the source, the English (unless the Arabic is shown alone),
 *  the Arabic, and the numbers of the texts that cite it */
export function QuranHadithRowSkeleton({ index, arabic }: { index: number; arabic: boolean }) {
  const cell = arabic ? 'index-content__td index-content__td--right' : 'index-content__td';
  return (
    <>
      <td className={cell}>
        <Skeleton inline width={pick(WORDS, index)} />
      </td>
      {!arabic && (
        <td className="index-content__td">
          <SkeletonText lines={2} lastLine={pick(LAST_LINES, index)} />
        </td>
      )}
      <td className="index-content__td index-content__td--right">
        <div dir="rtl">
          <SkeletonText lines={2} lastLine={pick(LAST_LINES, index + 1)} />
        </div>
      </td>
      <td className={cell}>
        <div className="index-content__text-numbers">
          <Skeleton width="2.75rem" height="1.65rem" />
          <Skeleton width="3.25rem" height="1.65rem" />
        </div>
      </td>
    </>
  );
}

/** A Qur'an & Hadith phone card: the source, the passage, and the Arabic under an English one */
export function QuranHadithCardSkeleton({ index, arabic }: { index: number; arabic: boolean }) {
  return (
    <>
      <div className="index-content__mobile-card-content">
        <div className="index-content__mobile-card-title-row">
          <span className="index-content__mobile-card-surah">
            <Skeleton inline width={pick(SOURCES, index)} />
          </span>
        </div>
        <SkeletonText lines={2} lastLine={pick(LAST_LINES, index)} />
        {!arabic && (
          <div dir="rtl">
            <SkeletonText lines={2} lastLine={pick(LAST_LINES, index + 1)} />
          </div>
        )}
      </div>
      <ArrowSkeleton />
    </>
  );
}

interface IndexListingSkeletonProps {
  /** What is loading, read once to screen readers: "Loading the glossary" */
  label: string;
  /** The loaded table's <col>s and header cells, which don't wait on the CMS */
  cols: ReactNode;
  head: ReactNode;
  /** The Arabic listings run right to left */
  dir?: 'ltr' | 'rtl';
  /** A section badge before each word in the table, and on the phone cards too */
  badge?: boolean;
  cardBadge?: boolean;
  /** A second column with the word in the other language */
  twoLanguages?: boolean;
  /** One row's cells and one phone card's inside, for a listing that isn't a list of words */
  row?: (index: number) => ReactNode;
  card?: (index: number) => ReactNode;
  /** Cards that keep their arrow at the top, beside several lines */
  cardAlign?: 'center' | 'top';
  rows?: number;
  cards?: number;
}

/** An index listing loading: the results bar, then the table, or the cards on a phone */
export function IndexListingSkeleton({
  label,
  cols,
  head,
  dir = 'ltr',
  badge = false,
  cardBadge = false,
  twoLanguages = false,
  row = (index: number) => <WordRowSkeleton index={index} badge={badge} twoLanguages={twoLanguages} />,
  card = (index: number) => <WordCardSkeleton index={index} badge={cardBadge} />,
  cardAlign = 'center',
  rows = 8,
  cards = 6,
}: IndexListingSkeletonProps) {
  return (
    <SkeletonRegion label={label}>
      {/* The count, and the page numbers beside it */}
      <div className="index-content__results-bar">
        <div className="index-content__results-count">
          <Skeleton inline width="11rem" />
        </div>
        <div className="pagination">
          <div className="pagination__nav">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} width="2.5rem" height="2.5rem" />
            ))}
          </div>
        </div>
      </div>

      {/* The header's labels show as they are, but only the region's label is read out */}
      <div className="index-content__desktop-only" aria-hidden="true">
        <div className="index-content__table-card">
          <div className="index-content__corner-tl" />
          <div className="index-content__corner-br" />
          <div className="index-content__table-scroll">
            <table className="index-content__table" dir={dir}>
              <colgroup>{cols}</colgroup>
              <thead className="index-content__thead">
                <tr>{head}</tr>
              </thead>
              <tbody className="index-content__tbody">
                {Array.from({ length: rows }, (_, i) => (
                  <tr key={i}>{row(i)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="index-content__mobile-only">
        {Array.from({ length: cards }, (_, i) => (
          <div key={i} className="index-content__mobile-card" dir={dir}>
            <div className={cardAlign === 'top' ? 'index-content__mobile-card-inner--top' : 'index-content__mobile-card-inner'}>
              {card(i)}
            </div>
          </div>
        ))}
      </div>
    </SkeletonRegion>
  );
}

/** An index entry's references loading: the count, then a few result cards (their tags and arrow,
 *  the title, the passage that mentions the entry, and the link to it) */
export function IndexEntrySkeleton({ label, cards = 3 }: { label: string; cards?: number }) {
  return (
    <SkeletonRegion label={label} className="index-detail__results">
      <div className="index-detail__count">
        <Skeleton inline width="8rem" />
      </div>
      {Array.from({ length: cards }, (_, i) => (
        <div key={i} className="index-detail__card--static">
          <div className="index-detail__card-header">
            <div className="index-detail__card-tags">
              <Skeleton width="4.5rem" height="1.75rem" />
              <Skeleton width="2.25rem" height="0.875rem" />
            </div>
            <ArrowSkeleton />
          </div>
          <div className="index-detail__card-title">
            <Skeleton inline width={pick(TITLES, i)} height="1.3em" />
          </div>
          <div className="index-detail__card-body">
            <SkeletonText lines={3} lastLine={pick(LAST_LINES, i)} />
          </div>
          <div className="index-detail__card-footer">
            <span className="index-detail__card-link">
              <Skeleton inline width="7.5rem" />
            </span>
          </div>
        </div>
      ))}
    </SkeletonRegion>
  );
}
