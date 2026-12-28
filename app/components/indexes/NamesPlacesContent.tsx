'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { X, Book, MapPin } from 'lucide-react';
import { namePlacesApi, NamePlace, NamePlacesFilters } from '@/api';
import { Button, Input, Select } from '@/app/components/ui';
import { Pagination, AlphabetChips } from '@/app/components/content-widgets';
import { IndexListingSkeleton } from '@/app/components/indexes/index-skeletons';
import { RowEnd, Showing, arabicName, entryLetter } from '@/app/components/indexes/index-row';
import { normalizeForSort, normalizeArabic } from '@/app/utils/text-formatting';

export default function NamesPlacesContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const page = parseInt(searchParams.get('page') || '1');
  const appliedFilters: NamePlacesFilters = {
    word_english: searchParams.get('word_english') || '',
    word_arabic: searchParams.get('word_arabic') || '',
    startsWith_english: searchParams.get('startsWith_english') || '',
    startsWith_arabic: searchParams.get('startsWith_arabic') || '',
    language: (searchParams.get('language') as 'English' | 'Arabic') || 'English',
  };

  const [allItems, setAllItems] = useState<NamePlace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<NamePlacesFilters>(appliedFilters);

  useEffect(() => {
    setFilters({
      word_english: searchParams.get('word_english') || '',
      word_arabic: searchParams.get('word_arabic') || '',
      startsWith_english: searchParams.get('startsWith_english') || '',
      startsWith_arabic: searchParams.get('startsWith_arabic') || '',
      language: (searchParams.get('language') as 'English' | 'Arabic') || 'English',
    });
  }, [searchParams]);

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

  // Local Filter Logic
  const filteredItems = React.useMemo(() => {
    let result = [...allItems];

    const { word_english, word_arabic, startsWith_english, startsWith_arabic, language } = appliedFilters;

    // Language Filter
    if (language === 'English') {
      result = result.filter(item => item.word_english && item.word_english.trim() !== '');
    } else {
      result = result.filter(item => item.word_arabic && item.word_arabic.trim() !== '');
    }

    // Search Filter
    if (language === 'English' && word_english) {
      const q = word_english.toLowerCase();
      result = result.filter(item => item.word_english.toLowerCase().includes(q));
    } else if (language === 'Arabic' && word_arabic) {
      const q = normalizeArabic(word_arabic);
      result = result.filter(item => normalizeArabic(item.word_arabic).includes(q));
    }

    // Alphabet Filter
    if (language === 'English' && startsWith_english) {
      const letter = startsWith_english.toLowerCase();
      result = result.filter(item => {
        return normalizeForSort(item.word_english).startsWith(letter);
      });
    } else if (language === 'Arabic' && startsWith_arabic) {
      result = result.filter(item => normalizeArabic(item.word_arabic).startsWith(startsWith_arabic));
    }

    // Sort Alphabetically
    result.sort((a, b) => {
      const wordA = (language === 'English' ? a.word_english : a.word_arabic) || '';
      const wordB = (language === 'English' ? b.word_english : b.word_arabic) || '';
      
      if (language === 'English') {
        return normalizeForSort(wordA).localeCompare(normalizeForSort(wordB));
      }
      return wordA.localeCompare(wordB, 'ar');
    });

    return result;
  }, [allItems, appliedFilters]);

  // Pagination totals
  const total = filteredItems.length;
  const totalPages = Math.ceil(total / pageSize);
  const items = filteredItems.slice((page - 1) * pageSize, page * pageSize);

  const handleApplyFilters = (newFilters?: NamePlacesFilters) => {
    const filtersToUse = newFilters || filters;
    const params = new URLSearchParams();
    if (filtersToUse.word_english) params.set('word_english', filtersToUse.word_english);
    if (filtersToUse.word_arabic) params.set('word_arabic', filtersToUse.word_arabic);
    if (filtersToUse.startsWith_english) params.set('startsWith_english', filtersToUse.startsWith_english);
    if (filtersToUse.startsWith_arabic) params.set('startsWith_arabic', filtersToUse.startsWith_arabic);
    if (filtersToUse.language && filtersToUse.language !== 'English') params.set('language', filtersToUse.language);

    params.set('page', '1');
    if (params.toString() !== searchParams.toString()) {
      router.replace(`${pathname}?${params.toString()}`);
    }
  };

  useEffect(() => {
    const filtersChanged =
      filters.word_english !== appliedFilters.word_english ||
      filters.word_arabic !== appliedFilters.word_arabic ||
      filters.startsWith_english !== appliedFilters.startsWith_english ||
      filters.startsWith_arabic !== appliedFilters.startsWith_arabic ||
      filters.language !== appliedFilters.language;

    if (!filtersChanged) return;

    const timeout = window.setTimeout(() => {
      handleApplyFilters(filters);
    }, 500);
    return () => window.clearTimeout(timeout);
  }, [filters]);

  const handleClearFilters = () => {
    setFilters({
      word_english: '',
      word_arabic: '',
      startsWith_english: '',
      startsWith_arabic: '',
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

  const hasActiveFilters = appliedFilters.word_english || appliedFilters.word_arabic || appliedFilters.startsWith_english || appliedFilters.startsWith_arabic || appliedFilters.language !== 'English';

  const handleLetterSelect = (letter: string) => {
    const updatedFilters = { ...filters };
    if (filters.language === 'English') {
      updatedFilters.startsWith_english = letter;
      updatedFilters.startsWith_arabic = '';
    } else {
      updatedFilters.startsWith_arabic = letter;
      updatedFilters.startsWith_english = '';
    }
    setFilters(updatedFilters);
    handleApplyFilters(updatedFilters);
  };

  const isArabic = appliedFilters.language === 'Arabic';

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
      <span className="goldwork goldwork--town" aria-hidden="true" />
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
          ) : items.length === 0 ? (
            <div className="index-content__state-wrapper">
              <div className="index-content__state-card">
                <div className="index-content__corner-tl" />
                <div className="index-content__corner-br" />
                <div className="index-content__empty-icon">
                  <Book className="w-12 h-12" />
                </div>
                <h3 className="index-content__state-heading">No Results Found</h3>
                <p className="index-content__state-text">Try adjusting your filters or search criteria.</p>
              </div>
            </div>
          ) : (
            <>
              <div className="index-content__results-bar">
                <div className="index-content__results-count">
                  <Showing page={page} pageSize={pageSize} total={total} of={['entry', 'entries']} />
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
                    <table className="index-content__table" dir={isArabic ? 'rtl' : 'ltr'}>
                      <colgroup>{tableCols}</colgroup>
                      <thead className="index-content__thead">
                        <tr>{tableHead}</tr>
                      </thead>
                      <tbody className="index-content__tbody">
                        {items.map((item) => {
                          const name = appliedFilters.language === 'Arabic' ? item.word_arabic : item.word_english;
                          const refs = item.text_numbers?.map(t => t.value).join(',') || '';
                          const targetUrl = name
                            ? `/indexes/names-places/${encodeURIComponent(name)}?${new URLSearchParams({
                                ...(refs ? { refs } : {}),
                                entry: item.documentId,
                              }).toString()}`
                            : '#';

                          return (
                            <tr
                              key={item.id}
                              className="index-content__tr"
                              onClick={() => name && router.push(targetUrl)}
                            >
                              <td className="index-content__td">
                                <div className={`index-content__section-badge--alt ${isArabic ? 'font-taha' : ''}`}>
                                  {isArabic ? entryLetter(item.word_arabic) : entryLetter(item.word_english, item.section)}
                                </div>
                              </td>
                              {(isArabic ? ['ar', 'en'] : ['en', 'ar']).map((lang, i) => {
                                const word = lang === 'ar' ? arabicName(item.word_arabic) : item.word_english;
                                return (
                                  <td
                                    key={lang}
                                    className={`index-content__td ${lang === 'ar' ? 'index-content__td--right font-taha' : 'index-content__td--left'}`}
                                    dir={lang === 'ar' ? 'rtl' : 'ltr'}
                                    lang={lang}
                                  >
                                    {i === 0
                                      ? <Link href={targetUrl} onClick={event => event.stopPropagation()} className="index-content__cell-word">{word || '–'}</Link>
                                      : <span className="index-content__cell-other">{word}</span>}
                                  </td>
                                );
                              })}
                              <td className="index-content__td">
                                <RowEnd references={item.text_numbers} arabic={isArabic} />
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
                  const name = appliedFilters.language === 'Arabic' ? item.word_arabic : item.word_english;
                  const refs = item.text_numbers?.map(t => t.value).join(',') || '';
                  const targetUrl = name
                    ? `/indexes/names-places/${encodeURIComponent(name)}?${new URLSearchParams({
                        ...(refs ? { refs } : {}),
                        entry: item.documentId,
                      }).toString()}`
                    : '#';

                  return (
                    <Link
                      key={item.id}
                      href={targetUrl}
                      className="index-content__mobile-card"
                      dir={isArabic ? 'rtl' : 'ltr'}
                    >
                      <div className="index-content__corner-tl--hover" />
                      <div className="index-content__corner-br--hover" />
                      <div className="index-content__mobile-card-inner">
                        <div className="index-content__mobile-card-content">
                          <div className={`index-content__mobile-card-word ${isArabic ? 'font-taha' : ''}`} lang={isArabic ? 'ar' : 'en'}>
                            {(isArabic ? arabicName(name) : name) || '–'}
                          </div>
                          {!isArabic && item.word_arabic && (
                            <div className="index-content__cell-other font-taha" dir="rtl" lang="ar">{arabicName(item.word_arabic)}</div>
                          )}
                        </div>
                        <RowEnd references={item.text_numbers} arabic={isArabic} />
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
