'use client';
import React, { useState, useEffect, useLayoutEffect, useMemo, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  ZoomIn, ZoomOut, ChevronLeft, ChevronRight, ChevronDown, X, Loader2, Check, ArrowUpRight,
  Maximize2, Minimize2, BookOpenText, Info, RotateCcw,
} from 'lucide-react';
import {
  manuscriptCatalogApi,
  groupSectionRecords,
  sectionIndexApi,
  sectionTypeOf,
  compareSections,
  isSeparatelyNumbered,
  SECTION_TYPE_PREFIX,
  type ManuscriptCatalogEntry,
  type ManuscriptPageImage,
  type ManuscriptSectionType,
  type SectionIndexEntry,
  type SectionManuscript,
} from '@/api/manuscripts';
import { postsApi, radisApi, type Post } from '@/api/posts';
import { DEFAULT_EDITION, editionInfo } from '@/app/utils/editions';
import { formatTextWithFootnotes } from '@/app/utils/text-formatting';
import { getPreference, getPostEditionTitles } from '@/app/utils/preferences';
import { Skeleton, SkeletonRegion, SkeletonText } from '@/app/components/skeleton';
import { Select } from '@/app/components/ui';
import { SECTION_TYPES, SectionPicker, sectionLabel } from '@/app/components/section-picker';

// ============================================================================
// Labels and small helpers
// ============================================================================

/** Raḍī's introduction has one text, not one per edition */
const INTRO_TEXT = 'Introduction';

const editionLabel = (edition: string) => (edition === INTRO_TEXT ? 'Introduction text' : `${editionInfo(edition).name} edition`);

const shortDate = (entry: ManuscriptCatalogEntry) =>
  entry.date.split('/')[0].replace(/\s*\(.*?\)\s*/g, ' ').trim();

const placeOf = (entry: ManuscriptCatalogEntry) => [entry.city, entry.country].filter(Boolean).join(', ');

const pageCountLabel = (count: number) => `${count} page${count === 1 ? '' : 's'}`;

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

// Catalogue fields, in the order they are listed
type DetailField = { key: string; label: string; value: (entry: ManuscriptCatalogEntry) => string; long?: boolean };

const DETAIL_FIELDS: DetailField[] = [
  { key: 'sigla', label: 'Sigla', value: e => [e.siglaEnglish, e.siglaArabic].filter(Boolean).join(' / ') },
  { key: 'date', label: 'Date', value: e => e.date },
  { key: 'holding', label: 'Holding library', value: e => e.holdingLibrary },
  { key: 'place', label: 'Location', value: placeOf },
  { key: 'catalog', label: 'Catalogue no.', value: e => e.details.catalogNumber },
  { key: 'scribe', label: 'Scribe', value: e => e.details.scribe },
  { key: 'features', label: 'Script & features', value: e => e.details.features, long: true },
  { key: 'completeness', label: 'Completeness', value: e => e.details.completeness, long: true },
  { key: 'format', label: 'Published as', value: e => e.details.format, long: true },
  { key: 'notes', label: 'Notes', value: e => e.details.additionalInfo, long: true },
];

const hasCatalogueDetails = (entry: ManuscriptCatalogEntry) =>
  DETAIL_FIELDS.some(field => field.key !== 'sigla' && field.value(entry));

// ============================================================================
// The editions' texts, which stand beside the manuscripts
// ============================================================================

export interface EditionTextSource {
  id?: number;
  heading?: string;
  title?: string;
  translations?: { type: string; text: string }[];
  paragraphs?: { id?: number; number?: string; arabic?: string; translations?: { type: string; text: string }[]; footnotes?: any[] }[];
  footnotes?: any[];
  arabic?: string;
  translation?: string;
  number?: string;
  sermonNumber?: string;
  /** Which edition(s) a post belongs to */
  editions?: { title?: string }[] | { title?: string } | null;
}

type TextBlock = { key: string; number?: string; arabic?: string; english?: string };
type EditionText = { blocks: TextBlock[]; footnotes: any[] };

const cleanArabic = (text?: string) =>
  (text || '')
    .replace(/<center>|<\/center>/gi, '')
    .replace(/<span[^>]*>|<\/span>/gi, '')
    .replace(/&nbsp;/gi, ' ')
    .trim();

const englishOf = (translations?: { type: string; text: string }[]) => translations?.find(t => t.type === 'en')?.text;

const compareParagraphNumbers = (a = '0', b = '0') => {
  const pa = a.split('.').map(n => parseInt(n, 10) || 0);
  const pb = b.split('.').map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  }
  return 0;
};

function normalizeEditionText(source: EditionTextSource | EditionTextSource[] | null | undefined): EditionText | null {
  if (!source) return null;
  const list = Array.isArray(source) ? source : [source];
  const blocks: TextBlock[] = [];
  const footnotes: any[] = [];

  list.forEach((item, itemIndex) => {
    footnotes.push(...(item.footnotes || []));
    const titleEnglish = englishOf(item.translations);
    if (item.title || titleEnglish) {
      blocks.push({ key: `title-${item.id ?? itemIndex}`, arabic: cleanArabic(item.title), english: titleEnglish });
    }
    if (item.arabic || item.translation) {
      blocks.push({ key: `body-${item.id ?? itemIndex}`, number: item.number, arabic: cleanArabic(item.arabic), english: item.translation });
    }
    [...(item.paragraphs || [])]
      .sort((a, b) => compareParagraphNumbers(a.number, b.number))
      .forEach((paragraph, paragraphIndex) => {
        footnotes.push(...(paragraph.footnotes || []));
        blocks.push({
          key: `p-${paragraph.id ?? `${itemIndex}-${paragraphIndex}`}`,
          number: paragraph.number,
          arabic: cleanArabic(paragraph.arabic),
          english: englishOf(paragraph.translations),
        });
      });
  });

  return { blocks: blocks.filter(block => block.arabic || block.english), footnotes };
}

type SectionTexts = Map<string, EditionTextSource | EditionTextSource[]>;

/**
 * Every aligned edition's text for a section, keyed by edition title, in one request.
 * Editions numbered independently of Qutbuddin (ʿAṭṭār) are left out: their "Oration 12" is not
 * necessarily the manuscripts' Oration 12. Raḍī's introduction has a single text.
 */
async function fetchSectionTexts(section: string): Promise<SectionTexts> {
  const texts: SectionTexts = new Map();
  const type = sectionTypeOf(section);
  if (type === 'introduction') {
    texts.set(INTRO_TEXT, await radisApi.getIntroduction(DEFAULT_EDITION));
    return texts;
  }
  const postType = type === 'oration' ? 'Oration' : type === 'letter' ? 'Letter' : 'Saying';
  const number = section.split('.')[1];
  // One request for every post numbered ".N", so texts filed under another prefix are found too
  const response = await postsApi.getPosts({ pageSize: 25, filters: { sermonNumberEndsWith: `.${number}`, type: postType } });
  const posts = (response.data || []).filter(post => !post.type || post.type === postType);
  const add = (post: Post) => {
    for (const edition of getPostEditionTitles(post)) {
      if (isSeparatelyNumbered(edition) || texts.has(edition)) continue;
      texts.set(edition, post as EditionTextSource);
    }
  };
  // Exact numbers first; then numbers under a prefix other than 0-3 (e.g. "4.1")
  posts.filter(post => (post.sermonNumber || '').trim() === section).forEach(add);
  posts
    .filter(post => {
      const [prefix, n] = (post.sermonNumber || '').trim().split('.');
      return n === number && !['0', '1', '2', '3'].includes(prefix);
    })
    .forEach(add);
  return texts;
}

// ============================================================================
// ZoomPanImage: buttons, double click, pinch or Ctrl + wheel to zoom, then wheel and drag. A page
// that fits lets the wheel and the finger scroll past it. Shows the ~1000px rendition and swaps in
// the original scan once you zoom past what that rendition can show.
// ============================================================================

type ZoomPanHandle = {
  zoomIn: () => void;
  zoomOut: () => void;
  reset: () => void;
};

type ZoomPanImageProps = {
  /** The rendition that fits the pane */
  src: string;
  /** What replaces it when it is zoomed past what it can show */
  hiResSrc: string;
  /** The scan itself, should either of them fail to load */
  originalSrc: string;
  alt: string;
  onZoomChange: (percent: number) => void;
  onLoadingChange?: (loading: boolean) => void;
};

