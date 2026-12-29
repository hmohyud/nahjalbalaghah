'use client';
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { sectionIndexApi, sectionTypeOf, type ManuscriptSectionType, type SectionIndexEntry } from '@/api/manuscripts';
import { Skeleton, SkeletonRegion } from '@/app/components/skeleton';
import { Marked } from '@/app/components/marked';
import { normalizeQuery } from '@/app/utils/search';
import { filterByWords } from '@/app/utils/word-filter';

const TYPE_LABELS: Record<ManuscriptSectionType, { singular: string; plural: string }> = {
  introduction: { singular: 'Introduction', plural: 'Introduction' },
  oration: { singular: 'Oration', plural: 'Orations' },
  letter: { singular: 'Letter', plural: 'Letters' },
  saying: { singular: 'Saying', plural: 'Sayings' },
};

export const SECTION_TYPES: ManuscriptSectionType[] = ['introduction', 'oration', 'letter', 'saying'];

export function sectionLabel(section: string) {
  const type = sectionTypeOf(section);
  if (type === 'introduction') return 'Raḍī’s Introduction';
  return `${TYPE_LABELS[type].singular} ${section.split('.')[1] ?? section}`;
}

/** Widths for rows of placeholder text, so a list doesn't look ruled */
const ROW_WIDTHS = ['72%', '55%', '84%', '48%', '66%', '78%', '58%', '62%'];

/** Any oration, letter or saying, or the introduction. Its list opens across the nearest positioned box */
export const SectionPicker: React.FC<{
  section: string;
  heading?: string;
  onChange: (section: string, heading: string) => void;
}> = ({ section, heading, onChange }) => {
  const [open, setOpen] = useState(false);
  const [browseType, setBrowseType] = useState<ManuscriptSectionType>(sectionTypeOf(section));
  const [lists, setLists] = useState<Partial<Record<ManuscriptSectionType, SectionIndexEntry[]>>>({});
  const [failed, setFailed] = useState<Partial<Record<ManuscriptSectionType, boolean>>>({});
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setBrowseType(sectionTypeOf(section));
      setQuery('');
    }
  }, [open, section]);

  // Typing goes straight to the search box, including after switching type
  useEffect(() => {
    if (open) requestAnimationFrame(() => inputRef.current?.focus());
  }, [open, browseType]);

  useEffect(() => {
    if (!open || lists[browseType] || failed[browseType]) return;
    let cancelled = false;
    sectionIndexApi.getSections(browseType)
      .then(entries => { if (!cancelled) setLists(prev => ({ ...prev, [browseType]: entries })); })
      .catch(err => {
        console.error('Error loading the section list:', err);
        if (!cancelled) setFailed(prev => ({ ...prev, [browseType]: true }));
      });
    return () => { cancelled = true; };
  }, [open, browseType, lists, failed]);

  // Close and hand focus back to the button (not when the reader clicked somewhere else)
  const close = useCallback((returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) close(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(true); };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, close]);

  const entries = lists[browseType];
  const found = useMemo(() => {
    const number = normalizeQuery(query).match(/^\d+$/)?.[0];
    if (number) return filterByWords((entries || []).filter(entry => entry.number.startsWith(number)), '', () => ({ names: [] }));
    return filterByWords(entries || [], query, ({ heading }) => ({ names: [heading] }));
  }, [entries, query]);

  const choose = (next: SectionIndexEntry) => {
    close(true);
    if (next.section !== section) onChange(next.section, next.heading);
  };

  return (
    <div className="mss-section-picker" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="mss-section-picker__button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        aria-label={`${sectionLabel(section)}${heading && heading !== sectionLabel(section) ? `, ${heading}` : ''}. Choose another section`}
      >
        <span className="mss-section-picker__label">{sectionLabel(section)}</span>
        {heading && heading !== sectionLabel(section) && <span className="mss-section-picker__heading">{heading}</span>}
        <ChevronDown className="mss-section-picker__chevron" />
      </button>

      {open && (
        <div className="mss-section-picker__panel">
          <div className="mss-section-picker__types" role="group" aria-label="Section type">
            {SECTION_TYPES.map(type => (
              <button
                type="button"
                key={type}
                aria-pressed={browseType === type}
                className={browseType === type ? 'mss-section-picker__type mss-section-picker__type--active' : 'mss-section-picker__type'}
                onClick={() => setBrowseType(type)}
              >
                {TYPE_LABELS[type].plural}
              </button>
            ))}
          </div>
          {browseType !== 'introduction' && (
            <label className="mss-section-picker__search">
              <Search />
              <input
                ref={inputRef}
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && found[0]) choose(found[0].item); }}
                placeholder={`${TYPE_LABELS[browseType].singular} number or title…`}
                aria-label={`Find ${/^[aeiou]/i.test(TYPE_LABELS[browseType].singular) ? 'an' : 'a'} ${TYPE_LABELS[browseType].singular.toLowerCase()} by number or title`}
              />
            </label>
          )}
          <ul className="mss-section-picker__list" aria-label={TYPE_LABELS[browseType].plural}>
            {failed[browseType] ? (
              <li className="mss-section-picker__status">
                <span>The list couldn’t be loaded.</span>
                <button
                  type="button"
                  className="mss-text-btn"
                  onClick={() => setFailed(prev => ({ ...prev, [browseType]: false }))}
                >
                  Try again
                </button>
              </li>
            ) : !entries ? (
              <li>
                <SkeletonRegion label={`Loading the ${TYPE_LABELS[browseType].plural.toLowerCase()}`}>
                  {ROW_WIDTHS.slice(0, browseType === 'introduction' ? 1 : 8).map((width, i) => (
                    <div key={i} className="mss-section-picker__option">
                      <span className="mss-section-picker__num">
                        {browseType !== 'introduction' && <Skeleton inline width="1.25em" />}
                      </span>
                      <span className="mss-section-picker__title"><Skeleton inline width={width} /></span>
                    </div>
                  ))}
                </SkeletonRegion>
              </li>
            ) : found.length === 0 ? (
              <li className="mss-section-picker__status">No matches</li>
            ) : (
              found.map(({ item: entry }, i) => (
                <li key={entry.section}>
                  <button
                    type="button"
                    aria-current={entry.section === section ? 'true' : undefined}
                    className={entry.section === section ? 'mss-section-picker__option mss-section-picker__option--active' : 'mss-section-picker__option'}
                    onClick={() => choose(entry)}
                  >
                    <span className="mss-section-picker__num">{browseType === 'introduction' ? '' : entry.number}</span>
                    <span className="mss-section-picker__title"><Marked text={entry.heading || sectionLabel(entry.section)} found={found[i]} /></span>
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
};
