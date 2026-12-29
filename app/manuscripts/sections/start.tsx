'use client';
import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { SectionPicker } from '@/app/components/section-picker';
import { ButtonLink } from '@/app/components/ui';

/** Two manuscripts, each with its text attached: one shown, one folded away */
const PagesWithText = () => (
  <svg className="ms-hub-start__art" viewBox="0 0 112 92" aria-hidden="true">
    {[1, 59].map((x, folded) => (
      <g key={x} transform={`translate(${x} 1)`}>
        <rect className="ms-hub-start__page" width="52" height="54" />
        <path className="ms-hub-start__ink" d="M10 12h32M15 19.5h27M10 27h32M18 34.5h24M10 42h32" />
        <rect className="ms-hub-start__text" y="54" width="52" height={folded ? 11 : 36} />
        <path className="ms-hub-start__lines" d={folded ? 'M23 58l3 3 3-3' : 'M12 62h30M20 68.5h22M10 76.5h30M10 83h22'} />
      </g>
    ))}
  </svg>
);

/** Into the viewer: what it shows, and the text to open it at */
export default function ManuscriptStart() {
  const [{ section, heading }, setText] = useState({ section: '1.1', heading: '' });

  return (
    <div className="ms-hub-start">
      <div className="ms-hub-start__about">
        <PagesWithText />
        <div>
          <h2 className="ms-hub-start__title">Read the manuscripts</h2>
          <p className="ms-hub-start__desc">
            Each has its text attached, in Arabic and English, to show or hide. Open one, or several side by side.
          </p>
        </div>
      </div>
      <div className="ms-hub-start__open" role="group" aria-label="Open the manuscripts at">
        <SectionPicker section={section} heading={heading} onChange={(next, title) => setText({ section: next, heading: title })} />
        <ButtonLink href={`/manuscripts/view?section=${section}`} variant="solid" size="sm">
          Open <ArrowRight aria-hidden="true" />
        </ButtonLink>
      </div>
    </div>
  );
}