// Zoom is relative to "fit": scale 1 (100%) shows the whole page inside the pane
const MIN_SCALE = 0.5;
const MAX_SCALE = 8;
const ZOOM_STEP = 1.25;

const ZoomPanImage = React.forwardRef<ZoomPanHandle, ZoomPanImageProps>(({ src: rendition, hiResSrc, originalSrc, alt, onZoomChange, onLoadingChange }, ref) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const dragRef = useRef({ active: false, startX: 0, startY: 0, startTx: 0, startTy: 0, moved: false });
  const pinchRef = useRef({ active: false, startDistance: 0, startScale: 1, startTx: 0, startTy: 0 });

  const [containerSize, setContainerSize] = useState({ w: 1, h: 1 });
  // Layout uses the display rendition's size, so swapping in the original scan doesn't move anything
  const [imageSizeForSrc, setImageSizeForSrc] = useState<{ src: string; w: number; h: number } | null>(null);
  const [baseScale, setBaseScale] = useState(1);
  const [scale, setScale] = useState(1);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });
  const [hiResLoaded, setHiResLoaded] = useState<string | null>(null);
  const [showsOriginal, setShowsOriginal] = useState(false);
  const src = showsOriginal ? originalSrc : rendition;
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const imageSize = imageSizeForSrc?.src === src ? imageSizeForSrc : null;
  const totalScale = baseScale * scale;

  // Latest view, for effects that must not re-run when it changes
  const viewRef = useRef({ baseScale, scale, translate });
  viewRef.current = { baseScale, scale, translate };
  const fittedRef = useRef<{ image: { w: number; h: number }; container: { w: number; h: number } } | null>(null);

  const centerImage = useCallback((nextBase: number, nextScale: number, imgW: number, imgH: number, cW: number, cH: number) => {
    const total = nextBase * nextScale;
    setTranslate({ x: (cW - imgW * total) / 2, y: (cH - imgH * total) / 2 });
  }, []);

  const updateContainerSize = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    setContainerSize({ w: Math.max(1, el.clientWidth), h: Math.max(1, el.clientHeight) });
  }, []);

  useEffect(() => {
    updateContainerSize();
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateContainerSize);
      return () => window.removeEventListener('resize', updateContainerSize);
    }
    const observer = new ResizeObserver(updateContainerSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [updateContainerSize]);

  useEffect(() => {
    setImageSizeForSrc(null);
    setBaseScale(1);
    setScale(1);
    setTranslate({ x: 0, y: 0 });
    setHiResLoaded(null);
    onLoadingChange?.(true);
    // (One that failed is complete too, and has the size of its alternative text)
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth > 0) setImageSizeForSrc({ src, w: img.naturalWidth, h: img.naturalHeight });
  }, [src, onLoadingChange]);

  // A layout effect, so the fitted size is applied before the browser first paints the image
  useLayoutEffect(() => {
    if (!imageSize) return;
    const fit = Math.min(containerSize.w / imageSize.w, containerSize.h / imageSize.h);
    const nextBase = isFinite(fit) && fit > 0 ? clamp(fit, 0.01, 5) : 1;
    const previous = fittedRef.current;
    fittedRef.current = { image: imageSize, container: containerSize };
    const view = viewRef.current;

    // The pane was resized (its text or details opened, full screen) while zoomed in:
    // keep the zoom and the point at the centre of the pane
    if (previous && previous.image === imageSize && view.scale > 1) {
      const total = view.baseScale * view.scale;
      const contentX = (previous.container.w / 2 - view.translate.x) / total;
      const contentY = (previous.container.h / 2 - view.translate.y) / total;
      setBaseScale(nextBase);
      setTranslate({
        x: containerSize.w / 2 - contentX * nextBase * view.scale,
        y: containerSize.h / 2 - contentY * nextBase * view.scale,
      });
      return;
    }

    setBaseScale(nextBase);
    setScale(1);
    centerImage(nextBase, 1, imageSize.w, imageSize.h, containerSize.w, containerSize.h);
    onZoomChange(100);
    onLoadingChange?.(false);
  }, [imageSize, containerSize, centerImage, onLoadingChange, onZoomChange]);

  // Swap in the original scan once the display rendition is being upscaled
  const devicePixelRatio = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
  const needsHiRes = src !== originalSrc && !!imageSize && totalScale * devicePixelRatio > 1.05;
  useEffect(() => {
    if (!needsHiRes || hiResLoaded) return;
    let cancelled = false;
    const load = (url: string) => {
      const loader = new window.Image();
      loader.onload = () => { if (!cancelled) setHiResLoaded(url); };
      loader.onerror = () => { if (!cancelled && url !== originalSrc) load(originalSrc); };
      loader.src = url;
    };
    load(hiResSrc);
    return () => { cancelled = true; };
  }, [needsHiRes, hiResLoaded, hiResSrc, originalSrc]);

  const setScaleAroundPoint = useCallback((clientX: number, clientY: number, nextScale: number) => {
    const el = containerRef.current;
    if (!el || !imageSize) return;
    const rect = el.getBoundingClientRect();
    setScale(nextScale);
    onZoomChange(Math.round(nextScale * 100));
    if (nextScale <= 1) {
      centerImage(baseScale, nextScale, imageSize.w, imageSize.h, rect.width, rect.height);
      return;
    }
    const px = clamp(clientX - rect.left, 0, rect.width);
    const py = clamp(clientY - rect.top, 0, rect.height);
    const contentX = (px - translate.x) / totalScale;
    const contentY = (py - translate.y) / totalScale;
    const nextTotal = baseScale * nextScale;
    setTranslate({ x: px - contentX * nextTotal, y: py - contentY * nextTotal });
  }, [baseScale, centerImage, imageSize, onZoomChange, totalScale, translate.x, translate.y]);

  const zoomBy = useCallback((factor: number, clientX?: number, clientY?: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setScaleAroundPoint(
      clientX ?? rect.left + rect.width / 2,
      clientY ?? rect.top + rect.height / 2,
      clamp(scale * factor, MIN_SCALE, MAX_SCALE)
    );
  }, [scale, setScaleAroundPoint]);

  const reset = useCallback(() => {
    if (!imageSize) return;
    setScale(1);
    onZoomChange(100);
    centerImage(baseScale, 1, imageSize.w, imageSize.h, containerSize.w, containerSize.h);
  }, [baseScale, centerImage, containerSize, imageSize, onZoomChange]);

  React.useImperativeHandle(ref, () => ({
    zoomIn: () => zoomBy(ZOOM_STEP),
    zoomOut: () => zoomBy(1 / ZOOM_STEP),
    reset,
  }), [reset, zoomBy]);

  // React's wheel listeners are passive, so attach a native one that can stop the page scrolling
  const wheelHandlerRef = useRef<(e: WheelEvent) => void>(() => {});
  const lastWheelZoomRef = useRef(0);
  wheelHandlerRef.current = (e: WheelEvent) => {
    // A pinch on a trackpad arrives as Ctrl + wheel
    const asked = e.ctrlKey || e.metaKey;
    if (scale <= 1 && !asked) {
      // The turn of the wheel that brought the page back to fitting doesn't run on into the page behind
      if (e.timeStamp - lastWheelZoomRef.current < 250) {
        lastWheelZoomRef.current = e.timeStamp;
        e.preventDefault();
      }
      return;
    }
    e.preventDefault();
    lastWheelZoomRef.current = e.timeStamp;
    setScaleAroundPoint(e.clientX, e.clientY, clamp(scale * Math.exp(-e.deltaY * 0.002), 1, MAX_SCALE));
  };
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const listener = (e: WheelEvent) => wheelHandlerRef.current(e);
    el.addEventListener('wheel', listener, { passive: false });
    return () => el.removeEventListener('wheel', listener);
  }, []);

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    containerRef.current?.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 1) {
      dragRef.current = { active: true, startX: e.clientX, startY: e.clientY, startTx: translate.x, startTy: translate.y, moved: false };
      pinchRef.current.active = false;
    } else if (pointersRef.current.size === 2) {
      const [a, b] = Array.from(pointersRef.current.values());
      pinchRef.current = { active: true, startDistance: Math.hypot(a.x - b.x, a.y - b.y), startScale: scale, startTx: translate.x, startTy: translate.y };
      dragRef.current.active = false;
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pinchRef.current.active && pointersRef.current.size >= 2) {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const [a, b] = Array.from(pointersRef.current.values());
      // Translate is relative to the pane, so measure the pinch centre from the pane too
      const cx = (a.x + b.x) / 2 - rect.left;
      const cy = (a.y + b.y) / 2 - rect.top;
      const startTotal = baseScale * pinchRef.current.startScale;
      const contentX = (cx - pinchRef.current.startTx) / startTotal;
      const contentY = (cy - pinchRef.current.startTy) / startTotal;
      const ratio = pinchRef.current.startDistance > 0 ? Math.hypot(a.x - b.x, a.y - b.y) / pinchRef.current.startDistance : 1;
      const nextScale = clamp(pinchRef.current.startScale * ratio, MIN_SCALE, MAX_SCALE);
      const nextTotal = baseScale * nextScale;
      setScale(nextScale);
      setTranslate({ x: cx - contentX * nextTotal, y: cy - contentY * nextTotal });
      onZoomChange(Math.round(nextScale * 100));
      return;
    }

    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragRef.current.moved = true;
    if (scale <= 1) return;
    setTranslate({ x: dragRef.current.startTx + dx, y: dragRef.current.startTy + dy });
  };

  const onPointerUp = (e: React.PointerEvent) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current.active = false;
    if (pointersRef.current.size === 0) dragRef.current.active = false;
  };

  // Double-click / double-tap toggles between fit and a closer look
  const onDoubleClick = (e: React.MouseEvent) => {
    if (scale > 1.01) reset();
    else setScaleAroundPoint(e.clientX, e.clientY, 2.5);
  };

  return (
    <div
      ref={containerRef}
      className={`mss-zoom ${scale > 1 ? 'mss-zoom--panning' : ''}`}
      style={{ touchAction: scale > 1 ? 'none' : 'pan-y' }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={onDoubleClick}
    >
      {failed && (
        <div className="mss-zoom__failed" role="alert" onPointerDown={e => e.stopPropagation()}>
          <p className="mss-empty__title">This page couldn’t be loaded</p>
          <button
            type="button"
            className="mss-text-btn"
            onClick={() => {
              setFailed(false);
              onLoadingChange?.(true);
              setAttempt(a => a + 1);
            }}
          >
            Try again
          </button>
        </div>
      )}
      <div
        className="mss-zoom__layer"
        style={{ transform: `translate(${translate.x}px, ${translate.y}px) scale(${totalScale})`, transformOrigin: '0 0' }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={attempt}
          ref={imgRef}
          src={hiResLoaded || src}
          alt={alt}
          className="mss-zoom__img"
          // Hidden until measured, so a half-loaded image never paints unscaled in the corner
          style={imageSize ? { width: imageSize.w, height: imageSize.h } : { visibility: 'hidden' }}
          draggable={false}
          onLoad={(e) => {
            if (imageSize) return; // the original scan replacing the display rendition
            const img = e.currentTarget;
            const w = img.naturalWidth || img.width;
            const h = img.naturalHeight || img.height;
            setImageSizeForSrc({ src, w, h });
          }}
          onError={() => {
            // A failed swap to the original scan keeps the page already shown
            if (!imageSize && src !== originalSrc) {
              setShowsOriginal(true);
              return;
            }
            if (!imageSize) setFailed(true);
            onLoadingChange?.(false);
          }}
        />
      </div>
    </div>
  );
});
ZoomPanImage.displayName = 'ZoomPanImage';

