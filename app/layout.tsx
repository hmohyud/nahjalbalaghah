import { Fragment } from "react";
import type { Metadata, Viewport } from "next";
import "./fonts";
import "./globals.css";
import Header from "./components/ui/header";
import Footer from "./components/ui/footer";
import { DISPLAY_SETTINGS_SCRIPT } from "./utils/display-settings";
import { AuthProvider } from "./components/auth/auth-provider";
import ScriptsRunning from "./components/scripts-running";
import SiteLoader, { SITE_LOADER_SCRIPT } from "./components/site-loader";
import { linkPreview } from "./utils/link-preview";

// Where this build will be served, as SITE_URL or Vercel says
const SITE_URL = process.env.SITE_URL
  || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined);

export const metadata: Metadata = {
  title: {
    default: "Nahj al-Balaghah | The Way of Eloquence",
    template: "%s | Nahj al-Balaghah"
  },
  description: "A scholarly digital archive of Nahj al-Balaghah: the sermons, letters, and sayings of Imam Ali ibn Abi Talib. Explore centuries of wisdom through authenticated manuscripts and translations.",
  keywords: [
    "Nahj al-Balaghah",
    "Way of Eloquence",
    "Imam Ali",
    "Islamic manuscripts",
    "Arabic literature",
    "Islamic wisdom",
    "Sharif al-Radi",
    "Islamic philosophy",
    "Classical Arabic",
    "Sermons",
    "Letters",
    "Sayings"
  ],
  // No address is written into the code as the site's own: the same pages are served from several (Vercel,
  // the test server, and later nahjalbalaghah.org), so a fixed one would be wrong on the others. A text's
  // page, robots.txt and the sitemap (app/robots.ts, app/sitemap.ts) use whichever address was asked for;
  // the pages made when the site is built, SITE_URL
  ...linkPreview(SITE_URL),
};

export const viewport: Viewport = {
  themeColor: "#2D5A47",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // The scripts below set the reader's display settings, and whether the load screen shows, on
    // <html> before React hydrates. data-scroll-behavior has Next.js jump to the top of a page that it opens, not glide
    // there (`scroll-behavior: smooth` in globals.css): Safari and Firefox break the glide off, part way down, when the
    // page's text comes in as it begins.
    <html lang="en" data-build={process.env.NEXT_PUBLIC_BUILD} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: DISPLAY_SETTINGS_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: SITE_LOADER_SCRIPT }} />
      </head>
      {/* Browser extensions add attributes to <body> before React hydrates (ColorZilla's
          cz-shortcut-listen, Grammarly's data-gr-ext-installed); the page sets none of its own there */}
      <body suppressHydrationWarning>
        <SiteLoader />
        <ScriptsRunning />
        <AuthProvider>
          <Header />
          <main>
            {/* The fragment has to stay. With an app/error.tsx, React may have to wait for the page while it hydrates
                <main>, and one that waits right inside an element makes it take the server's HTML for wrong and draw
                everything anew (a fault of React's, in Next.js 16.0.8) */}
            <Fragment key="page">{children}</Fragment>
          </main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
