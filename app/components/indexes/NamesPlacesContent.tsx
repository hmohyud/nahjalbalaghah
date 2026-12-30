'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { X, MapPin } from 'lucide-react';
import { namePlacesApi, NamePlace } from '@/api';
import { Button, Input, Select } from '@/app/components/ui';
import { Pagination, AlphabetChips } from '@/app/components/content-widgets';
import { IndexListingSkeleton } from '@/app/components/indexes/index-skeletons';
import { GroupRow, NothingFound, RowEnd, Showing, arabicName, entryLetter } from '@/app/components/indexes/index-row';
import { ClosestNote, Marked, groupLabels } from '@/app/components/marked';
import { useIndexFilters } from '@/app/hooks/useIndexFilters';
import { normalizeForSort, normalizeArabic } from '@/app/utils/text-formatting';
import { filterByWords } from '@/app/utils/word-filter';
import Goldwork from '@/app/components/goldwork';

const FILTERS = {
  word_english: '',
  word_arabic: '',
  startsWith_english: '',
  startsWith_arabic: '',
  language: 'English' as 'English' | 'Arabic',
};

// Looked for in both languages, whichever is typed
const searched = (item: NamePlace) => ({ names: [item.word_english, arabicName(item.word_arabic)] });

export default function NamesPlacesContent() {
  const router = useRouter();
  const { filters, setFilters, applied, page, anyApplied, apply, clear, goToPage } = useIndexFilters(FILTERS);

  const [allItems, setAllItems] = useState<NamePlace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const pageSize = 20;

  // Initialize: Fetch ALL items once
  useEffect(() => {
    const fetchAllData = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await namePlacesApi.getAllNamePlaces();
        setAllItems(data);
      } catch (err) {
        setError('Failed to load names and places. Please try again later.');
        console.error('Error fetching names and places:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAllData();
  }, []);

  const isArabic = applied.language === 'Arabic';
  const query = isArabic ? applied.word_arabic : applied.word_english;
  const letter = isArabic ? applied.startsWith_arabic : applied.startsWith_english;

  // The names in the chosen language, in order
  const names = React.useMemo(() => {
    const name = (item: NamePlace) => (isArabic ? item.word_arabic : item.word_english) || '';
    return allItems
      .filter(item => name(item).trim() !== '')
      .sort((a, b) => isArabic
        ? name(a).localeCompare(name(b), 'ar')
        : normalizeForSort(name(a)).localeCompare(normalizeForSort(name(b))));
  }, [allItems, isArabic]);

  const found = React.useMemo(() => filterByWords(
    names.filter(item => isArabic
      ? normalizeArabic(item.word_arabic).startsWith(letter)
      : normalizeForSort(item.word_english).startsWith(letter.toLowerCase())),
    query,
    searched,
  ), [names, isArabic, letter, query]);

  const total = found.length;
  const totalPages = Math.ceil(total / pageSize);
  const currentPage = Math.min(page, Math.max(totalPages, 1));
  const rows = found.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const labels = groupLabels(rows, found, query);

  const handleLetterSelect = (chosen: string) => apply(filters.language === 'English'
    ? { ...filters, startsWith_english: chosen, startsWith_arabic: '' }
    : { ...filters, startsWith_arabic: chosen, startsWith_english: '' });

  // The letters some name begins with, so that none of the others leads to an empty list
  const hasLetter = (letter: string) => allItems.length === 0 || allItems.some(item =>
    filters.language === 'Arabic'
      ? normalizeArabic(item.word_arabic || '').startsWith(letter)
      : normalizeForSort(item.word_english || '').startsWith(letter.toLowerCase())
  );

  // The table's columns and header, the same while the names and places load
  const tableCols = (
    <>
      <col className="index-content__col-sm" />
      <col />
      <col />
      <col className="index-content__col-numbers" />
    </>
  );
  const tableHead = (
    <>
      <th className={`index-content__th ${isArabic ? 'index-content__th--right' : ''}`}>Section</th>
      {(isArabic ? ['Arabic', 'English'] : ['English', 'Arabic']).map(language => (
        <th key={language} className={`index-content__th ${language === 'Arabic' ? 'index-content__th--right' : 'index-content__th--left'}`}>{language}</th>
      ))}
      <th className="index-content__th index-content__th--end">References</th>
    </>
  );

  return (
    <div className="index-content goldwork-host">
      {/* "Live in large towns, for that is where Muslims gather" (Letter 69) */}
      <Goldwork className="goldwork--town" />
      {/* Hero Section */}
      <div className="index-content__hero">
        <div className="index-content__container">
          <div className="index-content__header">
            <div className="index-content__icon-box">
              <MapPin className="w-6 h-6" />
            </div>
            <h1 className="index-content__title">
              Index of Names & Places
            </h1>
          </div>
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
                <div>
                  <label className="index-content__filter-label">Language</label>
                  <Select
                    value={filters.language || 'English'}
                    onChange={(value) => setFilters({ ...filters, language: value as 'English' | 'Arabic' })}
                    options={[
                      { value: 'English', label: 'English' },
                      { value: 'Arabic', label: 'Arabic' }
                    ]}
                    label="Language"
                    placeholder="Select Language"
                  />
                </div>
                {filters.language === 'English' ? (
                  <Input
                    label="English Word"
                    placeholder="Search English…"
                    value={filters.word_english}
                    onChange={(e) => setFilters({ ...filters, word_english: e.target.value })}
                  />
                ) : (
                  <Input
                    label="Arabic Word"
                    placeholder="ابحث بالعربية…"
                    value={filters.word_arabic}
                    onChange={(e) => setFilters({ ...filters, word_arabic: e.target.value })}
                    className="text-align-right font-taha"
                    dir="rtl"
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Alphabet Chips */}
        <div className="index-content__alphabet">
          <AlphabetChips
            selectedLetter={filters.language === 'English' ? (filters.startsWith_english || '') : (filters.startsWith_arabic || '')}
            onSelectLetter={handleLetterSelect}
            language={filters.language || 'English'}
            hasLetter={hasLetter}
          />
        </div>

        {/* Results */}
        <div>
          {loading ? (
            <IndexListingSkeleton
              label="Loading the names and places"
              cols={tableCols}
              head={tableHead}
              dir={isArabic ? 'rtl' : 'ltr'}
              badge
              twoLanguages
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
              elsewhere={letter ? filterByWords(names, query, searched).length : 0}
              onEveryLetter={() => handleLetterSelect('')}
            />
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
                    <table className="index-content__table" dir={isArabic ? 'rtl' : 'ltr'}>
                      <colgroup>{tableCols}</colgroup>
                      <thead className="index-content__thead">
                        <tr>{tableHead}</tr>
                      </thead>
                      <tbody className="index-content__tbody">
                        {rows.map((row, i) => {
                          const { item } = row;
                          const name = isArabic ? item.word_arabic : item.word_english;
                          const refs = item.text_numbers?.map(t => t.value).join(',') || '';
                          const targetUrl = name
                            ? `/indexes/names-places/${encodeURIComponent(name)}?${new URLSearchParams({
                                ...(refs ? { refs } : {}),
                                entry: item.documentId,
                              }).toString()}`
                            : '#';

                          return (
                            <React.Fragment key={item.id}>
                              <GroupRow label={labels[i]} columns={4} />
                              <tr
                                className="index-content__tr"
                                onClick={() => name && router.push(targetUrl)}
                              >
                                <td className="index-content__td">
                                  <div className={`index-content__section-badge--alt ${isArabic ? 'font-taha' : ''}`}>
                                    {isArabic ? entryLetter(item.word_arabic) : entryLetter(item.word_english, item.section)}
                                  </div>
                                </td>
                                {(isArabic ? ['ar', 'en'] : ['en', 'ar']).map((lang, column) => {
                                  const word = <Marked text={(lang === 'ar' ? arabicName(item.word_arabic) : item.word_english) || '–'} found={row} />;
                                  return (
                                    <td
                                      key={lang}
                                      className={`index-content__td ${lang === 'ar' ? 'index-content__td--right font-taha' : 'index-content__td--left'}`}
                                      dir={lang === 'ar' ? 'rtl' : 'ltr'}
                                      lang={lang}
                                    >
                                      {column === 0
                                        ? <Link href={targetUrl} onClick={event => event.stopPropagation()} className="index-content__cell-word">{word}</Link>
                                        : <span className="index-content__cell-other">{word}</span>}
                                    </td>
                                  );
                                })}
                                <td className="index-content__td">
                                  <RowEnd references={item.text_numbers} arabic={isArabic} />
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
                  const { item } = row;
                  const name = isArabic ? item.word_arabic : item.word_english;
                  const refs = item.text_numbers?.map(t => t.value).join(',') || '';
                  const targetUrl = name
                    ? `/indexes/names-places/${encodeURIComponent(name)}?${new URLSearchParams({
                        ...(refs ? { refs } : {}),
                        entry: item.documentId,
                      }).toString()}`
                    : '#';

                  return (
                    <React.Fragment key={item.id}>
                      {labels[i] && <p className="index-content__group-label">{labels[i]}</p>}
                      <Link
                        href={targetUrl}
                        className="index-content__mobile-card"
                        dir={isArabic ? 'rtl' : 'ltr'}
                      >
                        <div className="index-content__corner-tl--hover" />
                        <div className="index-content__corner-br--hover" />
                        <div className="index-content__mobile-card-inner">
                          <div className="index-content__mobile-card-content">
                            <div className={`index-content__mobile-card-word ${isArabic ? 'font-taha' : ''}`} lang={isArabic ? 'ar' : 'en'}>
                              <Marked text={(isArabic ? arabicName(name) : name) || '–'} found={row} />
                            </div>
                            {/* The name in the other language, on Arabic's cards only when it is where the words were found */}
                            {!isArabic && item.word_arabic && (
                              <div className="index-content__cell-other font-taha" dir="rtl" lang="ar">
                                <Marked text={arabicName(item.word_arabic)} found={row} />
                              </div>
                            )}
                            {isArabic && row.marks(item.word_english).length > 0 && (
                              <div className="index-content__cell-other" dir="ltr" lang="en">
                                <Marked text={item.word_english} found={row} />
                              </div>
                            )}
                          </div>
                          <RowEnd references={item.text_numbers} arabic={isArabic} />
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
