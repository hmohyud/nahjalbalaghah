// Placeholders for the texts while they load from the CMS: rows of the listings of orations, letters
// and sayings, and the cards of al-Raḍī's introduction and of his conclusion. They are the loaded
// pages' own rows and cards, with blocks of stone (skeleton.tsx) where the words will be, so the
// texts don't jump into place when they arrive.
import { Skeleton, SkeletonRegion, SkeletonText } from '@/app/components/skeleton';
import type { DisplayMode } from '@/app/utils/preferences';

/** One of a few widths, varied from row to row as the words themselves are */
const pick = (widths: string[], index: number) => widths[index % widths.length];

const HEADINGS = ['56%', '72%', '44%', '64%', '50%', '68%'];
const PREVIEW_ENDS = ['74%', '48%', '66%', '58%', '82%'];
const ARABIC_PREVIEWS = ['42%', '34%', '50%', '38%'];
const ARABIC_ENDS = ['46%', '68%', '30%'];
const TRANSLATION_ENDS = ['58%', '76%', '40%'];

/** Rows of a listing of orations, letters or sayings, as ListViewItem (content-widgets.tsx) draws
 *  them: the number in its badge, the heading, the English and Arabic previews (those the display
 *  mode shows), and the Show column. Each is the listing's skeleton card, the loaded card without
 *  its hover. The caller's SkeletonRegion says what is loading */
export function ListItemSkeletons({ rows = 6, displayMode = 'both' }: {
  rows?: number;
  displayMode?: DisplayMode;
}) {
  return (
    <div className="content-listing__list">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="content-listing-skeleton">
          <div className="list-item__flex-row">
            <div className="list-item__number-badge">
              <span className="list-item__number-text">
                <Skeleton inline width="1.2em" height="0.8em" />
              </span>
            </div>
            <div className="list-item__content-link">
              <div className="list-item__heading">
                <Skeleton width={pick(HEADINGS, i)} height="1.2em" />
              </div>
              {displayMode !== 'arabic-only' && <SkeletonText lines={2} lastLine={pick(PREVIEW_ENDS, i)} />}
              {displayMode !== 'english-only' && (
                <div dir="rtl">
                  <Skeleton inline width={pick(ARABIC_PREVIEWS, i)} height="0.9em" />
                </div>
              )}
            </div>
            <div className="list-item__expand-button">
              <Skeleton width="1.75rem" height="0.75rem" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/** The search bar and the first sections of al-Raḍī's introduction or of his conclusion (app/radis,
 *  app/conclusions), as their cards: the number and the title, the buttons to the manuscripts (on
 *  every card of the conclusion, on the introduction's first), the Arabic, and the translation */
export function StaticPageSkeleton({ label, cardActions, cards = 2 }: {
  /** What is loading, read once to screen readers: "Loading the conclusion" */
  label: string;
  /** The cards with the manuscript buttons */
  cardActions: 'first' | 'every';
  cards?: number;
}) {
  return (
    <SkeletonRegion label={label}>
      <div className="static-page__search">
        <div className="static-page__search-form">
          <div className="static-page__search-input">
            <Skeleton height="3.125rem" />
          </div>
          {/* The Search button: the form's width on a phone, its own beside the box */}
          <Skeleton height="3.125rem" style={{ minWidth: '8.5rem' }} />
        </div>
      </div>

      <div className="static-page__content">
        <div className="static-page__content-list">
          {Array.from({ length: cards }, (_, i) => (
            <div key={i} className="static-page__card">
              <div className="static-page__card-inner">
                <div className="static-page__card-header">
                  <div className="static-page__card-title-group">
                    <div className="static-page__card-number">
                      <Skeleton width="1.2em" height="0.8em" />
                    </div>
                    <div className="static-page__card-title">
                      <Skeleton width="7em" height="0.9em" />
                    </div>
                  </div>
                  {(cardActions === 'every' || i === 0) && (
                    <div className="static-page__card-actions">
                      <Skeleton width="14.5rem" height="2.4rem" />
                      <Skeleton width="13rem" height="2.4rem" />
                    </div>
                  )}
                </div>

                <div className="static-page__card-arabic">
                  <div className="static-page__card-arabic-text" dir="rtl">
                    <SkeletonText lines={4} lastLine={pick(ARABIC_ENDS, i)} />
                  </div>
                </div>

                <div className="static-page__card-translation">
                  <div className="static-page__card-translation-text">
                    <SkeletonText lines={5} lastLine={pick(TRANSLATION_ENDS, i)} />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </SkeletonRegion>
  );
}
