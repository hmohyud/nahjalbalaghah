'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { X, ArrowRight, Bookmark } from 'lucide-react';
import { quranHadithApi, QuranHadith, QuranHadithFilters } from '@/api';
import { Button, Input, Select } from '@/app/components/ui';
import { Pagination, AlphabetChips } from '@/app/components/content-widgets';
import { IndexListingSkeleton, QuranHadithCardSkeleton, QuranHadithRowSkeleton } from '@/app/components/indexes/index-skeletons';
import { GroupRow, NothingFound, Showing } from '@/app/components/indexes/index-row';
import { ClosestNote, Marked, groupLabels } from '@/app/components/marked';
import { useIndexFilters } from '@/app/hooks/useIndexFilters';
import { normalizeForSort } from '@/app/utils/text-formatting';
import { filterByWords, type Found } from '@/app/utils/word-filter';
import Goldwork from '@/app/components/goldwork';

const FILTERS = {
  reference_type: 'Quran' as NonNullable<QuranHadithFilters['reference_type']>,
  surah_name: '',
  surah_number: '',
  verse_translation: '',
  verse_text: '',
  startsWith_surah: '',
  startsWith_verse: '',
  language: 'English' as 'English' | 'Arabic',
};

export default function QuranHadithContent() {
  const router = useRouter();
  const { filters, setFilters, applied, page, anyApplied, apply, clear, goToPage } = useIndexFilters(FILTERS);

  const [allItems, setAllItems] = useState<QuranHadith[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [surahNames, setSurahNames] = useState<{ name: string; arabicName: string }[]>([]);

  const isArabic = filters.language === 'Arabic';

  const pageSize = 20;
  const isArabicResults = applied.language === 'Arabic';

  const getReferenceLabel = (item: QuranHadith) => {
    if (isArabicResults) {
      return item.arabic_name || item.surah_name_arabic || '-';
    }
    return item.reference || item.surah_name || item.title || '-';
  };

  const getTitleLabel = (item: QuranHadith) => item.title || '-';

  const getDetailText = (item: QuranHadith) =>
    isArabicResults ? (item.verse_text || item.arabic_text || '-') : (item.verse_translation || item.english_translation || '-');

  const getArabicDetailText = (item: QuranHadith) => item.verse_text || item.arabic_text || '';

  const getPoetLabel = (item: QuranHadith) => item.poet || '';

  const getTextNumbers = (item: QuranHadith) => item.text_numbers?.map(t => t.value).filter(Boolean) || [];

  const getTargetUrl = (item: QuranHadith) => {
    const refs = item.text_numbers?.map(t => t.value).join(',') || '';
    const urlSlug = item.title || item.reference || item.surah_name || item.documentId;
    const params = new URLSearchParams({
      ...(refs ? { refs } : {}),
      entry: item.documentId,
    });
    return `/indexes/quran-hadith/${encodeURIComponent(urlSlug)}?${params.toString()}`;
  };

  // Initialize: Fetch ALL items once
  useEffect(() => {
    const fetchAllData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [data, namesData] = await Promise.all([
          quranHadithApi.getAllQuranHadiths(),
          quranHadithApi.getSurahNames()
        ]);
        setAllItems(data);
        setSurahNames(namesData);
      } catch (err) {
        setError('Failed to load Qur\'an and Hadith references. Please try again later.');
        console.error('Error fetching quran and hadith:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAllData();
  }, []);

  const query = isArabicResults ? applied.verse_text : applied.verse_translation;
  const letter = isArabicResults ? applied.startsWith_verse : applied.startsWith_surah;

  // The references of the chosen kind and surah that have a text in this language, in the order of their sources
  const references = React.useMemo(() => {
    const { reference_type, surah_name } = applied;
    const source = (item: QuranHadith) => (isArabicResults && item.surah_name_arabic) || item.surah_name || '';
    return allItems
      .filter(item => (item as any).reference_type === reference_type)
      .filter(item => !surah_name || reference_type !== 'Quran' || item.surah_name === surah_name)
      .filter(item => ((isArabicResults ? item.verse_text : item.verse_translation) || '').trim() !== '')
      .sort((a, b) => isArabicResults
        ? source(a).localeCompare(source(b), 'ar')
        : normalizeForSort(source(a)).localeCompare(normalizeForSort(source(b))));
  }, [allItems, applied, isArabicResults]);

  // The words are looked for in all that is shown of a reference: its source, and the text in either language
  const searched = (item: QuranHadith) => ({
    names: applied.reference_type === 'Poetry' ? [getPoetLabel(item)] : [getReferenceLabel(item), isArabicResults ? '' : item.title],
    texts: [getDetailText(item), isArabicResults ? '' : getArabicDetailText(item)],
  });

  const found = React.useMemo(() => filterByWords(
    references.filter(item => isArabicResults
      ? item.verse_text.startsWith(letter)
      : normalizeForSort(item.surah_name).startsWith(letter.toLowerCase())),
    query,
    searched,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ), [references, letter, query]);

  const total = found.length;
  const totalPages = Math.ceil(total / pageSize);
  const currentPage = Math.min(page, Math.max(totalPages, 1));
  const rows = found.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const labels = groupLabels(rows, found, query);

  // A text is cut after two lines, but not one that was found, as what was found may be further on
  const whole = (row: Found<QuranHadith>, text: string) => (row.marks(text).length > 0 ? 'index-content__text--whole' : '');

  const handleLetterSelect = (chosen: string) => apply(filters.language === 'English'
    ? { ...filters, startsWith_surah: chosen, startsWith_verse: '' }
    : { ...filters, startsWith_verse: chosen, startsWith_surah: '' });

  // The table's columns and header, the same while the references load
  const tableCols = (
    <>
      <col className="index-content__col-source" />
      <col />
      {!isArabicResults && <col />}
      <col className="index-content__col-numbers" />
    </>
  );
  const tableHead = (
    <>
      <th className={`index-content__th ${isArabicResults ? 'index-content__th--right' : ''}`}>
        {applied.reference_type === 'Poetry'
          ? (isArabicResults ? 'الشاعر' : 'Poet')
          : (isArabicResults ? 'المصدر' : 'Source')}
      </th>
      {!isArabicResults && <th className="index-content__th">English Translation</th>}
      <th className="index-content__th index-content__th--right">{isArabicResults ? 'النص العربي' : 'Arabic Text'}</th>
      <th className={`index-content__th ${isArabicResults ? 'index-content__th--right' : ''}`}>
        {isArabicResults ? 'أرقام النص' : 'Text Number(s)'}
      </th>
    </>
  );

  return (
    <div className="index-content goldwork-host">
      {/* "This Qurʾan is a set of written lines enclosed by two covers ... and thus has need of an interpreter" (Oration 123) */}
      <Goldwork className="goldwork--rahl" />
      {/* Hero Section */}
      <div className="index-content__hero">
        <div className="index-content__container">
          <div className="index-content__header">
            <div className="index-content__icon-box">
              <Bookmark className="w-6 h-6" />
            </div>
            <h1 className="index-content__title">
              Index of Qur&apos;an &amp; Hadith
            </h1>
          </div>
          <p className="index-content__subtitle">
            Discover references to the Holy Qur&apos;an and prophetic traditions in Nahj al-Balaghah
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
                <h2 className="index-content__filter-title">{isArabic ? 'عوامل التصفية' : 'Filters'}</h2>
                {anyApplied && (
                  <Button
                    onClick={clear}
                    variant='outlined'
                    size='sm'
                    icon={<X className="w-4 h-4" />}
                  >
                    {isArabic ? 'مسح عوامل التصفية' : 'Clear Filters'}
                  </Button>
                )}
              </div>

              <div className="index-content__filter-grid-4">
                <div>
                  <label className="index-content__filter-label">{isArabic ? 'اللغة' : 'Language'}</label>
                  <Select
                    value={filters.language || 'English'}
                    onChange={(value) => setFilters({ ...filters, language: value as 'English' | 'Arabic' })}
                    options={[
                      { value: 'English', label: isArabic ? 'الإنجليزية' : 'English' },
                      { value: 'Arabic', label: isArabic ? 'العربية' : 'Arabic' }
                    ]}
                    label="Language"
                    placeholder={isArabic ? 'اختر اللغة' : 'Select Language'}
                  />
                </div>
                <div>
                  <label className="index-content__filter-label">{isArabic ? 'المرجع' : 'Reference'}</label>
                  <Select
                    value={filters.reference_type || ''}
                    onChange={(value) => {
                      const newFilters = { ...filters, reference_type: value as any };
                      if (value !== 'Quran') newFilters.surah_name = '';
                      setFilters(newFilters);
                    }}
                    options={[
                      { value: 'Quran', label: isArabic ? 'القرآن' : "Qur'an" },
                      { value: 'Hadith', label: isArabic ? 'الحديث' : 'Hadith' },
                      { value: 'Poetry', label: isArabic ? 'الشعر' : 'Poetry' },
                      { value: 'Proverbs', label: isArabic ? 'الأمثال' : 'Proverbs' }
                    ]}
                    label="Reference"
                    placeholder={isArabic ? 'اختر المرجع' : 'Select Reference'}
                  />
                </div>
                {(filters.reference_type === 'Quran' || !filters.reference_type) && (
                  <div>
                    <label className="index-content__filter-label">{isArabic ? 'السورة' : 'Surah'}</label>
                    <Select
                      value={filters.surah_name}
                      onChange={(value) => setFilters({ ...filters, surah_name: value })}
                      options={[
                        { value: '', label: isArabic ? 'جميع السور' : 'All Surahs' },
                        ...surahNames.map(surah => ({
                          value: surah.name,
                          label: filters.language === 'Arabic' && surah.arabicName ? surah.arabicName : surah.name
                        }))
                      ]}
                      label="Surah"
                      placeholder={isArabic ? 'اختر السورة' : 'Select a Surah'}
                    />
                  </div>
                )}
                {filters.language === 'English' ? (
                  <Input
                    label="Search Translation"
                    placeholder="Search translation…"
                    value={filters.verse_translation}
                    onChange={(e) => setFilters({ ...filters, verse_translation: e.target.value })}
                  />
                ) : (
                  <Input
                    label="البحث في النص العربي"
                    placeholder="ابحث بالعربية…"
                    value={filters.verse_text}
                    onChange={(e) => setFilters({ ...filters, verse_text: e.target.value })}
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
            selectedLetter={filters.language === 'English' ? (filters.startsWith_surah || '') : (filters.startsWith_verse || '')}
            onSelectLetter={handleLetterSelect}
            language={filters.language || 'English'}
          />
        </div>

        {/* Results */}
        <div>
          {loading ? (
            <IndexListingSkeleton
              label="Loading the Qur'an and Hadith references"
              cols={tableCols}
              head={tableHead}
              dir={isArabicResults ? 'rtl' : 'ltr'}
              row={(index) => <QuranHadithRowSkeleton index={index} arabic={isArabicResults} />}
              card={(index) => <QuranHadithCardSkeleton index={index} arabic={isArabicResults} />}
              cardAlign="top"
              cards={4}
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
              elsewhere={letter ? filterByWords(references, query, searched).length : 0}
              onEveryLetter={() => handleLetterSelect('')}
            />
          ) : (
            <>
              <ClosestNote query={query} found={found} />
              <div className="index-content__results-bar">
                <div className="index-content__results-count">
                  {isArabicResults ? (
                    <>
                      عرض <span className="index-content__results-count-bold">{rows.length}</span> من <span className="index-content__results-count-bold">{total}</span> نتائج
                    </>
                  ) : (
                    <Showing page={currentPage} pageSize={pageSize} total={total} of={['reference', 'references']} />
                  )}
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
                    <table className="index-content__table" dir={isArabicResults ? 'rtl' : 'ltr'}>
                      <colgroup>{tableCols}</colgroup>
                      <thead className="index-content__thead">
                        <tr>{tableHead}</tr>
                      </thead>
                      <tbody className="index-content__tbody">
                        {rows.map((row, i) => {
                          const { item } = row;
                          const displayText = getDetailText(item);
                          const arabicDetailText = getArabicDetailText(item);
                          const poetLabel = getPoetLabel(item);
                          const textNumbers = getTextNumbers(item);
                          const targetUrl = getTargetUrl(item);

                          return (
                            <React.Fragment key={item.id}>
                              <GroupRow label={labels[i]} columns={isArabicResults ? 3 : 4} />
                              <tr
                                className="index-content__tr"
                                onClick={() => router.push(targetUrl)}
                              >
                                <td className={`index-content__td ${isArabicResults ? 'index-content__td--right' : ''}`}>
                                  {applied.reference_type === 'Poetry' ? (
                                    <Link href={targetUrl} onClick={event => event.stopPropagation()} className="index-content__cell-primary">
                                      <Marked text={poetLabel || '–'} found={row} />
                                    </Link>
                                  ) : (
                                    <div className="index-content__source-cell">
                                      <Link
                                        href={targetUrl}
                                        onClick={event => event.stopPropagation()}
                                        className={`index-content__cell-primary ${isArabicResults ? 'font-taha' : ''}`}
                                      >
                                        <Marked text={getReferenceLabel(item)} found={row} />
                                      </Link>
                                      {!isArabicResults && getTitleLabel(item) !== '-' && (
                                        <span className="index-content__cell-secondary">
                                          <Marked text={getTitleLabel(item)} found={row} />
                                        </span>
                                      )}
                                      {item.category && !['Quran', 'Hadith', 'Proverbs'].includes(item.category) && (
                                        <span className="index-content__category-pill">
                                          {item.category}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </td>
                                {!isArabicResults && (
                                  <td className="index-content__td">
                                    <span className={`index-content__cell-text--hoverable ${whole(row, displayText)}`}>
                                      <Marked text={displayText} found={row} />
                                    </span>
                                  </td>
                                )}
                                {!isArabicResults ? (
                                  <td className="index-content__td index-content__td--right">
                                    {arabicDetailText && (
                                      <span className={`index-content__cell-arabic--muted font-taha ${whole(row, arabicDetailText)}`} dir="rtl">
                                        <Marked text={arabicDetailText} found={row} />
                                      </span>
                                    )}
                                  </td>
                                ) : (
                                  <td className="index-content__td index-content__td--right">
                                    <span className={`index-content__cell-text--hoverable font-taha ${whole(row, displayText)}`} dir="rtl">
                                      <Marked text={displayText} found={row} />
                                    </span>
                                  </td>
                                )}
                                <td className={`index-content__td ${isArabicResults ? 'index-content__td--right' : ''}`}>
                                  {textNumbers.length > 0 && (
                                    <div className="index-content__text-numbers">
                                      {textNumbers.map((num, idx) => (
                                        <span key={idx} className="index-content__text-number">
                                          {num}
                                        </span>
                                      ))}
                                    </div>
                                  )}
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
                  const displayText = getDetailText(item);
                  const arabicDetailText = getArabicDetailText(item);
                  const poetLabel = getPoetLabel(item);
                  const targetUrl = getTargetUrl(item);

                  return (
                    <React.Fragment key={item.id}>
                      {labels[i] && <p className="index-content__group-label">{labels[i]}</p>}
                      <Link
                        href={targetUrl}
                        className="index-content__mobile-card"
                        dir={isArabicResults ? 'rtl' : 'ltr'}
                      >
                        <div className="index-content__corner-tl--hover" />
                        <div className="index-content__corner-br--hover" />
                        <div className="index-content__mobile-card-inner--top">
                          <div className="index-content__mobile-card-content">
                            <div className="index-content__mobile-card-title-row">
                              <span className={`index-content__mobile-card-surah ${isArabicResults ? 'font-taha' : ''}`}>
                                <Marked text={getReferenceLabel(item)} found={row} />
                              </span>
                              {item.category && (
                                <span className="index-content__mobile-card-verse">
                                  {item.category}
                                </span>
                              )}
                            </div>
                            {poetLabel && (
                              <div className="index-content__mobile-card-meta">
                                {isArabicResults ? 'الشاعر: ' : 'Poet: '}<Marked text={poetLabel} found={row} />
                              </div>
                            )}
                            {!isArabicResults && getTitleLabel(item) !== '-' && (
                              <div className="index-content__mobile-card-meta">
                                <Marked text={getTitleLabel(item)} found={row} />
                              </div>
                            )}
                            {!isArabicResults ? (
                              <>
                                <div className={`index-content__mobile-card-text ${whole(row, displayText)}`}>
                                  <Marked text={displayText} found={row} />
                                </div>
                                {arabicDetailText && (
                                  <div className={`index-content__mobile-card-text index-content__mobile-card-text--arabic-muted font-taha ${whole(row, arabicDetailText)}`} dir="rtl">
                                    <Marked text={arabicDetailText} found={row} />
                                  </div>
                                )}
                              </>
                            ) : (
                              <div className={`index-content__mobile-card-text font-taha ${whole(row, displayText)}`} dir="rtl">
                                <Marked text={displayText} found={row} />
                              </div>
                            )}
                          </div>
                          <div className={`index-content__arrow-btn index-content__arrow-btn--shrink ${isArabicResults ? 'rotate-180' : ''}`}>
                            <ArrowRight className="w-4 h-4" />
                          </div>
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
