// Two things that Next.js 16.5 leaves to the site when a reader goes from page to page. This file runs before the rest
// of the site.

/**
 * The address that is being opened, the history's entry as it was then (the router writes to it on arrival), and
 * whether the address is being loaded instead, see below
 */
let opening: { address: URL; entry: unknown; loads: boolean } | undefined;

/** Next.js calls this whenever a link or the code opens an address. */
export function onRouterTransitionStart(url: string, type: 'push' | 'replace' | 'traverse') {
  const { href, hash } = window.location;
  const address = new URL(url, href);
  opening = { address, entry: window.history.state, loads: false };

  // Asking for the very page one is on (the logo on the home page, "Orations" on the orations, the same search again)
  // leads back to its top. Next.js 16.0 did that by itself; 16.5 only fetches the page's data again and leaves the
  // reader where they are. (This hook isn't told of `scroll: false`; nothing on the site uses that.)
  if (type !== 'traverse' && !hash && address.href === href) window.scrollTo({ top: 0 });
}

/** Whether a page that was fetched ahead can be shown: it is all there, and from the build that this page is of */
async function isUsable(answer: Response) {
  const build = answer.headers.get('x-build'); // (see next.config.ts)
  const isPage = answer.ok && !!answer.headers.get('content-type')?.startsWith('text/x-component');
  if (!isPage || (build && build !== document.documentElement.dataset.build)) return false;
  await answer.clone().arrayBuffer(); // (it can still break off)
  return true;
}

// The router fetches the pages ahead that a page's links lead to. If one is opened while it is on its way, 16.5.3
// counts on that one request, and leaves the page empty when nothing comes of it: when the connection is lost, the
// server is away, or the site has been updated since this page was loaded. (16.0 asked again; see
// createRenderTreeForSegment in its render-tree.js.) Here the address is loaded instead. This can go when a later
// version asks again by itself.
if (process.env.NODE_ENV === 'production') {
  const { fetch } = window;

  window.fetch = async (input, init) => {
    const answer = fetch(input, init);
    const part = new Headers(init?.headers).get('next-router-segment-prefetch');
    if (!part || part === '/_tree' || (await answer.then(isUsable).catch(() => false))) return answer;

    // Only if a reader is waiting for it: otherwise the router asks again when they open the page
    const { pathname } = new URL(input instanceof Request ? input.url : input, window.location.href);
    if (opening?.entry !== window.history.state || opening?.address.pathname !== pathname) return answer;

    // (Once: a page can have several parts. The router is left waiting while it is on its way)
    if (!opening.loads) {
      opening.loads = true;
      if (opening.address.href === window.location.href) window.location.reload();
      else window.location.assign(opening.address);
    }
    return new Promise<Response>(() => {});
  };
}
