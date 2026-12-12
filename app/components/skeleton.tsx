// Placeholders shaped like content still loading from the CMS (SKELETONS in globals.css), so it
// doesn't jump into place when it arrives. Wrap a loading section's placeholders in
// <SkeletonRegion label="Loading the orations">: screen readers hear the label once, and the
// placeholders themselves are hidden from them.
import type { CSSProperties, ReactNode } from 'react';

type Size = number | string;
const size = (v?: Size) => (typeof v === 'number' ? `${v}px` : v);
const cls = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ');

/** A block standing in for something still loading: a line of text, a heading, an image, a button.
 *  Heights in em follow the surrounding text; `inline` keeps it within a line (a count, a word) */
export function Skeleton({ width, height, inline = false, className, style }: {
  width?: Size;
  height?: Size;
  inline?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      aria-hidden="true"
      className={cls('skeleton', inline && 'skeleton--inline', className)}
      style={{ width: size(width), height: size(height), ...style }}
    />
  );
}

/** A few lines of text, the last one shorter, as a paragraph's is */
export function SkeletonText({ lines = 3, lastLine = '60%', className }: {
  lines?: number;
  lastLine?: Size;
  className?: string;
}) {
  return (
    <span aria-hidden="true" className={cls('skeleton-text', className)}>
      {Array.from({ length: lines }, (_, i) => (
        <span
          key={i}
          className="skeleton skeleton-text__line"
          style={lines > 1 && i === lines - 1 ? { width: size(lastLine) } : undefined}
        />
      ))}
    </span>
  );
}

/** The section that is loading, announced once to screen readers by its label */
export function SkeletonRegion({ label, className, style, children }: {
  label: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <div role="status" aria-live="polite" className={cls('skeleton-region', className)} style={style}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
