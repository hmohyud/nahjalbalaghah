'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, BookA, BookOpen, Languages, MapPin, Scale } from 'lucide-react';
import {
    postsApi,
    radisApi,
    conclusionsApi,
    indexTermsApi,
    quranHadithApi,
    namePlacesApi,
    religiousConceptsApi,
    type LinkedFootnote,
    type Post,
} from '@/api';
import { Button } from '@/app/components/ui';
import { MarkedParts, MarkedText } from '@/app/components/marked';
import { Skeleton } from '@/app/components/skeleton';
import { IndexEntrySkeleton } from '@/app/components/indexes/index-skeletons';
import { cleanText, oneLine } from '@/app/utils/cms-text';
import { DEFAULT_EDITION } from '@/app/utils/editions';
import { findForm, wordForms, type WordForm } from '@/app/utils/index-words';
import { compareNumbers, snippet, type SnippetPart } from '@/app/utils/search';
import { isArabicText } from '@/app/utils/text-formatting';
import { cleanReferences, parseTextReference } from '@/app/utils/text-reference';
import Goldwork from '@/app/components/goldwork';

type Language = 'english' | 'arabic';

/** A place in the book that an entry points to */
interface Passage {
    /** Its number in the book: "1.190.12" */
    number: string;
    group: string;
    /** As readers know it: "Oration 190" */
    name: string;
    section?: string;
    heading?: string;
    text: SnippetPart[];
    href: string;
    linkLabel: string;
}

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
    'terms': Languages,
    'names-places': MapPin,
    'quran-hadith': BookOpen,
    'religious-concepts': Scale,
    'glossary': BookA,
};

const TEXT_KINDS: Record<string, { group: string; path: string; number: string }> = {
    oration: { group: 'Orations', path: 'orations', number: '1' },
    letter: { group: 'Letters', path: 'letters', number: '2' },
    saying: { group: 'Sayings', path: 'sayings', number: '3' },
};
const GROUPS = ['Introduction', 'Orations', 'Letters', 'Sayings', 'Conclusion'];

// How much of a passage is shown on each side of the word
const AROUND = 170;

/** The passage around the first of the word's forms found in one of these parts of a text, or the opening of the first */
function passageIn(parts: { number: string; text: string }[], forms: WordForm[]) {
    for (const form of forms) {
        for (const { number, text } of parts) {
            const found = findForm(text, form);
            if (found.length) return { number, text: snippet({ text }, found, found[0], AROUND), found: true };
        }
    }
    return { number: parts[0].number, text: snippet({ text: parts[0].text }, [], undefined, AROUND), found: false };
}

const inEnglish = (translations: Post['translations']) => translations?.find(t => t.type === 'en' && t.text)?.text;

/** The parts of a text in a language: its main text, and its numbered sections */
function partsOf(post: Post, language: Language) {
    return [
        { number: post.sermonNumber, text: language === 'arabic' ? post.title : inEnglish(post.translations) },
        ...post.paragraphs.map(p => ({ number: p.number, text: language === 'arabic' ? p.arabic : inEnglish(p.translations) })),
    ].map(part => ({ number: String(part.number || '').trim(), text: oneLine(part.text) })).filter(part => part.text);
}

