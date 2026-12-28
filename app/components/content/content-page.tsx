'use client';
import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { SlidersHorizontal, Search, Hash } from 'lucide-react';
import SidebarFilter from '@/app/components/sidebar-filter';
import { Skeleton, SkeletonRegion } from '@/app/components/skeleton';
import ContentListing from './content-listing';
import { ListItemSkeletons } from './content-skeletons';
import { postsApi, type Post, type Edition, type TextType } from '@/api/posts';

import { normalizeTextForSearch } from '@/app/utils/text-formatting';
import { textPreview } from '@/app/utils/cms-text';
import { getPreference, setPreference, parseDisplayMode, type DisplayMode } from '@/app/utils/preferences';
import { editionInfo } from '@/app/utils/editions';
import { Input } from '@/app/components/ui';

interface ContentPageConfig {
  contentType: 'orations' | 'letters' | 'sayings';
  title: string;
  subtitle: string;
  tocArabic?: string;
  tocEnglish?: string;
}

interface ContentPageProps {
  config: ContentPageConfig;
}

const TEXT_TYPES: Record<ContentPageConfig['contentType'], TextType> = { orations: 'Oration', letters: 'Letter', sayings: 'Saying' };
const PAGE_SIZE = 15;

/** A text's number as readers know it: 5 for "1.5" */
const numberOf = (post: Post) => {
  const parts = (post.sermonNumber || '').split('.');
  return parseInt(parts.length > 1 ? parts[1] : parts[0], 10) || 0;
};

const sortTexts = (texts: Post[], sort: string) =>
  [...texts].sort((a, b) => (sort === 'sermon-desc' ? numberOf(b) - numberOf(a) : numberOf(a) - numberOf(b)));

// What is drawn beside each title, from what the Imam says of it (Nahj al-Balaghah, Sayings 351, 287 and 133):
// the pulpit he "rarely ascended ... without opening with these lines"; "your letter your most effective
// spokesman"; "these hearts are like vessels, and the best are those that best receive and store"
const DRAWINGS = { orations: 'minbar', letters: 'letter', sayings: 'vessels' };

// The page's title and the chapter heading it opens with, which need nothing from the CMS, so the
// page has them while it loads too
function ContentPageIntro({ config }: ContentPageProps) {
  return (
    <>
      <div className="content-page__header">
        <span className={`goldwork goldwork--heading goldwork--${DRAWINGS[config.contentType]}`} aria-hidden="true" />
        <h1 className="content-page__title">{config.title}</h1>
        <p className="content-page__subtitle">
          {config.subtitle}
        </p>
        <div className="content-page__accent" />
      </div>

      {(config.tocArabic || config.tocEnglish) && (
        <div className="content-page__toc">
          {config.tocArabic && (
            <h2 className="content-page__toc-arabic font-taha" dir="rtl">
              {config.tocArabic}
            </h2>
          )}
          {config.tocEnglish && (
            <p className="content-page__toc-english">
              {config.tocEnglish}
            </p>
          )}
        </div>
      )}
    </>
  );
}

