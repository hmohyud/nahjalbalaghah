import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Post } from '@/api/posts';
import { textPreview } from '@/app/utils/cms-text';

/** The way to the text before or after this one: its number, heading and opening words */
export default function AdjacentCard({ direction, post, label, href }: {
  direction: 'previous' | 'next';
  post: Post | null;
  /** What it is: "Oration", "Letter" or "Saying" */
  label: string;
  href?: string;
}) {
  const next = direction === 'next';
  const Chevron = next ? ChevronRight : ChevronLeft;
  const side = next ? 'adjacent-post-card--next' : '';

  if (!post || !href) {
    return (
      <div className="content-details__nav-col">
        <div className={`adjacent-post-card adjacent-post-card--disabled ${side}`}>
          <p className="adjacent-post-label">
            <Chevron className="w-3 h-3 lg:w-4 lg:h-4" />
            <span className="adjacent-post-label__text">{next ? 'Next' : 'Previous'}</span>
          </p>
          <p className="content-details__adj-disabled-text">No {direction} {label.toLowerCase()}</p>
        </div>
      </div>
    );
  }

  const { heading, english, arabic } = textPreview(post);
  const number = (post.sermonNumber || '').split('.').pop();
  return (
    <div className="content-details__nav-col">
      <Link href={href} className={`adjacent-post-card ${side} group`}>
        <span className={`corner-accent-hover corner-accent-hover--${next ? 'bottom-right' : 'top-left'}`} />
        <span className="adjacent-post-label">
          <Chevron className="w-3 h-3 lg:w-4 lg:h-4" />
          <span className="adjacent-post-label__text">{next ? 'Next' : 'Previous'}: {label} {number}</span>
        </span>
        {heading && <span className="adjacent-post-heading">{heading}</span>}
        {english && <span className="content-details__adj-english">{english}</span>}
        {arabic && <span className="content-details__adj-arabic" dir="rtl" lang="ar">{arabic}</span>}
      </Link>
    </div>
  );
}
