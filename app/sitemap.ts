import type { MetadataRoute } from 'next';
import { requestOrigin } from './utils/request-origin';

// The pages the site's own navigation leads to, at whichever address the sitemap was asked from. Left
// out: a reader's own notes, search, /contact-us (the same page as /contact), the pages nothing links to
// (/explore, /toc, /scholarly-notes, /manuscripts/information and the older timelines under /orations and
// /letters), the manuscript viewer and /editions/about, which open at a chosen section or edition, and
// each text's own page
const PAGES = [
  '/',
  '/orations',
  '/letters',
  '/sayings',
  '/timeline',
  '/manuscripts',
  '/indexes',
  '/indexes/names-places',
  '/indexes/terms',
  '/indexes/quran-hadith',
  '/indexes/religious-concepts',
  '/indexes/glossary',
  '/radis',
  '/conclusions',
  '/about-nahj-al-balaghah',
  '/about-us',
  '/contact',
  '/privacy',
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = await requestOrigin();
  return PAGES.map((path) => ({ url: `${origin}${path}` }));
}
