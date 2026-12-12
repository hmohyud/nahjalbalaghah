'use client';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, ArrowRight } from 'lucide-react';
import { manuscriptCatalogApi, getManuscriptOpenings, type ManuscriptCatalogEntry, type ManuscriptOpening } from '@/api/manuscripts';
import { Skeleton, SkeletonRegion, SkeletonText } from '@/app/components/skeleton';

const Field = ({ label, value, arabic = false, wide = false }: { label: string; value?: string; arabic?: boolean; wide?: boolean }) =>
  value && value !== 'n/a' ? (
    <div className={wide ? 'ms-info__field ms-info__field--wide' : 'ms-info__field'}>
      <dt className="ms-info__field-label">{label}</dt>
      <dd className={arabic ? 'ms-info__field-value ms-info__field-value--arabic' : 'ms-info__field-value'} dir={arabic ? 'rtl' : undefined}>{value}</dd>
    </div>
  ) : null;

/** The "View manuscript" link's place, while it isn't known yet where the manuscript's pages start */
const ViewLinkSkeleton = ({ label }: { label?: string }) => (
  <p className="ms-info__link">
    <span><Skeleton inline width="15em" /></span>
    {label && <span className="sr-only">{label}</span>}
  </p>
);

/**
 * Each manuscript's catalogue record. On /manuscripts/information it is the whole page; on
 * /manuscripts it sits inside the collection's "Manuscript information" section (embedded).
 */
export default function ManuscriptInformation({ embedded = false }: { embedded?: boolean }) {
  const [entries, setEntries] = useState<ManuscriptCatalogEntry[] | null>(null);
  const [openings, setOpenings] = useState<Map<string, ManuscriptOpening | null> | null>(null);
  const [openingsFailed, setOpeningsFailed] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    manuscriptCatalogApi.getCatalog()
      .then(catalog => {
        setEntries(catalog);
        // Where each manuscript's pages start (some lack Oration 1; some aren't digitized yet).
        // Kept separate so a failure here never hides the catalogue itself.
        getManuscriptOpenings(catalog)
          .then(setOpenings)
          .catch(err => { console.error(err); setOpeningsFailed(true); });
      })
      .catch((err) => { console.error(err); setError(true); });
  }, []);

  // The page has its own section and margins; embedded, the surrounding section provides them
  const frame = (content: React.ReactNode) => (embedded ? (
    <div className="ms-info__embedded">{content}</div>
  ) : (
    <section className="ms-info">
      <div className="ms-info__inner">{content}</div>
    </section>
  ));
  // Embedded, the cards sit under the section's own h3
  const CardTitle = embedded ? 'h4' : 'h2';

  if (error) {
    return frame(<p className="ms-info__error">Failed to load manuscript information. Please try again later.</p>);
  }

  if (!entries) {
    // Cards shaped like the records: a name and sigla, a few fields, the link to the pages
    return frame(
      <SkeletonRegion label="Loading the manuscript information" className="ms-info__grid">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="ms-info__card">
            <div className="ms-info__card-corner ms-info__card-corner--tl" />
            <div className="ms-info__card-corner ms-info__card-corner--br" />
            <div className="ms-info__card-header">
              <Skeleton width="55%" height="1.65rem" />
              <Skeleton width="6rem" height="1.75rem" />
            </div>
            <div className="ms-info__fields">
              {['70%', '55%', '80%', '45%'].map((width, j) => (
                <div key={j} className="ms-info__field">
                  <div className="ms-info__field-label"><Skeleton inline width="40%" /></div>
                  <div className="ms-info__field-value"><Skeleton inline width={width} /></div>
                </div>
              ))}
              <div className="ms-info__field ms-info__field--wide">
                <div className="ms-info__field-label"><Skeleton inline width="20%" /></div>
                <div className="ms-info__field-value"><SkeletonText lines={2} /></div>
              </div>
            </div>
            <ViewLinkSkeleton />
          </div>
        ))}
      </SkeletonRegion>
    );
  }

  const manuscripts = entries.map(entry => ({
    id: entry.id,
    name: entry.name,
    siglaEnglish: entry.siglaEnglish,
    siglaArabic: entry.siglaArabic,
    library: entry.holdingLibrary,
    city: entry.city,
    country: entry.country,
    date: entry.date,
    catalogNumber: entry.details.catalogNumber,
    scribe: entry.details.scribe,
    dimensions: entry.details.dimensions,
    completeness: entry.details.completeness,
    features: entry.details.features,
  }));

  return frame(
    <div className="ms-info__grid">
      {manuscripts.map((ms) => (
        <article key={ms.id} className="ms-info__card">
          <div className="ms-info__card-corner ms-info__card-corner--tl" />
          <div className="ms-info__card-corner ms-info__card-corner--br" />
          <div className="ms-info__card-header">
            <CardTitle className="ms-info__card-title">{ms.name}</CardTitle>
            {(ms.siglaEnglish || ms.siglaArabic) && (
              <span className="ms-info__sigla">
                {ms.siglaEnglish}
                {ms.siglaEnglish && ms.siglaArabic && ' / '}
                {ms.siglaArabic && <span className="ms-info__sigla-arabic" dir="rtl">{ms.siglaArabic}</span>}
              </span>
            )}
          </div>
          <dl className="ms-info__fields">
            <Field label="Library" value={ms.library} />
            <Field label="Location" value={[ms.city, ms.country].filter(Boolean).join(', ')} />
            <Field label={'Date (Hijri/\u200BGregorian)'} value={ms.date} />
            <Field label="Catalog no." value={ms.catalogNumber} />
            <Field label="Scribe" value={ms.scribe} />
            <Field label="Dimensions" value={ms.dimensions} />
            <Field label="Completeness" value={ms.completeness} wide />
            <Field label="Features" value={ms.features} wide />
          </dl>
          {!openings && !openingsFailed ? (
            <ViewLinkSkeleton label="Finding pages…" />
          ) : openings?.get(ms.id) === null ? (
            <p className="ms-info__not-digitized">Not yet digitized here</p>
          ) : (
            <Link
              href={`/manuscripts/view?section=${openings?.get(ms.id)?.section ?? '1.1'}&ms=${ms.id}`}
              className="ms-info__link"
            >
              <BookOpen className="w-4 h-4" />
              View manuscript
              <ArrowRight className="w-4 h-4 ms-info__link-arrow" />
            </Link>
          )}
        </article>
      ))}
    </div>
  );
}
