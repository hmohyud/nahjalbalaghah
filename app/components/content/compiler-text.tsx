'use client';
import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search, GitCompare, Book } from 'lucide-react';
import type { RadisIntroduction } from '@/api/posts';
import { Button, ButtonLink, Input } from '@/app/components/ui';
import { MarkedText } from '@/app/components/marked';
import { ManuscriptComparisonModal } from '@/app/components/manuscripts';
import { cleanText } from '@/app/utils/cms-text';
import { findForm, wordForms } from '@/app/utils/index-words';
import { findMatches, normalizeQuery } from '@/app/utils/search';

type Section = Pick<RadisIntroduction, 'id' | 'number' | 'arabic' | 'translation'>;

interface CompilerTextProps {
  /** What al-Raḍī wrote: each section is headed with it */
  name: 'Introduction' | 'Conclusion';
  sections: Section[];
  /** The manuscripts' pages of the text, where the CMS has them, open from its first section */
  manuscripts?: boolean;
  /** A drawing in the margin beside a section */
  ornament?: (number: string) => React.ReactNode;
}

/** The text's paragraphs. A verse the CMS centres stands on its own */
const paragraphs = (text: string) =>
  text.split(/(<center>[\s\S]*?<\/center>)|\n+/)
    .filter(part => part?.trim())
    .map(part => ({ text: cleanText(part), centered: part.startsWith('<center>') }))
    .filter(part => part.text);

// Closing invocation lines are rendered with a hanging indent (not on phones)
const isClosingLine = (line: string) =>
  line.includes('I seek my direction from God') || line.includes('I write this in the month of Rajab');

/** What the compiler wrote before and after his selection: its sections, a search in them, and the section a link names */
export default function CompilerText({ name, sections, manuscripts = false, ornament }: CompilerTextProps) {
  const searchParams = useSearchParams();
  const cited = searchParams.get('highlightRef');
  const word = searchParams.get('word') || searchParams.get('arabicWord');
  const [query, setQuery] = useState('');
  const [lit, setLit] = useState(false);
  const [comparing, setComparing] = useState(false);

  const forms = useMemo(() => (word ? wordForms(word).forms : []), [word]);
  const searching = normalizeQuery(query).length > 1;
  const texts = sections.map(section => ({
    ...section,
    arabicParagraphs: paragraphs(section.arabic || ''),
    englishParagraphs: paragraphs(section.translation || ''),
  }));
  const shown = searching
    ? texts.filter(({ arabicParagraphs, englishParagraphs }) =>
        [...arabicParagraphs, ...englishParagraphs].some(({ text }) => findMatches(text, query).length))
    : texts;

  // To the section a link names, or the word marked in it, which stays lit for a moment
  useEffect(() => {
    if (!cited || !sections.length) return;
    const arrive = window.setTimeout(() => {
      const card = document.getElementById(`section-${cited}`);
      if (!card) return;
      const smooth = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      (card.querySelector('mark') || card).scrollIntoView({ behavior: smooth ? 'smooth' : 'instant', block: 'center' });
      setLit(true);
    }, 400);
    const leave = window.setTimeout(() => setLit(false), 3400);
    return () => {
      window.clearTimeout(arrive);
      window.clearTimeout(leave);
    };
  }, [cited, sections]);

  const marks = (section: Section, text: string) => {
    if (searching) return findMatches(text, query);
    if (section.number !== cited) return [];
    return forms.map(form => findForm(text, form)).find(ranges => ranges.length) || [];
  };
  const first = sections[0];

  return (
    <>
      {sections.length > 1 && (
        <div className="static-page__search">
          <div className="static-page__search-form" role="search">
            <div className="static-page__search-input">
              <Input
                type="text"
                aria-label={`Search the ${name.toLowerCase()} in Arabic or English`}
                placeholder="Search in Arabic or English…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                icon={<Search className="w-5 h-5" />}
              />
            </div>
            {query && (
              <Button type="button" variant="outline" onClick={() => setQuery('')}>
                Clear
              </Button>
            )}
          </div>
          <p className="static-page__search-status" role="status">
            {searching && (shown.length
              ? `${shown.length} of ${sections.length} sections`
              : `No section of the ${name.toLowerCase()} has “${query.trim()}”.`)}
          </p>
        </div>
      )}

      <div className={`static-page__content ${sections.length > 1 ? '' : 'static-page__content--alone'}`}>
        <div className="static-page__content-list">
          {shown.map(section => (
            <div
              key={section.id}
              id={`section-${section.number}`}
              data-text-ref={section.number}
              className={`group static-page__card ${lit && section.number === cited ? 'static-page__card--lit' : ''}`}
            >
              {ornament?.(section.number)}

              {/* Corner accents on hover */}
              <div className="static-page__card-corner static-page__card-corner--tl" />
              <div className="static-page__card-corner static-page__card-corner--br" />

              <div className="static-page__card-inner">
                {/* One section is the whole text, which the page's heading names already */}
                {(sections.length > 1 || manuscripts) && (
                  <div className="static-page__card-header">
                    <div className="static-page__card-title-group">
                      {sections.length > 1 && <div className="static-page__card-number">{section.number}</div>}
                      <h2 className="static-page__card-title">
                        {name}{sections.length > 1 && ` ${section.number}`}
                      </h2>
                    </div>
                    {/* The manuscripts' pages are of the whole text */}
                    {manuscripts && section.id === first.id && (
                      <div className="static-page__card-actions">
                        <Button
                          variant="outline"
                          size="sm"
                          icon={<GitCompare className="w-4 h-4" />}
                          onClick={() => setComparing(true)}
                        >
                          Compare Manuscripts
                        </Button>
                        <ButtonLink href="/manuscripts/view?section=0.1" variant="outline" size="sm" icon={<Book className="w-4 h-4" />}>
                          View Manuscripts
                        </ButtonLink>
                      </div>
                    )}
                  </div>
                )}

                {/* Arabic Text */}
                <div className="static-page__card-arabic">
                  <div className="static-page__card-arabic-text" dir="rtl" lang="ar">
                    {section.arabicParagraphs.map(({ text }, i) => (
                      <p key={i} className={i > 0 ? 'static-page__card-paragraph' : ''}>
                        <MarkedText text={text} ranges={marks(section, text)} className="highlight-word" />
                      </p>
                    ))}
                  </div>
                </div>

                {/* Translation */}
                {section.englishParagraphs.length > 0 && (
                  <div className="static-page__card-translation">
                    <div className="static-page__card-translation-text">
                      {section.englishParagraphs.map(({ text, centered }, i) => (
                        <p
                          key={i}
                          className={centered
                            ? 'static-page__card-centered-text'
                            : `${i > 0 ? 'static-page__card-paragraph' : ''} ${isClosingLine(text) ? 'static-page__card-paragraph--closing' : ''}`}
                        >
                          <MarkedText text={text} ranges={marks(section, text)} className="highlight-word" />
                        </p>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {manuscripts && first && (
        <ManuscriptComparisonModal
          isOpen={comparing}
          onClose={() => setComparing(false)}
          // The manuscripts' pages hold the whole text, so it stands beside them whole
          content={{
            sermonNumber: '0.1',
            paragraphs: sections.map(({ id, number, arabic, translation }) => ({
              id,
              number,
              arabic,
              translations: [{ type: 'en', text: translation }],
            })),
          }}
          contentType="radis"
        />
      )}
    </>
  );
}
