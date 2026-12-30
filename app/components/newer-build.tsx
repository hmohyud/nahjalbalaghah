'use client';

import { useEffect } from 'react';
import { loadAfresh } from '@/app/utils/load-afresh';

/** A request of the router's for a page that is being opened, not one that it fetches ahead */
const opensPage = (init?: RequestInit) => {
  const asked = new Headers(init?.headers);
  return asked.has('rsc') && !asked.has('next-router-prefetch') && init?.priority !== 'low';
};

/**
 * Keeps links working in a page that was open while the site was updated. Such a page can't use what the server now
 * answers, as its scripts are those of the build before, and Next.js means to load the link's address instead. But
 * for a link that it had fetched ahead it drops the answer, so that a click does nothing (16.0.8, listenForDynamicRequest
 * in ppr-navigations.js). This looks at each answer the router gets, and when it is another build's, or no page at
 * all, goes to the address itself. Which build an answer is of is in its x-build header (next.config.ts), and which
 * one the page is of in <html data-build>.
 */
export default function NewerBuild() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    const { fetch } = window;

    const watched: typeof fetch = async (input, init) => {
      const answer = await fetch(input, init);
      if (!opensPage(init)) return answer;
      const build = answer.headers.get('x-build');
      const isPage = answer.ok && !!answer.headers.get('content-type')?.startsWith('text/x-component');
      if (isPage && (!build || build === document.documentElement.dataset.build)) return answer;

      const address = new URL(input instanceof Request ? input.url : input, window.location.href);
      address.searchParams.delete('_rsc');
      // (The router is left waiting while the page is on its way)
      return loadAfresh(address.href) ? new Promise<Response>(() => {}) : answer;
    };

    window.fetch = watched;
    return () => {
      if (window.fetch === watched) window.fetch = fetch;
    };
  }, []);

  return null;
}
