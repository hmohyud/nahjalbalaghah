'use client';

import { useEffect, useRef, useState, type AnimationEvent, type CSSProperties } from 'react';
import MOVING from '@/app/data/goldwork-moving.json';

/** One layer of a drawing that moves; its pictures are SVG (scripts/goldwork/moving.mjs writes them) */
interface Layer {
  gold?: string;
  /** The bare ground under it, which hides what is behind it */
  ground?: string;
  /** Lights that run along still lines: where they show, and the sheet they are on */
  flow?: string;
  sheet?: Record<string, string>;
  /** The room it moves in */
  window?: Record<string, string>;
  /** Its place, and how it moves */
  style?: Record<string, string | number>;
  /** How it goes on when it has set out */
  next?: string;
  /** Its share of the sheen that lies over the whole drawing */
  sheen?: string;
  /** A second one behind the first, by so much later */
  again?: string;
  /** What is fixed to it and moves with it */
  layers?: Layer[];
}

const moves = new Set<string>(MOVING);
const files = new Map<string, Promise<Layer[]>>();

const picture = (svg?: string) => svg && `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

/** Has the browser draw the pictures beforehand, so that all the layers of a drawing appear at once */
const drawn = (layers: Layer[]): Promise<unknown>[] =>
  layers.flatMap(({ gold, ground, flow, layers: inner = [] }) => [
    ...[gold, ground, flow].filter(svg => svg !== undefined).map(svg => {
      const image = new Image();
      image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
      return image.decode();
    }),
    ...drawn(inner),
  ]);

function load(name: string) {
  let file = files.get(name);
  if (!file) {
    file = fetch(`/goldwork/moving/${name}.json`, { priority: 'low' }).then(async answer => {
      if (!answer.ok) throw new Error(`${answer.status}`);
      const layers: Layer[] = await answer.json();
      await Promise.all(drawn(layers));
      return layers;
    });
    file.catch(() => files.delete(name));
    files.set(name, file);
  }
  return file;
}

/** Whether drawings may move: not where the reader's device or the site's own switch (the gear in the header) says no,
 *  nor where they are not shown, nor where data is to be saved */
const mayMove = () => {
  const { motion, contrast } = document.documentElement.dataset;
  const saving = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  return motion !== 'off' && contrast !== 'high' && !saving && !window.matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)').matches;
};

function Part({ gold, ground, flow, sheet, window: room, style, next, sheen, again, layers }: Layer) {
  const own = { ...style, '--layer': picture(gold ?? flow), '--layer-ground': picture(ground) ?? 'initial', '--sheen': sheen } as CSSProperties;
  const inner = layers?.map((layer, index) => <Part key={index} {...layer} />);
  if (flow) return <i className="goldwork__flow" style={own}><i style={sheet} /></i>;
  const part = (
    <>
      <i className="goldwork__part" style={own} data-next={next}>{inner}</i>
      {again && <i className="goldwork__part" style={{ ...own, animationDelay: again }}>{inner}</i>}
    </>
  );
  return room ? <i className="goldwork__window" style={room}>{part}</i> : part;
}

/** A part has set out, and goes on from there. One movement after the other: Chrome lets the compositor move a part, without
 *  work for the page, only while there is no second one waiting */
const goOn = ({ target }: AnimationEvent) => {
  const { style, dataset } = target as HTMLElement;
  if (dataset.next) style.animation = dataset.next;
};

/**
 * One of the site's line drawings in gold (see "Goldwork" in globals.css, which knows its place and the file for each size of
 * window). It stands still until it comes into view; then, if it is one that moves, the same drawing cut into its moving
 * parts is laid over it, and they set out softly from where they were. It rests again whenever it is out of view.
 */
export default function Goldwork({ className, style }: { className: string; style?: CSSProperties }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [parts, setParts] = useState<Layer[]>();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const span = ref.current;
    if (!span) return;
    let [seen, current] = [false, ''];
    const stop = () => { setReady(false); setParts(undefined); };
    // Which drawing the stylesheet shows at this size (Safari gives its address with a backslash before every / and .)
    const look = () => {
      const address = seen && mayMove() ? getComputedStyle(span).getPropertyValue('--goldwork-lines').replaceAll('\\', '') : '';
      const file = address.match(/\/goldwork\/([\w-]+)\.svg/)?.[1];
      const name = file && moves.has(file) ? file : '';
      if (name === current) return;
      current = name;
      stop();
      if (name) load(name).then(layers => { if (current === name) setParts(layers); }, () => { if (current === name) current = ''; });
    };

    const sight = new IntersectionObserver(([entry]) => {
      span.toggleAttribute('data-away', !entry.isIntersecting);
      if (!entry.isIntersecting || seen) return;
      seen = true;
      look();
    });
    const size = new ResizeObserver(look);
    const settings = new MutationObserver(look);
    const wishes = window.matchMedia('(prefers-reduced-motion: reduce)');
    sight.observe(span);
    size.observe(span);
    if (span.parentElement) size.observe(span.parentElement);
    settings.observe(document.documentElement, { attributeFilter: ['data-motion', 'data-contrast'] });
    wishes.addEventListener('change', look);
    return () => {
      current = '';
      sight.disconnect();
      size.disconnect();
      settings.disconnect();
      wishes.removeEventListener('change', look);
    };
  }, []);

  // The layers are there, unseen, for a moment before they take the still drawing's place
  useEffect(() => {
    if (!parts) return;
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => setReady(true)); });
    return () => cancelAnimationFrame(frame);
  }, [parts]);

  return (
    <span ref={ref} className={`goldwork ${className}`} style={style} data-moving={ready ? '' : undefined} aria-hidden="true">
      {parts && <span className="goldwork__parts" onAnimationEnd={goOn}>{parts.map((layer, index) => <Part key={index} {...layer} />)}</span>}
    </span>
  );
}
