'use client';

import PageError from './components/page-error';

/** A page that broke, inside the site's own header and footer */
export default function BrokenPage({ error }: { error: Error }) {
  return <PageError error={error} />;
}
