'use client';
import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { type Post, type TextType, postsApi } from '@/api/posts';
import { audioApi } from '@/api/audio';
import ContentDescription from './content-description';
import ParallelView from './parallel-view';
import { ArrowLeft, Book, GitCompare, ChevronLeft, ChevronRight, Split } from 'lucide-react';
import { Button, ButtonLink, Select } from '../ui';
import AdjacentCard from './adjacent-card';
import TextDrawing from './text-drawing';
import { Skeleton, SkeletonRegion, SkeletonText } from '../skeleton';
import { ManuscriptComparisonModal, comparisonSection } from '../manuscripts';
import { isSeparatelyNumbered } from '@/api/manuscripts';
import AudioPlayer from './audio-player';
import { editionInfo } from '@/app/utils/editions';
import { getPostEditionTitles, postHasEdition } from '@/app/utils/preferences';
import { NotesButton, TextNotes } from '../notes/notes-ui';
import { noteDocKey, type NoteDoc } from '../notes/notes-store';

interface ContentDetailsPageProps {
  contentType: 'orations' | 'letters' | 'sayings';
  title: string;
  api: {
    getContentById: (id: number) => Promise<Post | null>;
  };
  id?: number;
}

const TEXT_TYPES: Record<ContentDetailsPageProps['contentType'], TextType> = { orations: 'Oration', letters: 'Letter', sayings: 'Saying' };

