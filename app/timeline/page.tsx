'use client';

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight, Mail, Minus, Plus, RotateCcw } from 'lucide-react';
import { postsApi, type Post, type TextType } from '@/api/posts';
import { textPreview } from '@/app/utils/cms-text';
import { editionInfo } from '@/app/utils/editions';
import EditionPicker from '@/app/components/edition-picker';
import { Skeleton, SkeletonRegion } from '@/app/components/skeleton';
import { HomeEditionProvider, useHomeEdition } from '@/app/sections/home-edition';
import Goldwork from '@/app/components/goldwork';

type Kind = 'orations' | 'letters';
const KINDS: Kind[] = ['orations', 'letters'];
const TYPES: Record<Kind, TextType> = { orations: 'Oration', letters: 'Letter' };
const ICONS: Record<Kind, typeof BookOpen> = { orations: BookOpen, letters: Mail };

// How wide a number's place on the line can be, in rem. The titles show from TITLED on
const WIDTHS = [2, 3.75, 6.25, 9.5, 13];
const USUAL = 3;
const TITLED = 9.5;

interface Texts {
  edition: string;
  byNumber: Record<Kind, Map<number, Post>>;
}

interface Place {
  kind: Kind;
  number: number;
}

const numberOf = (post: Post) => parseInt((post.sermonNumber || '').split('.').pop() || '', 10);
const placeId = ({ kind, number }: Place) => `timeline-${kind}-${number}`;
const smoothly = (): ScrollBehavior =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

