'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { X, Book, Scale } from 'lucide-react';
import { religiousConceptsApi, ReligiousConcept, ReligiousConceptsFilters } from '@/api';
import { Button, Input } from '@/app/components/ui';
import { Pagination, AlphabetChips } from '@/app/components/content-widgets';
import { IndexListingSkeleton } from '@/app/components/indexes/index-skeletons';
import { RowEnd, Showing, entryLetter } from '@/app/components/indexes/index-row';
import { normalizeForSort, normalizeArabic } from '@/app/utils/text-formatting';

export default function ReligiousConceptsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const page = parseInt(searchParams.get('page') || '1');
  const appliedFilters: ReligiousConceptsFilters = {
    word_arabic: searchParams.get('word_arabic') || '',
    startsWith_arabic: searchParams.get('startsWith_arabic') || '',
    language: 'Arabic',
  };

  const [allItems, setAllItems] = useState<ReligiousConcept[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<ReligiousConceptsFilters>(appliedFilters);

  useEffect(() => {
    setFilters({
      word_arabic: searchParams.get('word_arabic') || '',
      startsWith_arabic: searchParams.get('startsWith_arabic') || '',
      language: 'Arabic',
    });
  }, [searchParams]);

  const pageSize = 20;

  // Initialize: Fetch ALL items once
  useEffect(() => {
    const fetchAllData = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await religiousConceptsApi.getAllReligiousConcepts();
        setAllItems(data);
      } catch (err) {
        setError('Failed to load religious concepts. Please try again later.');
        console.error('Error fetching religious concepts:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAllData();
  }, []);

  // Local Filter Logic
  const filteredItems = React.useMemo(() => {
    let result = [...allItems];

    const { word_arabic, startsWith_arabic } = appliedFilters;

    // Language Filter - Force Arabic
    result = result.filter(item => item.word_arabic && item.word_arabic.trim() !== '');

    // Search Filter
    if (word_arabic) {
      const q = normalizeArabic(word_arabic);
      result = result.filter(item => normalizeArabic(item.word_arabic).includes(q));
    }

    // Alphabet Filter
    if (startsWith_arabic) {
      result = result.filter(item => normalizeArabic(item.word_arabic).startsWith(startsWith_arabic));
    }

    // Sort Alphabetically
    result.sort((a, b) => {
      const wordA = a.word_arabic || '';
      const wordB = b.word_arabic || '';
      
      return normalizeForSort(wordA).localeCompare(normalizeForSort(wordB), 'ar');
    });

    return result;
  }, [allItems, appliedFilters]);

  // Pagination totals
  const total = filteredItems.length;
  const totalPages = Math.ceil(total / pageSize);
  const items = filteredItems.slice((page - 1) * pageSize, page * pageSize);

  const handleApplyFilters = (newFilters?: ReligiousConceptsFilters) => {
    const filtersToUse = newFilters || filters;
    const params = new URLSearchParams();
    if (filtersToUse.word_arabic) params.set('word_arabic', filtersToUse.word_arabic);
    if (filtersToUse.startsWith_arabic) params.set('startsWith_arabic', filtersToUse.startsWith_arabic);
    params.set('language', 'Arabic');

    params.set('page', '1');
    if (params.toString() !== searchParams.toString()) {
      router.replace(`${pathname}?${params.toString()}`);
    }
  };

  useEffect(() => {
    // Only reset to page 1 when a filter actually changed (not on page changes)
    const filtersChanged = (Object.keys(filters) as (keyof typeof filters)[])
      .some(key => (filters[key] ?? "") !== (appliedFilters[key] ?? ""));
    if (!filtersChanged) return;

    const timeout = window.setTimeout(() => {
      handleApplyFilters(filters);
    }, 500);
    return () => window.clearTimeout(timeout);
  }, [filters]);

  const handleClearFilters = () => {
    setFilters({
      word_arabic: '',
      startsWith_arabic: '',
      language: 'Arabic',
    });
    router.push(pathname);
  };

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', newPage.toString());
    router.push(`${pathname}?${params.toString()}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hasActiveFilters = appliedFilters.word_arabic || appliedFilters.startsWith_arabic;

  const handleLetterSelect = (letter: string) => {
    const updatedFilters = { ...filters };
    updatedFilters.startsWith_arabic = letter;
    setFilters(updatedFilters);
    handleApplyFilters(updatedFilters);
  };

  // The letters some concept begins with, so that none of the others leads to an empty list
  const hasLetter = (letter: string) => allItems.length === 0 || allItems.some(item =>
    normalizeArabic(item.word_arabic || '').startsWith(letter)
  );

  // The table's columns and header, the same while the concepts load
  const tableCols = (
    <>
      <col className="index-content__col-sm" />
      <col className="index-content__col-fifth" />
      <col />
    </>
  );
  const tableHead = (
    <>
      <th className="index-content__th index-content__th--right">Section</th>
      <th className="index-content__th index-content__th--right index-content__th--nowrap">Arabic</th>
      <th className="index-content__th index-content__th--end">References</th>
    </>
  );

  return (
    <div className="index-content goldwork-host">
      {/* "Justice means balanced behavior" (Saying 216) */}
      <span className="goldwork goldwork--balance" aria-hidden="true" />
      {/* Hero Section */}
      <div className="index-content__hero">
        <div className="index-content__container">
          <div className="index-content__header">
            <div className="index-content__icon-box">
              <Scale className="w-6 h-6" />
            </div>
            <h1 className="index-content__title">
              Index of Religious &amp; Ethical Concepts
            </h1>
          </div>
          <p className="index-content__subtitle">
            Explore the religious and ethical concepts found in Nahj al-Balaghah
          </p>
        </div>
      </div>

      <div className="index-content__body">
        {/* Filter Section */}
        <div className="index-content__filter-wrapper">
          <div className="index-content__filter-panel">
            <div className="index-content__corner-tl" />
            <div className="index-content__corner-br" />

            <div className="index-content__filter-inner">
              <div className="index-content__filter-header">
                <h2 className="index-content__filter-title">Filters</h2>
                {hasActiveFilters && (
                  <Button
                    onClick={handleClearFilters}
                    variant='outlined'
                    size='sm'
                    icon={<X className="w-4 h-4" />}
                  >
                    Clear Filters
                  </Button>
                )}
              </div>

              <div className="index-content__filter-grid-2">
                <Input
                  label="Arabic Word"
                  placeholder="ابحث بالعربية…"
                  value={filters.word_arabic}
                  onChange={(e) => setFilters({ ...filters, word_arabic: e.target.value })}
                  className="text-align-right font-taha"
                  dir="rtl"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Alphabet Chips */}
        <div className="index-content__alphabet">
          <AlphabetChips
            selectedLetter={filters.startsWith_arabic || ''}
            onSelectLetter={handleLetterSelect}
            language="Arabic"
            hasLetter={hasLetter}
          />
        </div>

        {/* Results */}
        <div>
          {loading ? (
            <IndexListingSkeleton
              label="Loading the religious and ethical concepts"
              cols={tableCols}
              head={tableHead}
              dir="rtl"
              badge
            />
          ) : error ? (
            <div className="index-content__state-wrapper">
              <div className="index-content__state-card">
                <div className="index-content__corner-tl" />
                <div className="index-content__corner-br" />
                <div className="index-content__error-icon">
                  <X className="w-12 h-12" />
                </div>
                <h3 className="index-content__state-heading">Error</h3>
                <p className="index-content__state-text">{error}</p>
                <Button onClick={() => window.location.reload()} variant='solid' className="index-content__retry-btn">
                  Try Again
                </Button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="index-content__state-wrapper">
              <div className="index-content__state-card">
                <div className="index-content__corner-tl" />
                <div className="index-content__corner-br" />
                <div className="index-content__empty-icon">
                  <Book className="w-16 h-16" />
                </div>
                <h3 className="index-content__state-heading">No Results Found</h3>
                <p className="index-content__state-text">Try adjusting your filters or search criteria.</p>
              </div>
            </div>
          ) : (
            <>
              <div className="index-content__results-bar">
                <div className="index-content__results-count">
                  <Showing page={page} pageSize={pageSize} total={total} of={['concept', 'concepts']} />
                </div>
                {totalPages > 1 && (
                  <Pagination
                    currentPage={page}
                    totalPages={totalPages}
                    onPageChange={handlePageChange}
                    loading={loading}
                    showRange={false}
                  />
                )}
              </div>
              {/* Desktop Table */}
              <div className="index-content__desktop-only">
                <div className="index-content__table-card">
                  <div className="index-content__corner-tl" />
                  <div className="index-content__corner-br" />
                  <div className="index-content__table-scroll">
                    <table className="index-content__table" dir="rtl">
                      <colgroup>{tableCols}</colgroup>
                      <thead className="index-content__thead">
                        <tr>{tableHead}</tr>
                      </thead>
                      <tbody className="index-content__tbody">
                        {items.map((item) => {
                          const name = item.word_arabic;
                          const refs = item.text_numbers?.map(t => t.value).join(',') || '';
                          const targetUrl = name
                            ? `/indexes/religious-concepts/${encodeURIComponent(name)}${refs ? `?refs=${encodeURIComponent(refs)}` : ''}`
                            : '#';

                          return (
                            <tr
                              key={item.id}
                              className="index-content__tr"
                              onClick={() => name && router.push(targetUrl)}
                            >
                              <td className="index-content__td">
                                <div className="index-content__section-badge--alt">
                                  {entryLetter(item.word_arabic, item.section)}
                                </div>
                              </td>
                              <td className="index-content__td index-content__td--right" dir="rtl">
                                <Link href={targetUrl} onClick={event => event.stopPropagation()} className="index-content__cell-word font-taha">
                                  {item.word_arabic || '–'}
                                </Link>
                              </td>
                              <td className="index-content__td">
                                <RowEnd references={item.text_numbers} arabic />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
              {/* Mobile Cards */}
              <div className="index-content__mobile-only">
                {items.map((item) => {
                  const name = item.word_arabic;
                  const refs = item.text_numbers?.map(t => t.value).join(',') || '';
                  const targetUrl = name
                    ? `/indexes/religious-concepts/${encodeURIComponent(name)}${refs ? `?refs=${encodeURIComponent(refs)}` : ''}`
                    : '#';

                  return (
                    <Link
                      key={item.id}
                      href={targetUrl}
                      className="index-content__mobile-card"
                      dir="rtl"
                    >
                      <div className="index-content__corner-tl--hover" />
                      <div className="index-content__corner-br--hover" />
                      <div className="index-content__mobile-card-inner">
                        <div className="index-content__mobile-card-content">
                          <div className="index-content__mobile-card-word font-taha" dir="rtl">
                            {item.word_arabic || '-'}
                          </div>
                        </div>
                        <RowEnd references={item.text_numbers} arabic />
                      </div>
                    </Link>
                  );
                })}
              </div>
              {totalPages > 1 && (
                <div className="index-content__pagination">
                  <Pagination
                    currentPage={page}
                    totalPages={totalPages}
                    onPageChange={handlePageChange}
                    loading={loading}
                    showRange={false}
                    label="Pages, below the list"
                  />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