// ============================================================================
// Placeholders: the viewer's own shapes while the catalogue, pages and texts load
// ============================================================================

/** A page still to come: a blank leaf on the stage (announced when it is the manuscript's only placeholder) */
const PageStageSkeleton = ({ label }: { label?: string }) => {
  const leaf = <Skeleton width="min(60%, 18rem)" height="auto" style={{ aspectRatio: '3 / 4' }} />;
  return label ? (
    <SkeletonRegion label={label} className="mss-pane__stage mss-pane__stage--empty">{leaf}</SkeletonRegion>
  ) : (
    <div className="mss-pane__stage mss-pane__stage--empty">{leaf}</div>
  );
};

/** The footer under a page: the pagers either side of the page thumbnails */
const PaneFooterSkeleton = () => (
  <div className="mss-pane__footer">
    <Skeleton width="3.5rem" height="0.875rem" />
    <div className="mss-strip">
      {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} width="2.125rem" height="2.75rem" />)}
    </div>
    <Skeleton width="3.5rem" height="0.875rem" />
  </div>
);

/** Numbered paragraphs, in the languages chosen */
const TextSkeleton = ({ display = 'both' }: { display?: TextDisplay }) => (
  <>
    {Array.from({ length: 3 }, (_, i) => (
      <div key={i} className="mss-text__block">
        <span className="mss-text__number"><Skeleton inline width="1.75em" /></span>
        {display !== 'english' && (
          <div className="mss-text__arabic" dir="rtl"><SkeletonText lines={2} lastLine="45%" /></div>
        )}
        {display !== 'arabic' && (
          <div className="mss-text__english"><SkeletonText lines={3} /></div>
        )}
      </div>
    ))}
  </>
);

/** A whole manuscript, before the catalogue says which: its name, a page, and the text beside it */
const ManuscriptUnitSkeleton = ({ reading = true }: { reading?: boolean }) => (
  <SkeletonRegion label="Loading the manuscript" className={reading ? 'mss-unit mss-unit--reading' : 'mss-unit'}>
    <div className="mss-unit__head">
      <div className="mss-unit__name"><Skeleton inline width="9rem" /></div>
      <div className="mss-unit__facts"><Skeleton inline width="12rem" /></div>
    </div>
    <div className="mss-unit__pages">
      <PageStageSkeleton />
      <PaneFooterSkeleton />
    </div>
    <span className="mss-fold mss-unit__fold"><Skeleton inline width="6em" /></span>
    {reading && (
      <div className="mss-unit__text">
        <div className="mss-unit__texthead">
          <Skeleton width="11rem" height="2rem" />
          <Skeleton width="10rem" height="2rem" />
        </div>
        <div className="mss-text"><TextSkeleton /></div>
      </div>
    )}
  </SkeletonRegion>
);

/** The row of manuscripts, before the section's are known */
const TilesSkeleton = () => (
  <>
    {Array.from({ length: 7 }, (_, i) => (
      <div key={i} className="mss-tile">
        <span className="mss-tile__thumb"><Skeleton width="100%" height="100%" /></span>
        <span className="mss-tile__text">
          <span className="mss-tile__name"><Skeleton inline width="6.5rem" /></span>
          <span className="mss-tile__meta"><Skeleton inline width="4rem" /></span>
        </span>
      </div>
    ))}
  </>
);

// ============================================================================
// A manuscript's pages
// ============================================================================

interface ManuscriptPagesProps {
  entry: ManuscriptCatalogEntry;
  /** null while the section is loading; [] when this manuscript has no pages for it */
  pages: ManuscriptPageImage[] | null;
  sectionText: string;
  page: number;
  onPageChange: (page: number) => void;
  /** Labels for continuing into the neighbouring section past the first/last page */
  continuation?: { prev?: string; next?: string };
  onContinue?: (direction: 1 | -1) => void;
}

