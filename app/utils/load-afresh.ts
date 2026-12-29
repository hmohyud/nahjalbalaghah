const LOADED_AFRESH = 'nb-loaded-afresh';

/**
 * Loads an address from the server, and with it the site as it is now. It doesn't do so twice within a few seconds
 * in one tab: what the first time didn't mend the next wouldn't either, and the page would go round and round.
 * Returns whether the page is on its way.
 */
export function loadAfresh(address = window.location.href): boolean {
  try {
    if (Date.now() - Number(sessionStorage.getItem(LOADED_AFRESH)) < 10_000) return false;
    sessionStorage.setItem(LOADED_AFRESH, String(Date.now()));
  } catch {
    // (Without storage there is no knowing)
    return false;
  }
  if (address === window.location.href) window.location.reload();
  else window.location.assign(address);
  return true;
}
