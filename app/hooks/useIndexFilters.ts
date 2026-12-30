import { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

/**
 * The filters of an index and the page of it that is open. They are kept in the address, so that a search can be
 * shared, and is still there on the way back from an entry. The page has the whole list, so nothing is asked of the
 * server: the address is changed in place, a moment after the typing stops.
 */
export function useIndexFilters<F extends Record<string, string>>(defaults: F) {
  const pathname = usePathname();
  const address = useSearchParams().toString();
  const [applied, page] = useMemo(() => {
    const params = new URLSearchParams(address);
    const given = Object.fromEntries(Object.keys(defaults).map((key) => [key, params.get(key) || defaults[key]]));
    return [given as F, Math.max(parseInt(params.get('page') || '1', 10) || 1, 1)] as const;
  }, [address, defaults]);

  const [filters, setFilters] = useState(applied);

  const written = useRef(address);
  const write = (next: F, toPage: number, how: 'pushState' | 'replaceState') => {
    const params = new URLSearchParams();
    for (const key of Object.keys(defaults)) {
      if (next[key] && next[key] !== defaults[key]) params.set(key, next[key]);
    }
    if (toPage > 1) params.set('page', String(toPage));
    written.current = params.toString();
    window.history[how](null, '', written.current ? `${pathname}?${written.current}` : pathname);
  };

  // An address that wasn't written here (Back, a link) says what the filters are. One that was only catches up with
  // them, and more may have been typed by then.
  useEffect(() => {
    if (address !== written.current) setFilters(applied);
    written.current = address;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address]);

  useEffect(() => {
    if (Object.keys(defaults).every((key) => filters[key] === applied[key])) return;
    const timeout = window.setTimeout(() => write(filters, 1, 'replaceState'), 200);
    return () => window.clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  return {
    /** As they are in the boxes */
    filters,
    setFilters,
    /** As the list has them */
    applied,
    page,
    anyApplied: Object.keys(defaults).some((key) => applied[key] !== defaults[key]),
    /** Sets the filters and applies them at once */
    apply: (next: F) => {
      setFilters(next);
      write(next, 1, 'replaceState');
    },
    clear: () => {
      setFilters(defaults);
      write(defaults, 1, 'pushState');
    },
    goToPage: (next: number) => {
      write(applied, next, 'pushState');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
  };
}
