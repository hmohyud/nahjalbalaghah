'use client';
import React, { useState, useEffect, Suspense } from 'react';
import { conclusionsApi, type Conclusion } from '@/api/posts';
import { Button } from '@/app/components/ui';
import CompilerText from '@/app/components/content/compiler-text';
import { StaticPageSkeleton } from '@/app/components/content/content-skeletons';
import Flourish from '@/app/components/flourish';
import Goldwork from '@/app/components/goldwork';

// The page's heading, which needs nothing from the CMS
function ConclusionsHero() {
  return (
    <div className="static-page__hero flourish-host">
      {/* The illuminated opening after the colophon of the Qurʾān Ibn al-Bawwāb copied */}
      <Flourish left="f285r" right="f284v" className="flourish--on-green" />

      <div className="static-page__hero-inner">
        {/* Arabic Title */}
        <div className="static-page__arabic-title" dir="rtl">
          خاتمة
        </div>

        {/* Decorative Ornament */}
        <div className="static-page__ornament">
          <div className="static-page__ornament-line--right" />
          <div className="static-page__ornament-diamond" />
          <div className="static-page__ornament-line--left" />
        </div>

        <h1 className="static-page__title">
          Conclusion
        </h1>

        <p className="static-page__subtitle static-page__subtitle--white">
          Al-Sharīf al-Raḍī’s closing words to his compilation of <span className="whitespace-nowrap">Nahj al-Balaghah</span>.
        </p>
      </div>
    </div>
  );
}

// The page while the conclusion loads, and before it can read its address: the heading, then a
// placeholder for the text. The heading is where the loaded page has it, so it stays (and its
// illumination doesn't fade in again) as the text arrives
const loadingPage = (
  <div className="static-page">
    <ConclusionsHero />
    <StaticPageSkeleton label="Loading the conclusion" alone />
  </div>
);

function ConclusionsContent() {
  const [conclusions, setConclusions] = useState<Conclusion[]>([]);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let stale = false;
    setFailed(false);
    conclusionsApi.getConclusions()
      .then(response => {
        if (!stale) setConclusions(response.data);
      })
      .catch(err => {
        console.error('Error fetching the conclusion:', err);
        if (!stale) setFailed(true);
      });
    return () => {
      stale = true;
    };
  }, [attempt]);

  if (failed) {
    return (
      <div className="static-page">
        <div className="static-page__loading">
          <div className="static-page__loading-inner">
            <p className="static-page__error-text">Failed to load the conclusion. Please try again later.</p>
            <Button onClick={() => setAttempt(n => n + 1)}>Try Again</Button>
          </div>
        </div>
      </div>
    );
  }

  if (!conclusions.length) return loadingPage;

  return (
    <div className="static-page">
      {/* Hero Section */}
      <ConclusionsHero />

      {/* Content Section */}
      <div className="goldwork-host">
        {/* "I come here to the end of my selection from the words of the Commander of the Faithful" */}
        <Goldwork className="goldwork--book" />
        <CompilerText name="Conclusion" sections={conclusions} />
      </div>
    </div>
  );
}

export default function ConclusionsPage() {
  return (
    <Suspense fallback={loadingPage}>
      <ConclusionsContent />
    </Suspense>
  );
}