function Timeline() {
  const { edition, setEdition, editions, editionsFailed } = useHomeEdition();
  const [texts, setTexts] = useState<Texts | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [shown, setShown] = useState<Record<Kind, boolean>>({ orations: true, letters: true });
  const [selected, setSelected] = useState<Place | null>(null);
  // The point the Tab key goes to; the arrow keys go on from it
  const [current, setCurrent] = useState<Place | null>(null);
  const [zoom, setZoom] = useState(USUAL);
  const [jumpTo, setJumpTo] = useState('');
  const [missing, setMissing] = useState<number | null>(null);
  const [ends, setEnds] = useState({ start: true, end: false });
  const stripRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  // The number to keep in the middle while the places change width
  const middleRef = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    Promise.all(KINDS.map(kind => postsApi.getTexts(TYPES[kind], edition)))
      .then(([orations, letters]) => {
        if (cancelled) return;
        const byNumber = (posts: Post[]) => new Map(posts.filter(post => numberOf(post) > 0).map(post => [numberOf(post), post]));
        setTexts({ edition, byNumber: { orations: byNumber(orations), letters: byNumber(letters) } });
      })
      .catch(err => {
        console.error('Error loading the timeline:', err);
        if (!cancelled) setFailed(true);
      });
    return () => { cancelled = true; };
  }, [edition, attempt]);

  const loaded = texts?.edition === edition ? texts : null;
  const kinds = KINDS.filter(kind => shown[kind]);
  const last = useMemo(
    () => (loaded ? Math.max(0, ...KINDS.filter(kind => shown[kind]).flatMap(kind => Array.from(loaded.byNumber[kind].keys()))) : 0),
    [loaded, shown]
  );
  const textAt = (place: Place | null) => (place && shown[place.kind] ? loaded?.byNumber[place.kind].get(place.number) : undefined);
  const selectedText = textAt(selected);
  const tabStop = textAt(current) ? current : textAt(selected) ? selected : null;
  const firstKind = kinds.find(kind => loaded?.byNumber[kind].size);
  const isTabStop = (kind: Kind, number: number, isFirst: boolean) =>
    tabStop ? tabStop.kind === kind && tabStop.number === number : kind === firstKind && isFirst;

  // Another edition may number its texts in its own way, so it is read from the start
  useEffect(() => {
    setSelected(null);
    setCurrent(null);
    setMissing(null);
    stripRef.current?.scrollTo({ left: 0 });
  }, [edition]);

  // The arrows at either side rest when there is nothing further that way
  const measure = useCallback(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const start = strip.scrollLeft <= 1;
    const end = strip.scrollLeft >= strip.scrollWidth - strip.clientWidth - 1;
    setEnds(before => (before.start === start && before.end === end ? before : { start, end }));
  }, []);

  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const observer = new ResizeObserver(measure);
    observer.observe(strip);
    return () => observer.disconnect();
  }, [measure]);

  const placeWidth = () => stripRef.current?.querySelector('li')?.getBoundingClientRect().width || 1;

  const centre = (number: number, behavior: ScrollBehavior = 'auto') => {
    const strip = stripRef.current;
    if (!strip) return;
    strip.scrollTo({ left: (number - 0.5) * placeWidth() - strip.clientWidth / 2, behavior });
  };

  const zoomTo = (next: number) => {
    const strip = stripRef.current;
    if (strip) middleRef.current = selected?.number ?? (strip.scrollLeft + strip.clientWidth / 2) / placeWidth() + 0.5;
    setZoom(next);
  };

  useLayoutEffect(() => {
    if (middleRef.current !== null) centre(middleRef.current);
    middleRef.current = null;
    measure();
  }, [zoom, last, measure]);

  const turn = (direction: 1 | -1) => {
    const strip = stripRef.current;
    strip?.scrollBy({ left: direction * strip.clientWidth * 0.8, behavior: smoothly() });
  };

  const choose = (place: Place) => {
    const again = selected?.kind === place.kind && selected.number === place.number;
    setSelected(again ? null : place);
    setCurrent(place);
    setMissing(null);
  };

  // What a choice opens is shown, if it would be off the screen's foot
  useEffect(() => {
    if (selected) previewRef.current?.scrollIntoView({ block: 'nearest', behavior: smoothly() });
  }, [selected]);

  const jump = () => {
    const number = parseInt(jumpTo, 10);
    if (!loaded || !(number > 0)) return;
    const kind = kinds.find(kind => loaded.byNumber[kind].has(number));
    if (!kind) {
      setMissing(number);
      return;
    }
    setSelected({ kind, number });
    setCurrent({ kind, number });
    setMissing(null);
    setJumpTo('');
    centre(number, smoothly());
  };

  // Along a lane with the left and right arrow keys, to the other one with up and down
  const handleKey = (event: React.KeyboardEvent, { kind, number }: Place) => {
    if (!loaded) return;
    const numbers = Array.from(loaded.byNumber[kind].keys()).sort((a, b) => a - b);
    const at = numbers.indexOf(number);
    const other = kind === 'orations' ? 'letters' : 'orations';
    const next: Record<string, Place | undefined> = {
      ArrowLeft: numbers[at - 1] ? { kind, number: numbers[at - 1] } : undefined,
      ArrowRight: numbers[at + 1] ? { kind, number: numbers[at + 1] } : undefined,
      Home: { kind, number: numbers[0] },
      End: { kind, number: numbers[numbers.length - 1] },
      [kind === 'orations' ? 'ArrowDown' : 'ArrowUp']:
        shown[other] && loaded.byNumber[other].has(number) ? { kind: other, number } : undefined,
    };
    if (!(event.key in next)) return;
    event.preventDefault();
    const place = next[event.key];
    if (place) document.getElementById(placeId(place))?.focus();
  };

  const reset = () => {
    setSelected(null);
    setCurrent(null);
    setMissing(null);
    setShown({ orations: true, letters: true });
    setZoom(USUAL);
    stripRef.current?.scrollTo({ left: 0, behavior: smoothly() });
  };

  const width = WIDTHS[zoom];
  const titled = width >= TITLED;
  const preview = selectedText && textPreview(selectedText);
  const count = (kind: Kind) => loaded!.byNumber[kind].size;

  return (
    <div className="timeline-page goldwork-host">
      {/* "By their measure, he showed the reckoning and calculation of years" (Nahj al-Balaghah, Oration 88) */}
      <Goldwork className="goldwork--astrolabe" />
      <div className="timeline-page__container">
        <div className="timeline-page__header">
          <div className="timeline-page__header-top">
            <div>
              <h1 className="timeline-page__title">Timeline</h1>
              <p className="timeline-page__subtitle">The orations and letters, in the order they stand in the book</p>
            </div>
            <p className="timeline-page__item-count">
              {loaded
                ? `${count('orations')} orations · ${count('letters')} letters`
                : !failed && <Skeleton inline width="11em" height="0.9em" />}
            </p>
          </div>

          {!editionsFailed && (
            <EditionPicker editions={editions} value={edition} onChange={setEdition} className="timeline-page__editions" />
          )}

          <div className="timeline-page__controls">
            <div className="timeline-page__filter-group" role="group" aria-label="Texts to show">
              {KINDS.map(kind => {
                const Icon = ICONS[kind];
                return (
                  <button
                    key={kind}
                    type="button"
                    aria-pressed={shown[kind]}
                    // One of them always stays
                    onClick={() => setShown(before => (before[kind] && kinds.length === 1 ? before : { ...before, [kind]: !before[kind] }))}
                    className={`timeline-page__filter-btn ${shown[kind] ? `timeline-page__filter-btn--${kind}-active` : ''}`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {TYPES[kind]}s
                  </button>
                );
              })}
            </div>

            <div className="timeline-page__divider" />

            <form className="timeline-page__jump-group" onSubmit={event => { event.preventDefault(); jump(); }}>
              <input
                type="number"
                min="1"
                value={jumpTo}
                onChange={event => { setJumpTo(event.target.value); setMissing(null); }}
                placeholder="Go to #"
                aria-label="Go to number"
                className="timeline-page__jump-input"
              />
              <button type="submit" className="timeline-page__jump-btn">Go</button>
            </form>

            <div className="timeline-page__divider" />

            <div className="timeline-page__zoom-group" role="group" aria-label="Zoom">
              <button
                type="button"
                onClick={() => zoomTo(zoom - 1)}
                disabled={zoom === 0}
                className="timeline-page__tool-btn"
                aria-label="Zoom out"
                title="Zoom out"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="timeline-page__zoom-label">{Math.round((width / WIDTHS[USUAL]) * 100)}%</span>
              <button
                type="button"
                onClick={() => zoomTo(zoom + 1)}
                disabled={zoom === WIDTHS.length - 1}
                className="timeline-page__tool-btn"
                aria-label="Zoom in"
                title="Zoom in"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={reset}
              className="timeline-page__tool-btn timeline-page__tool-btn--reset"
              aria-label="Start over"
              title="Start over"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <p role="status" className="timeline-page__missing">
              {missing !== null && `The ${editionInfo(edition).name} edition has no ${kinds.map(kind => TYPES[kind].toLowerCase()).join(' or ')} ${missing}.`}
            </p>
          </div>
        </div>

        <div className="timeline-page__timeline-box">
          <div className="timeline-page__corner-accent timeline-page__corner-accent--tl" />
          <div className="timeline-page__corner-accent timeline-page__corner-accent--br" />

          {failed ? (
            <div className="timeline-page__failed">
              <p>The orations and letters couldn’t be loaded.</p>
              <button type="button" className="btn-primary" onClick={() => setAttempt(n => n + 1)}>Try again</button>
            </div>
          ) : (
            <>
              <button type="button" onClick={() => turn(-1)} disabled={ends.start} className="timeline-page__nav-btn" aria-label="Earlier texts">
                <ChevronLeft className="w-5 h-5" />
              </button>

              <div
                ref={stripRef}
                onScroll={measure}
                className={`timeline-page__strip ${titled ? 'timeline-page__strip--titled' : ''} ${kinds.length === 1 ? `timeline-page__strip--${kinds[0]}` : ''}`}
                style={{ '--timeline-place': `${width}rem` } as React.CSSProperties}
              >
                {!loaded ? (
                  <SkeletonRegion label="Loading the timeline" className="timeline-page__places">
                    {Array.from({ length: 12 }, (_, i) => (
                      <div key={i} className="timeline-page__place">
                        {kinds.map(kind => (
                          <div key={kind} className={`timeline-page__point timeline-page__point--${kind}`}>
                            <span className="timeline-page__point-diamond" />
                            {titled && <span className="timeline-page__point-title"><Skeleton width={['90%', '70%', '82%'][(i + kind.length) % 3]} height="0.8em" /></span>}
                          </div>
                        ))}
                        <span className="timeline-page__number"><Skeleton inline width="1.2em" height="0.8em" /></span>
                      </div>
                    ))}
                  </SkeletonRegion>
                ) : (
                  <ol className="timeline-page__places">
                    {Array.from({ length: last }, (_, i) => i + 1).map(number => (
                      <li key={number} className="timeline-page__place">
                        {kinds.map(kind => {
                          const post = loaded.byNumber[kind].get(number);
                          if (!post) return null;
                          const { heading, arabic } = textPreview(post);
                          const isSelected = selected?.kind === kind && selected.number === number;
                          return (
                            <button
                              key={kind}
                              type="button"
                              id={placeId({ kind, number })}
                              aria-pressed={isSelected}
                              aria-label={`${TYPES[kind]} ${number}: ${heading || arabic}`}
                              title={titled ? undefined : heading || arabic}
                              tabIndex={isTabStop(kind, number, number === 1) ? 0 : -1}
                              onClick={() => choose({ kind, number })}
                              onFocus={() => setCurrent({ kind, number })}
                              onKeyDown={event => handleKey(event, { kind, number })}
                              className={`timeline-page__point timeline-page__point--${kind} ${isSelected ? 'timeline-page__point--selected' : ''}`}
                            >
                              <span className="timeline-page__point-diamond" />
                              {titled && (
                                <span
                                  className={`timeline-page__point-title ${heading ? '' : 'timeline-page__point-title--arabic'}`}
                                  dir={heading ? undefined : 'rtl'}
                                  lang={heading ? undefined : 'ar'}
                                >
                                  {heading || arabic}
                                </span>
                              )}
                            </button>
                          );
                        })}
                        <span className="timeline-page__number" aria-hidden="true">{number}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              <button type="button" onClick={() => turn(1)} disabled={ends.end} className="timeline-page__nav-btn" aria-label="Later texts">
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
        </div>

        {selected && selectedText && preview && (
          <div ref={previewRef} className={`timeline-page__preview timeline-page__preview--${selected.kind}`}>
            <div className="timeline-page__preview-corner timeline-page__preview-corner--tl" />
            <div className="timeline-page__preview-corner timeline-page__preview-corner--br" />
            <p className="timeline-page__preview-label">{TYPES[selected.kind]} {selected.number}</p>
            {preview.heading && <h2 className="timeline-page__preview-heading">{preview.heading}</h2>}
            {preview.english && <p className="timeline-page__preview-english">{preview.english}</p>}
            {preview.arabic && <p className="timeline-page__preview-arabic" dir="rtl" lang="ar">{preview.arabic}</p>}
            <Link
              href={`/content/details/${selected.kind}/${selectedText.id}?edition=${encodeURIComponent(edition)}`}
              className="btn-primary timeline-page__preview-link"
            >
              Read the {TYPES[selected.kind].toLowerCase()}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TimelinePage() {
  return (
    <HomeEditionProvider>
      <Timeline />
    </HomeEditionProvider>
  );
}
