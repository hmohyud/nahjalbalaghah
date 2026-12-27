import type { Metadata } from 'next';

const PICTURE = { url: '/link-preview.jpg', width: 1200, height: 630, alt: 'Nahj al-Balaghah: The Way of Eloquence' };

/**
 * What a link to a page shows wherever it is shared, besides the page's own title and description, which
 * Next puts in from its metadata. The picture has to have a full address, so it is left out where the
 * site's own isn't known.
 */
export function linkPreview(origin?: string): Metadata {
  return {
    metadataBase: origin ? new URL(origin) : undefined,
    openGraph: {
      siteName: 'Nahj al-Balaghah',
      locale: 'en_US',
      type: 'website',
      images: origin ? [PICTURE] : undefined,
    },
  };
}
