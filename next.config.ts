import type { NextConfig } from "next";

// This build's name. Every page has it (<html data-build>) and so has every answer of the server, by which a page
// that was opened before an update can tell that it is an old one (see instrumentation-client.ts; pages from before
// the upgrade to Next.js 16.5 look for it too, in a way of their own). It is kept in the environment, as Next.js
// reads this file in more than one process.
const BUILD = (process.env.NEXT_PUBLIC_BUILD ||= Date.now().toString(36));

const nextConfig: NextConfig = {
  // Otherwise `next dev` writes an AGENTS.md into the project, and a command that an AI assistant runs stops with a
  // recommendation to upgrade
  agentRules: false,
  experimental: { agentUpgrade: false },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.stockcake.com",
      },
      // Manuscript scans, for the sizes the CMS hasn't made (see toPageImage)
      {
        protocol: "https",
        hostname: "cms.nahjalbalaghah.org",
        pathname: "/uploads/**",
      },
    ],
  },
  async headers() {
    return [{ source: '/:path*', headers: [{ key: 'x-build', value: BUILD }] }];
  },
  // Google sign-in runs through the site's own address (NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN set to the
  // site's domain), so it works in browsers that keep other sites' storage apart. See FIREBASE_SETUP.md.
  async rewrites() {
    const project = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
    if (!project || project.startsWith('demo-')) return [];
    return [
      { source: '/__/auth/:path*', destination: `https://${project}.firebaseapp.com/__/auth/:path*` },
      { source: '/__/firebase/init.json', destination: `https://${project}.firebaseapp.com/__/firebase/init.json` },
    ];
  },
  async redirects() {
    return [
      {
        source: '/orations/details/:params+',
        destination: '/content/details/orations/:params+',
        permanent: true,
      },
      {
        source: '/letters/details/:params+',
        destination: '/content/details/letters/:params+',
        permanent: true,
      },
      {
        source: '/sayings/details/:params+',
        destination: '/content/details/sayings/:params+',
        permanent: true,
      },
      {
        source: '/indexes/details/:slug',
        destination: '/indexes/:slug',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
