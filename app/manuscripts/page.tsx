import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { ArrowDown, ArrowRight } from 'lucide-react';
import ManuscriptCollection from './sections/collection';
import ManuscriptInformationSection from './sections/information-section';

export const metadata: Metadata = {
  title: "Historical Manuscripts",
  description: "Explore rare and ancient manuscripts of Nahj al-Balagha from renowned libraries across the Islamic world. Discover the rich history and preservation of this timeless text.",
  openGraph: {
    title: "Historical Manuscripts | Nahj al-Balaghah",
    description: "Explore rare and ancient manuscripts of Nahj al-Balagha from renowned libraries across the Islamic world.",
    url: "https://nahj-al-balagha.com/manuscripts",
  }
};

const ways = [
  {
    key: 'single',
    title: 'Read a manuscript',
    description: 'Turn one manuscript’s pages, section by section, and zoom into the script.',
    href: '/manuscripts/view?section=1.1',
  },
  {
    key: 'edition',
    title: 'Manuscript + text',
    description: 'Set a page beside an edition’s text of the same passage, in Arabic and English.',
    href: '/manuscripts/view?section=1.1&mode=edition',
  },
  {
    key: 'compare',
    title: 'Compare manuscripts',
    description: 'Set up to four manuscripts and edition texts side by side.',
    href: '/manuscripts/view?section=1.1&mode=compare',
  },
] as const;

/** Small page diagrams for the three ways of studying */
const WayIllustration = ({ kind }: { kind: typeof ways[number]['key'] }) => (
  <span className={`ms-hub-way__art ms-hub-way__art--${kind}`} aria-hidden="true">
    <span className="ms-hub-way__page"><i /><i /><i /><i /><i /></span>
    {kind === 'edition' && <span className="ms-hub-way__text"><i /><i /><i /><i /></span>}
    {kind === 'compare' && <span className="ms-hub-way__page"><i /><i /><i /><i /><i /></span>}
  </span>
);

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function ManuscriptsPage({ searchParams }: { searchParams: SearchParams }) {
  // Older links (/manuscripts?section=1.5, ?id=...) open the viewer directly
  const params = await searchParams;
  if (params.section || params.id || params.mode || params.library) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (typeof value === 'string') query.set(key, value);
    }
    redirect(`/manuscripts/view?${query.toString()}`);
  }

  return (
    <div className="ms-hub">
      {/* The title and the ways into the viewer share one band, so the manuscripts start high on the page */}
      <section className="ms-hub-head">
        {/* A codex with turning leaves, a reed pen and an inkpot: the Imam's advice to his scribe (Saying 301) */}
        <span className="goldwork goldwork--leaves" aria-hidden="true" />
        <div className="ms-hub__container ms-hub-head__layout">
          <div className="ms-hub-head__intro">
            <p className="ms-hub-head__eyebrow">Manuscripts</p>
            <h1 className="ms-hub-head__title">The manuscript tradition</h1>
            <p className="ms-hub-head__lead">
              High-resolution images of the earliest manuscripts of <em className="whitespace-nowrap">Nahj al-Balāghah</em>,
              held in libraries across India, Iran, Iraq, Turkey and Ireland.
            </p>
          </div>

          <nav className="ms-hub-ways" aria-label="Ways to study the manuscripts">
            <ul className="ms-hub-ways__list">
              {ways.map(way => (
                <li key={way.key}>
                  <Link href={way.href} className="ms-hub-way group">
                    <WayIllustration kind={way.key} />
                    <span className="ms-hub-way__body">
                      <span className="ms-hub-way__title">{way.title}</span>
                      <span className="ms-hub-way__desc">{way.description}</span>
                    </span>
                    <ArrowRight className="ms-hub-way__arrow" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </section>

      <section className="ms-hub-collection" aria-labelledby="ms-collection-heading">
        <div className="ms-hub__container">
          <div className="ms-hub-collection__head">
            <div>
              <h2 id="ms-collection-heading" className="ms-hub-collection__title">The collection</h2>
              <p className="ms-hub-collection__lead">Each manuscript, shown at the opening of Oration 1. Select one to read it.</p>
            </div>
            <a href="#manuscript-information" className="ms-hub-collection__more">
              Manuscript information <ArrowDown aria-hidden="true" />
            </a>
          </div>
          <ManuscriptCollection />
          <ManuscriptInformationSection />
        </div>
      </section>
    </div>
  );
}
