'use client';

import './fonts';
import './globals.css';
import PageError from './components/page-error';

/** When it is the header, the footer or what surrounds them that broke: the message alone */
export default function GlobalError({ error }: { error: Error }) {
  return (
    <html lang="en">
      <body>
        <main>
          <PageError error={error} alone />
        </main>
      </body>
    </html>
  );
}
