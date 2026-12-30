'use client';

import React, { useState, useEffect } from 'react';
import { X, BookA, ArrowRight } from 'lucide-react';
import { namePlacesApi, GlossaryItem } from '@/api';
import { Button, Input } from '@/app/components/ui';
import { Pagination } from '@/app/components/content-widgets';
import { IndexListingSkeleton } from '@/app/components/indexes/index-skeletons';
import { GroupRow, NothingFound, Showing } from '@/app/components/indexes/index-row';
import { ClosestNote, Marked, groupLabels } from '@/app/components/marked';
import { useIndexFilters } from '@/app/hooks/useIndexFilters';
import { normalizeForSort } from '@/app/utils/text-formatting';
import { filterByWords, type Found } from '@/app/utils/word-filter';
import Goldwork from '@/app/components/goldwork';

const FILTERS = { word: '' };

const searched = (item: GlossaryItem) => ({ names: [item.word], texts: [item.description] });

// What was looked for, then what is spelled close to it, and then what only mentions it
const standing = ({ by, close }: Found<GlossaryItem>) => (by === 'text' ? 2 : close ? 1 : 0);

export default function GlossaryContent() {
  const { filters, setFilters, applied: { word: query }, page, anyApplied, clear, goToPage } = useIndexFilters(FILTERS);

  const [allItems, setAllItems] = useState<GlossaryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const pageSize = 20;

  useEffect(() => {
    const fetchAllData = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await namePlacesApi.getAllGlossaryItems();
        setAllItems(data);
      } catch (err) {
        setError('Failed to load glossary items. Please try again later.');
        console.error('Error fetching glossary:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAllData();
  }, []);

  const items = React.useMemo(() => [...allItems]
    .sort((a, b) => normalizeForSort(a.word).localeCompare(normalizeForSort(b.word))), [allItems]);
  const found = React.useMemo(
    () => filterByWords(items, query, searched).sort((a, b) => standing(a) - standing(b)),
    [items, query]
  );

  const total = found.length;
  const totalPages = Math.ceil(total / pageSize);
  const currentPage = Math.min(page, Math.max(totalPages, 1));
  const rows = found.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const labels = groupLabels(rows, found, query, ({ by }) => (by === 'text' ? 'Mentioned in the description' : null));

  // One description is open at a time. A search opens them all, as they are searched too, and each can then be folded.
  // Another page or search starts afresh.
  const view = `${currentPage} ${query}`;
  const [turned, setTurned] = useState<{ view: string; ids: number[] }>({ view, ids: [] });
  const ids = turned.view === view ? turned.ids : [];
  const isOpen = (id: number) => ids.includes(id) !== !!query;
  const toggle = (id: number) => setTurned({
    view,
    ids: ids.includes(id) ? ids.filter(other => other !== id) : query ? [...ids, id] : [id],
  });

  // The table's columns and header, the same while the glossary loads
  const tableCols = (
    <>
      <col />
      <col className="index-content__col-numbers" />
    </>
  );
  const tableHead = (
    <>
      <th className="index-content__th">Word</th>
      <th className="index-content__th index-content__th--end">Description</th>
    </>
  );

  return (
    <div className="index-content goldwork-host">
      {/* "Drawn from the same well and poured from the same bucket" (Raḍī, on Saying 225) */}
      <Goldwork className="goldwork--well" />
      {/* Hero Section */}
      <div className="index-content__hero">
        <div className="index-content__container">
          <div className="index-content__header">
            <div className="index-content__icon-box">
              <BookA className="w-6 h-6" />
            </div>
            <h1 className="index-content__title">
              Glossary
            </h1>
          </div>
          <p className="index-content__subtitle">
            Explore the descriptions and meanings of various terms, names, and places.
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
                  label="Search Word or Description"
                  placeholder="Search…"
                  value={filters.word}
                  onChange={(e) => setFilters({ word: e.target.value })}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Results */}
        <div>
          {loading ? (
            <IndexListingSkeleton label="Loading the glossary" cols={tableCols} head={tableHead} />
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
            <NothingFound query={query} />
          ) : (
            <>
              <ClosestNote query={query} found={found} />
              <div className="index-content__results-bar">
                <div className="index-content__results-count">
                  <Showing page={currentPage} pageSize={pageSize} total={total} of={['entry', 'entries']} />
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
                          const { item } = row;
                          const isExpanded = isOpen(item.id);
                          return (
                            <React.Fragment key={item.id}>
                              <GroupRow label={labels[i]} columns={2} />
                              <tr
                                className={`index-content__tr ${isExpanded ? 'index-content__tr--expanded' : ''}`}
                                onClick={() => toggle(item.id)}
                              >
                                <td className="index-content__td">
                                  {/* The row answers a click anywhere; this is for the keyboard and screen readers */}
                                  <button type="button" aria-expanded={isExpanded} className="index-content__cell-word">
                                    <Marked text={item.word} found={row} />
                                  </button>
                                </td>
                                <td className="index-content__td">
                                  <div className="index-content__arrow-cell">
                                    <div className={`index-content__arrow-btn ${isExpanded ? 'index-content__arrow-btn--expanded' : ''}`}>
                                      <ArrowRight className="w-4 h-4" />
                                    </div>
                                  </div>
                                </td>
                              </tr>
                              {isExpanded && (
                                <tr className="index-content__glossary-row">
                                  <td colSpan={2} className="index-content__td">
                                    <p className="index-content__glossary-description">
                                      <Marked text={item.description} found={row} />
                                    </p>
                                  </td>
                                </tr>
                              )}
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
                  const { item } = row;
                  const isExpanded = isOpen(item.id);
                  return (
                    <React.Fragment key={item.id}>
                      {labels[i] && <p className="index-content__group-label">{labels[i]}</p>}
                      <div
                        className={`index-content__mobile-card ${isExpanded ? 'index-content__mobile-card--expanded' : ''}`}
                        dir="ltr"
                        onClick={() => toggle(item.id)}
                      >
                        <div className="index-content__corner-tl--hover" />
                        <div className="index-content__corner-br--hover" />
                        <div className="index-content__mobile-card-inner">
                          <div className="index-content__mobile-card-content">
                            <button type="button" aria-expanded={isExpanded} className="index-content__mobile-card-word">
                              <Marked text={item.word} found={row} />
                            </button>
                          </div>
                          <div className={`index-content__arrow-btn ${isExpanded ? 'index-content__arrow-btn--expanded' : ''}`}>
                            <ArrowRight className="w-4 h-4" />
                          </div>
                        </div>
                        {isExpanded && (
                          <p className="index-content__glossary-description index-content__glossary-description--mobile">
                            <Marked text={item.description} found={row} />
                          </p>
                        )}
                      </div>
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
