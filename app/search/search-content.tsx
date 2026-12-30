'use client';
import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, Search as SearchIcon } from 'lucide-react';
import { postsApi } from '@/api';
import { getPreference, setPreference } from '@/app/utils/preferences';
import { DEFAULT_EDITION, editionInfo } from '@/app/utils/editions';
import { isArabicQuery, matchesIn, resultLines, searchDocs, type IndexedDoc, type SearchHit, type SearchType } from '@/app/utils/search';
import {
  cachedIndexEntries,
  cachedSearchCorpus,
  loadIndexEntries,
  loadSearchCorpus,
  respelled,
  searchIndexEntries,
  SEARCH_TYPES,
  type IndexEntry,
} from '@/app/utils/search-corpus';
import EditionPicker from '@/app/components/edition-picker';
import { MarkedParts, MarkedText } from '@/app/components/marked';
import { StarGlyph } from '@/app/components/ornaments';
import { Skeleton, SkeletonText } from '@/app/components/skeleton';
import Goldwork from '@/app/components/goldwork';

const TYPE_LABELS: Record<SearchType, { one: string; many: string }> = {
  orations: { one: 'Oration', many: 'Orations' },
  letters: { one: 'Letter', many: 'Letters' },
  sayings: { one: 'Saying', many: 'Sayings' },
};

type Tab = 'all' | SearchType | 'indexes';
const TABS: Tab[] = ['all', ...SEARCH_TYPES, 'indexes'];
const PAGE = 20;
// Words to begin with, each in a good many of the texts
const BEGINNINGS = {
  en: ['justice', 'knowledge', 'friend', 'patience', 'this world'],
  ar: ['العدل', 'العلم', 'الصبر', 'التقوى', 'الدنيا'],
};
// Index entries shown above the texts; the Indexes filter lists them all
const INDEX_PREVIEW = 8;

interface IndexHit {
  key: string;
  kind: 'Names & places' | 'Terms';
  label: string;
  arabic: string;
  href: string;
}

/** An index entry as a link to its page, or null when it has no word to be found by */
function indexHit(entry: IndexEntry, arabicQuery: boolean): IndexHit | null {
  // Names are looked up by the word in the query's language, terms by the English
  const word = entry.kind === 'terms' ? entry.english : arabicQuery ? entry.arabic : entry.english;
  if (!word) return null;
  return {
    key: `${entry.kind}-${entry.id}`,
    kind: entry.kind === 'terms' ? 'Terms' : 'Names & places',
    label: entry.english || entry.arabic,
    arabic: entry.arabic,
    href: `/indexes/${entry.kind}/${encodeURIComponent(word)}?${new URLSearchParams({ entry: entry.documentId })}`,
  };
}

/** The text, opened at the paragraph (or the main text) the match is in, with the match marked */
function resultHref(hit: SearchHit, edition: string | null) {
  const params = new URLSearchParams(edition ? { edition } : {});
  // Opened where the text itself matches, even when a heading matched better: headings are at the
  // top of the page anyway. A match only in a heading opens the text at the top.
  const target = hit.link;
  if (target) {
    params.set('highlightRef', target.field.paragraph || hit.doc.number);
    // The words as they are written there, which the reading page can find (not the query as typed)
    const found = target.field.text.slice(target.focus[0], target.focus[1]).trim();
    if (found) params.set(target.field.lang === 'ar' ? 'arabicWord' : 'word', found);
  }
  return `/content/details/${hit.doc.type}/${hit.doc.id}?${params}`;
}

// The saved edition is in a cookie, which only the browser can read: it is unknown (null) on the
// server and while its HTML is hydrated, and known in the first render when the reader comes back
// from a result. The cookie isn't watched; choosing an edition here sets the page's own state.
const noSubscription = () => () => {};
const readSavedEdition = () => getPreference('edition') || DEFAULT_EDITION;
const unknownOnServer = () => null;

// The edition names, kept for the visit so that coming back renders the page at its full height
let knownEditions: string[] = [];

