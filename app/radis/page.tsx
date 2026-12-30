'use client';
import React, { useState, useEffect, Suspense } from 'react';
import { radisApi, hasIntroduction, type RadisIntroduction } from '@/api/posts';
import { Button } from '@/app/components/ui';
import CompilerText from '@/app/components/content/compiler-text';
import { StaticPageSkeleton } from '@/app/components/content/content-skeletons';
import EditionPicker from '@/app/components/edition-picker';
import Flourish from '@/app/components/flourish';
import { HomeEditionProvider, useHomeEdition } from '@/app/sections/home-edition';
import { DEFAULT_EDITION } from '@/app/utils/editions';
import Goldwork from '@/app/components/goldwork';

// The page's heading, which needs nothing from the CMS
function RadisHero() {
  return (
    <div className="static-page__hero flourish-host">
      {/* The illuminated opening near the start of the Qurʾān Ibn al-Bawwāb copied, as the book lies open */}
      <Flourish left="f9r" right="f8v" className="flourish--on-green" />

      <div className="static-page__hero-inner">
        {/* Arabic Title */}
        <div className="static-page__arabic-title" dir="rtl">
          مقدمة الرضي
        </div>

        {/* Decorative Ornament */}
        <div className="static-page__ornament">
          <div className="static-page__ornament-line--right" />
          <div className="static-page__ornament-diamond" />
          <div className="static-page__ornament-line--left" />
        </div>

        <h1 className="static-page__title">
          Raḍī’s Introduction
        </h1>

        <p className="static-page__subtitle static-page__subtitle--white">
          The enlightening introduction by <span className="whitespace-nowrap">al-Sharīf al-Raḍī</span>, compiler
          of <span className="whitespace-nowrap">Nahj al-Balaghah</span>, explaining his methodology and the
          profound wisdom contained within.
        </p>
      </div>
    </div>
  );
}

// The page while the introduction loads, and before it can read its address: the heading, then
// placeholders for the edition chooser, the search bar and the first sections. The heading is where the
// loaded page has it, so it stays (and its illumination doesn't fade in again) as they arrive
const loadingPage = (
  <div className="static-page">
    <RadisHero />
    <div className="static-page__editions">
      <EditionPicker editions={[]} value={DEFAULT_EDITION} onChange={() => {}} />
    </div>
    <StaticPageSkeleton label="Loading Raḍī’s introduction" />
  </div>
);

// Drawings in the margin, each beside the section it says something of
const ORNAMENTS: Record<string, string> = {
  // "the fountainhead of elocution and its wellspring"
  '0.3': 'spring',
  // His words revolve "around three poles"
  '0.5': 'noria',
  // "expositions that assuage thirst, cure sickness, and dispel doubt"
  '0.8': 'waterskin',
};

function RadisContent() {
  const { edition, setEdition, editions } = useHomeEdition();
  const wanted = hasIntroduction(edition) ? edition : DEFAULT_EDITION;
  const [sections, setSections] = useState<RadisIntroduction[]>([]);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // An edition's sections stay until those of the next one chosen are here
  useEffect(() => {
    let stale = false;
    setFailed(false);
    radisApi.getIntroduction(wanted)
      .then(found => {
        if (!stale) setSections(found);
      })
      .catch(err => {
        console.error('Error fetching the introduction:', err);
        if (!stale) setFailed(true);
      });
    return () => {
      stale = true;
    };
  }, [wanted, attempt]);

  if (failed) {
    return (
      <div className="static-page">
        <div className="static-page__loading">
          <div className="static-page__loading-inner">
            <p className="static-page__error-text">Failed to load Raḍī&rsquo;s introduction. Please try again later.</p>
            <Button onClick={() => setAttempt(n => n + 1)}>Try Again</Button>
          </div>
        </div>
      </div>
    );
  }

  if (!sections.length) return loadingPage;

  return (
    <div className="static-page">
      {/* Hero Section */}
      <RadisHero />

      <div className="static-page__editions">
        <EditionPicker editions={editions.filter(hasIntroduction)} value={wanted} onChange={setEdition} />
      </div>

      {/* Content Section */}
      <div className="goldwork-host">
        {/* Where there is no margin, the wheel is at the foot of the page */}
        <Goldwork className="goldwork--noria-foot" />
        <CompilerText
          name="Introduction"
          sections={sections}
          manuscripts
          ornament={number => sections.length > 1 && ORNAMENTS[number] && (
            <Goldwork className={`goldwork--${ORNAMENTS[number]}`} />
          )}
        />
      </div>
    </div>
  );
}

export default function RadisPage() {
  return (
    <HomeEditionProvider>
      <Suspense fallback={loadingPage}>
        <RadisContent />
      </Suspense>
    </HomeEditionProvider>
  );
}
