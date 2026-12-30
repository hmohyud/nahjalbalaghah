'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { X, Scale } from 'lucide-react';
import { religiousConceptsApi, ReligiousConcept } from '@/api';
import { Button, Input } from '@/app/components/ui';
import { Pagination, AlphabetChips } from '@/app/components/content-widgets';
import { IndexListingSkeleton } from '@/app/components/indexes/index-skeletons';
import { NothingFound, RowEnd, Showing, entryLetter } from '@/app/components/indexes/index-row';
import { Marked } from '@/app/components/marked';
import { useIndexFilters } from '@/app/hooks/useIndexFilters';
import { normalizeForSort, normalizeArabic } from '@/app/utils/text-formatting';
import { filterByWords } from '@/app/utils/word-filter';
import Goldwork from '@/app/components/goldwork';

const FILTERS = { word_arabic: '', startsWith_arabic: '' };

const searched = (item: ReligiousConcept) => ({ names: [item.word_arabic] });

export default function ReligiousConceptsContent() {
  const router = useRouter();
  const { filters, setFilters, applied, page, anyApplied, apply, clear, goToPage } = useIndexFilters(FILTERS);

  const [allItems, setAllItems] = useState<ReligiousConcept[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  const { word_arabic: query, startsWith_arabic: letter } = applied;

  const concepts = React.useMemo(() => allItems
    .filter(item => item.word_arabic && item.word_arabic.trim() !== '')
    .sort((a, b) => normalizeForSort(a.word_arabic).localeCompare(normalizeForSort(b.word_arabic), 'ar')), [allItems]);

  const found = React.useMemo(() => filterByWords(
    concepts.filter(item => normalizeArabic(item.word_arabic).startsWith(letter)),
    query,
    searched,
  ), [concepts, letter, query]);

  const total = found.length;
  const totalPages = Math.ceil(total / pageSize);
  const currentPage = Math.min(page, Math.max(totalPages, 1));
  const rows = found.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleLetterSelect = (chosen: string) => apply({ ...filters, startsWith_arabic: chosen });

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
      <Goldwork className="goldwork--balance" />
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
                {anyApplied && (
                  <Button
                    onClick={clear}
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
          ) : rows.length === 0 ? (
            <NothingFound
              query={query}
              letter={letter}
              elsewhere={letter ? filterByWords(concepts, query, searched).length : 0}
              onEveryLetter={() => handleLetterSelect('')}
            />
          ) : (
            <>
              <div className="index-content__results-bar">
                <div className="index-content__results-count">
                  <Showing page={currentPage} pageSize={pageSize} total={total} of={['concept', 'concepts']} />
                </div>
                {totalPages > 1 && (
                  <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={goToPage}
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
                        {rows.map((row) => {
                          const { item } = row;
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
                                  <Marked text={item.word_arabic} found={row} />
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
                {rows.map((row) => {
                  const { item } = row;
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
                            <Marked text={item.word_arabic} found={row} />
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
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={goToPage}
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