async function findPassages(references: string[], word: string, language: Language): Promise<Passage[]> {
    const parsed = references.map(parseTextReference).filter(reference => reference !== null);
    const { phrase, forms } = wordForms(word);
    const query = new URLSearchParams({ [language === 'arabic' ? 'arabicWord' : 'word']: word });
    const passages = new Map<string, Passage>();

    const numbers = [...new Set(parsed.filter(r => r.type in TEXT_KINDS).map(r => r.number.split('.').slice(0, 2).join('.')))];
    const [texts, introduction, conclusion] = await Promise.all([
        numbers.length ? postsApi.getTextsByNumber(numbers, language) : new Map<string, Post>(),
        radisApi.getIntroduction(DEFAULT_EDITION).catch(() => []),
        conclusionsApi.getConclusions().catch(() => ({ data: [] })),
    ]);

    for (const { type, number } of parsed) {
        const kind = TEXT_KINDS[type];
        const textNumber = number.split('.').slice(0, 2).join('.');
        const post = kind && texts.get(textNumber);
        if (!post) continue;
        const parts = partsOf(post, language);
        // The section the index names, or else wherever in the text the word is
        const section = number === textNumber ? undefined : parts.find(part => part.number === number || `${textNumber}.${part.number}` === number);
        if (!parts.length) continue;
        const passage = passageIn(section ? [section] : parts, forms);
        const key = `${post.id}:${passage.number}`;
        if (passages.has(key)) continue;
        const headings = [post.heading, post.TocEnglish, post.TocArabic].map(oneLine);
        passages.set(key, {
            number: passage.number,
            group: kind.group,
            name: `${post.type} ${textNumber.split('.')[1]}`,
            section: passage.number === post.sermonNumber ? undefined : passage.number,
            heading: headings.find(heading => heading && heading !== 'Untitled' && isArabicText(heading) === (language === 'arabic')),
            text: passage.text,
            href: `/content/details/${kind.path}/${post.id}?highlightRef=${passage.number}&${query}`,
            linkLabel: `Read the ${post.type.toLowerCase()}`,
        });
    }

    // al-Raḍī's own words: the sections the index names, and any others that have the word itself
    const frame = (group: string, name: string, path: string, sections: { number: string; cited: string; arabic: string; translation: string }[]) => {
        for (const { number, cited, ...section } of sections) {
            const text = oneLine(language === 'arabic' ? section.arabic : section.translation);
            if (!text) continue;
            const named = references.includes(cited);
            const passage = passageIn([{ number: cited, text }], named ? forms : phrase);
            if (!named && !passage.found) continue;
            passages.set(`${group}:${cited}`, {
                number: cited,
                group,
                name,
                section: sections.length > 1 ? number : undefined,
                text: passage.text,
                href: `/${path}?highlightRef=${number}&${query}`,
                linkLabel: `Read the ${group.toLowerCase()}`,
            });
        }
    };
    frame('Introduction', 'Raḍī’s introduction', 'radis', introduction.map(s => ({ ...s, cited: s.number })));
    frame('Conclusion', 'Raḍī’s conclusion', 'conclusions', conclusion.data.map(s => ({ ...s, cited: `4.${s.number}` })));

    return [...passages.values()].sort((a, b) => compareNumbers(a.number, b.number));
}

/** The entry with this word, where the address doesn't carry its references (a link from another page, say) */
async function findEntry(category: string, word: string): Promise<any> {
    const arabic = isArabicText(word);
    if (category === 'quran-hadith') {
        const { data } = await quranHadithApi.getQuranHadiths(1, 1, arabic ? { verse_text: word } : { verse_translation: word });
        return data?.[0];
    }
    const filters = arabic ? { word_arabic: word } : { word_english: word };
    if (category === 'terms') return (await indexTermsApi.getIndexTerms(1, 1, filters)).data?.[0];
    if (category === 'names-places') return (await namePlacesApi.getNamePlaces(1, 1, filters)).data?.[0];
    return (await religiousConceptsApi.getReligiousConcepts(1, 1, filters)).data?.[0];
}

const ENTRY_BY_ID: Record<string, (id: string) => Promise<{ data: any }>> = {
    'terms': id => indexTermsApi.getIndexTermById(id),
    'names-places': id => namePlacesApi.getNamePlaceById(id),
    'quran-hadith': id => quranHadithApi.getQuranHadithById(id),
};

const referencesOf = (entry: any): string[] => (entry?.text_numbers || []).map((t: { value: string }) => t.value);