const ManuscriptPages: React.FC<ManuscriptPagesProps> = ({
  entry, pages, sectionText, page, onPageChange, continuation, onContinue,
}) => {
  const zoomRef = useRef<ZoomPanHandle | null>(null);
  const stripRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  // Set when the keyboard carried the reader into the next section, so focus follows
  const refocusRef = useRef(false);
  const [zoom, setZoom] = useState(100);
  const [loading, setLoading] = useState(true);
  const hintId = React.useId();

  const count = pages?.length ?? 0;
  const index = clamp(page, 0, Math.max(0, count - 1));
  const current = pages?.[index];
  const isFirst = index <= 0;
  const isLast = index >= count - 1;
  const prevLabel = isFirst ? continuation?.prev : undefined;
  const nextLabel = isLast ? continuation?.next : undefined;

  const footerRef = useRef<HTMLElement | null>(null);
  const emptyRef = useRef<HTMLDivElement | null>(null);

  // Remember whether focus was in these pages, so it can follow the reader into the next section
  const continueFrom = (direction: 1 | -1) => {
    refocusRef.current = [stageRef, footerRef, emptyRef].some(r => !!r.current?.contains(document.activeElement));
    onContinue?.(direction);
  };
  const goPrev = () => (isFirst ? prevLabel && continueFrom(-1) : onPageChange(index - 1));
  const goNext = () => (isLast ? nextLabel && continueFrom(1) : onPageChange(index + 1));

  useEffect(() => {
    if (!refocusRef.current || pages === null) return;
    refocusRef.current = false;
    if (current) stageRef.current?.focus({ preventScroll: true });
    else emptyRef.current?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
  }, [current, pages]);

  // Keep the active thumbnail in view without scrolling the page
  useEffect(() => {
    const strip = stripRef.current;
    const active = strip?.querySelector<HTMLElement>('[data-active="true"]');
    if (!strip || !active) return;
    strip.scrollTo({ left: active.offsetLeft - strip.clientWidth / 2 + active.clientWidth / 2, behavior: 'smooth' });
  }, [index, count]);

  const onStageKeyDown = (e: React.KeyboardEvent) => {
    // Leave browser shortcuts (Ctrl/Cmd + zoom, Alt + arrows for history) alone
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    }
    else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomRef.current?.zoomIn(); }
    else if (e.key === '-') { e.preventDefault(); zoomRef.current?.zoomOut(); }
    else if (e.key === '0') { e.preventDefault(); zoomRef.current?.reset(); }
  };

  if (pages === null) {
    return (
      <div className="mss-unit__pages">
        <PageStageSkeleton label={`Loading the pages of ${entry.name}`} />
        <PaneFooterSkeleton />
      </div>
    );
  }

  if (!current) {
    return (
      <div className="mss-unit__pages mss-unit__pages--none">
        <div className="mss-pane__stage mss-pane__stage--empty" ref={emptyRef}>
          <div className="mss-empty">
            <p className="mss-empty__title">No pages for {sectionText}</p>
            <p className="mss-empty__text">This manuscript has no digitized pages for this section. Choose another manuscript above{continuation?.next ? ' or continue to the next section' : ''}.</p>
            {continuation?.next && onContinue && (
              <button type="button" className="mss-text-btn" onClick={() => continueFrom(1)}>
                {continuation.next} <ChevronRight />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // The stage takes the shape of the section's tallest page, so it stays put as the pages turn
  const ratios = pages.map(p => (p.width && p.height ? p.width / p.height : 0)).filter(Boolean);
  const shape = ratios.length ? ({ '--mss-ratio': Math.min(...ratios).toFixed(3) } as React.CSSProperties) : undefined;

  return (
    <div className="mss-unit__pages" style={shape}>
      <div
        ref={stageRef}
        className="mss-pane__stage"
        tabIndex={0}
        role="application"
        aria-roledescription="page viewer"
        aria-label={`${entry.name}, page ${index + 1} of ${count}`}
        aria-describedby={hintId}
        onKeyDown={onStageKeyDown}
      >
        <span id={hintId} className="sr-only">
          Use the left and right arrow keys to turn pages, plus and minus to zoom, and 0 to fit the page.
        </span>
        <ZoomPanImage
          key={current.id}
          ref={zoomRef}
          src={current.display}
          hiResSrc={current.zoom}
          originalSrc={current.full}
          alt={`${entry.name}, ${sectionText}, page ${index + 1}`}
          onZoomChange={setZoom}
          onLoadingChange={setLoading}
        />
        {loading && <div className="mss-pane__loading"><Loader2 className="mss-spin" /></div>}
        <span className="mss-pane__counter">{index + 1} / {count}</span>
        <div className="mss-zoombar" role="toolbar" aria-label="Zoom">
          <button type="button" onClick={() => zoomRef.current?.zoomOut()} title="Zoom out"><ZoomOut /><span className="sr-only">Zoom out</span></button>
          <span className="mss-zoombar__value" aria-live="polite">{zoom}%</span>
          <button type="button" onClick={() => zoomRef.current?.zoomIn()} title="Zoom in"><ZoomIn /><span className="sr-only">Zoom in</span></button>
          <button type="button" onClick={() => zoomRef.current?.reset()} title="Fit page" disabled={zoom === 100}><RotateCcw /><span className="sr-only">Fit page</span></button>
        </div>
      </div>

      <footer className="mss-pane__footer" ref={footerRef}>
        <button
          type="button"
          className="mss-pager"
          onClick={goPrev}
          disabled={isFirst && !prevLabel}
          title={prevLabel ? `Continue to ${prevLabel}` : 'Previous page'}
        >
          <ChevronLeft />
          <span className="mss-pager__label">{prevLabel ?? 'Prev'}</span>
        </button>
        {count > 1 ? (
          <div className="mss-strip" ref={stripRef}>
            {pages.map((p, i) => (
              <button
                type="button"
                key={p.id}
                data-active={i === index}
                className={`mss-strip__thumb ${i === index ? 'mss-strip__thumb--active' : ''}`}
                onClick={() => onPageChange(i)}
                aria-label={`Page ${i + 1}`}
                aria-current={i === index ? 'page' : undefined}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.thumb} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        ) : (
          <span className="mss-pane__single">Single page</span>
        )}
        <button
          type="button"
          className="mss-pager mss-pager--next"
          onClick={goNext}
          disabled={isLast && !nextLabel}
          title={nextLabel ? `Continue to ${nextLabel}` : 'Next page'}
        >
          <span className="mss-pager__label">{nextLabel ?? 'Next'}</span>
          <ChevronRight />
        </button>
      </footer>
    </div>
  );
};

// ============================================================================
// A manuscript's text: the same passage as an edition prints it
// ============================================================================

type TextDisplay = 'both' | 'arabic' | 'english';

const TEXT_DISPLAYS: { key: TextDisplay; label: string }[] = [
  { key: 'both', label: 'Both' },
  { key: 'arabic', label: 'Arabic' },
  { key: 'english', label: 'English' },
];

interface ManuscriptTextProps {
  id: string;
  edition: string;
  /** The editions that have this passage */
  editions: string[];
  onEditionChange: (edition: string) => void;
  display: TextDisplay;
  onDisplayChange: (display: TextDisplay) => void;
  text: EditionText | null;
  loading: boolean;
  /** The request failed (as opposed to there being no text for the section) */
  error?: boolean;
  onRetry?: () => void;
  sectionText: string;
}

const ManuscriptText: React.FC<ManuscriptTextProps> = ({
  id, edition, editions, onEditionChange, display, onDisplayChange, text, loading, error, onRetry, sectionText,
}) => {
  const label = editionLabel(edition);
  // Some editions print the Arabic alone, which leaves nothing to choose
  const bilingual = !text || (text.blocks.some(block => block.arabic) && text.blocks.some(block => block.english));
  const shows = bilingual ? display : 'both';

  return (
    <div id={id} className="mss-unit__text">
      <div className="mss-unit__texthead">
        {editions.length > 1 ? (
          <Select
            className="mss-edition"
            label="Edition"
            value={edition}
            onChange={onEditionChange}
            options={editions.map(option => ({ value: option, label: editionLabel(option) }))}
          />
        ) : (
          <p className="mss-unit__edition">{label}</p>
        )}
        {bilingual && (
          <div className="mss-seg" role="group" aria-label="Language">
            {TEXT_DISPLAYS.map(option => (
              <button
                type="button"
                key={option.key}
                className={shows === option.key ? 'mss-seg__btn mss-seg__btn--active' : 'mss-seg__btn'}
                aria-pressed={shows === option.key}
                onClick={() => onDisplayChange(option.key)}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="mss-text" role="region" aria-label={`${label}, ${sectionText}`} tabIndex={0}>
        {loading ? (
          <SkeletonRegion label={`Loading the ${label}`}><TextSkeleton display={shows} /></SkeletonRegion>
        ) : error ? (
          <div className="mss-empty">
            <p className="mss-empty__title">The text couldn’t be loaded</p>
            <p className="mss-empty__text">Check your connection and try again.</p>
            {onRetry && <button type="button" className="mss-text-btn" onClick={onRetry}>Try again</button>}
          </div>
        ) : !text || text.blocks.length === 0 ? (
          <div className="mss-empty">
            <p className="mss-empty__title">No text for {sectionText}</p>
            <p className="mss-empty__text">No edition here has the text of this section yet.</p>
          </div>
        ) : (
          text.blocks.map(block => (
            <div key={block.key} className="mss-text__block">
              {block.number && <span className="mss-text__number">{block.number}</span>}
              {shows !== 'english' && block.arabic && (
                <p className="mss-text__arabic" dir="rtl" lang="ar">
                  {formatTextWithFootnotes(block.arabic, text.footnotes, true, block.number || 'main', { anchors: false })}
                </p>
              )}
              {shows !== 'arabic' && block.english && (
                <p className="mss-text__english">
                  {formatTextWithFootnotes(block.english, text.footnotes, false, block.number || 'main', { anchors: false })}
                </p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

// ============================================================================
// A manuscript's details: its record in the catalogue, unfolded under its name
// ============================================================================

const ManuscriptDetails: React.FC<{
  id: string;
  entry: ManuscriptCatalogEntry;
  /** The same for each manuscript whose details are open, so the lists can be read across */
  fields: DetailField[];
  /** null while the section's pages are loading */
  pages: number | null;
  sectionText: string;
}> = ({ id, entry, fields, pages, sectionText }) => (
  <div id={id} className="mss-record" role="group" aria-label={`Details of ${entry.name}`}>
    <dl className="mss-record__list">
      {fields.map(field => {
        const value = field.value(entry);
        return (
          <div key={field.key} className={field.long ? 'mss-record__row mss-record__row--long' : 'mss-record__row'}>
            <dt>{field.label}</dt>
            <dd className={value ? undefined : 'mss-record__none'}>{value || 'Not recorded'}</dd>
          </div>
        );
      })}
      <div className="mss-record__row">
        <dt>Pages for {sectionText}</dt>
        <dd>
          {pages === null ? (
            <>
              <Skeleton inline width="1.5em" />
              <span className="sr-only">Loading…</span>
            </>
          ) : pages || 'None'}
        </dd>
      </div>
    </dl>
    <Link href="/manuscripts#manuscript-information" className="mss-text-btn">
      All manuscript details <ChevronRight />
    </Link>
  </div>
);

// ============================================================================
// ManuscriptUnit: one manuscript with everything of its own attached to it. Its details unfold
// under its name; its text stands beside its pages, or under them where there is less room.
// ============================================================================

interface ManuscriptUnitProps extends ManuscriptPagesProps {
  detailFields: DetailField[];
  detailsOpen: boolean;
  onToggleDetails: () => void;
  textOpen: boolean;
  onToggleText: () => void;
  text: Omit<ManuscriptTextProps, 'id' | 'sectionText'>;
  /** Takes it off the screen; given when others are on it too */
  onClose?: () => void;
}

const ManuscriptUnit: React.FC<ManuscriptUnitProps> = ({
  detailFields, detailsOpen, onToggleDetails, textOpen, onToggleText, text, onClose, ...pagesProps
}) => {
  const { entry, pages, sectionText } = pagesProps;
  const detailsId = React.useId();
  const textId = React.useId();
  const catalogued = hasCatalogueDetails(entry);

  return (
    <section
      className={['mss-unit', textOpen ? 'mss-unit--reading' : '', onClose ? 'mss-unit--closable' : ''].filter(Boolean).join(' ')}
      aria-label={entry.name}
    >
      <header className="mss-unit__head">
        <h2 className="mss-unit__name">{entry.name}</h2>
        <div className="mss-unit__facts">
          <p className="mss-unit__meta">
            {catalogued ? [shortDate(entry), placeOf(entry)].filter(Boolean).join(' · ') : 'Catalogue details to come'}
          </p>
          {catalogued && (
            <button
              type="button"
              className={detailsOpen ? 'mss-more mss-more--open' : 'mss-more'}
              onClick={onToggleDetails}
              aria-expanded={detailsOpen}
              aria-controls={detailsOpen ? detailsId : undefined}
            >
              Details<span className="sr-only"> of {entry.name}</span> <ChevronDown />
            </button>
          )}
        </div>
      </header>
      {onClose && (
        <button type="button" className="mss-icon-btn mss-unit__close" onClick={onClose} title={`Put ${entry.name} away`}>
          <X /><span className="sr-only">Put {entry.name} away</span>
        </button>
      )}

      {catalogued && detailsOpen && (
        <ManuscriptDetails id={detailsId} entry={entry} fields={detailFields} pages={pages && pages.length} sectionText={sectionText} />
      )}

      <ManuscriptPages {...pagesProps} />

      <button
        type="button"
        className={textOpen ? 'mss-fold mss-fold--open mss-unit__fold' : 'mss-fold mss-unit__fold'}
        onClick={onToggleText}
        aria-expanded={textOpen}
        aria-controls={textOpen ? textId : undefined}
      >
        <BookOpenText />
        <span>{textOpen ? 'Hide text' : 'Show text'}<span className="sr-only"> beside {entry.name}</span></span>
        <ChevronDown className="mss-fold__chevron" />
      </button>
      {textOpen && <ManuscriptText id={textId} sectionText={sectionText} {...text} />}
    </section>
  );
};

// ============================================================================
// The section's manuscripts: the ticked ones are on screen
// ============================================================================

type ManuscriptTile = {
  id: string;
  name: string;
  meta: string;
  thumb?: string;
  /** On screen, but without pages for this section */
  missing?: boolean;
};

const ManuscriptTiles: React.FC<{
  tiles: ManuscriptTile[];
  /** How many manuscripts have the section */
  count: number;
  shown: string[];
  /** No room for two side by side: choosing one shows it in place of the other */
  oneAtATime: boolean;
  sectionText: string;
  loading: boolean;
  onChoose: (id: string) => void;
  allShown: boolean;
  onShowAll: () => void;
}> = ({ tiles, count, shown, oneAtATime, sectionText, loading, onChoose, allShown, onShowAll }) => {
  const rowRef = useRef<HTMLDivElement | null>(null);

  // On a phone they are one row that scrolls sideways: the one on screen is kept in sight
  useEffect(() => {
    const row = rowRef.current;
    const tile = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!row || !tile || row.scrollWidth <= row.clientWidth) return;
    const { offsetLeft: start, offsetWidth: width } = tile;
    if (start >= row.scrollLeft && start + width <= row.scrollLeft + row.clientWidth) return;
    row.scrollTo({ left: start - (row.clientWidth - width) / 2 });
  }, [shown, loading, oneAtATime]);

  return (
  <div className="mss-picker">
    <div className="mss-picker__head">
      <p className="mss-picker__summary">
        {loading ? (
          <>
            <Skeleton inline width="16em" />
            <span className="sr-only">Finding manuscripts…</span>
          </>
        ) : (
          <>
            <strong>{count} manuscript{count === 1 ? '' : 's'}</strong> {count === 1 ? 'has' : 'have'} {sectionText}
            {!oneAtATime && count > 1 && <span className="mss-picker__hint">. Choose one, or several to see side by side.</span>}
          </>
        )}
      </p>
      {!loading && count > 1 && (
        <button type="button" className="mss-text-btn" onClick={onShowAll}>
          {allShown ? 'Show one' : `Show all ${count}`}
        </button>
      )}
    </div>
    <div className="mss-picker__tiles" ref={rowRef} role="group" aria-label={`Manuscripts of ${sectionText}`}>
      {loading ? <TilesSkeleton /> : tiles.map(tile => {
        const isShown = shown.includes(tile.id);
        return (
          <button
            type="button"
            key={tile.id}
            data-ms={tile.id}
            className={['mss-tile', isShown ? 'mss-tile--shown' : '', tile.missing ? 'mss-tile--missing' : ''].filter(Boolean).join(' ')}
            onClick={() => onChoose(tile.id)}
            aria-pressed={isShown}
          >
            {!oneAtATime && <span className="mss-tile__box" aria-hidden="true">{isShown && <Check />}</span>}
            <span className="mss-tile__thumb">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {tile.thumb && <img src={tile.thumb} alt="" loading="lazy" />}
            </span>
            <span className="mss-tile__text">
              <span className="mss-tile__name">{tile.name}</span>
              <span className="mss-tile__meta">{tile.meta}</span>
            </span>
          </button>
        );
      })}
    </div>
  </div>
  );
};

// ============================================================================
// ManuscriptStudio: the viewer used on /manuscripts/view and in the dialog on reading pages.
// Any number of a section's manuscripts, side by side, each with its own text and details.
// ============================================================================

/** What is on screen, which the viewer's page keeps in its address */
export interface StudioState {
  /** The manuscripts, by the catalogue's ids */
  manuscripts: string[];
  /** For each of them: the edition its text comes from, and whether its text and its details are open */
  editions: string[];
  texts: boolean[];
  details: boolean[];
}

/** One value when they are all the same, else one for each manuscript */
const each = (values: string[]) => (new Set(values).size > 1 ? values.join(',') : values[0]);

/** A view of a section as the query of its address, which /manuscripts/view reads back */
export function viewerQuery(section: string, { manuscripts, editions, texts, details }: StudioState) {
  const params = new URLSearchParams({ section });
  if (manuscripts.length) {
    params.set('ms', manuscripts.join(','));
    if (texts.includes(true) && sectionTypeOf(section) !== 'introduction') params.set('ed', each(editions));
    if (texts.includes(false)) params.set('text', each(texts.map(open => (open ? 'open' : 'closed'))));
    if (details.includes(true)) params.set('details', each(details.map(open => (open ? 'open' : 'closed'))));
  }
  // Commas need no escaping in an address, and read better without it
  return params.toString().replace(/%2C/g, ',');
}

interface ManuscriptStudioProps {
  variant: 'page' | 'modal';
  section: string;
  /** Provided on the viewer page: enables the section picker and paging across sections */
  onSectionChange?: (section: string) => void;
  /** What to open with. A single edition, text or details is every manuscript's */
  initial?: Partial<StudioState>;
  /** How many manuscripts to open with when none is named */
  initialCount?: number;
  /** Opened first when it has the section (older ?library= links) */
  preferredManuscript?: string;
  onStateChange?: (state: StudioState) => void;
  /** Raḍī's introduction, when the page the dialog is on has it already */
  textSource?: EditionTextSource | null;
  title?: string;
  onClose?: () => void;
}

const unique = (ids: string[]) => ids.filter((id, i) => ids.indexOf(id) === i);

/** A section's name where it is a button under a page, with little room */
const pagerLabel = (section: string) => (sectionTypeOf(section) === 'introduction' ? 'Introduction' : sectionLabel(section));

/** The edition a reader starts on: the one asked for, else their saved preference, else Qutbuddin */
function startingEdition(requested?: string) {
  const preferred = requested || getPreference('edition') || DEFAULT_EDITION;
  return isSeparatelyNumbered(preferred) ? DEFAULT_EDITION : preferred;
}

/** A setting the manuscripts share, until one of them is given its own */
type Shared<T> = { all: T; own: Record<string, T> };

const sharedFrom = <T,>(ids: string[], values: T[] | undefined, usual: T): Shared<T> => ({
  all: values?.length === 1 ? values[0] : usual,
  own: values && values.length > 1 ? Object.fromEntries(values.slice(0, ids.length).map((value, i) => [ids[i], value])) : {},
});

const valueFor = <T,>(setting: Shared<T>, id: string) => setting.own[id] ?? setting.all;

/** Below this two manuscripts don't fit side by side: phones, and tablets with larger text (@container mss) */
const SIDE_BY_SIDE_REM = 44;

function useOneAtATime(ref: React.RefObject<HTMLElement | null>) {
  const [oneAtATime, setOneAtATime] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      setOneAtATime(el.clientWidth < SIDE_BY_SIDE_REM * rem);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return oneAtATime;
}

export function ManuscriptStudio({
  variant,
  section,
  onSectionChange,
  initial,
  initialCount = 1,
  preferredManuscript,
  onStateChange,
  textSource,
  title,
  onClose,
}: ManuscriptStudioProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const oneAtATime = useOneAtATime(rootRef);

  const [catalog, setCatalog] = useState<ManuscriptCatalogEntry[] | null>(null);
  const [sectionData, setSectionData] = useState<{ section: string; items: SectionManuscript[] } | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [editionOrder, setEditionOrder] = useState<string[]>([]);
  const [sectionTexts, setSectionTexts] = useState<{ section: string; status: 'loading' | 'ready' | 'error'; texts: SectionTexts } | null>(null);
  const [textRetry, setTextRetry] = useState(0);
  const [sectionIndex, setSectionIndex] = useState<{ type: ManuscriptSectionType; entries: SectionIndexEntry[]; failed?: boolean } | null>(null);

  // What is on screen. Everything but the choice of manuscripts belongs to each of them
  const [shown, setShown] = useState<string[]>(() => unique(initial?.manuscripts ?? []));
  const [editionOf, setEditionOf] = useState(() =>
    sharedFrom(initial?.manuscripts ?? [], initial?.editions?.map(startingEdition), startingEdition()));
  const [displayOf, setDisplayOf] = useState<Shared<TextDisplay>>({ all: 'both', own: {} });
  const [textOpen, setTextOpen] = useState(() => sharedFrom(initial?.manuscripts ?? [], initial?.texts, true));
  const [detailsOpen, setDetailsOpen] = useState(() => sharedFrom(initial?.manuscripts ?? [], initial?.details, false));
  const [pageBy, setPageBy] = useState<Record<string, number>>({});

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [canFullscreen, setCanFullscreen] = useState(false);

  const catalogRef = useRef<ManuscriptCatalogEntry[] | null>(null);
  const openWithRef = useRef(initialCount);
  // Where paging past the end of a section should land, tagged with the section it was meant for
  const continuationRef = useRef<{ section: string; direction: 1 | -1; urls: Record<string, string> } | null>(null);

  const sectionType = sectionTypeOf(section);
  const isIntro = sectionType === 'introduction';
  const sectionText = sectionLabel(section);
  const canNavigate = !!onSectionChange;
  const useProvidedText = !!textSource && isIntro;

  // ---- Data: the catalogue and the editions once, then each section's records and texts ----
  useEffect(() => {
    let cancelled = false;
    setLoadError(false);
    Promise.all([
      catalogRef.current ? Promise.resolve(catalogRef.current) : manuscriptCatalogApi.getCatalog(),
      manuscriptCatalogApi.getSectionRecords(section),
    ])
      .then(([cat, records]) => {
        if (cancelled) return;
        catalogRef.current = cat;
        setCatalog(cat);
        setSectionData({ section, items: groupSectionRecords(records, cat) });
      })
      .catch(err => {
        console.error('Error loading manuscripts:', err);
        if (!cancelled) setLoadError(true);
      });
    return () => { cancelled = true; };
  }, [section, retryKey]);

  // Only the order they are offered in: without it they stand as they came
  useEffect(() => {
    let cancelled = false;
    postsApi.getEditions()
      .then(res => {
        if (cancelled) return;
        setEditionOrder([...(res.data || [])].sort((a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99)).map(edition => edition.title));
      })
      .catch(err => console.error('Error loading editions:', err));
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (useProvidedText) return;
    let cancelled = false;
    setSectionTexts({ section, status: 'loading', texts: new Map() });
    fetchSectionTexts(section)
      .then(texts => { if (!cancelled) setSectionTexts({ section, status: 'ready', texts }); })
      .catch(err => {
        console.error('Error loading the edition texts:', err);
        if (!cancelled) setSectionTexts({ section, status: 'error', texts: new Map() });
      });
    return () => { cancelled = true; };
  }, [section, useProvidedText, textRetry]);

  const ready = sectionData?.section === section;
  const items = useMemo(() => (ready ? sectionData!.items : []), [ready, sectionData]);
  const itemById = useMemo(() => new Map(items.map(item => [item.entry.id, item])), [items]);

  // ---- In a new section: something to look at, and the page each manuscript opens at ----
  useEffect(() => {
    if (!ready || !catalog) return;
    // A link can name a manuscript that doesn't exist
    const known = shown.filter(id => catalog.some(entry => entry.id === id));
    if (!known.length) {
      const ids = items.map(item => item.entry.id);
      const first = preferredManuscript && ids.includes(preferredManuscript) ? [preferredManuscript] : [];
      setShown(unique([...first, ...ids]).slice(0, openWithRef.current));
    } else if (known.length < shown.length) {
      setShown(known);
    }
    openWithRef.current = 1;

    // Paging past the end of a section continues on the next new page of the same manuscript.
    // An instruction meant for another section (the reader moved on before it loaded) is dropped.
    const pending = continuationRef.current;
    continuationRef.current = null;
    const plan = pending && pending.section === section ? pending : null;
    const next: Record<string, number> = {};
    for (const item of items) {
      let start = plan?.direction === -1 ? item.pages.length - 1 : 0;
      const lastUrl = plan?.urls[item.entry.id];
      if (plan && lastUrl) {
        const at = item.pages.findIndex(p => p.full === lastUrl);
        if (at >= 0) start = clamp(at + plan.direction, 0, item.pages.length - 1);
      }
      next[item.entry.id] = start;
    }
    setPageBy(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, sectionData]);

  // ---- Section index: headings and neighbours for prev/next ----
  useEffect(() => {
    if (!canNavigate || (sectionIndex?.type === sectionType && !sectionIndex.failed)) return;
    let cancelled = false;
    sectionIndexApi.getSections(sectionType)
      .then(entries => { if (!cancelled) setSectionIndex({ type: sectionType, entries }); })
      .catch(() => { if (!cancelled) setSectionIndex({ type: sectionType, entries: [], failed: true }); });
    return () => { cancelled = true; };
    // Re-tried on the next section change after a failure
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canNavigate, sectionType, section]);

  const neighbours = useMemo(() => {
    if (!sectionIndex || sectionIndex.type !== sectionType) return { prev: null, next: null, current: null };
    const entries = sectionIndex.entries;
    const at = entries.findIndex(e => e.section === section);
    let prev: SectionIndexEntry | null = at >= 0
      ? entries[at - 1] ?? null
      : [...entries].reverse().find(e => compareSections(e.section, section) < 0) ?? null;
    let next: SectionIndexEntry | null = at >= 0
      ? entries[at + 1] ?? null
      : entries.find(e => compareSections(e.section, section) > 0) ?? null;

    // Past the end of a type, reading continues into the next part of the book
    const typeAt = SECTION_TYPES.indexOf(sectionType);
    const nextType = SECTION_TYPES[typeAt + 1];
    if (!next && nextType && entries.length) {
      next = { section: `${SECTION_TYPE_PREFIX[nextType]}.1`, number: '1', heading: '' };
    }
    if (!prev && sectionType === 'oration' && entries.length) {
      prev = { section: '0.1', number: '1', heading: 'Raḍī’s Introduction' };
    }
    return { prev, next, current: at >= 0 ? entries[at] : null };
  }, [sectionIndex, section, sectionType]);

  // ---- The texts ----
  const providedText = useMemo(() => (useProvidedText ? normalizeEditionText(textSource) : null), [useProvidedText, textSource]);
  const texts = useMemo(() => {
    const result = new Map<string, EditionText>();
    if (sectionTexts) {
      for (const [edition, source] of sectionTexts.texts) {
        const text = normalizeEditionText(source);
        if (text?.blocks.length) result.set(edition, text);
      }
    }
    return result;
  }, [sectionTexts]);
  const textsStatus = useProvidedText ? 'ready' : sectionTexts?.section === section ? sectionTexts.status : 'loading';

  /** The editions with this section's text, in the order the site offers them */
  const editions = useMemo(() => {
    const rank = (edition: string) => (editionOrder.includes(edition) ? editionOrder.indexOf(edition) : editionOrder.length);
    return textsStatus === 'ready' ? [...texts.keys()].sort((a, b) => rank(a) - rank(b)) : [];
  }, [texts, textsStatus, editionOrder]);

  /** The edition chosen for a manuscript or, where that one hasn't this section, the first that has */
  const editionFor = (id: string) => {
    if (isIntro) return INTRO_TEXT;
    const chosen = valueFor(editionOf, id);
    if (!editions.length || editions.includes(chosen)) return chosen;
    return editions.includes(DEFAULT_EDITION) ? DEFAULT_EDITION : editions[0];
  };

  // ---- On screen, in the catalogue's order. One without pages here keeps its place while it is shown ----
  const listed = (catalog ?? []).filter(entry => itemById.has(entry.id) || shown.includes(entry.id));
  const columns = listed.filter(entry => shown.includes(entry.id));
  const alone = columns.length === 1;
  const everyId = items.map(item => item.entry.id);
  const allShown = everyId.length > 0 && everyId.every(id => shown.includes(id));

  const withDetails = columns.filter(hasCatalogueDetails);
  const openDetails = withDetails.filter(entry => valueFor(detailsOpen, entry.id));
  const detailFields = DETAIL_FIELDS.filter(field => openDetails.some(entry => field.value(entry)));
  const allDetailsOpen = withDetails.length > 0 && openDetails.length === withDetails.length;
  const allTextsOpen = columns.every(entry => valueFor(textOpen, entry.id));

  // ---- Report state (the page keeps it in the URL) ----
  const onScreen = catalog ? columns.map(entry => entry.id) : shown;
  const state: StudioState = {
    manuscripts: onScreen,
    editions: onScreen.map(id => valueFor(editionOf, id)),
    texts: onScreen.map(id => valueFor(textOpen, id)),
    details: onScreen.map(id => valueFor(detailsOpen, id)),
  };
  const stateKey = JSON.stringify(state);
  useEffect(() => {
    onStateChange?.(state);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stateKey]);

  // ---- Fullscreen (viewer page; iPhones don't have it) ----
  useEffect(() => {
    setCanFullscreen(!!document.fullscreenEnabled);
    const onChange = () => setIsFullscreen(!!rootRef.current && document.fullscreenElement === rootRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else rootRef.current?.requestFullscreen?.().catch(() => {});
  };

  // ---- Actions ----
  const choose = (id: string) => {
    if (oneAtATime) setShown([id]);
    else if (shown.includes(id)) setShown(shown.filter(other => other !== id));
    else setShown([...shown, id]);
  };

  const putAway = (id: string) => {
    setShown(shown.filter(other => other !== id));
    // The button goes with the manuscript, so the keyboard returns to where it was chosen
    rootRef.current?.querySelector<HTMLElement>(`[data-ms="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
  };

  // With one manuscript on screen its settings are everyone's: whichever is opened next follows them
  const setFor = <T,>(set: React.Dispatch<React.SetStateAction<Shared<T>>>, id: string, value: T) =>
    set(prev => (alone ? { all: value, own: {} } : { ...prev, own: { ...prev.own, [id]: value } }));

  const continueTo = (direction: 1 | -1) => {
    const target = direction === 1 ? neighbours.next : neighbours.prev;
    if (!target || !onSectionChange) return;
    const urls: Record<string, string> = {};
    for (const entry of columns) {
      const pageImage = itemById.get(entry.id)?.pages[pageBy[entry.id] ?? 0];
      if (pageImage) urls[entry.id] = pageImage.full;
    }
    continuationRef.current = { section: target.section, direction, urls };
    onSectionChange(target.section);
  };

  const continuation = canNavigate
    ? { prev: neighbours.prev ? pagerLabel(neighbours.prev.section) : undefined, next: neighbours.next ? pagerLabel(neighbours.next.section) : undefined }
    : undefined;

  // ---- Rendering ----
  const tiles: ManuscriptTile[] = listed.map(entry => {
    const pages = itemById.get(entry.id)?.pages;
    return {
      id: entry.id,
      name: entry.name,
      meta: pages ? [shortDate(entry), pageCountLabel(pages.length)].filter(Boolean).join(' · ') : 'No pages here',
      thumb: pages?.[0]?.thumb,
      missing: !pages,
    };
  });

  const renderUnit = (entry: ManuscriptCatalogEntry) => {
    const { id } = entry;
    const edition = editionFor(id);
    return (
      <ManuscriptUnit
        key={id}
        entry={entry}
        pages={ready ? itemById.get(id)?.pages ?? [] : null}
        sectionText={sectionText}
        page={pageBy[id] ?? 0}
        onPageChange={page => setPageBy(prev => ({ ...prev, [id]: page }))}
        continuation={continuation}
        onContinue={continueTo}
        detailFields={detailFields}
        detailsOpen={valueFor(detailsOpen, id)}
        onToggleDetails={() => setFor(setDetailsOpen, id, !valueFor(detailsOpen, id))}
        textOpen={valueFor(textOpen, id)}
        onToggleText={() => setFor(setTextOpen, id, !valueFor(textOpen, id))}
        text={{
          edition,
          editions,
          onEditionChange: value => setFor(setEditionOf, id, value),
          display: valueFor(displayOf, id),
          onDisplayChange: value => setFor(setDisplayOf, id, value),
          text: useProvidedText ? providedText : texts.get(edition) ?? null,
          loading: textsStatus === 'loading',
          error: textsStatus === 'error',
          onRetry: () => setTextRetry(k => k + 1),
        }}
        onClose={alone ? undefined : () => putAway(id)}
      />
    );
  };

  const stageBody = () => {
    if (loadError) {
      return (
        <div className="mss-empty mss-empty--panel">
          <p className="mss-empty__title">The manuscripts couldn’t be loaded</p>
          <p className="mss-empty__text">Check your connection and try again.</p>
          <button type="button" className="mss-text-btn" onClick={() => setRetryKey(k => k + 1)}>Try again</button>
        </div>
      );
    }
    // Before the catalogue arrives, or while a new section finds something to open
    if (!catalog || (!ready && !columns.length)) {
      const count = Math.max(1, shown.length || openWithRef.current);
      return (
        <div className={count > 1 ? 'mss-columns mss-columns--several' : 'mss-columns'}>
          {Array.from({ length: count }, (_, i) => <ManuscriptUnitSkeleton key={i} reading={textOpen.all} />)}
        </div>
      );
    }
    if (!columns.length) {
      return items.length ? (
        <div className="mss-empty mss-empty--panel">
          <p className="mss-empty__title">Choose a manuscript</p>
          <p className="mss-empty__text">Its pages and their text open here.</p>
        </div>
      ) : (
        <div className="mss-empty mss-empty--panel">
          <p className="mss-empty__title">No manuscript pages for {sectionText} yet</p>
          <p className="mss-empty__text">
            Pages for this section haven’t been added.
          </p>
          {continuation?.next && (
            <button type="button" className="mss-text-btn" onClick={() => continueTo(1)}>{continuation.next} <ChevronRight /></button>
          )}
        </div>
      );
    }
    return (
      <>
        {/* For all of them at once */}
        {!alone && (
          <div className="mss-all" role="group" aria-label="All the manuscripts on screen">
            {withDetails.length > 1 && (
              <button
                type="button"
                className={allDetailsOpen ? 'mss-fold mss-fold--open' : 'mss-fold'}
                onClick={() => setDetailsOpen({ all: !allDetailsOpen, own: {} })}
              >
                <Info />{allDetailsOpen ? 'Hide all details' : 'Show all details'}<ChevronDown className="mss-fold__chevron" />
              </button>
            )}
            <button
              type="button"
              className={allTextsOpen ? 'mss-fold mss-fold--open' : 'mss-fold'}
              onClick={() => setTextOpen({ all: !allTextsOpen, own: {} })}
            >
              <BookOpenText />{allTextsOpen ? 'Hide all texts' : 'Show all texts'}<ChevronDown className="mss-fold__chevron" />
            </button>
          </div>
        )}
        <div className={alone ? 'mss-columns' : 'mss-columns mss-columns--several'}>
          {columns.map(renderUnit)}
        </div>
      </>
    );
  };

  return (
    <div
      ref={rootRef}
      className={['mss', `mss--${variant}`, isFullscreen ? 'mss--fullscreen' : ''].filter(Boolean).join(' ')}
    >
      <div className="mss-bar">
        {variant === 'modal' && (
          <div className="mss-bar__title">
            <p className="mss-bar__eyebrow">Manuscripts</p>
            <h2 className="mss-bar__heading" title={title || sectionText}>{title || sectionText}</h2>
          </div>
        )}

        {canNavigate && (
          <div className="mss-sectionnav">
            <button
              type="button"
              className="mss-icon-btn mss-icon-btn--bordered"
              onClick={() => neighbours.prev && onSectionChange!(neighbours.prev.section)}
              disabled={!neighbours.prev}
              title={neighbours.prev ? `Previous: ${sectionLabel(neighbours.prev.section)}` : 'Previous section'}
            >
              <ChevronLeft /><span className="sr-only">Previous section</span>
            </button>
            <SectionPicker section={section} heading={neighbours.current?.heading} onChange={onSectionChange!} />
            <button
              type="button"
              className="mss-icon-btn mss-icon-btn--bordered"
              onClick={() => neighbours.next && onSectionChange!(neighbours.next.section)}
              disabled={!neighbours.next}
              title={neighbours.next ? `Next: ${sectionLabel(neighbours.next.section)}` : 'Next section'}
            >
              <ChevronRight /><span className="sr-only">Next section</span>
            </button>
          </div>
        )}

        <div className="mss-bar__end">
          {variant === 'page' && canFullscreen && (
            <button type="button" className="mss-icon-btn mss-icon-btn--bordered" onClick={toggleFullscreen} title={isFullscreen ? 'Exit full screen' : 'Full screen'}>
              {isFullscreen ? <Minimize2 /> : <Maximize2 />}
              <span className="sr-only">{isFullscreen ? 'Exit full screen' : 'Full screen'}</span>
            </button>
          )}
          {variant === 'modal' && (
            <>
              <Link href={`/manuscripts/view?${viewerQuery(section, state)}`} className="mss-text-btn mss-bar__page">
                Full page <ArrowUpRight />
              </Link>
              <button type="button" className="mss-icon-btn mss-icon-btn--bordered" onClick={onClose} title="Close">
                <X /><span className="sr-only">Close</span>
              </button>
            </>
          )}
        </div>
      </div>

      {!loadError && (
        <ManuscriptTiles
          tiles={tiles}
          count={items.length}
          shown={shown}
          oneAtATime={oneAtATime}
          sectionText={sectionText}
          loading={!ready}
          onChoose={choose}
          allShown={allShown}
          onShowAll={() => setShown(allShown ? everyId.slice(0, 1) : everyId)}
        />
      )}

      <div className="mss-stage">{stageBody()}</div>
    </div>
  );
}

/**
 * The viewer page before it has read its address (the page's loading fallback), laid out as it
 * opens: the section's manuscripts, and one of them with its text, so nothing jumps
 */
export function ManuscriptStudioSkeleton() {
  return (
    <div className="mss mss--page">
      <div className="mss-bar">
        <div className="mss-sectionnav">
          <Skeleton width="2.25rem" height="2.25rem" style={{ flexShrink: 0 }} />
          <div className="mss-section-picker"><Skeleton height="2.25rem" /></div>
          <Skeleton width="2.25rem" height="2.25rem" style={{ flexShrink: 0 }} />
        </div>
      </div>
      <div className="mss-picker">
        <div className="mss-picker__head">
          <p className="mss-picker__summary">
            <Skeleton inline width="16em" />
            <span className="sr-only">Finding manuscripts…</span>
          </p>
        </div>
        <div className="mss-picker__tiles"><TilesSkeleton /></div>
      </div>
      <div className="mss-stage">
        <div className="mss-columns"><ManuscriptUnitSkeleton /></div>
      </div>
    </div>
  );
}

// ============================================================================
// The dialog on reading pages and on Raḍī's introduction: the same viewer, over the page
// ============================================================================

interface ManuscriptDialogProps {
  isOpen: boolean;
  onClose: () => void;
  content: Post | EditionTextSource;
  contentType: 'orations' | 'letters' | 'sayings' | 'radis';
}

/** The manuscript section a text's dialog opens on. All of Raḍī's introduction is recorded under 0.1. */
export function manuscriptSectionOf(content: { sermonNumber?: string | null } | null | undefined, contentType: ManuscriptDialogProps['contentType']) {
  if (contentType === 'radis') return '0.1';
  const raw = (content?.sermonNumber || '').trim();
  // Some editions file a section under another prefix (Milani's Oration 1 is "4.1");
  // manuscripts use 1/2/3 for orations, letters and sayings
  const prefix = { orations: '1', letters: '2', sayings: '3' }[contentType];
  const number = raw.split('.')[1];
  return number ? `${prefix}.${number}` : raw;
}

export function ManuscriptDialog({ isOpen, onClose, content, contentType }: ManuscriptDialogProps) {
  const [mounted, setMounted] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);
  // Callers pass a new onClose on every render; read the latest without re-running the setup
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => setMounted(true), []);

  const source = content as EditionTextSource;
  const section = manuscriptSectionOf(source, contentType);
  const active = isOpen && mounted && !!section;

  // Modal behaviour: lock page scroll, close on Escape, move focus in, keep the rest of the page
  // out of reach, and return focus to whatever opened the dialog
  useEffect(() => {
    if (!active) return;
    const opener = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const dialog = panelRef.current?.closest('.mss-modal');
    const others = Array.from(document.body.children).filter(
      (el): el is HTMLElement => el instanceof HTMLElement && el !== dialog && !el.hasAttribute('inert')
    );
    others.forEach(el => el.setAttribute('inert', ''));
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCloseRef.current(); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      others.forEach(el => el.removeAttribute('inert'));
      window.removeEventListener('keydown', onKey);
      opener?.focus?.();
    };
  }, [active]);

  if (!active) return null;

  const label = sectionLabel(section);
  return createPortal(
    <div className="mss-modal" role="dialog" aria-modal="true" aria-label={`Manuscripts of ${label}`}>
      <div className="mss-modal__backdrop" onClick={onClose} />
      <div className="mss-modal__panel" ref={panelRef} tabIndex={-1}>
        <ManuscriptStudio
          variant="modal"
          section={section}
          // Open on the edition being read
          initial={{ editions: getPostEditionTitles(source).slice(0, 1) }}
          textSource={source}
          title={source.heading ? `${label} · ${source.heading}` : label}
          onClose={onClose}
        />
      </div>
    </div>,
    document.body
  );
}
