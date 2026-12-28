'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { X, Book, Languages } from 'lucide-react';
import { indexTermsApi, IndexTerm, IndexTermsFilters } from '@/api';
import { Button, Input } from '@/app/components/ui';
import { Pagination, AlphabetChips } from '@/app/components/content-widgets';
import { IndexListingSkeleton } from '@/app/components/indexes/index-skeletons';
import { RowEnd, Showing } from '@/app/components/indexes/index-row';
import { normalizeForSort } from '@/app/utils/text-formatting';

export default function IndexTermsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const page = parseInt(searchParams.get('page') || '1');
  const appliedFilters: IndexTermsFilters = {
    word_english: searchParams.get('word_english') || '',
    startsWith_english: searchParams.get('startsWith_english') || '',
    language: 'English',
  };

  const [allTerms, setAllTerms] = useState<IndexTerm[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<IndexTermsFilters>(appliedFilters);

  useEffect(() => {
    setFilters({
      word_english: searchParams.get('word_english') || '',
      startsWith_english: searchParams.get('startsWith_english') || '',
      language: 'English',
    });
  }, [searchParams]);

  const pageSize = 20;

  // Initialize: Fetch ALL items once
  useEffect(() => {
    const fetchAllData = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await indexTermsApi.getAllIndexTerms();
        setAllTerms(data);
      } catch (err) {
        setError('Failed to load index terms. Please try again later.');
        console.error('Error fetching index terms:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAllData();
  }, []);

  // Local Filter Logic
  const filteredTerms = React.useMemo(() => {
    let result = [...allTerms];

    const { word_english, startsWith_english } = appliedFilters;

    result = result.filter(item => item.word_english && item.word_english.trim() !== '');

    // Search Filter
    if (word_english) {
      const q = word_english.toLowerCase();
      result = result.filter(item => item.word_english.toLowerCase().includes(q));
    }

    // Alphabet Filter
    if (startsWith_english) {
      const letter = startsWith_english.toLowerCase();
      result = result.filter(item => {
        return normalizeForSort(item.word_english).startsWith(letter);
      });
    }

    // Sort Alphabetically
    result.sort((a, b) => {
      const wordA = a.word_english || '';
      const wordB = b.word_english || '';
      return normalizeForSort(wordA).localeCompare(normalizeForSort(wordB));
    });

    return result;
  }, [allTerms, appliedFilters]);

  // Pagination totals
  const total = filteredTerms.length;
  const totalPages = Math.ceil(total / pageSize);
  const terms = filteredTerms.slice((page - 1) * pageSize, page * pageSize);

  const handleApplyFilters = (newFilters?: IndexTermsFilters) => {
    const filtersToUse = newFilters || filters;
    const params = new URLSearchParams();
    if (filtersToUse.word_english) params.set('word_english', filtersToUse.word_english);
    if (filtersToUse.startsWith_english) params.set('startsWith_english', filtersToUse.startsWith_english);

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
      word_english: '',
      startsWith_english: '',
      language: 'English',
    });
    router.push(pathname);
  };

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', newPage.toString());
    router.push(`${pathname}?${params.toString()}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hasActiveFilters = appliedFilters.word_english || appliedFilters.startsWith_english;

  const handleLetterSelect = (letter: string) => {
    const updatedFilters = { ...filters, startsWith_english: letter };
    setFilters(updatedFilters);
    handleApplyFilters(updatedFilters);
  };

  // The letters some term begins with, so that none of the others leads to an empty list
  const hasLetter = (letter: string) => allTerms.length === 0 || allTerms.some(item =>
    normalizeForSort(item.word_english || '').startsWith(letter.toLowerCase())
  );

  // The table's columns and header, the same while the terms load
  const tableCols = (
    <>
      <col className="index-content__col-sm" />
      <col />
      <col className="index-content__col-numbers" />
    </>
  );
  const tableHead = (
    <>
      <th className="index-content__th">Section</th>
      <th className="index-content__th">English Word</th>
      <th className="index-content__th index-content__th--end">References</th>
    </>
  );

  return (
    <div className="index-content goldwork-host">
      {/* "A bottomless ocean" (Raḍī, 0.4), and "a Dārī sail hoisted by a boatman" (Oration 163) */}
      <span className="goldwork goldwork--dhow" aria-hidden="true" />
      {/* Hero Section */}
      <div className="index-content__hero">
        <div className="index-content__container">
          <div className="index-content__header">
            <div className="index-content__icon-box">
              <Languages className="w-6 h-6" />
            </div>
            <h1 className="index-content__title">
              Index of Terms (English)
            </h1>
          </div>
          <p className="index-content__subtitle">
            Discover the rich vocabulary and terminology used by Imam Ali (AS) in Nahj al-Balaghah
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
                  label="English Word"
                  placeholder="Search English word…"
                  value={filters.word_english}
                  onChange={(e) => setFilters({ ...filters, word_english: e.target.value })}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Alphabet Chips */}
        <div className="index-content__alphabet">
          <AlphabetChips
            selectedLetter={filters.startsWith_english || ''}
            onSelectLetter={handleLetterSelect}
            language="English"
            hasLetter={hasLetter}
          />
        </div>

        {/* Results */}
        <div>
          {loading ? (
            <IndexListingSkeleton
              label="Loading the index of terms"
              cols={tableCols}
              head={tableHead}
              badge
              cardBadge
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
          ) : terms.length === 0 ? (
            <div className="index-content__state-wrapper">
              <div className="index-content__state-card">
                <div className="index-content__corner-tl" />
                <div className="index-content__corner-br" />
                <div className="index-content__empty-icon">
                  <Book className="w-16 h-16" />
                </div>
                <h3 className="index-content__state-heading">No terms found</h3>
                <p className="index-content__state-text--sm">Try adjusting your filters</p>
              </div>
            </div>
          ) : (
            <>
              <div className="index-content__results-bar">
                <div className="index-content__results-count">
                  <Showing page={page} pageSize={pageSize} total={total} of={['term', 'terms']} />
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
                    <table className="index-content__table" dir="ltr">
                      <colgroup>{tableCols}</colgroup>
                      <thead className="index-content__thead">
                        <tr>{tableHead}</tr>
                      </thead>
                      <tbody className="index-content__tbody">
                        {terms.map((term) => {
                          const word = term.word_english;
                          const refs = term.text_numbers?.map(t => t.value).join(',') || '';
                          const targetUrl = word
                            ? `/indexes/terms/${encodeURIComponent(word)}?${new URLSearchParams({
                                ...(refs ? { refs } : {}),
                                entry: term.documentId,
                              }).toString()}`
                            : '#';

                          return (
                            <tr
                              key={term.id}
                              className="index-content__tr"
                              onClick={() => word && router.push(targetUrl)}
                            >
                              <td className="index-content__td">
                                <span className="index-content__section-badge">
                                  {term.section}
                                </span>
                              </td>
                              <td className="index-content__td">
                                <Link href={targetUrl} onClick={event => event.stopPropagation()} className="index-content__cell-word">
                                  {term.word_english?.trim() || '–'}
                                </Link>
                              </td>
                              <td className="index-content__td">
                                <RowEnd references={term.text_numbers} />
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
                {terms.map((term) => {
                  const word = term.word_english;
                  const refs = term.text_numbers?.map(t => t.value).join(',') || '';
                  const targetUrl = word
                    ? `/indexes/terms/${encodeURIComponent(word)}?${new URLSearchParams({
                        ...(refs ? { refs } : {}),
                        entry: term.documentId,
                      }).toString()}`
                    : '#';

                  return (
                    <Link
                      key={term.id}
                      href={targetUrl}
                      className="index-content__mobile-card"
                      dir="ltr"
                    >
                      <div className="index-content__corner-tl--hover" />
                      <div className="index-content__corner-br--hover" />
                      <div className="index-content__mobile-card-inner">
                        <span className="index-content__section-badge--inline">
                          {term.section}
                        </span>
                        <div className="index-content__mobile-card-content">
                          <div className="index-content__mobile-card-word">
                            {term.word_english?.trim() || '–'}
                          </div>
                        </div>
                        <RowEnd references={term.text_numbers} />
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
