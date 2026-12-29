'use client';

import { useEffect, useState } from 'react';
import { loadAfresh } from '@/app/utils/load-afresh';
import { isLoadFailure } from '@/lib/firebase';

/**
 * What stands in for a page that broke while it was being shown. If its scripts couldn't be loaded, most likely
 * because the site was updated after the page was opened, the page is first loaded afresh. `alone` is for when the
 * header and the footer aren't there around it.
 */
export default function PageError({ error, alone = false }: { error: Error; alone?: boolean }) {
  const [onItsWay, setOnItsWay] = useState(() => isLoadFailure(error));

  useEffect(() => {
    console.error(error);
    if (isLoadFailure(error)) setOnItsWay(loadAfresh());
  }, [error]);

  if (onItsWay) return <div className="not-found-page not-found-page--waiting" aria-busy="true" />;
  return (
    <div className={`not-found-page ${alone ? 'not-found-page--alone' : ''}`}>
      <div className="not-found-page__layout" role="alert">
        <p className="not-found-page__eyebrow">Something went wrong</p>
        <h1 className="not-found-page__title">This page couldn&rsquo;t be shown</h1>
        <p className="not-found-page__lead">Loading it again is often all it needs.</p>
        <div className="not-found-page__actions">
          <button type="button" className="ui-button ui-button--primary ui-button--md" onClick={() => window.location.reload()}>
            Load it again
          </button>
          {/* A plain link, as the router may be what broke */}
          <a href="/" className="ui-button ui-button--outline ui-button--md">Home</a>
        </div>
      </div>
    </div>
  );
}
