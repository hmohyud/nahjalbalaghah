'use client';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ManuscriptStudio, viewerQuery, type StudioState } from '@/app/components/manuscripts';

const SECTION_PATTERN = /^\d+\.\d+$/;

const list = (value: string | null) => (value || '').split(',').map(part => part.trim()).filter(Boolean);

/** What an address asks for, in the present form or in the one older links have */
function readAddress(params: { get: (name: string) => string | null }) {
  const mode = params.get('mode');
  const manuscripts = list(params.get('ms'));

  if (mode === 'compare' || mode === 'comparison') {
    const columns = list(params.get('cols'));
    const named = (kind: string) => columns.filter(column => column.startsWith(kind)).map(column => column.slice(kind.length)).filter(Boolean);
    const editions = named('ed:');
    return {
      initial: {
        manuscripts: columns.length ? named('ms:') : manuscripts,
        editions: editions.slice(0, 1),
        texts: [editions.length > 0],
        details: [params.get('view') === 'details'],
      },
      count: 2,
    };
  }

  const texts = list(params.get('text'));
  const details = list(params.get('details'));
  return {
    initial: {
      manuscripts: mode ? manuscripts.slice(0, 1) : manuscripts,
      editions: list(params.get('ed')),
      texts: texts.length ? texts.map(value => value !== 'closed') : undefined,
      details: details.length ? details.map(value => value === 'open') : undefined,
    },
    count: 1,
  };
}

/**
 * /manuscripts/view. The URL keeps the view shareable:
 *   ?section=1.12                                  one manuscript with its text
 *   &ms=<id>,<id>                                  these manuscripts, side by side
 *   &ed=Qutbuddin   or  ed=Qutbuddin,Milani        the edition of all their texts, or of each
 *   &text=closed    or  text=open,closed           the texts are open unless it says otherwise
 *   &details=open   or  details=closed,open        the details are closed unless it says otherwise
 * Older links still work: mode=single|edition|reading, mode=compare|comparison with
 * cols=ms:<id>,ed:Qutbuddin and view=details, and library=<id>.
 */
const ManuscriptsContent = () => {
  const searchParams = useSearchParams();

  const [section, setSection] = useState(() => {
    const fromUrl = (searchParams.get('section') || '').trim();
    return SECTION_PATTERN.test(fromUrl) ? fromUrl : '1.1';
  });
  const [{ initial, count }] = useState(() => readAddress(searchParams));
  const [preferred] = useState(() => searchParams.get('library') || undefined);

  const stateRef = useRef<StudioState | null>(null);

  const writeUrl = useCallback((currentSection: string) => {
    if (!stateRef.current) return;
    window.history.replaceState(window.history.state, '', `${window.location.pathname}?${viewerQuery(currentSection, stateRef.current)}`);
  }, []);

  useEffect(() => writeUrl(section), [section, writeUrl]);

  const handleStateChange = useCallback((state: StudioState) => {
    stateRef.current = state;
    writeUrl(section);
  }, [section, writeUrl]);

  return (
    <ManuscriptStudio
      variant="page"
      section={section}
      onSectionChange={setSection}
      initial={initial}
      initialCount={count}
      preferredManuscript={preferred}
      onStateChange={handleStateChange}
    />
  );
};

export default ManuscriptsContent;
