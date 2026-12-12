'use client';
import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Flourish from '@/app/components/flourish';
import { ArrowRight, Shuffle } from 'lucide-react';
import { postsApi, type Post } from '@/api/posts';
import { postHasEdition } from '@/app/utils/preferences';
import { isSeparatelyNumbered } from '@/api/manuscripts';
import { DEFAULT_EDITION, editionInfo } from '@/app/utils/editions';
import { StarGlyph, StarLattice } from '@/app/components/ornaments';
import { Skeleton, SkeletonRegion } from '@/app/components/skeleton';
import { useHomeEdition } from './home-edition';

interface Saying {
  id: number;
  /** Its number as readers see it, e.g. "5" */
  number: string;
  /** The number the CMS keeps, e.g. "3.5" */
  section: string;
  arabic: string;
  english: string;
  /** The edition the text was taken from (the chosen one, unless it has no sayings yet) */
  edition: string;
}

/** Days since 1970 in the reader's own time zone, so the saying changes at their midnight */
const localDay = () => {
  const now = new Date();
  return Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / 86_400_000);
};

// The texts mark quotations with <…>; these are not HTML. Only real (lower-case) markup such as
// <center> or <span class="…"> is dropped, so a quotation like "<I beg God’s forgiveness!>" survives.
const HTML_TAG = /<\/?(?:center|span|p|div|br|b|i|em|strong|u)(?:\s+[a-z-]+=(?:\"[^\"]*\"|'[^']*'))*\s*\/?>/g;
const cleanArabic = (text: string) =>
  text.replace(HTML_TAG, ' ').replace(/&nbsp;/g, ' ').replace(/</g, '«').replace(/>/g, '»').replace(/[ \t]+/g, ' ').trim();
const cleanEnglish = (text: string) =>
  text.replace(HTML_TAG, ' ').replace(/&nbsp;/g, ' ').replace(/\[\d+\]/g, '').replace(/</g, '“').replace(/>/g, '”').replace(/[ \t]+/g, ' ').trim();

function toSaying(post: Post, edition: string): Saying | null {
  const arabic = cleanArabic(post.title || '');
  if (!arabic) return null;
  const english = cleanEnglish(post.translations?.find(t => t.type === 'en')?.text || '');
  const section = post.sermonNumber || '';
  return { id: post.id, number: section.split('.')[1] || '', section, arabic, english, edition };
}

// Sayings are asked for as posts, not through their post-bases: a post-base can hold several texts
// (one holds six orations and two sayings), so paging through bases could land on an oration, and
// would never reach the second saying in a base.
const isSayingOf = (post: Post, edition: string) => post.type === 'Saying' && postHasEdition(post, edition);

/** The index-th saying of an edition (1-based) */
async function sayingAt(edition: string, index: number) {
  const res = await postsApi.getPostsOfType('Saying', { editionTitle: edition, page: index, pageSize: 1 });
  const post = res.data.find(p => isSayingOf(p, edition));
  return post ? toSaying(post, edition) : null;
}

/** The saying with this number (e.g. "3.5") in an edition that shares the default numbering */
async function sayingNumbered(edition: string, section: string) {
  if (!section) return null;
  const res = await postsApi.getPostsOfType('Saying', { editionTitle: edition, sermonNumber: section, pageSize: 1 });
  const post = res.data.find(p => isSayingOf(p, edition) && p.sermonNumber === section);
  return post ? toSaying(post, edition) : null;
}

/** How many sayings an edition has (the same request as its first saying, so it is made once) */
async function sayingsTotal(edition: string) {
  const res = await postsApi.getPostsOfType('Saying', { editionTitle: edition, page: 1, pageSize: 1 });
  return res.meta?.pagination?.total ?? 0;
}

/**
 * The saying for a given day and draw. It is picked in the default edition's numbering, which
 * Qutbuddin (Minimal) shares, so both show the same saying and the difference in vowelling is plain.
 * ʿAṭṭār numbers its texts on its own, so it gets its own pick. An edition without sayings (Milani,
 * for now) shows the default edition's.
 */
async function pickSaying(edition: string, day: number, draw: number): Promise<Saying | null> {
  const spread = day * 37 + draw * 101;
  const at = (total: number) => ((spread % total) + total) % total + 1;

  const total = await sayingsTotal(edition);
  if (total && isSeparatelyNumbered(edition)) return sayingAt(edition, at(total));

  const defaultTotal = edition === DEFAULT_EDITION ? total : await sayingsTotal(DEFAULT_EDITION);
  if (!defaultTotal) return total ? sayingAt(edition, at(total)) : null;
  const daily = await sayingAt(DEFAULT_EDITION, at(defaultTotal));
  if (!daily || edition === DEFAULT_EDITION || !total) return daily;
  // The same saying in the chosen edition, or its own pick if it lacks that number. A failed request
  // shows as an error with "Try again", rather than as a different saying.
  return (await sayingNumbered(edition, daily.section)) ?? sayingAt(edition, at(total));
}

/** One of the sayings each day, in the reader's chosen edition, with a button for another */
export default function SayingOfTheDay() {
  const { edition } = useHomeEdition();
  const [day, setDay] = useState<number | null>(null);
  // "Another saying" moves this on; 0 is the day's own saying
  const [draw, setDraw] = useState(0);
  // The saying on screen, and the edition it was asked for
  const [shown, setShown] = useState<{ saying: Saying; requested: string } | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [retry, setRetry] = useState(0);
  // The edition whose saying didn't load. It stays (with its "Try again") while that is tried again,
  // so the button keeps focus, and goes once a saying loads or the reader asks for a different one.
  const [failedFor, setFailedFor] = useState<string | null>(null);
  // Set when "Try again" had focus: when the saying loads and the button goes, focus moves to
  // "Another saying" rather than being lost. The page is scrolled to it only when the button was
  // pressed with the keyboard, and only as far as it takes: a click or tap also focuses it in some
  // browsers, and on a phone a longer scroll would carry a long saying out of view.
  const refocus = useRef<{ keyboard: boolean } | null>(null);
  const anotherRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setDay(localDay());
  }, []);

  useEffect(() => {
    setFailedFor(null);
  }, [edition, draw]);

  useEffect(() => {
    if (day === null) return;
    let cancelled = false;
    setStatus('loading');
    pickSaying(edition, day, draw)
      .then(next => {
        if (cancelled) return;
        if (!next) throw new Error('No saying found');
        setShown({ saying: next, requested: edition });
        setStatus('ready');
        setFailedFor(null);
      })
      .catch(err => {
        console.error('Error loading the saying for today:', err);
        if (cancelled) return;
        refocus.current = null;
        setStatus('error');
        setFailedFor(edition);
      });
    return () => { cancelled = true; };
  }, [day, edition, draw, retry]);

  // Only if focus went with "Try again", so it isn't taken from wherever the reader has moved it
  // since (the edition chooser, say)
  useEffect(() => {
    const options = refocus.current;
    if (status !== 'ready' || failedFor !== null || !options) return;
    refocus.current = null;
    const another = anotherRef.current;
    if (!another || (document.activeElement && document.activeElement !== document.body)) return;
    // Focus alone would scroll the button to the middle of the screen, taking the start of the saying
    // just asked for off it. A keyboard user is shown where focus went, with the least scrolling; for
    // a pointer, nothing moves.
    another.focus({ preventScroll: true });
    if (options.keyboard) another.scrollIntoView({ block: 'nearest' });
  }, [status, failedFor]);

  const tryAgain = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (status === 'loading') return;
    // Enter or Space makes a click whose detail (the number of mouse presses) is 0
    refocus.current = document.activeElement === event.currentTarget ? { keyboard: event.detail === 0 } : null;
    setRetry(n => n + 1);
  };

  const saying = shown?.saying ?? null;
  const shownEdition = saying ? editionInfo(saying.edition) : editionInfo(edition);
  // Only once the saying asked for this edition has arrived (not while the last one is on screen)
  const borrowed = status === 'ready' && shown?.requested === edition && saying!.edition !== edition;
  // A saying is on screen, but the next one (the newly chosen edition's, or another draw) didn't load
  let failedNote: string | null = null;
  if (failedFor !== null && shown) {
    failedNote = shown.requested === failedFor
      ? 'Couldn’t load another saying.'
      : `Couldn’t load the ${editionInfo(failedFor).name} saying.`;
  }
  // "Try again" keeps keyboard focus while it loads, as "Another saying" does
  const tryAgainButton = (
    <button type="button" className="saying-day__button" onClick={tryAgain} aria-disabled={status === 'loading'}>
      Try again
    </button>
  );

  return (
    <section className="saying-day flourish-host" aria-labelledby="saying-day-title">
      <StarLattice className="saying-day__lattice" tile={72} />
      {/* The illuminated opening after the colophon of the Qurʾān Ibn al-Bawwāb copied, over the lattice */}
      <Flourish left="f285r" right="f284v" className="flourish--on-dark" />

      <div className="saying-day__inner">
        <div className="saying-day__heading">
          <span className="saying-day__rule" />
          <StarGlyph className="saying-day__star" />
          <h2 id="saying-day-title" className="saying-day__title">
            <span className="saying-day__title-ar" lang="ar" dir="rtl">حكمة اليوم</span>
            <span className="saying-day__title-en">A saying for today</span>
          </h2>
          <StarGlyph className="saying-day__star" />
          <span className="saying-day__rule" />
        </div>

        <div className="saying-day__body" aria-live="polite" aria-busy={status === 'loading'}>
          {failedFor !== null && !saying ? (
            <div className="saying-day__message">
              <p>{status === 'loading' ? 'Trying again…' : 'The saying couldn’t be loaded.'}</p>
              {tryAgainButton}
            </div>
          ) : !saying ? (
            // Two lines of the Arabic and two of the English, in their own sizes (as plain blocks
            // rather than clamped boxes), and the caption under them
            <SkeletonRegion label="Loading the saying for today" style={{ width: '100%' }}>
              <div className="saying-day__arabic" style={{ display: 'block' }} aria-hidden="true">
                <Skeleton inline width="80%" height="0.6em" />
                <br />
                <Skeleton inline width="55%" height="0.6em" />
              </div>
              <div className="saying-day__english" style={{ display: 'block' }} aria-hidden="true">
                <Skeleton inline width="70%" height="0.6em" />
                <br />
                <Skeleton inline width="45%" height="0.6em" />
              </div>
              <div className="saying-day__caption">
                <span><Skeleton inline width="20em" height="0.9em" /></span>
              </div>
            </SkeletonRegion>
          ) : (
            <div>
              <figure key={`${saying.edition}-${saying.id}`} className={`saying-day__figure ${status === 'loading' ? 'saying-day__figure--loading' : ''}`}>
                <blockquote className="saying-day__quote">
                  <p className="saying-day__arabic" lang="ar" dir="rtl">{saying.arabic}</p>
                  {saying.english && <p className="saying-day__english">{saying.english}</p>}
                </blockquote>
                <figcaption className="saying-day__caption">
                  <span>Saying {saying.number}</span>
                  <span aria-hidden="true">·</span>
                  <span>{shownEdition.name} edition{shownEdition.english ? '' : ', Arabic only'}</span>
                  {borrowed && <span className="saying-day__note">({editionInfo(edition).name} has no sayings yet)</span>}
                </figcaption>
              </figure>
              {failedNote && (
                <div className="saying-day__notice">
                  <p>{status === 'loading' ? 'Trying again…' : failedNote}</p>
                  {tryAgainButton}
                </div>
              )}
            </div>
          )}
        </div>

        {saying && (
          <div className="saying-day__actions">
            <Link
              href={`/content/details/sayings/${saying.id}?edition=${encodeURIComponent(saying.edition)}`}
              className="saying-day__link"
            >
              Read it in full <ArrowRight aria-hidden="true" />
            </Link>
            <button
              ref={anotherRef}
              type="button"
              className="saying-day__button"
              // aria-disabled rather than disabled, so the button keeps keyboard focus while it loads
              onClick={() => { if (status !== 'loading') setDraw(n => n + 1); }}
              aria-disabled={status === 'loading'}
            >
              <Shuffle aria-hidden="true" /> Another saying
            </button>
          </div>
        )}
        {/* Where the link and the button will be, while the first saying loads */}
        {!saying && failedFor === null && (
          <div className="saying-day__actions">
            <Skeleton width="10.5rem" height="0.85rem" />
            <Skeleton width="12rem" height="2.35rem" />
          </div>
        )}
      </div>
    </section>
  );
}
