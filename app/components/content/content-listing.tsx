'use client';
import React, { useState, useEffect } from 'react';
import { ListViewItem, Pagination } from '@/app/components/content-widgets';
import { ClosestNote, groupLabels } from '@/app/components/marked';
import { Skeleton, SkeletonRegion } from '@/app/components/skeleton';
import { type Post } from '@/api/posts';
import type { Found } from '@/app/utils/word-filter';
import { useInfiniteScroll } from '@/app/hooks/useInfiniteScroll';
import { ListItemSkeletons } from './content-skeletons';

interface ContentListingProps {
  content: Post[];
  onPageChange?: (page: number) => void;
  onLoadMore?: () => void;
  loading?: boolean;
  currentPage?: number;
  totalPages?: number;
  title?: string;
  subtitle: string;
  contentType: 'orations' | 'letters' | 'sayings';
  hasNextPage?: boolean;
  isTransitioning?: boolean;
  displayMode?: 'both' | 'english-only' | 'arabic-only';
  listingParams?: {
    page?: string;
    search?: string;
    sort?: string;
    edition?: string;
    display?: string;
  };
  showTopPagination?: boolean;
  /** What was searched for, and all that it found */
  results?: { query: string; found: Found<Post>[] } | null;
}

export default function ContentListing({
  content,
  onPageChange,
  onLoadMore,
  loading = false,
  currentPage = 1,
  totalPages = 1,
  title = "Content",
  subtitle,
  contentType,
  hasNextPage = false,
  isTransitioning = false,
  displayMode = 'both',
  listingParams,
  showTopPagination = false,
  results
}: ContentListingProps) {
  const [isMobile, setIsMobile] = useState(false);
  const [expandedItems, setExpandedItems] = useState<Set<number>>(new Set());

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);

    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const toggleExpanded = (id: number) => {
    setExpandedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const { lastElementRef } = useInfiniteScroll({
    hasNextPage,
    isLoading: false,
    loadMore: onLoadMore || (() => {}),
    threshold: 300
  });

  const foundAs = new Map(results?.found.map(one => [one.item.id, one]));
  const labels = results ? groupLabels(content.flatMap(item => foundAs.get(item.id) ?? []), results.found, results.query) : [];

  // (data-grows: for Back in Firefox, see goTo in instrumentation-client.ts)
  const renderListView = () => (
    <div className="content-listing__list" data-grows={(isMobile && hasNextPage) || undefined}>
      {content.map((item, index) => (
        <div
          key={item.id || index}
          ref={index === content.length - 1 && isMobile ? lastElementRef : undefined}
        >
          {labels[index] && <p className="content-listing__group-label">{labels[index]}</p>}
          <ListViewItem
            item={item}
            contentType={contentType}
            displayMode={displayMode}
            isExpanded={expandedItems.has(item.id)}
            onToggleExpand={() => toggleExpanded(item.id)}
            listingParams={listingParams}
            found={foundAs.get(item.id)}
          />
        </div>
      ))}
    </div>
  );

  const showInitialSkeleton = loading && content.length === 0;
  const showTransitionOverlay = isTransitioning && content.length > 0;

  return (
    <div className="content-listing__wrapper">
      {results && <ClosestNote {...results} />}
      <div className="content-listing__header">
        <p className="content-listing__subtitle">
          {showInitialSkeleton ? <Skeleton inline width="14em" /> : subtitle}
        </p>

        {/* Show pagination only on desktop at top */}
        {showTopPagination && totalPages > 1 && onPageChange && (
          <div className="content-listing__top-pagination">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={onPageChange}
              showRange={false}
              loading={loading}
            />
          </div>
        )}
      </div>

      {showInitialSkeleton ? (
        <SkeletonRegion label={`Loading the ${contentType}`}>
          <ListItemSkeletons displayMode={displayMode} />
        </SkeletonRegion>
      ) : (
        <div className="content-listing__results">
          {showTransitionOverlay && (
            <div className="content-listing__transition-overlay">
              <div className="content-listing__transition-badge">
                <span className="content-listing__transition-dot" />
                Updating results...
              </div>
            </div>
          )}
          {renderListView()}

          {/* Show pagination at bottom on desktop only */}
          {totalPages > 1 && onPageChange && (
            <div className="content-listing__bottom-pagination">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={onPageChange}
                showRange={false}
                loading={loading}
                label="Pages, below the list"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
