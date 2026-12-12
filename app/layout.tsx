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
  metadataBase: new URL("https://nahj-al-balagha.com"),
  openGraph: {
    title: "Nahj al-Balaghah | The Way of Eloquence",
    description: "A scholarly digital archive of Nahj al-Balaghah: the sermons, letters, and sayings of Imam Ali ibn Abi Talib.",
    url: "https://nahj-al-balagha.com",
    siteName: "Nahj al-Balaghah",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Nahj al-Balaghah - The Way of Eloquence"
      }
    ],
    locale: "en_US",
    type: "website"
  },
  twitter: {
    card: "summary_large_image",
    title: "Nahj al-Balaghah | The Way of Eloquence",
    description: "A scholarly digital archive of the sermons, letters, and sayings of Imam Ali ibn Abi Talib.",
    images: ["/og-image.jpg"]
  },
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png"
  },
  alternates: {
    canonical: "/",
    languages: {
      en: "/en",
      ar: "/ar"
    }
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
