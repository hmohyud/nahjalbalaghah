'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { ScrollText, X, Search } from 'lucide-react';
import Link from 'next/link';
import { Button, Input } from '@/app/components/ui';
import { AlphabetChips } from '@/app/components/content-widgets';
import { Marked } from '@/app/components/marked';
import { Skeleton, SkeletonRegion } from '@/app/components/skeleton';
import { GlossaryEntry, glossaryEntriesApi } from '@/api';
import { normalizeArabic } from '@/app/utils/text-formatting';
import { filterByWords } from '@/app/utils/word-filter';

interface SourcesListContentProps {
    contentTypeLabel: string;
    itemNumber: string;
}

const CONTENT_TYPE_LABELS_AR: Record<string, string> = {
    Oration: 'الخطبة',
    Letter: 'الرسالة',
    Saying: 'الحكمة',
};

export default function SourcesListContent({ contentTypeLabel, itemNumber }: SourcesListContentProps) {
    const router = useRouter();
    const pathname = usePathname();
    const [searchQuery, setSearchQuery] = useState('');
    const [letter, setLetter] = useState('');
    const [sources, setSources] = useState<GlossaryEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const contentTypeLabelAr = CONTENT_TYPE_LABELS_AR[contentTypeLabel] || contentTypeLabel;

    useEffect(() => {
        const fetchSources = async () => {
            try {
                setLoading(true);
                const parts = itemNumber.split('.');
                const isParagraphLevel = parts.length > 2;
                const response = await glossaryEntriesApi.getGlossaryEntries({
                    pageSize: 200,
                    ...(isParagraphLevel
                        ? { paragraphNumber: itemNumber }
                        : { postSermonNumber: itemNumber })
                });
                setSources(response.data || []);
            } catch (err) {
                console.error('Failed to fetch sources:', err);
                setError('فشل تحميل المصادر. يرجى المحاولة مرة أخرى لاحقاً.');
            } finally {
                setLoading(false);
            }
        };

        if (itemNumber) {
            fetchSources();
        }
    }, [itemNumber, contentTypeLabel]);

    const handleClearFilters = () => {
        setSearchQuery('');
        setLetter('');
    };

    const handleRowClick = (source: GlossaryEntry) => {
        router.push(`${pathname}/${source.documentId || source.id}`);
    };

    const hasActiveFilters = searchQuery !== '' || letter !== '';

    const startsWith = (chosen: string) => (source: GlossaryEntry) => normalizeArabic(source.word || '').startsWith(chosen);
    const found = filterByWords(sources.filter(startsWith(letter)), searchQuery, ({ word, author, title, volumepage, content }) => ({
        names: [word, author, title],
        texts: [volumepage, content],
    }));

    return (
        <div dir="rtl" className="index-content sources-page font-taha">
            {/* Hero Section */}
            <div className="index-content__hero">
                <div className="index-content__container">
                    <div className="index-content__header">
                        <div className="index-content__icon-box">
                            <ScrollText className="w-6 h-6" />
                        </div>
                        <h1 className="index-content__title sources-page__title">مصادر {contentTypeLabelAr} {itemNumber}</h1>
                    </div>
                    <p className="index-content__subtitle">مصادر تاريخية ومراجع تثبت صحة هذا النص.</p>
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
                                <h2 className="index-content__filter-title sources-page__title">التصفية</h2>
                                {hasActiveFilters && (
                                    <Button
                                        onClick={handleClearFilters}
                                        variant='outlined'
                                        size='sm'
                                        icon={<X className="w-4 h-4" />}
                                    >
                                        مسح الفلاتر
                                    </Button>
                                )}
                            </div>

                            <Input
                                label="البحث عن مصدر"
                                placeholder="ابحث حسب اسم المؤلف أو الكتاب..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                    </div>
                </div>

                <div className="index-content__alphabet">
                    <AlphabetChips
                        selectedLetter={letter}
                        onSelectLetter={setLetter}
                        language="Arabic"
                        hasLetter={(chosen) => sources.length === 0 || sources.some(startsWith(chosen))}
                    />
                </div>

                <div className="index-content__table-card">
                    <div className="index-content__corner-tl" />
                    <div className="index-content__corner-br" />
                    {loading ? (
                        <SkeletonRegion label="جارٍ تحميل المصادر" className="index-content__table-scroll">
                            <table className="index-content__table" aria-hidden="true">
                                <thead className="index-content__thead">
                                    <tr>
                                        <th className="index-content__th index-content__th--right">المصدر</th>
                                        <th className="index-content__th index-content__th--right">المؤلف / الكتاب</th>
                                    </tr>
                                </thead>
                                <tbody className="index-content__tbody">
                                    {Array.from({ length: 6 }, (_, i) => (
                                        <tr key={i}>
                                            <td className="index-content__td index-content__td--right">
                                                <span className="sources-page__link">
                                                    <Skeleton width="7em" height="0.8em" />
                                                </span>
                                                <div className="sources-page__muted">
                                                    <Skeleton inline width="35%" height="0.8em" />
                                                </div>
                                            </td>
                                            <td className="index-content__td index-content__td--right">
                                                <div className="sources-page__author">
                                                    <Skeleton inline width="45%" height="0.8em" />
                                                </div>
                                                <div className="sources-page__muted">
                                                    <Skeleton inline width="65%" height="0.8em" />
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </SkeletonRegion>
                    ) : error ? (
                        <div className="sources-page__message sources-page__message--error">{error}</div>
                    ) : found.length === 0 ? (
                        <div className="sources-page__message">لم يتم العثور على مصادر لهذا النص.</div>
                    ) : (
                        <div className="index-content__table-scroll">
                            <table className="index-content__table">
                                <thead className="index-content__thead">
                                    <tr>
                                        <th className="index-content__th index-content__th--right">المصدر</th>
                                        <th className="index-content__th index-content__th--right">المؤلف / الكتاب</th>
                                    </tr>
                                </thead>
                                <tbody className="index-content__tbody">
                                    {found.map(({ item: source, marks }, i) => (
                                        <tr
                                            key={source.id}
                                            onClick={() => handleRowClick(source)}
                                            className="sources-page__row"
                                        >
                                            <td className="index-content__td index-content__td--right">
                                                <Link
                                                    href={`${pathname}/${source.documentId || source.id}`}
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="sources-page__link"
                                                >
                                                    <Marked text={source.word} found={found[i]} />
                                                </Link>
                                                {source.volumepage && (
                                                    <div className="sources-page__muted"><Marked text={source.volumepage} found={found[i]} /></div>
                                                )}
                                            </td>
                                            <td className="index-content__td index-content__td--right">
                                                <div className="sources-page__author"><Marked text={source.author || '-'} found={found[i]} /></div>
                                                <div className="sources-page__muted"><Marked text={source.title || '-'} found={found[i]} /></div>
                                                {/* What it quotes is on its own page: here only where it has the words */}
                                                {marks(source.content).length > 0 && (
                                                    <div className="sources-page__muted"><Marked text={source.content} found={found[i]} around={90} /></div>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
