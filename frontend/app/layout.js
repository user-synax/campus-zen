import { Inter } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { PushRegistrar } from "@/components/app/PushRegistrar";
import { ConsentAwareAnalytics } from "@/components/ConsentAwareAnalytics";
import { QueryProvider } from "@/components/providers/query-provider";
import { CzToaster } from "@/components/ui/sonner";
import { ACCENT_COOKIE } from "@/lib/accent";
import { MOTION_COOKIE } from "@/lib/motion";
import { THEME_COOKIE } from "@/lib/theme";

// TwitterChirp is proprietary — Inter is the documented substitute.
// Variable weight covers the 400 / 500 / 700 / 800 scale from DESIGN.md.
// The monospace stack for ids, slugs and OTPs is a plain CSS fallback in
// globals.css (--font-jetbrains), so no second webfont is shipped.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata = {
  title: {
    default: "CampusZen — Student Social Network",
    template: "%s — CampusZen",
  },
  description:
    "CampusZen is a student-first social network to discover students, share thoughts, and stay connected to campus life across India.",
  applicationName: "CampusZen",
  keywords: ["campuszen", "student social network", "college", "campus"],
  authors: [{ name: "CampusZen" }],
  creator: "CampusZen",
  publisher: "CampusZen",
  category: "social",
  metadataBase: new URL("https://campuszen.tech"),
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "/icons/icon-512.png", type: "image/png", sizes: "512x512" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    shortcut: [{ url: "/icons/icon-192.png", type: "image/png", sizes: "192x192" }],
    apple: [{ url: "/icons/apple-touch-icon.png", type: "image/png", sizes: "180x180" }],
  },
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "https://campuszen.tech",
    siteName: "CampusZen",
    title: "CampusZen — Student Social Network",
    description:
      "CampusZen is a student-first social network to discover students, share thoughts, and stay connected to campus life across India.",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "CampusZen — Student Social Network",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "CampusZen — Student Social Network",
    description:
      "CampusZen is a student-first social network to discover students, share thoughts, and stay connected to campus life across India.",
    images: ["/og.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
  appleWebApp: {
    capable: true,
    title: "CampusZen",
    statusBarStyle: "default",
  },
};

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
  colorScheme: "light",
};

const orgJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "CampusZen",
  url: "https://campuszen.tech",
  logo: "https://campuszen.tech/campusZen.png",
};

// Theme bootstrap. This layout used to `await cookies()` to read the theme
// cookie — which made every route dynamic. Next.js skips prefetching for
// dynamic routes without loading boundaries, so every sidebar navigation was
// a full server roundtrip (page + sidebar highlight both appeared seconds
// later). Moving the read here restores static rendering: sidebar links get
// prefetched in the viewport and swaps happen with zero roundtrip.
//
// A plain inline <script> (not next/script) runs synchronously during HTML
// parse, so the first paint already has the right appearance — theme, accent
// color and motion. next/script's beforeInteractive queued inline code behind
// the client runtime, which painted one theme and flipped to the other on
// refresh. suppressHydrationWarning on <html> covers the attributes React
// would otherwise flag the script as having changed.
const appearanceBootstrapScript = `(function(){try{var c=document.cookie;var d=document.documentElement;var dark=/(?:^|;\\s*)${THEME_COOKIE}=dark(?:;|$)/.test(c);if(dark)d.classList.add("dark");var m=d.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<m.length;i++)m[i].setAttribute("content",dark?"#000000":"#ffffff");var a=c.match(/(?:^|;\\s*)${ACCENT_COOKIE}=([a-z]+)(?:;|$)/);if(a&&a[1]!=="blue")d.setAttribute("data-cz-accent",a[1]);if(/(?:^|;\\s*)${MOTION_COOKIE}=reduced(?:;|$)/.test(c))d.setAttribute("data-cz-motion","reduced")}catch(e){}})()`;

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} h-full antialiased`}
    >
      <body className="min-h-dvh flex flex-col">
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: trusted constant, appearance bootstrap
          dangerouslySetInnerHTML={{ __html: appearanceBootstrapScript }}
        />
        <Script
          id="organization-jsonld"
          type="application/ld+json"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: trusted static schema data
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
        <PushRegistrar />
        <QueryProvider>{children}</QueryProvider>
        <CzToaster />
        <ConsentAwareAnalytics />
      </body>
    </html>
  );
}
