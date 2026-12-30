/**
 * Next.js calls this whenever a link or the code opens an address.
 *
 * Asking for the very page one is on (the logo on the home page, "Orations" on the orations, the same search again) leads
 * back to its top. Next.js 16.0 did that by itself; 16.5 only fetches the page's data again and leaves the reader where
 * they are. (This hook isn't told of `scroll: false`; nothing on the site uses that.)
 */
export function onRouterTransitionStart(url: string, type: 'push' | 'replace' | 'traverse') {
  const { href, hash } = window.location;
  if (type !== 'traverse' && !hash && new URL(url, href).href === href) window.scrollTo({ top: 0 });
}
