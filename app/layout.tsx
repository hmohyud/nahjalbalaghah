import type { Metadata, Viewport } from "next";
import "./globals.css";
import Header from "./components/ui/header";
import Footer from "./components/ui/footer";
import { DISPLAY_SETTINGS_SCRIPT } from "./utils/display-settings";
import { AuthProvider } from "./components/auth/auth-provider";
import SiteLoader, { SITE_LOADER_SCRIPT } from "./components/site-loader";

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
  // No address of the site's own is written into its metadata: the same pages are served from several
  // (Vercel, the test server, and later nahjalbalaghah.org), so a fixed one would be wrong on the others.
  // Link previews use the address of the page itself, and robots.txt and the sitemap (app/robots.ts,
  // app/sitemap.ts) are built from whichever address was asked for
  openGraph: {
    title: "Nahj al-Balaghah | The Way of Eloquence",
    description: "A scholarly digital archive of Nahj al-Balaghah: the sermons, letters, and sayings of Imam Ali ibn Abi Talib.",
    siteName: "Nahj al-Balaghah",
    locale: "en_US",
    type: "website"
  },
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png"
  }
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
    // <html> before React hydrates
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: DISPLAY_SETTINGS_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: SITE_LOADER_SCRIPT }} />
      </head>
      {/* Browser extensions add attributes to <body> before React hydrates (ColorZilla's
          cz-shortcut-listen, Grammarly's data-gr-ext-installed); the page sets none of its own there */}
      <body suppressHydrationWarning>
        <SiteLoader />
        <AuthProvider>
          <Header />
          <main>
            {children}
          </main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