export default function ContentDetailsPage({ contentType, title, api, id: propId }: ContentDetailsPageProps) {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();

  // Try to get id from prop first, then from params.id, then from catch-all params
  const id = propId || (() => {
    if (params.id) return parseInt(params.id as string);
    if (params.params && Array.isArray(params.params) && params.params.length >= 2) {
      return parseInt(params.params[1]);
    }
    return NaN;
  })();
  const returnPage = searchParams.get('returnPage');
  const returnSort = searchParams.get('returnSort');
  const returnSearch = searchParams.get('returnSearch');
  const editionParam = searchParams.get('edition');
  const display = searchParams.get('display');
  const highlightRef = searchParams.get('highlightRef');
  const englishWord = searchParams.get('word');
  const arabicWord = searchParams.get('arabicWord');

  const [content, setContent] = useState<Post | null>(null);

  // The edition of the post being viewed; navigation stays within it
  const contentEditionTitle = getPostEditionTitles(content)[0] || '';
  const currentEditionTitle = contentEditionTitle || editionParam || '';

  const buildDetailsUrl = (postId: number | string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (currentEditionTitle) params.set('edition', currentEditionTitle);
    // Paragraph/word highlights belong to the current post only
    params.delete('highlightRef');
    params.delete('word');
    params.delete('arabicWord');
    const qs = params.toString();
    return qs ? `/content/details/${contentType}/${postId}?${qs}` : `/content/details/${contentType}/${postId}`;
  };

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isComparisonModalOpen, setIsComparisonModalOpen] = useState(false);
  // Manuscript pages are filed under Qutbuddin's numbering; editions numbered on their own
  // (ʿAṭṭār) can't be matched to them by number
  const manuscriptSection = comparisonSection(content, contentType);
  const contentEditions = getPostEditionTitles(content);
  const hasManuscriptSection = !!manuscriptSection
    && !(contentEditions.length > 0 && contentEditions.every(isSeparatelyNumbered));
  const [adjacentPosts, setAdjacentPosts] = useState<{ previous: Post | null; next: Post | null }>({
    previous: null,
    next: null
  });
  const [adjacentLoading, setAdjacentLoading] = useState(false);
  const [allItemNumbers, setAllItemNumbers] = useState<{ id: number; number: string }[]>([]);
  const [navigationPosts, setNavigationPosts] = useState<Post[]>([]);
  const [audioTracks, setAudioTracks] = useState<{ arabic?: string; english?: string }>({});
  const [isParallelViewActive, setIsParallelViewActive] = useState(false);
  const [availablePosts, setAvailablePosts] = useState<Post[]>([]);

  const getDisplayNumber = (sermonNumber?: string | null) => {
    if (!sermonNumber) return '';
    if (sermonNumber.includes('.')) {
      return sermonNumber.split('.').pop() || sermonNumber;
    }
    return sermonNumber;
  };

  const getEditionPrefix = (sermonNumber?: string | null) => {
    if (!sermonNumber || !sermonNumber.includes('.')) return '';
    return sermonNumber.split('.')[0] || '';
  };

  const sortPostsByDisplayNumber = (posts: Post[]) => {
    return [...posts].sort((a, b) => {
      const aNum = parseInt(getDisplayNumber(a.sermonNumber), 10);
      const bNum = parseInt(getDisplayNumber(b.sermonNumber), 10);
      if (isNaN(aNum) || isNaN(bNum)) {
        return getDisplayNumber(a.sermonNumber).localeCompare(getDisplayNumber(b.sermonNumber));
      }
      return aNum - bNum;
    });
  };

  // The edition's other texts of this kind, for Prev, Next and the number to go to
  useEffect(() => {
    if (!content) return;
    let cancelled = false;
    // A text with no edition named goes with those numbered as it is ("1." or "4.")
    const editionPrefix = contentEditionTitle ? '' : getEditionPrefix(content.sermonNumber);
    postsApi.getTexts(TEXT_TYPES[contentType], contentEditionTitle || undefined)
      .then(texts => {
        if (cancelled) return;
        const scoped = editionPrefix ? texts.filter(text => getEditionPrefix(text.sermonNumber) === editionPrefix) : texts;
        const sorted = sortPostsByDisplayNumber(scoped);
        setNavigationPosts(sorted);
        const numbers = sorted.map(text => ({ id: text.id, number: getDisplayNumber(text.sermonNumber) || text.id.toString() }));
        setAllItemNumbers(numbers.filter((item, index) => numbers.findIndex(other => other.number === item.number) === index));
      })
      .catch(err => {
        console.error('Failed to fetch item numbers:', err);
        if (cancelled) return;
        setNavigationPosts([]);
        setAllItemNumbers([]);
      });
    return () => { cancelled = true; };
    // Only refetch when the edition scope changes, not on every item change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contentEditionTitle, contentEditionTitle ? '' : getEditionPrefix(content?.sermonNumber), contentType, !!content]);

  const getBackUrl = () => {
    const urlParams = new URLSearchParams();
    if (returnPage) urlParams.set('page', returnPage);
    if (returnSort) urlParams.set('sort', returnSort);
    if (returnSearch) urlParams.set('search', returnSearch);
    if (currentEditionTitle) urlParams.set('edition', currentEditionTitle);
    if (display) urlParams.set('display', display);

    const queryString = urlParams.toString();
    return queryString ? `/${contentType}?${queryString}` : `/${contentType}`;
  };

  const handleBackNavigation = (e: React.MouseEvent) => {
    e.preventDefault();
    router.push(getBackUrl());
  };

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setAdjacentLoading(true);
        setError(null);

        const contentData = await api.getContentById(id);

        setContent(contentData);
      } catch (err) {
        setError(`Failed to load ${contentType.slice(0, -1)} details. Please try again.`);
        console.error(`Error loading ${contentType.slice(0, -1)}:`, err);
      } finally {
        setLoading(false);
        setAdjacentLoading(false);
      }
    };

    if (!isNaN(id)) {
      loadData();
    }
  }, [id, api, contentType]);

  useEffect(() => {
    if (!content || navigationPosts.length === 0) {
      setAdjacentPosts({ previous: null, next: null });
      setAdjacentLoading(false);
      return;
    }

    const currentNumber = getDisplayNumber(content.sermonNumber);
    let currentIndex = navigationPosts.findIndex((post) => post.id === content.id);
    if (currentIndex === -1 && currentNumber !== '') {
      currentIndex = navigationPosts.findIndex((post) => getDisplayNumber(post.sermonNumber) === currentNumber);
    }

    if (currentIndex === -1) {
      setAdjacentPosts({ previous: null, next: null });
      setAdjacentLoading(false);
      return;
    }

    setAdjacentPosts({
      previous: currentIndex > 0 ? navigationPosts[currentIndex - 1] : null,
      next: currentIndex < navigationPosts.length - 1 ? navigationPosts[currentIndex + 1] : null,
    });
    setAdjacentLoading(false);
  }, [content, navigationPosts]);

  useEffect(() => {
    const fetchAudio = async () => {
      if (content?.sermonNumber) {
        const audio = await audioApi.getAudioBySermonNumber(content.sermonNumber);
        setAudioTracks({
          arabic: audio?.audioTracks?.arabic?.url,
          english: audio?.audioTracks?.english?.url,
        });
      } else {
        setAudioTracks({});
      }
    };
    fetchAudio();
  }, [content]);

  useEffect(() => {
    const fetchAvailablePosts = async () => {
      if (!content) return;

      try {
        const typeMapping: Record<string, string> = {
          'orations': 'Oration',
          'letters': 'Letter',
          'sayings': 'Saying'
        };

        const uniqueById = (posts: Post[]) => {
          const seen = new Set<number>();
          return posts.filter(post => {
            if (seen.has(post.id)) return false;
            seen.add(post.id);
            return true;
          });
        };

        // Prefer sermonNumber for grouping editions as they can be split across post-bases
        // and use different prefixes (e.g., 1.1 vs 4.1 for Oration 1)
        if (content.sermonNumber) {
          const itemNumber = content.sermonNumber.includes('.')
            ? content.sermonNumber.split('.').pop()
            : content.sermonNumber;

          const responseByNumber = await postsApi.getPosts({
            filters: {
              $or: [
                { sermonNumber: itemNumber },
                { sermonNumber: content.sermonNumber },
                { sermonNumberEndsWith: `.${itemNumber}` }
              ],
              type: typeMapping[contentType]
            },
            pageSize: 50 // Ensure we get all editions
          });

          let responseByBase: Post[] = [];
          if (content.post_base_documentId) {
            const byBase = await postsApi.getPostsByPostBaseDocumentId(content.post_base_documentId);
            responseByBase = byBase.data || [];
          }

          const combinedResults = uniqueById([
            ...(responseByNumber.data || []),
            ...responseByBase,
            content
          ]).filter(post => post.type === typeMapping[contentType]);

          // Filter for exact item number match to avoid matching e.g. ".11" when searching for ".1"
          // and also include the current post and any results with no sermonNumber
          const matchedPosts = combinedResults.filter(p => {
            if (!p.sermonNumber) return true;
            const pNum = p.sermonNumber?.split('.').pop();
            return pNum === itemNumber;
          });

          setAvailablePosts(matchedPosts.length > 0 ? matchedPosts : combinedResults);
        } else if (content.post_base_documentId) {
          // Fallback to post_base_documentId if sermonNumber is not available
          const response = await postsApi.getPostsByPostBaseDocumentId(content.post_base_documentId);
          setAvailablePosts(response.data);
        }
      } catch (error) {
        console.error('Failed to fetch available editions:', error);
      }
    };

    fetchAvailablePosts();
  }, [content?.sermonNumber, content?.post_base_documentId, contentType]);

  const getContentTypeLabel = () => {
    switch (contentType) {
      case 'orations':
        return 'Oration';
      case 'letters':
        return 'Letter';
      case 'sayings':
        return 'Saying';
      default:
        return 'Post';
    }
  };

  const navigateToPost = (post: Post) => {
    router.push(buildDetailsUrl(post.id));
  };

  // The reader's notes belong to this text (shared by editions with the same numbering)
  const sermonNumber = (content?.sermonNumber || '').trim();
  const noteEdition = currentEditionTitle || 'Qutbuddin';
  // Keyed by the shared number, as manuscripts are: Milani's Oration 1 is "4.1" and its notes are
  // Oration 1's ("1.1"). An edition numbered on its own (ʿAṭṭār) keeps its own numbers and notes.
  const noteNumber = isSeparatelyNumbered(noteEdition) ? sermonNumber : (manuscriptSection || sermonNumber);
  const noteDoc = useMemo<NoteDoc | null>(() => {
    if (!content || !sermonNumber) return null;
    const heading = content.heading && content.heading !== 'Untitled' ? ` · ${content.heading}` : '';
    return {
      docKey: noteDocKey(contentType, noteNumber, noteEdition),
      docType: contentType,
      docNumber: noteNumber,
      docTitle: `${getContentTypeLabel()} ${getDisplayNumber(sermonNumber)}${heading}`.slice(0, 200),
      postId: content.id,
      edition: currentEditionTitle,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content?.id, content?.heading, sermonNumber, noteNumber, noteEdition, contentType, currentEditionTitle]);
  const noteParagraphs = useMemo(() => {
    const numbers = (content?.paragraphs || []).map(p => (p.number || '').trim()).filter(Boolean);
    return Array.from(new Set(numbers)).sort((a, b) => {
      const pa = a.split('.').map(Number);
      const pb = b.split('.').map(Number);
      for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
        if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
      }
      return 0;
    });
  }, [content?.paragraphs]);

  if (loading) {
    // The page as it will be, with placeholders for the text and the buttons that wait on it. Back
    // needs nothing from the CMS, so it is there already
    return (
      <div className="content-details-page">
        <div className="content-details-container">
          <div className="content-details__header">
            <button
              onClick={handleBackNavigation}
              className="content-back-button"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to {title}
            </button>

            {/* Prev, Go to #, Next */}
            <div className="content-details__actions content-details__actions--pager">
              <Skeleton width="7rem" height="3.125rem" />
              <Skeleton width="9rem" height="3.125rem" />
              <Skeleton width="7rem" height="3.125rem" />
            </div>
          </div>

          <SkeletonRegion label={`Loading the ${getContentTypeLabel().toLowerCase()}`}>
            {/* Parallel View, Compare, Manuscripts */}
            <div className="content-details__toolbar">
              <div className="content-details__actions">
                <Skeleton width="12rem" height="3.125rem" />
                <Skeleton width="9rem" height="3.125rem" />
                <Skeleton width="11rem" height="3.125rem" />
              </div>
            </div>

            {/* The text: its heading and display menu, its number, then a passage or two of the
                Arabic and the English, each under its number */}
            <div className="content-panel">
              <div className="content-panel__corner--tl" />
              <div className="content-panel__corner--br" />

              <div className="content-panel__inner">
                <div className="content-panel__header">
                  <div className="content-panel__title">
                    <Skeleton inline width="55%" height="0.8em" />
                  </div>
                  <div className="content-desc__controls">
                    <Skeleton height="3.125rem" className="content-desc__select" />
                  </div>
                </div>

                <div className="content-desc__badge-wrapper">
                  <Skeleton width="3.25rem" height="1.75rem" />
                </div>

                <div className="content-desc__paragraphs">
                  {[0, 1].map((i) => (
                    <div key={i} className="content-desc__paragraph">
                      <div className="content-desc__para-badge">
                        <Skeleton width="3.75rem" height="1.75rem" />
                      </div>
                      <div className="content-desc__arabic-wrapper">
                        <div className="arabic-text-block">
                          <div className="content-desc__arabic-line" dir="rtl">
                            <SkeletonText lines={3} lastLine={i === 0 ? '45%' : '70%'} />
                          </div>
                        </div>
                      </div>
                      <div className="english-text-block">
                        <div className="content-desc__english-text">
                          <SkeletonText lines={4} lastLine={i === 0 ? '62%' : '38%'} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </SkeletonRegion>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="content-details-page content-details__error-wrapper">
        <div className="content-details__error-inner">
          <h2 className="content-details__error-heading">
            {error}
          </h2>
          <button
            onClick={handleBackNavigation}
            className="content-error-button"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to {title}
          </button>
        </div>
      </div>
    );
  }

  if (!content) {
    return (
      <div className="content-details-page content-details__error-wrapper">
        <div className="content-details__error-inner">
          <h2 className="content-details__error-heading">
            {title.slice(0, -1)} not found
          </h2>
          <p className="content-details__not-found-text">The requested {contentType.slice(0, -1)} could not be found.</p>
          <button
            onClick={handleBackNavigation}
            className="content-error-button"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to {title}
          </button>
        </div>
      </div>
    );
  }

  return (
    // Pinned paragraphs are renumbered between this edition's numbers (sermonNumber) and the notes'
    <TextNotes doc={noteDoc} textNumber={sermonNumber} paragraphs={noteParagraphs}>
    <div className="content-details-page goldwork-host">
      <TextDrawing section={manuscriptSection} edition={currentEditionTitle} />
      <div className="content-details-container">
        {/* On paper, in place of the buttons and menus: which text this is, and whose edition */}
        <p className="content-details__printed">
          <strong>{getContentTypeLabel()} {getDisplayNumber(sermonNumber)}</strong>
          {currentEditionTitle && <> · {editionInfo(currentEditionTitle).summary}</>}
        </p>
        {/* Header with back button and action buttons */}
        <div className="content-details__header">
          <button
            onClick={handleBackNavigation}
            className="content-back-button"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to {title}
          </button>

          {/* Prev / jump-to / Next */}
          <div className="content-details__actions content-details__actions--pager">
            <Button
              variant='outlined'
              disabled={!adjacentPosts.previous}
              onClick={() => adjacentPosts.previous && navigateToPost(adjacentPosts.previous)}
              icon={<ChevronLeft className='w-4 h-4' />}
              className="content-details__action-btn"
            >
              Prev
            </Button>
            <div className="content-details__jump-select">
              <Select
                value={id.toString()}
                onChange={(value: string) => router.push(buildDetailsUrl(value))}
                options={allItemNumbers.map(item => ({ value: item.id.toString(), label: `${getContentTypeLabel()} ${item.number}` }))}
                label="Go to"
                placeholder="Go to #"
              />
            </div>
            <Button
              variant='outlined'
              disabled={!adjacentPosts.next}
              onClick={() => adjacentPosts.next && navigateToPost(adjacentPosts.next)}
              className="content-details__action-btn"
            >
              <div className='content-details__next-inner'>
                Next
                <ChevronRight className='w-4 h-4' />
              </div>
            </Button>
          </div>
        </div>

        {/* Audio + view / manuscript actions */}
        <div className="content-details__toolbar">
          <AudioPlayer tracks={audioTracks} />

          <div className="content-details__actions">
            <Button
              variant={isParallelViewActive ? 'solid' : 'outlined'}
              icon={<Split className='w-4 h-4' />}
              onClick={() => setIsParallelViewActive(!isParallelViewActive)}
              className="content-details__action-btn"
            >
              Parallel View
            </Button>
            {/* Manuscripts follow Qutbuddin's numbering, so they're only linked from posts that share it */}
            {hasManuscriptSection && (
              <Button
                variant='outlined'
                icon={<GitCompare className='w-4 h-4' />}
                onClick={() => setIsComparisonModalOpen(true)}
                className="content-details__action-btn"
              >
                Compare
              </Button>
            )}
            <ButtonLink
              href={hasManuscriptSection ? `/manuscripts/view?section=${manuscriptSection}` : '/manuscripts'}
              variant='outlined'
              icon={<Book className='w-4 h-4' />}
              className="content-details__action-btn"
            >
              Manuscripts
            </ButtonLink>
            <NotesButton className="content-details__action-btn" />
          </div>
        </div>

        {/* Main content */}
        {isParallelViewActive ? (
          <ParallelView
            key={content.id}
            initialPost={content}
            availablePosts={availablePosts}
            contentType={contentType}
            highlightRef={highlightRef}
            englishWord={englishWord}
            arabicWord={arabicWord}
          />
        ) : (
          <ContentDescription
            content={content}
            contentType={contentType}
            highlightRef={highlightRef}
            englishWord={englishWord}
            arabicWord={arabicWord}
          />
        )}

        {/* Next/Previous Navigation */}
        <div className="adjacent-post-nav">
          <div className="content-details__nav-grid">
            <AdjacentCard direction="previous" post={adjacentPosts.previous} label={getContentTypeLabel()} href={adjacentPosts.previous ? buildDetailsUrl(adjacentPosts.previous.id) : undefined} />
            <AdjacentCard direction="next" post={adjacentPosts.next} label={getContentTypeLabel()} href={adjacentPosts.next ? buildDetailsUrl(adjacentPosts.next.id) : undefined} />
          </div>
        </div>
      </div>

      {/* Manuscript Comparison Modal */}
      <ManuscriptComparisonModal
        isOpen={isComparisonModalOpen}
        onClose={() => setIsComparisonModalOpen(false)}
        content={content}
        contentType={contentType}
      />
    </div>
    </TextNotes>
  );
}
