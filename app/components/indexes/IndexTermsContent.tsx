'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { X, Languages } from 'lucide-react';
import { indexTermsApi, IndexTerm } from '@/api';
import { Button, Input } from '@/app/components/ui';
import { Pagination, AlphabetChips } from '@/app/components/content-widgets';
import { IndexListingSkeleton } from '@/app/components/indexes/index-skeletons';
import { GroupRow, NothingFound, RowEnd, Showing } from '@/app/components/indexes/index-row';
import { ClosestNote, Marked, groupLabels } from '@/app/components/marked';
import { useIndexFilters } from '@/app/hooks/useIndexFilters';
import { normalizeForSort } from '@/app/utils/text-formatting';
import { filterByWords } from '@/app/utils/word-filter';
import Goldwork from '@/app/components/goldwork';

const FILTERS = { word_english: '', startsWith_english: '' };

const searched = (term: IndexTerm) => ({ names: [term.word_english.trim()] });

export default function IndexTermsContent() {
  const router = useRouter();
  const { filters, setFilters, applied, page, anyApplied, apply, clear, goToPage } = useIndexFilters(FILTERS);

  const [allTerms, setAllTerms] = useState<IndexTerm[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  const { word_english: query, startsWith_english: letter } = applied;

  const terms = React.useMemo(() => allTerms
    .filter(term => term.word_english && term.word_english.trim() !== '')
    .sort((a, b) => normalizeForSort(a.word_english).localeCompare(normalizeForSort(b.word_english))), [allTerms]);

  const found = React.useMemo(() => filterByWords(
    terms.filter(term => normalizeForSort(term.word_english).startsWith(letter.toLowerCase())),
    query,
    searched,
  ), [terms, letter, query]);

  const total = found.length;
  const totalPages = Math.ceil(total / pageSize);
  const currentPage = Math.min(page, Math.max(totalPages, 1));
  const rows = found.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const labels = groupLabels(rows, found, query);

  const handleLetterSelect = (chosen: string) => apply({ ...filters, startsWith_english: chosen });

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
      <Goldwork className="goldwork--dhow" />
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
          ) : rows.length === 0 ? (
            <NothingFound
              query={query}
              letter={letter}
              elsewhere={letter ? filterByWords(terms, query, searched).length : 0}
              onEveryLetter={() => handleLetterSelect('')}
            />
          ) : (
            <>
              <ClosestNote query={query} found={found} />
              <div className="index-content__results-bar">
                <div className="index-content__results-count">
                  <Showing page={currentPage} pageSize={pageSize} total={total} of={['term', 'terms']} />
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
                    <table className="index-content__table" dir="ltr">
                      <colgroup>{tableCols}</colgroup>
                      <thead className="index-content__thead">
                        <tr>{tableHead}</tr>
                      </thead>
                      <tbody className="index-content__tbody">
                        {rows.map((row, i) => {
                          const term = row.item;
                          const word = term.word_english;
                          const refs = term.text_numbers?.map(t => t.value).join(',') || '';
                          const targetUrl = word
                            ? `/indexes/terms/${encodeURIComponent(word)}?${new URLSearchParams({
                                ...(refs ? { refs } : {}),
                                entry: term.documentId,
                              }).toString()}`
                            : '#';

                          return (
                            <React.Fragment key={term.id}>
                              <GroupRow label={labels[i]} columns={3} />
                              <tr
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
                                    <Marked text={word.trim()} found={row} />
                                  </Link>
                                </td>
                                <td className="index-content__td">
                                  <RowEnd references={term.text_numbers} />
                                </td>
                              </tr>
                            </React.Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Mobile Cards */}
              <div className="index-content__mobile-only">
                {rows.map((row, i) => {
                  const term = row.item;
                  const word = term.word_english;
                  const refs = term.text_numbers?.map(t => t.value).join(',') || '';
                  const targetUrl = word
                    ? `/indexes/terms/${encodeURIComponent(word)}?${new URLSearchParams({
                        ...(refs ? { refs } : {}),
                        entry: term.documentId,
                      }).toString()}`
                    : '#';

                  return (
                    <React.Fragment key={term.id}>
                      {labels[i] && <p className="index-content__group-label">{labels[i]}</p>}
                      <Link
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
                              <Marked text={word.trim()} found={row} />
                            </div>
                          </div>
                          <RowEnd references={term.text_numbers} />
                        </div>
                      </Link>
                    </React.Fragment>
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
