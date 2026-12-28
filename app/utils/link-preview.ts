import type { Metadata } from 'next';

const PICTURE = { url: '/link-preview.jpg', width: 1200, height: 630, alt: 'Nahj al-Balaghah: The Way of Eloquence' };

// The picture has to have a full address. A build that isn't told its own (the test server's) shows the copy on Vercel
const PICTURE_HOST = 'https://nahjalbalaghah.vercel.app';

/**
 * What a link to a page shows wherever it is shared, besides the page's own title and description, which
 * Next puts in from its metadata.
 */
export function linkPreview(origin?: string): Metadata {
  return {
    metadataBase: origin ? new URL(origin) : undefined,
    openGraph: {
      siteName: 'Nahj al-Balaghah',
      locale: 'en_US',
      type: 'website',
      images: [{ ...PICTURE, url: new URL(PICTURE.url, origin ?? PICTURE_HOST).href }],
    },
  };
}
