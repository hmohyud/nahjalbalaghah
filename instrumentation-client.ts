// What Next.js 16.5 leaves to the site when a reader goes from page to page. This file runs before the rest of the site.

/**
 * The address that is being opened, the history's entry as it was then (the router writes to it on arrival), and
 * whether the address is being loaded instead, see below
 */
let opening: { address: URL; entry: unknown; loads: boolean } | undefined;

// For Back and Forward in Firefox, see returnToPlace
const isFirefox = CSS.supports('-moz-appearance', 'none');
let nextFrame = 0;
let held: ReturnType<typeof setTimeout> | undefined;

/** Next.js calls this whenever a link or the code opens an address. */
export function onRouterTransitionStart(url: string, type: 'push' | 'replace' | 'traverse') {
  if (type !== 'traverse') noteRows(); // (on Back and Forward, the history is at the other page's entry by now)

  const { href, pathname, search, hash } = window.location;
  const address = new URL(url, href);
  opening = { address, entry: window.history.state, loads: false };
  if (type === 'traverse') {
    if (isFirefox) returnToPlace();
    return;
  }

  // Asking for the very page one is on (the logo on the home page, "Orations" on the orations, the same search again)
  // leads back to its top. Next.js 16.0 did that by itself; 16.5 only fetches the page's data again and leaves the
  // reader where they are. (This hook isn't told of `scroll: false`; nothing on the site uses that.)
  if (!hash && address.href === href) window.scrollTo({ top: 0 });

  // So does asking for it with something else after the "?" ("Orations" on page 3 of them, another word on the search
  // page), which Next.js takes for the same page still. But not to a passage in it: there the page goes by itself.
  if (address.pathname === pathname && address.search !== search && !address.hash && !address.searchParams.has('highlightRef')) {
    onArrival(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  }
}

/** Notes in the history's entry that is being left how many rows of a list the reader has come to, for Back. On phones the
 * lists grow as one scrolls; they would come back with their first rows only, and without the one the reader was at. */
function noteRows() {
  const rows = [...document.querySelectorAll('.content-listing__list > div')];
  const seen = rows.filter(row => row.getBoundingClientRect().top < window.innerHeight).length;
  if (rows.length) window.history.replaceState({ ...window.history.state, rows: seen }, '');
}

/** Takes the reader back to their place, in Firefox. The browser goes there by itself right after this, but while the page
 * that is being left still stands, so no further down than that one reaches. That page is given room for any place first. */
function returnToPlace() {
  const { style } = document.documentElement;
  const awaited = opening;
  const before = window.scrollY;
  style.minHeight = '999999px';
  holdStill();
  cancelAnimationFrame(nextFrame);
  nextFrame = requestAnimationFrame(() => {
    const place = window.scrollY;
    style.removeProperty('min-height');
    // Mostly the other page is there by now. If not, the one that is being left stays as it was until then
    if (awaited?.entry === window.history.state) window.scrollTo(0, before);
    if (opening === awaited) onArrival(() => goTo(place));
  });
}

/** Goes to a place on the page. If the page doesn't reach that far yet, it follows what comes in, for five seconds at most
 * and only as long as the reader doesn't scroll: a text that is still on its way from the CMS, or the rows of a list that
 * grows on phones. That one grows only while its end is near, and from the foot of the page it isn't: the footer is tall. */
function goTo(place: number, since = performance.now()) {
  const root = document.documentElement;
  const awaited = opening;
  if (performance.now() - since > 5000) return;
  holdStill();
  if (window.scrollY !== place) window.scrollTo(0, Math.round(place)); // (it would only drop the fraction)
  if (window.scrollY > place - 1) return;

  document.querySelector('[data-grows]')?.scrollIntoView({ block: 'end' });
  const at = window.scrollY;
  const height = root.scrollHeight;
  requestAnimationFrame(() => {
    const hasScrolled = window.scrollY !== at && root.scrollHeight === height;
    if (opening === awaited && !hasScrolled) goTo(place, since);
  });
}

/** For a second, has the page jump to a place at once and stay there while its parts come in. Otherwise Firefox glides, as
 * Chrome does (`scroll-behavior: smooth` in globals.css), but breaks off part way when the page changes meanwhile; and it
 * moves on with what changes above the place, which is counted in the finished page. */
function holdStill() {
  const { style } = document.documentElement;
  style.scrollBehavior = 'auto';
  style.overflowAnchor = 'none';
  document.documentElement.getClientRects(); // (so that this holds at once)
  clearTimeout(held);
  held = setTimeout(() => {
    style.removeProperty('scroll-behavior');
    style.removeProperty('overflow-anchor');
  }, 1000);
}

/** Does something when the page that is being opened is there, before it is drawn. By then the browser has noted where
 * the reader was on the page before, for Back. */
function onArrival(then: () => void) {
  const awaited = opening;
  const look = () => {
    if (opening !== awaited) return; // (they have gone elsewhere meanwhile)
    if (awaited?.entry === window.history.state) requestAnimationFrame(look);
    else then();
  };
  look();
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