export default function IndexDetailDispatcher() {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();

    // Support both old structure and new catch-all params
    let details = params.details as string[] | undefined;
    let slugParam = params.slug as string | undefined;
    // Legacy /indexes/details/<slug>/<term> URLs: shift past the 'details' segment
    // (mirrors the shift done in app/indexes/[slug]/[[...details]]/page.tsx)
    if (slugParam === 'details' && details && details.length > 0) {
        slugParam = details[0];
        details = details.slice(1);
    }
    const category = slugParam || (params.params && Array.isArray(params.params) ? params.params[0] : '');
    const termId = (params.id as string) || (details && Array.isArray(details) ? details[0] : '') || (params.params && Array.isArray(params.params) ? params.params[1] : '');

    const term = decodeURIComponent(termId).trim();
    const refsParam = searchParams.get('refs');
    const entryId = searchParams.get('entry');
    const language: Language = isArabicText(term) ? 'arabic' : 'english';
    const isArabicView = language === 'arabic';

    const [passages, setPassages] = useState<Passage[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [glossaryDescription, setGlossaryDescription] = useState<string | null>(null);
    const [hasReferences, setHasReferences] = useState(true);
    const [footnotes, setFootnotes] = useState<LinkedFootnote[]>([]);

    useEffect(() => {
        if (!term) return;
        let stale = false;
        const load = async () => {
            setLoading(true);
            setError(null);
            try {
                const byId = entryId ? ENTRY_BY_ID[category] : undefined;
                const entry = byId
                    ? byId(entryId!).then(response => response.data)
                    : refsParam ? Promise.resolve(null) : findEntry(category, term);
                const references = cleanReferences(refsParam ? [refsParam] : referencesOf(await entry));
                const [found, item, glossary] = await Promise.all([
                    findPassages(references, term, language),
                    // With the references in the address, only its footnotes depend on the entry
                    entry.catch(() => null),
                    category === 'names-places' ? namePlacesApi.getGlossaryDescription(term).catch(() => null) : null,
                ]);
                if (stale) return;
                setHasReferences(references.length > 0);
                setPassages(found);
                setFootnotes((item?.LinkFootnote || []).filter((note: LinkedFootnote) => note?.text?.trim()));
                setGlossaryDescription(glossary?.data?.[0]?.description || null);
            } catch (err) {
                console.error('Error fetching details:', err);
                if (!stale) setError('Failed to load details. Please try again.');
            } finally {
                if (!stale) setLoading(false);
            }
        };
        load();
        return () => {
            stale = true;
        };
    }, [term, language, refsParam, entryId, category]);

    const CategoryIcon = CATEGORY_ICONS[category] || BookOpen;
    const groups = GROUPS.map(group => ({ group, items: passages.filter(passage => passage.group === group) })).filter(({ items }) => items.length);

    // The term and its index come from the address, so the header shows while the references load
    const header = (
        <div className="index-detail__header">
            <div className="index-detail__header-inner">
                <button
                    onClick={() => router.back()}
                    className="index-detail__back-btn"
                    aria-label="Back"
                >
                    <ArrowLeft className="w-5 h-5" />
                    <span className="index-detail__back-label">Back</span>
                </button>
                <div className="index-detail__header-center">
                    <div className="index-detail__icon-box">
                        <CategoryIcon className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                    </div>
                    <div className={category === 'quran-hadith' ? 'index-detail__title-wrap--wide' : 'index-detail__title-wrap'}>
                        <h1 className={`index-detail__title ${isArabicView ? 'font-taha' : ''}`}>
                            &ldquo;{term}&rdquo;
                        </h1>
                        <span className="index-detail__language-label">{language}</span>
                    </div>
                </div>
                <div className="index-detail__header-spacer"></div>
            </div>
        </div>
    );

    if (loading) {
        return (
            <div className="index-detail__page">
                {header}
                <IndexEntrySkeleton label="Loading the references" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="index-detail__error-wrapper">
                <div className="index-detail__error-box">
                    <div className="index-detail__corner--tl"></div>
                    <div className="index-detail__corner--tr"></div>
                    <div className="index-detail__corner--bl"></div>
                    <div className="index-detail__corner--br"></div>
                    <div className="index-detail__error-msg">{error}</div>
                    <Button onClick={() => router.back()} variant="outlined">Go Back</Button>
                </div>
            </div>
        );
    }

    return (
        <div className="index-detail__page">
            {/* Header */}
            {header}

            {/* Results */}
            <div className="index-detail__results">
                {glossaryDescription && (
                    <div className={`index-detail__glossary ${isArabicView ? 'index-detail__glossary--rtl' : ''}`} dir={isArabicView ? 'rtl' : 'ltr'}>
                        <p className={`index-detail__glossary-text ${isArabicView ? 'font-taha' : ''}`}>
                            {glossaryDescription}
                        </p>
                    </div>
                )}

                {passages.length === 0 ? (
                    <div className="index-detail__empty">
                        <div className="index-detail__corner--tl"></div>
                        <div className="index-detail__corner--tr"></div>
                        <div className="index-detail__corner--bl"></div>
                        <div className="index-detail__corner--br"></div>
                        <p className="index-detail__empty-text">
                            {hasReferences
                                ? <>No content found for &ldquo;{term}&rdquo;.</>
                                : 'This entry does not have any linked text references yet.'}
                        </p>
                    </div>
                ) : (
                    <>
                        <p className="index-detail__count">
                            Found {passages.length} passage{passages.length !== 1 ? 's' : ''}
                        </p>
                        {groups.map(({ group, items }) => (
                            <section key={group} className="index-detail__group" aria-label={group}>
                                {groups.length > 1 && (
                                    <h2 className="index-detail__group-title">
                                        {group} {items.length > 1 && <span className="index-detail__group-count">{items.length}</span>}
                                    </h2>
                                )}
                                {items.map(passage => <PassageCard key={`${passage.href}`} passage={passage} arabic={isArabicView} Heading={groups.length > 1 ? 'h3' : 'h2'} />)}
                            </section>
                        ))}
                    </>
                )}

                {footnotes.length > 0 && (
                    <section className="index-detail__footnotes" aria-labelledby="linked-footnotes-heading">
                        <div className="index-detail__footnotes-header">
                            <div className="index-detail__icon-box">
                                <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                            </div>
                            <div>
                                <h2 id="linked-footnotes-heading" className="index-detail__footnotes-title">Footnotes</h2>
                                <p className="index-detail__count">Notes linked to &ldquo;{term}&rdquo;</p>
                            </div>
                        </div>

                        <div className="index-detail__footnotes-list">
                            {footnotes.map((footnote, index) => (
                                <article key={footnote.id} className="index-detail__card--static index-detail__footnote">
                                    <div className="index-detail__corner--tl"></div>
                                    <div className="index-detail__corner--br"></div>
                                    <span className="index-detail__footnote-number">{index + 1}</span>
                                    <div className="index-detail__footnote-body">
                                        <PassageText arabic={isArabicView}>
                                            <MarkedText text={cleanText(footnote.text)} ranges={placesOf(term, cleanText(footnote.text))} className="highlight-word" />
                                        </PassageText>
                                    </div>
                                </article>
                            ))}
                        </div>
                    </section>
                )}
            </div>

            {/* "Wisdom is his own lost camel that he seeks, his own missing saddlebags about which he inquires" (Oration 180) */}
            <div className="index-detail__rest" aria-hidden="true">
                <Goldwork className="goldwork--saddlebags" />
            </div>
        </div>
    );
}

/** Where the word is in a text, in the first of its forms found there */
const placesOf = (word: string, text: string) =>
    wordForms(word).forms.map(form => findForm(text, form)).find(ranges => ranges.length) || [];

function PassageText({ children, arabic }: { children: React.ReactNode; arabic: boolean }) {
    return (
        <p
            className={`index-detail__text ${arabic ? 'index-detail__text--arabic font-taha' : ''}`}
            dir={arabic ? 'rtl' : 'ltr'}
            lang={arabic ? 'ar' : 'en'}
        >
            {children}
        </p>
    );
}

function PassageCard({ passage, arabic, Heading }: { passage: Passage; arabic: boolean; Heading: 'h2' | 'h3' }) {
    return (
        <Link href={passage.href} className="index-detail__card group">
            {/* Accent corners on hover */}
            <div className="index-detail__corner-hover--tl"></div>
            <div className="index-detail__corner-hover--tr"></div>
            <div className="index-detail__corner-hover--bl"></div>
            <div className="index-detail__corner-hover--br"></div>

            <div className="index-detail__card-header">
                <div className="index-detail__card-tags">
                    <span className={passage.group === 'Introduction' || passage.group === 'Conclusion' ? 'index-detail__tag--accent' : 'index-detail__tag--primary'}>
                        {passage.name}
                    </span>
                    {passage.section && <span className="index-detail__tag--secondary">Section {passage.section}</span>}
                </div>
                <div className="index-detail__arrow-box">
                    <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4 index-detail__arrow-icon" />
                </div>
            </div>

            {passage.heading && (
                <Heading className={`index-detail__card-title ${arabic ? 'font-taha' : ''}`} dir={arabic ? 'rtl' : undefined} lang={arabic ? 'ar' : undefined}>
                    {passage.heading}
                </Heading>
            )}

            <div className="index-detail__card-body">
                <PassageText arabic={arabic}><MarkedParts parts={passage.text} className="highlight-word" /></PassageText>
            </div>

            <div className="index-detail__card-footer">
                <span className="index-detail__card-link">{passage.linkLabel} →</span>
            </div>
        </Link>
    );
}
