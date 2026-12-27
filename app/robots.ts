import type { MetadataRoute } from 'next';
import { requestOrigin } from './utils/request-origin';

// robots.txt for whichever address it was asked from, pointing to that address's sitemap
export default async function robots(): Promise<MetadataRoute.Robots> {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: `${await requestOrigin()}/sitemap.xml`,
  };
}
