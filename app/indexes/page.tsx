'use client';
import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Languages, Bookmark, Scale, ArrowRight, BookOpen, BookA, Search } from 'lucide-react';
import Link from 'next/link';
import { getIndexCounts, type IndexCounts, type IndexName } from '@/api/index-counts';
import Flourish from '@/app/components/flourish';
import Goldwork from '@/app/components/goldwork';

export default function IndexesPage() {
  const [isVisible, setIsVisible] = useState(false);
  const [counts, setCounts] = useState<IndexCounts>({});
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setIsVisible(true);
    getIndexCounts().then(setCounts);
  }, []);

  const indexes: { icon: React.ElementType; title: string; description: string; name: IndexName }[] = [
    {
      icon: MapPin,
      title: "Index of Names and Places",
      description: "Locate people, tribes, and geographic regions mentioned throughout Nahj al-Balaghah. This comprehensive index helps you trace historical figures and locations referenced in the text.",
      name: "names-places",
    },
    {
      icon: Languages,
      title: "Index of Terms",
      description: "Understand key Arabic and Islamic terminology used in the sermons, letters, and sayings. Each term includes transliteration, translation, and contextual usage.",
      name: "terms",
    },
    {
      icon: Bookmark,
      title: "Qur'an, Hadith & Poetry",
      description: "Find scriptural references, poetic verses, and traditional wisdom quoted throughout Nahj al-Balaghah. Includes cross-references to original sources.",
      name: "quran-hadith",
    },
    {
      icon: Scale,
      title: "Religious & Ethical Concepts",
      description: "Explore core values and concepts like justice, piety, and ethics as emphasized by Imam Ali. Navigate by theme to find relevant passages.",
      name: "religious-concepts",
    },
    {
      icon: BookA,
      title: "Glossary",
      description: "Explore the descriptions and meanings of the terms, names, and places that appear throughout Nahj al-Balaghah.",
      name: "glossary",
    }
  ];

  return (
    <div className="indexes-page">
      {/* Hero Section */}
      <section className="indexes-page__hero flourish-host">
        <Flourish left="f285r" right="f284v" />
        <div className="indexes-page__hero-inner">
          {/* Icon */}
          <div
            className={`indexes-page__icon-wrap ${isVisible ? 'indexes-page__icon-wrap--visible' : ''}`}
          >
            <div className="indexes-page__icon-box">
              <BookOpen className="w-8 h-8" style={{ color: 'white' }} />
            </div>
          </div>

          {/* Title */}
          <h1
            className={`indexes-page__title ${isVisible ? 'indexes-page__title--visible' : ''}`}
          >
            Scholarly Indexes
          </h1>

          {/* Decorative ornament */}
          <div
            className={`indexes-page__ornament ${isVisible ? 'indexes-page__ornament--visible' : ''}`}
          >
            <div className="indexes-page__ornament-line indexes-page__ornament-line--left" />
            <div className="indexes-page__ornament-diamond" />
            <div className="indexes-page__ornament-line indexes-page__ornament-line--right" />
          </div>

          <p
            className={`indexes-page__description ${isVisible ? 'indexes-page__description--visible' : ''}`}
          >
            Navigate Nahj al-Balaghah through comprehensive indexes of names, places, terms,
            scriptural references, and religious concepts.
          </p>
        </div>
      </section>

      {/* Index Cards Section */}
      <section className="indexes-page__cards-section goldwork-host">
        {/* "the vessels of his knowledge, the harbors for his wisdom, the havens for his scriptures" (Oration 2) */}
        <Goldwork className="goldwork--shelf" />
        <div className="indexes-page__cards-inner">
          <div className="indexes-page__cards-grid">
            {indexes.map((index, i) => (
              <Link
                href={`/indexes/${index.name}`}
                key={index.title}
                className={`indexes-page__card-link ${isVisible ? 'indexes-page__card-link--visible' : ''}`}
                style={{ transitionDelay: `${400 + i * 100}ms` }}
              >
                <div className="indexes-page__card">
                  {/* How many entries it has now. Some are still being filled */}
                  {counts[index.name] !== undefined && (
                    <div className="indexes-page__card-count">
                      {counts[index.name]} {counts[index.name] === 1 ? 'entry' : 'entries'}{counts[index.name]! < 20 && ' so far'}
                    </div>
                  )}

                  {/* Icon */}
                  <div className="indexes-page__card-icon-box">
                    <index.icon className="w-7 h-7" style={{ color: 'white' }} />
                  </div>

                  {/* Content */}
                  <h2 className="indexes-page__card-title">{index.title}</h2>
                  <p className="indexes-page__card-desc">{index.description}</p>

                  {/* Hover indicator */}
                  <div className="indexes-page__card-hover-row">
                    <div className="indexes-page__card-hover-line" />
                    <span className="indexes-page__card-hover-text">Browse Index</span>
                    <ArrowRight className="w-4 h-4 indexes-page__card-hover-arrow" />
                  </div>

                  {/* Corner accents on hover */}
                  <div className="indexes-page__card-corner indexes-page__card-corner--tl" />
                  <div className="indexes-page__card-corner indexes-page__card-corner--br" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom Section */}
      <section className="indexes-page__bottom">
        <div className="indexes-page__bottom-inner">
          <div className="indexes-page__bottom-box">
            {/* Corner accents */}
            <div className="indexes-page__bottom-corner indexes-page__bottom-corner--tl" />
            <div className="indexes-page__bottom-corner indexes-page__bottom-corner--br" />

            <Search className="w-12 h-12 indexes-page__bottom-icon" />
            <h3 className="indexes-page__bottom-title">
              Can’t Find What You’re Looking For?
            </h3>
            <p className="indexes-page__bottom-text">
              Use our advanced search to find specific passages, themes, or references across the entire text of Nahj al-Balaghah.
            </p>
            <Link href="/search" className="indexes-page__cta-wrap">
              <span className="indexes-page__cta-btn">
                <span>Search the Text</span>
                <ArrowRight className="w-4 h-4" />
              </span>
              {/* Outer corners on hover */}
              <div className="indexes-page__cta-corner indexes-page__cta-corner--tl" />
              <div className="indexes-page__cta-corner indexes-page__cta-corner--br" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