function ContentPageContent({ config }: ContentPageProps) {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [searchTerm, setSearchTerm] = useState(() => searchParams.get('search') || '');
  const [appliedSearchTerm, setAppliedSearchTerm] = useState(() => searchParams.get('search') || '');
  // URL params win, then the user's saved preferences, then defaults
  const resolveSort = (value: string | null) => value || getPreference('sort') || 'sermon-asc';
  const resolveEdition = (value: string | null) => value || getPreference('edition') || 'Qutbuddin';
  const resolveDisplay = (value: string | null): DisplayMode =>
    parseDisplayMode(value) || parseDisplayMode(getPreference('display')) || 'both';

  const [sortBy, setSortBy] = useState(() => resolveSort(searchParams.get('sort')));
  const [selectedEdition, setSelectedEdition] = useState(() => resolveEdition(searchParams.get('edition')));
  const [displayMode, setDisplayMode] = useState<DisplayMode>(() => resolveDisplay(searchParams.get('display')));

  const handleSortChange = (value: string) => {
    setSortBy(value);
    setPreference('sort', value);
  };

  const handleDisplayModeChange = (value: DisplayMode) => {
    setDisplayMode(value);
    setPreference('display', value);
  };

  // Changing the edition reloads the list (see the sortBy/selectedEdition effect below).
  // null until loaded; the first content load waits for it so a saved edition that was
  // renamed or removed in Strapi can be replaced before it's used.
  const [editions, setEditions] = useState<Edition[] | null>(null);
  useEffect(() => {
    postsApi.getEditions()
      .then(res => setEditions(res.data || []))
      .catch((err) => { console.error(err); setEditions([]); });
  }, []);

  const handleEditionChange = (value: string) => {
    setSelectedEdition(value);
    setPreference('edition', value);
  };
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [goToValue, setGoToValue] = useState('');
  // The number last asked for, when the edition has no text with it
  const [goToMissing, setGoToMissing] = useState<number | null>(null);
  const [content, setContent] = useState<Post[]>([]);
  const [allContent, setAllContent] = useState<Post[]>([]);
  // The edition the last load found none of these in (one still being added): a message, not an
  // error. Kept as the edition, so the message only ever names the edition that was looked at.
  const [emptyEdition, setEmptyEdition] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(() => {
    const page = searchParams.get('page');
    return page ? parseInt(page, 10) : 1;
  });
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isRestoringState, setIsRestoringState] = useState(false);

  const aboutEditionHref = selectedEdition && editions !== null
    ? `/editions/about?edition=${encodeURIComponent(selectedEdition)}`
    : '/editions/about';

  const updateUrlParams = (page?: number, search?: string, sort?: string, edition?: string, display?: string) => {
    const params = new URLSearchParams();

    // Use current state if parameters not provided
    const currentSearch = search !== undefined ? search : appliedSearchTerm;
    const currentSort = sort !== undefined ? sort : sortBy;
    const currentEdition = edition !== undefined ? edition : selectedEdition;
    const currentPageNum = page !== undefined ? page : currentPage;
    const currentDisplay = display !== undefined ? display : displayMode;

    if (currentPageNum && currentPageNum !== 1) {
      params.set('page', currentPageNum.toString());
    }

    if (currentSearch && currentSearch !== '') {
      params.set('search', currentSearch);
    }

    if (currentSort && currentSort !== '') {
      params.set('sort', currentSort);
    }

    if (currentEdition && currentEdition !== '') {
      params.set('edition', currentEdition);
    }

    if (currentDisplay && currentDisplay !== 'both') {
      params.set('display', currentDisplay);
    }

    const queryString = params.toString();
    const newUrl = queryString ? `/${config.contentType}?${queryString}` : `/${config.contentType}`;

    // Use window.history.pushState to avoid unnecessary re-renders
    window.history.pushState(null, '', newUrl);
  };

  const clientSideSearchFilter = (posts: Post[], searchQuery: string): Post[] => {
    if (!searchQuery || searchQuery.trim() === '') {
      return posts;
    }

    const query = normalizeTextForSearch(searchQuery);

    return posts.filter(post => {
      if (normalizeTextForSearch(post.title || '').includes(query)) return true;

      if (normalizeTextForSearch(post.heading || '').includes(query)) return true;

      if (post.translations && Array.isArray(post.translations)) {
        const matchesTranslation = post.translations.some(trans =>
          normalizeTextForSearch(trans.text || '').includes(query)
        );
        if (matchesTranslation) return true;
      }

      if (post.paragraphs && Array.isArray(post.paragraphs)) {
        const matchesArabic = post.paragraphs.some(para =>
          normalizeTextForSearch(para.arabic || '').includes(query)
        );
        if (matchesArabic) return true;

        const matchesParaTranslations = post.paragraphs.some(para =>
          para.translations?.some(trans =>
            normalizeTextForSearch(trans.text || '').includes(query)
          )
        );
        if (matchesParaTranslations) return true;
      }

      return false;
    });
  };

  // Every text of an edition: as a list shows them, or, to search in, with all their words. The
  // answers are kept (lib/api/api.ts), so asking again costs nothing.
  const fetchTexts = (edition: string, forSearch: boolean) =>
    postsApi.getTexts(TEXT_TYPES[config.contentType], edition, { full: forSearch });

  // Asked for at once, while the editions load (the first load, below, waits for those)
  useEffect(() => {
    fetchTexts(selectedEdition, !!appliedSearchTerm).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Puts a page of the texts on screen, or adds it to those there (at the end of the list, on phones) */
  const showPage = (texts: Post[], asked: number, append = false) => {
    const pages = Math.ceil(texts.length / PAGE_SIZE);
    const page = Math.min(Math.max(asked, 1), Math.max(pages, 1));
    const onPage = texts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    setAllContent(texts);
    setContent(before => (append ? [...before, ...onPage] : onPage));
    setCurrentPage(page);
    setTotalPages(pages);
    setTotal(texts.length);
    setHasNextPage(page < pages);
  };

  // A load of a new list supersedes any still under way: their responses are dropped when they
  // arrive. So a slow one (another edition's, or the list from before Back) can't replace the list
  // asked for since, say its edition is empty, or change the address back.
  const loadSeq = useRef(0);

  // The edition and sort are passed in where they are being set in the same step (Back and
  // Forward), since this render's state still holds the previous ones
  const loadContent = async (
    page = 1,
    search = '',
    updateUrl = true,
    forceFullLoad = false,
    edition = selectedEdition,
    sort = sortBy
  ) => {
    const seq = ++loadSeq.current;
    const superseded = () => seq !== loadSeq.current;
    try {
      if (content.length > 0 && !forceFullLoad) {
        setIsTransitioning(true);
      } else {
        setLoading(true);
        setIsTransitioning(false);
      }
      setError(null);
      setGoToMissing(null);

      const texts = await fetchTexts(edition, !!search);
      if (superseded()) return;
      setEmptyEdition(texts.length === 0 ? edition : null);
      showPage(sortTexts(search ? clientSideSearchFilter(texts, search) : texts, sort), page);

      // Update URL after state updates
      if (updateUrl) {
        updateUrlParams(page, search, sort, edition, displayMode);
      }
    } catch (err) {
      // A superseded load's failure doesn't replace the list that took its place
      if (superseded()) return;
      let errorMessage = 'An unexpected error occurred';

      if (err instanceof Error) {
        if (err.message.includes('timeout')) {
          errorMessage = 'Request timeout. The server took too long to respond. Please try again.';
        } else if (err.message.includes('Network Error')) {
          errorMessage = 'Network error. Please check your internet connection.';
        } else {
          errorMessage = err.message;
        }
      }

      setError(`Failed to load ${config.contentType}: ${errorMessage}`);
      console.error(`Error loading ${config.contentType}:`, err);

      setContent([]);
    } finally {
      // Smooth transition timing. Left to the load that superseded this one (if any), which is
      // still under way.
      setTimeout(() => {
        if (superseded()) return;
        setLoading(false);
        setIsTransitioning(false);
      }, 150);
    }
  };

  const handleLoadMore = () => {
    if (hasNextPage) {
      showPage(allContent, currentPage + 1, true);
    }
  };

  /** What part of the list is on screen (on phones it grows from where it was opened) */
  const showing = () => {
    if (content.length >= total) return `Showing ${total === 1 ? `1 ${TEXT_TYPES[config.contentType].toLowerCase()}` : `all ${total} ${config.contentType}`}`;
    const last = Math.min(currentPage * PAGE_SIZE, total);
    return `Showing ${last - content.length + 1}–${last} of ${total} ${config.contentType}`;
  };

  // Sync URL params to state when navigating back (e.g., browser back button)
  useEffect(() => {
    const page = searchParams.get('page');
    const search = searchParams.get('search');
    const sort = searchParams.get('sort');
    const edition = searchParams.get('edition');
    const display = searchParams.get('display');

    const urlPage = page ? parseInt(page, 10) : 1;
    const urlSearch = search || '';
    const urlSort = resolveSort(sort);
    const urlEdition = resolveEdition(edition);
    const urlDisplay = resolveDisplay(display);

    // Check if URL params differ from current state
    const stateChanged =
      urlPage !== currentPage ||
      urlSearch !== searchTerm ||
      urlSort !== sortBy ||
      urlEdition !== selectedEdition ||
      urlDisplay !== displayMode;

    if (isInitialized && stateChanged) {
      // User navigated back/forward, restore state from URL
      setIsRestoringState(true);
      setSearchTerm(urlSearch);
      setAppliedSearchTerm(urlSearch);
      setSortBy(urlSort);
      setSelectedEdition(urlEdition);
      setDisplayMode(urlDisplay);
      setCurrentPage(urlPage);

      // Load content with URL parameters (the edition and sort too: the state set above isn't
      // visible to this render's loadContent)
      loadContent(urlPage, urlSearch, false, false, urlEdition, urlSort).finally(() => {
        setIsRestoringState(false);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Initial load, once the editions are known
  useEffect(() => {
    if (isInitialized || editions === null) return;
    if (editions.length > 0 && !editions.some(ed => ed.title === selectedEdition)) {
      const fallback = editions.find(ed => ed.title === 'Qutbuddin')?.title || editions[0].title;
      handleEditionChange(fallback); // re-runs this effect with the valid edition
      return;
    }
    const urlSearch = searchParams.get('search') || '';
    const urlPage = searchParams.get('page') ? parseInt(searchParams.get('page')!, 10) : 1;
    setAppliedSearchTerm(urlSearch);
    loadContent(urlPage, urlSearch, false).finally(() => {
      setIsInitialized(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editions, selectedEdition]);

  // Manual search handler (triggered by search button)
  const handleSearch = () => {
    setCurrentPage(1);
    setAllContent([]); // Clear cached content to force fresh search
    setAppliedSearchTerm(searchTerm);
    loadContent(1, searchTerm);
  };

  // Handle sort changes
  useEffect(() => {
    if (!isInitialized || isRestoringState) return;

    setCurrentPage(1);
    setLoading(true);
    setContent([]);
    setAllContent([]);

    loadContent(1, appliedSearchTerm, true, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortBy, selectedEdition]);

  useEffect(() => {
    if (!isInitialized || isRestoringState) return;
    updateUrlParams(currentPage, undefined, undefined, undefined, displayMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayMode]);

  // Arabic-only editions (e.g. Attar) have no English headings or translations. Until content
  // loads, assume English is available so the option doesn't flicker away.
  const englishAvailable = content.length === 0 || content.some(item => {
    const { heading, english } = textPreview(item);
    return !!heading || !!english;
  });
  // A saved "English Only" preference would show empty cards here, so fall back to both
  // without overwriting the preference (it applies again on editions with English)
  const effectiveDisplayMode: DisplayMode = !englishAvailable && displayMode === 'english-only' ? 'both' : displayMode;

  const sortOptions = [
    { value: 'sermon-asc', label: 'Number (Ascending)' },
    { value: 'sermon-desc', label: 'Number (Descending)' },
    { value: 'relevance', label: 'Relevance' }
  ];

  const handlePageChange = (page: number) => {
    showPage(allContent, page);
    updateUrlParams(page, appliedSearchTerm, sortBy, selectedEdition, displayMode);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Finds a text by its number, among those listed or, if a search left it out, in the whole edition
  const handleGoToNumber = async (number: number) => {
    setGoToMissing(null);
    setIsTransitioning(true);
    try {
      let texts = allContent;
      let search = appliedSearchTerm;
      if (search && !texts.some(text => numberOf(text) === number)) {
        texts = sortTexts(await fetchTexts(selectedEdition, false), sortBy);
        search = '';
      }
      const index = texts.findIndex(text => numberOf(text) === number);
      if (index === -1) {
        setGoToMissing(number);
        return;
      }
      setSearchTerm(search);
      setAppliedSearchTerm(search);
      const page = Math.floor(index / PAGE_SIZE) + 1;
      showPage(texts, page);
      updateUrlParams(page, search, sortBy, selectedEdition, displayMode);

      // Once its row is there, to it, with a ring round it for a moment
      const scrollToRow = (attempts = 0) => {
        const row = document.getElementById(`listing-${number}`);
        if (row) {
          row.scrollIntoView({ behavior: 'smooth', block: 'center' });
          row.classList.add('ring-2', 'ring-[var(--color-primary)]', 'ring-offset-2');
          setTimeout(() => row.classList.remove('ring-2', 'ring-[var(--color-primary)]', 'ring-offset-2'), 2000);
        } else if (attempts < 20) {
          setTimeout(() => scrollToRow(attempts + 1), 100);
        }
      };
      setTimeout(scrollToRow, 50);
    } catch (err) {
      console.error(`Error going to number ${number}:`, err);
    } finally {
      setIsTransitioning(false);
    }
  };

  if (error) {
    return (
      <div className="content-details-page content-page__error">
        <div className="content-page__error-center">
          <h2 className="content-page__error-title">Error Loading {config.title}</h2>
          <p className="content-page__error-message">{error}</p>
          <button
            onClick={() => loadContent()}
            className="content-error-button"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="content-page">
      <div className="content-page__container">
        {/* Header */}
        <ContentPageIntro config={config} />

        <div className="content-page__edition-bar">
          <span className="content-page__edition-label">
            {/* A placeholder for the name until editions load: nothing edition-specific before then,
                as the server can't read the saved preference */}
            Edition: <span className="content-page__edition-name">{editions === null ? <Skeleton inline width="5em" /> : selectedEdition}</span>
          </span>
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="content-page__edition-link"
          >
            Change
          </button>
          <Link href={aboutEditionHref} className="content-page__edition-link">
            About this edition
          </Link>
        </div>

        {/* Sidebar Filter - rendered as overlay modal */}
        <SidebarFilter
          sortBy={sortBy}
          setSortBy={handleSortChange}
          sortOptions={sortOptions}
          displayMode={effectiveDisplayMode}
          setDisplayMode={handleDisplayModeChange}
          selectedEdition={selectedEdition}
          onEditionChange={handleEditionChange}
          englishAvailable={englishAvailable}
          isOpen={sidebarOpen}
          setIsOpen={setSidebarOpen}
        />

        {/* Filter Bar */}
        <div className="filter-bar">
          <div className="filter-bar__corner-accent--top-left" />
          <div className="filter-bar__corner-accent--bottom-right" />

          <div className="filter-bar__row">
            <div className="filter-bar__search-group">
              <div className="filter-bar__search-input-wrap">
                <Input
                  placeholder={`Search ${config.contentType}, topics, or keywords...`}
                  value={searchTerm}
                  onChange={(e: any) => setSearchTerm(e.target.value)}
                  onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
                    if (e.key === 'Enter') handleSearch();
                  }}
                  icon={<Search className="w-5 h-5" />}
                />
              </div>
              <button onClick={handleSearch} className="filter-bar__search-btn" aria-label="Search">
                <Search className="w-4 h-4" />
                <span className="filter-bar__search-btn-text">Search</span>
              </button>
            </div>

            <div className="filter-bar__controls">
              <form
                className="filter-bar__goto-wrap"
                onSubmit={(e) => {
                  e.preventDefault();
                  const num = parseInt(goToValue, 10);
                  if (num > 0) {
                    handleGoToNumber(num);
                    setGoToValue('');
                  }
                }}
              >
                <div className="filter-bar__goto-icon">
                  <Hash className="w-5 h-5 text-[var(--color-warm-gray)]" />
                </div>
                <input
                  type="number"
                  min="1"
                  placeholder="Go to #"
                  aria-label="Go to number"
                  value={goToValue}
                  onChange={(e) => setGoToValue(e.target.value)}
                  className="filter-bar__goto-input"
                />
                <button
                  type="submit"
                  disabled={!goToValue || parseInt(goToValue, 10) <= 0}
                  className="filter-bar__goto-btn"
                >
                  Go
                </button>
              </form>

              <button
                type="button"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="filter-bar__filters-btn"
                aria-label="Open filters"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>Filters</span>
              </button>
            </div>
          </div>

          <p role="status" className="filter-bar__status">
            {goToMissing !== null && `The ${editionInfo(selectedEdition).name} edition has no ${TEXT_TYPES[config.contentType]} ${goToMissing}.`}
          </p>
        </div>

        <div className="content-page__body">
          {(isTransitioning || loading) && (
            <div className="content-page__loading-bar">
              <div className="content-page__loading-bar-fill" />
            </div>
          )}

          {emptyEdition === selectedEdition && !loading ? (
            <p className="content-page__empty">
              No {config.contentType} in the {editionInfo(selectedEdition).name} edition yet.
            </p>
          ) : appliedSearchTerm && total === 0 && !loading && !isTransitioning ? (
            <p className="content-page__empty">
              No {config.contentType} in the {editionInfo(selectedEdition).name} edition match “{appliedSearchTerm}”.{' '}
              <Link href={`/search?q=${encodeURIComponent(appliedSearchTerm)}`} className="content-page__edition-link">
                Search the whole book
              </Link>
            </p>
          ) : (
            <ContentListing
              content={content}
              onPageChange={handlePageChange}
              onLoadMore={handleLoadMore}
              loading={loading}
              currentPage={currentPage}
              totalPages={totalPages}
              title={config.title}
              subtitle={showing()}
              contentType={config.contentType}
              hasNextPage={hasNextPage}
              isTransitioning={isTransitioning}
              displayMode={effectiveDisplayMode}
              listingParams={{
                page: currentPage > 1 ? currentPage.toString() : '',
                search: appliedSearchTerm,
                sort: sortBy,
                edition: selectedEdition,
                display: effectiveDisplayMode
              }}
              showTopPagination={true}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// Until the page can read its address (the edition, sort and page in it), it is as it will be while
// the list loads: the title and chapter heading, then placeholders for the edition line, the search
// and filters bar, and the list
function ContentPageFallback({ config }: ContentPageProps) {
  return (
    <div className="content-page">
      <div className="content-page__container">
        <ContentPageIntro config={config} />

        <SkeletonRegion label={`Loading the ${config.contentType}`}>
          {/* Edition, Change, About this edition */}
          <div className="content-page__edition-bar">
            <span><Skeleton inline width="9em" /></span>
            <span><Skeleton inline width="3.75em" /></span>
            <span><Skeleton inline width="8.5em" /></span>
          </div>

          <div className="filter-bar">
            <div className="filter-bar__corner-accent--top-left" />
            <div className="filter-bar__corner-accent--bottom-right" />

            <div className="filter-bar__row">
              <div className="filter-bar__search-group">
                <div className="filter-bar__search-input-wrap">
                  <Skeleton height="3.125rem" />
                </div>
                <Skeleton width="3.5rem" height="3.125rem" />
              </div>

              {/* Go to # and Filters: the bar's width on a phone, their own beside the search */}
              <div className="filter-bar__controls">
                <Skeleton height="3.125rem" style={{ minWidth: '10.5rem' }} />
                <Skeleton height="3.125rem" style={{ minWidth: '6.5rem' }} />
              </div>
            </div>
          </div>

          <div className="content-page__body">
            <div className="content-page__loading-bar">
              <div className="content-page__loading-bar-fill" />
            </div>

            <div className="content-listing__wrapper">
              <div className="content-listing__header">
                <p className="content-listing__subtitle">
                  <Skeleton inline width="12em" />
                </p>
              </div>
              <ListItemSkeletons />
            </div>
          </div>
        </SkeletonRegion>
      </div>
    </div>
  );
}


export default function ContentPage({ config }: ContentPageProps) {
  return (
    <Suspense fallback={<ContentPageFallback config={config} />}>
      <ContentPageContent config={config} />
    </Suspense>
  );
}