/** /search: the orations, letters and sayings of the chosen edition, and the indexes */
export default function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = (searchParams.get('q') || '').trim();
  // The filter and how many results are shown are kept in the address, so Back returns to them
  const tabParam = searchParams.get('tab') as Tab | null;
  const tab: Tab = tabParam && TABS.includes(tabParam) ? tabParam : 'all';
  const shown = Math.max(PAGE, parseInt(searchParams.get('n') || '', 10) || 0);

  const [input, setInput] = useState(query);
  const savedEdition = useSyncExternalStore(noSubscription, readSavedEdition, unknownOnServer);
  const [chosenEdition, setChosenEdition] = useState<string | null>(null);
  const edition = chosenEdition ?? savedEdition;
  const [editions, setEditions] = useState<string[]>(knownEditions);
  const [corpus, setCorpus] = useState<{ edition: string; docs: IndexedDoc[] } | null>(null);
  const [corpusError, setCorpusError] = useState(false);
  // "Try again" loads whatever didn't load: the texts, the indexes, or both
  const [retry, setRetry] = useState(0);
  const [indexEntries, setIndexEntries] = useState<IndexEntry[] | null>(cachedIndexEntries);
  // The indexes didn't load: 'failed', or 'retrying' while they are tried again (their note stays
  // meanwhile, so its "Try again" keeps focus)
  const [indexFailure, setIndexFailure] = useState<'failed' | 'retrying' | null>(null);
  // Set when that "Try again" had focus: when the indexes load and the note goes, focus moves to the
  // Indexes filter rather than being lost. The page is scrolled to it only when the button was
  // pressed with the keyboard (a click or tap also focuses it in some browsers).
  const refocusIndexes = useRef<FocusOptions | null>(null);
  // What the status line reads out (see where it is filled in, below)
  const [announced, setAnnounced] = useState('');

  // A new search (from the header or this page) shows in the box
  useEffect(() => {
    setInput(query);
  }, [query]);

  // Back and Forward let go of the box (before the router acts on them, hence the capture). Its words change then, and
  // Safari scrolls to a box that has the focus when its words change: away from the place the reader has come back to.
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const letGo = () => box.current?.blur();
    window.addEventListener('popstate', letGo, { capture: true });
    return () => window.removeEventListener('popstate', letGo, { capture: true });
  }, []);

  useEffect(() => {
    postsApi.getEditions()
      .then(res => {
        knownEditions = (res.data || []).map(e => e.title).filter(Boolean);
        setEditions(knownEditions);
      })
      .catch(() => setEditions(knownEditions));
  }, []);

  // The texts of the chosen edition, loaded once and kept for the visit (and so at hand at once
  // when the reader comes back)
  const docs = !edition ? undefined : corpus?.edition === edition ? corpus.docs : cachedSearchCorpus(edition);
  useEffect(() => {
    setCorpusError(false);
    if (!edition || cachedSearchCorpus(edition)) return;
    let cancelled = false;
    loadSearchCorpus(edition)
      .then(loaded => { if (!cancelled) setCorpus({ edition, docs: loaded }); })
      .catch(err => {
        console.error('Error loading texts for search:', err);
        if (!cancelled) setCorpusError(true);
      });
    return () => { cancelled = true; };
  }, [edition, retry]);

  // The indexes of names and places and of terms, matched here as the texts are. If they don't load,
  // they are left unloaded (not empty), and "Try again" tries them again.
  useEffect(() => {
    if (indexEntries) return;
    setIndexFailure(failure => (failure ? 'retrying' : null));
    let cancelled = false;
    loadIndexEntries()
      .then(entries => {
        if (cancelled) return;
        setIndexEntries(entries);
        setIndexFailure(null);
      })
      .catch(err => {
        console.error('Error loading the indexes for search:', err);
        if (cancelled) return;
        refocusIndexes.current = null;
        setIndexFailure('failed');
      });
    return () => { cancelled = true; };
  }, [indexEntries, retry]);

  // Every match, so the counts are true; the list shows them a page at a time. What nothing has as it was typed is
  // looked for as the book spells it, once it is known that the indexes don't have it either.
  const indexesSettled = !!indexEntries || !!indexFailure;
  const { spelling, hits, entries } = useMemo(() => {
    const find = (words: string) => ({
      spelling: words,
      hits: docs && words.length >= 2 ? searchDocs(docs, words) : [],
      entries: indexEntries && words.length >= 2 ? searchIndexEntries(indexEntries, words) : [],
    });
    const typed = find(query);
    if (!docs || !indexesSettled || typed.hits.length || typed.entries.length) return typed;
    const spelled = respelled(query, docs, indexEntries || []);
    return spelled ? find(spelled) : typed;
  }, [docs, indexEntries, indexesSettled, query]);
  const ready = !!docs && (indexesSettled || hits.length > 0);
  const counts = useMemo(() => {
    const byType: Record<SearchType, number> = { orations: 0, letters: 0, sayings: 0 };
    for (const hit of hits) byType[hit.doc.type]++;
    return byType;
  }, [hits]);
  const indexResults = useMemo(() => entries
    .map(entry => indexHit(entry, isArabicQuery(query)))
    .filter((hit): hit is IndexHit => !!hit), [entries, query]);
  const listed = tab === 'all' ? hits : tab === 'indexes' ? [] : hits.filter(hit => hit.doc.type === tab);
  const indexListed = tab === 'indexes' ? indexResults.slice(0, shown) : tab === 'all' ? indexResults.slice(0, INDEX_PREVIEW) : [];
  const left = (tab === 'indexes' ? indexResults.length : listed.length) - shown;
  const editionName = edition ? editionInfo(edition).name : '';

  // A short summary for screen readers, in place of reading out the whole list
  const found = hits.length + indexResults.length;
  const summary = found
    ? `${spelling === query ? '' : `Nothing matches “${query}” exactly. `}${found} ${found === 1 ? 'result' : 'results'} for “${spelling}”`
    : `No results for “${query}”`;
  const status = !query
    ? ''
    : corpusError
      ? 'The texts couldn’t be loaded for searching.'
      : !ready
        ? 'Searching…'
        : indexFailure === 'retrying'
          ? `${summary}. Loading the indexes again…`
          : indexFailure === 'failed'
            ? `${summary}. The indexes couldn’t be loaded.`
            : summary;

  // A status line that appears with its text already in it isn't read out, as when a search from the
  // header opens this page with the texts already loaded. So it starts empty, and the summary is put
  // in a moment after the page opens and after each change. It is emptied first, so that the same
  // words are read out again when they come back (as when "Try again" fails again at once).
  useEffect(() => {
    setAnnounced('');
    const timer = window.setTimeout(() => setAnnounced(status), 150);
    return () => window.clearTimeout(timer);
  }, [status]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const value = input.trim();
    if (value) router.push(`/search?q=${encodeURIComponent(value)}`);
  };

  // Rewrites the address in place: no new history entry, no scrolling, no request to the server
  const updateAddress = (changes: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) params.delete(key);
      else params.set(key, value);
    }
    if (params.toString() !== searchParams.toString()) window.history.replaceState(null, '', `/search?${params}`);
  };

  const chooseTab = (next: Tab) => updateAddress({ tab: next === 'all' ? null : next, n: null });
  const indexesTab = useRef<HTMLButtonElement>(null);
  const showMore = () => updateAddress({ n: String(shown + PAGE) });

  const changeEdition = (next: string) => {
    setPreference('edition', next);
    setChosenEdition(next);
    updateAddress({ n: null });
  };

  // A saved edition the CMS no longer has (renamed or removed) would find nothing. It gives way to
  // the same title as the CMS now writes it, or else to the default edition, and the saved
  // preference is corrected, as on the listing pages.
  useEffect(() => {
    if (!edition || editions.length === 0 || editions.includes(edition)) return;
    const sameTitle = editions.find(title => title.toLowerCase() === edition.toLowerCase());
    changeEdition(sameTitle ?? (editions.includes(DEFAULT_EDITION) ? DEFAULT_EDITION : editions[0]));
  }, [edition, editions]);

  const tryIndexesAgain = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (indexFailure === 'retrying') return;
    // Enter or Space makes a click whose detail (the number of mouse presses) is 0
    refocusIndexes.current = document.activeElement === event.currentTarget ? { preventScroll: event.detail > 0 } : null;
    setRetry(n => n + 1);
  };

  // Only if focus went with the note, so it isn't taken from wherever the reader has moved it since
  useEffect(() => {
    const options = refocusIndexes.current;
    if (!indexEntries || !options) return;
    refocusIndexes.current = null;
    if (!document.activeElement || document.activeElement === document.body) indexesTab.current?.focus(options);
  }, [indexEntries]);

  const tabs: { key: Tab; label: string; count: number | null }[] = [
    // All also lists the index entries above the texts, so it counts them, as the status line does
    { key: 'all', label: 'All', count: found },
    ...SEARCH_TYPES.map(type => ({ key: type as Tab, label: TYPE_LABELS[type].many, count: counts[type] })),
    // Not counted until the indexes have loaded
    { key: 'indexes', label: 'Indexes', count: indexEntries ? indexResults.length : null },
  ];

  return (
    <div className="search-page goldwork-host">
      {/* "God has placed in your hands the keys to his treasury" (Letter 31); "knowledge is treasuries, and its
          keys are questions" (hadith) */}
      <Goldwork className="goldwork--keys" />
      <section className="search-page__hero">
        <p className="search-page__eyebrow">Search</p>
        <h1 className="search-page__title">
          {query ? <>Results for <span className="search-page__query">“{query}”</span></> : 'Search the texts'}
        </h1>
        <div className="search-page__ornament" aria-hidden="true">
          <span /><StarGlyph className="search-page__star" /><span />
        </div>

        <form className="search-page__form" role="search" onSubmit={submit}>
          <SearchIcon className="search-page__form-icon" aria-hidden="true" />
          <input
            ref={box}
            type="search"
            className="search-page__input"
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="In English or Arabic"
            aria-label="Search the orations, letters and sayings"
            dir="auto"
          />
          <button type="submit" className="search-page__submit">Search</button>
        </form>

        {editions.length > 0 && edition && (
          <EditionPicker editions={editions} value={edition} onChange={changeEdition} className="search-page__editions" />
        )}
      </section>

      <p className="sr-only" role="status">{announced}</p>

      <section className="search-page__results">
        {!query ? (
          <div className="search-page__begin">
            <p className="search-page__group-label" id="search-beginnings">Words to begin with</p>
            {/* An edition without a translation has only the Arabic */}
            {(['en', 'ar'] as const).filter(lang => lang === 'ar' || !edition || editionInfo(edition).english).map(lang => (
              <ul
                key={lang}
                className={`search-page__words ${lang === 'ar' ? 'search-page__words--ar' : ''}`}
                aria-labelledby="search-beginnings"
                lang={lang}
                dir={lang === 'ar' ? 'rtl' : 'ltr'}
              >
                {BEGINNINGS[lang].map(word => (
                  <li key={word}><Link href={`/search?q=${encodeURIComponent(word)}`} className="search-page__word">{word}</Link></li>
                ))}
              </ul>
            ))}
            <p className="search-page__note">
              Arabic is matched with or without vowel marks, and English without accents.
            </p>
          </div>
        ) : corpusError ? (
          <div className="search-page__message">
            <p>The texts couldn’t be loaded for searching.</p>
            <button type="button" className="search-page__retry" onClick={() => setRetry(n => n + 1)}>Try again</button>
          </div>
        ) : !ready ? (
          // The filters and the first results as they will stand, still (no hover) until they arrive;
          // the status line above already says it is searching
          <div className="skeleton-region" aria-hidden="true">
            <div className="search-page__tabs" aria-hidden="true">
              {tabs.map(t => (
                <span key={t.key} className={`search-page__tab ${tab === t.key ? 'search-page__tab--active' : ''}`}>
                  {t.label} {t.count !== null && (
                    <span className="search-page__tab-count"><Skeleton inline width="1.1em" height="0.9em" /></span>
                  )}
                </span>
              ))}
            </div>
            <ol className="search-page__list" aria-hidden="true">
              {Array.from({ length: 5 }, (_, i) => (
                <li key={i} className="search-hit">
                  <div className="search-hit__link">
                    <span className="search-hit__meta"><Skeleton inline width="8em" height="0.9em" /></span>
                    <span className="search-hit__heading"><Skeleton inline width="55%" height="0.75em" /></span>
                    <SkeletonText lines={3} className="search-hit__snippet" />
                    <span className="search-hit__go"><Skeleton inline width="3.5em" height="0.9em" /></span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <>
            <div className="search-page__tabs" role="group" aria-label="Filter results">
              {tabs.map(t => (
                <button
                  key={t.key}
                  ref={t.key === 'indexes' ? indexesTab : undefined}
                  type="button"
                  aria-pressed={tab === t.key}
                  className={`search-page__tab ${tab === t.key ? 'search-page__tab--active' : ''}`}
                  onClick={() => chooseTab(t.key)}
                >
                  {t.label} {t.count !== null && <span className="search-page__tab-count">{t.count}</span>}
                </button>
              ))}
            </div>

            {indexFailure && (tab === 'all' || tab === 'indexes') && (
              <div className="search-page__message">
                <p>{indexFailure === 'retrying' ? 'Trying again…' : 'The indexes couldn’t be loaded.'}</p>
                <button
                  type="button"
                  className="search-page__retry"
                  onClick={tryIndexesAgain}
                  // aria-disabled rather than disabled, so the button keeps keyboard focus while it loads
                  aria-disabled={indexFailure === 'retrying'}
                >
                  Try again
                </button>
              </div>
            )}

            {hits.length === 0 && indexResults.length === 0 ? (
              // On the Indexes filter, the note above says all there is to say
              !(indexFailure && tab === 'indexes') && (
                <p className="search-page__message">
                  Nothing in the {editionName} edition matches “{query}”. Try fewer words, or another edition.
                </p>
              )
            ) : (
              <>
                {spelling !== query && (
                  <p className="closest-note">Nothing matches “{query}” exactly. These are for <strong>{spelling}</strong>, as the book spells it.</p>
                )}
                {indexListed.length > 0 && (
                  <div className="search-page__index-hits">
                    <p className="search-page__group-label">In the indexes</p>
                    <ul className="search-page__index-list">
                      {indexListed.map(hit => (
                        <li key={hit.key}>
                          <Link href={hit.href} className="search-page__index-link">
                            <span className="search-page__index-kind">{hit.kind}</span>
                            <span className="search-page__index-word">
                              <MarkedText text={hit.label} ranges={matchesIn(hit.label, spelling)} className="highlight-word" />
                            </span>
                            {hit.arabic && (
                              <span className="search-page__index-arabic" lang="ar" dir="rtl">
                                <MarkedText text={hit.arabic} ranges={matchesIn(hit.arabic, spelling)} className="highlight-word" />
                              </span>
                            )}
                          </Link>
                        </li>
                      ))}
                    </ul>
                    {tab === 'all' && indexResults.length > INDEX_PREVIEW && (
                      <button
                        type="button"
                        className="search-page__index-more"
                        onClick={() => {
                          // The button goes away on the Indexes tab, so focus moves to that tab first
                          indexesTab.current?.focus();
                          chooseTab('indexes');
                        }}
                      >
                        All {indexResults.length} in the indexes <ArrowRight aria-hidden="true" />
                      </button>
                    )}
                  </div>
                )}

                {tab !== 'indexes' && (
                  <ol className="search-page__list">
                    {listed.slice(0, shown).map(hit => {
                      const label = TYPE_LABELS[hit.doc.type].one;
                      const number = hit.doc.number.split('.').slice(1).join('.') || hit.doc.number;
                      const { heading, line, field } = resultLines(hit, spelling);
                      return (
                        <li key={`${hit.doc.type}-${hit.doc.id}`} className="search-hit">
                          <Link href={resultHref(hit, edition)} className="search-hit__link">
                            <span className="search-hit__meta">
                              {label} {number}
                              {field?.paragraph && <span className="search-hit__para"> · ¶ {field.paragraph}</span>}
                            </span>
                            {hit.doc.heading && <span className="search-hit__heading"><MarkedParts parts={heading} /></span>}
                            {line.length > 0 && (
                              <span
                                className={`search-hit__snippet ${field?.lang === 'ar' ? 'search-hit__snippet--ar' : ''}`}
                                lang={field?.lang}
                                dir={field?.lang === 'ar' ? 'rtl' : 'ltr'}
                              >
                                <MarkedParts parts={line} />
                              </span>
                            )}
                            <span className="search-hit__go">Read <ArrowRight aria-hidden="true" /></span>
                          </Link>
                        </li>
                      );
                    })}
                  </ol>
                )}

                {left > 0 && (
                  <button type="button" className="search-page__more" onClick={showMore}>
                    Show more ({left} left)
                  </button>
                )}
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}
