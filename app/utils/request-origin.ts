import { headers } from 'next/headers';

const LOCAL_HOST = /^(localhost|127\.0\.0\.1)(:\d+)?$/;
const PLAIN_HOST = /^[a-z0-9.-]+(:\d+)?$/i;

/**
 * The address a request was made to, such as https://nahjalbalaghah.vercel.app, for robots.txt and the
 * sitemap, which have to give full URLs; so the site's own address is never written into the code.
 * Vercel puts the host in x-forwarded-host, and so does Next under `next start` when no proxy has; a
 * proxy in front (nginx on the test server) has to pass the visitor's Host on. Anything that isn't a
 * plain host name is ignored. Every address but a local one is served over https. Reading the headers
 * makes the routes that use this run on each request rather than once when the site is built.
 */
export async function requestOrigin(): Promise<string> {
  const requestHeaders = await headers();
  const host = (requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host') ?? '').split(',')[0].trim();
  if (!PLAIN_HOST.test(host)) return 'http://localhost:3000';
  return `${LOCAL_HOST.test(host) ? 'http' : 'https'}://${host}`;
}
