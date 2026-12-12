import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { ManuscriptStudioSkeleton } from '@/app/components/manuscripts';
import ManuscriptsContent from '../sections/content';

export const metadata: Metadata = {
  title: "Manuscript Viewer",
  description: "View, compare and read manuscripts of Nahj al-Balaghah alongside the critical edition.",
};

export default function ManuscriptViewerPage() {
  return (
    <div className="mss-page">
      <h1 className="sr-only">Manuscript viewer</h1>
      <Suspense fallback={<ManuscriptStudioSkeleton />}>
        <ManuscriptsContent />
      </Suspense>
    </div>
  );
}
