import type { NextConfig } from "next";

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
