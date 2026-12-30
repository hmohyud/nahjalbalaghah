import Link from 'next/link';
import type { Metadata } from 'next';
import Goldwork from '@/app/components/goldwork';

export const metadata: Metadata = {
  title: 'Page not found',
};

/** Unmatched addresses, and pages that call notFound(), inside the site's own header and footer */
export default function NotFound() {
  return (
    <div className="not-found-page goldwork-host">
      {/* "He made its stars waymarks through which those lost ... are guided" (Oration 180) */}
      <Goldwork className="goldwork--stars" />
      <div className="not-found-page__layout">
        <p className="not-found-page__eyebrow">Page not found</p>
        <h1 className="not-found-page__title">This page isn&rsquo;t here</h1>
        <p className="not-found-page__lead">
          The link may be out of date, or the address mistyped. These lead back into the text.
        </p>
        <div className="not-found-page__actions">
          <Link href="/" className="ui-button ui-button--primary ui-button--md">Home</Link>
          <Link href="/search" className="ui-button ui-button--outline ui-button--md">Search the texts</Link>
        </div>
        <nav className="not-found-page__more" aria-label="More of the site">
          <Link href="/orations">Orations</Link>
          <Link href="/letters">Letters</Link>
          <Link href="/sayings">Sayings</Link>
          <Link href="/manuscripts">Manuscripts</Link>
        </nav>
      </div>
    </div>
  );
}
