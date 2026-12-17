import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { Topbar } from "@/components/layout/Topbar";
import "./globals.css";

const ibmPlexSans = IBM_Plex_Sans({
  variable: "--font-sans-plex",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-mono-plex",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

const themeInitScript = `(function(){try{var t=localStorage.getItem("nattitor-theme");document.documentElement.dataset.theme=t==="dark"?"dark":"light";}catch(e){document.documentElement.dataset.theme="light";}})();`;

export const metadata: Metadata = {
  metadataBase: new URL("https://nattitor-dashboard.vercel.app"),
  title: {
    template: "%s · Nattitor Operations",
    default: "Nattitor Operations · Payments & Collections",
  },
  description:
    "B2B payments, collections, and ledger workspace. Portfolio project using synthetic local SQLite data.",
  openGraph: {
    title: "Nattitor Operations",
    description:
      "B2B payments, collections, and transaction ledger in a read-only SQLite workspace.",
    url: "https://nattitor-dashboard.vercel.app",
    siteName: "Nattitor Operations",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "/brand/portfolio-cover.png",
        width: 1200,
        height: 630,
        alt: "Nattitor Operations · Payments and collections workspace",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Nattitor Operations",
    description: "B2B payments, collections, and transaction ledger.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      data-theme="light"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${ibmPlexSans.variable} ${ibmPlexMono.variable} antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        <div className="app-shell">
          <Topbar />
          <main id="main-content" tabIndex={-1}>
            {children}
          </main>
          <footer className="app-footer">
            <div className="app-footer-inner">
              <span>
                Nattitor Operations · Read-only workspace (synthetic local
                SQLite)
              </span>
              <span>Amounts in USD · Dates in UTC</span>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
