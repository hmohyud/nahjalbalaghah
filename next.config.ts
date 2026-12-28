import { withSentryConfig } from "@sentry/nextjs";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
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

export default withSentryConfig(nextConfig, {
  // For all available options, see:
  // https://www.npmjs.com/package/@sentry/webpack-plugin#options

  org: "glide-dy",

  project: "javascript-nextjs",

  // Only print logs for uploading source maps in CI
  silent: !process.env.CI,

  // For all available options, see:
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/

  // Upload a larger set of source maps for prettier stack traces (increases build time)
  widenClientFileUpload: true,

  // Route browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers.
  // This can increase your server load as well as your hosting bill.
  // Note: Check that the configured route will not match with your Next.js middleware, otherwise reporting of client-
  // side errors will fail.
  tunnelRoute: "/monitoring",

  // Automatically tree-shake Sentry logger statements to reduce bundle size
  disableLogger: true,

  // Enables automatic instrumentation of Vercel Cron Monitors. (Does not yet work with App Router route handlers.)
  // See the following for more information:
  // https://docs.sentry.io/product/crons/
  // https://vercel.com/docs/cron-jobs
  automaticVercelMonitors: true,
});
