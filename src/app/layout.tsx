import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import CommandPalette from "@/components/CommandPalette";
import Toaster from "@/components/Toaster";
import World from "@/components/World";

// Inline before paint (kept here: a string exported from a "use client" file reaches the server as a stub).
// Theme: stored choice, else the OS preference, else dark. World: on unless turned off, so the plain line doesn't flash.
const bootScript = `try{var d=document.documentElement,t=localStorage.getItem('theme');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}d.dataset.theme=t;if(localStorage.getItem('world')!=='off')d.dataset.world='on'}catch(e){}`;

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0d0b1e" },
    { media: "(prefers-color-scheme: light)", color: "#f3f2f7" },
  ],
};

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", axes: ["opsz"] });

const SITE_URL = "https://anirudhchandan.com";
const DESCRIPTION =
  "Backend engineer building APIs, data pipelines and databases — an EHR backend for 2,300+ clinics, a document-workflow platform, and PyDB, a storage engine written from scratch. Live demos and writing inside.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Anirudh Chandan | Backend & Systems Engineer",
    template: "%s | Anirudh Chandan",
  },
  description: DESCRIPTION,
  keywords: [
    "Anirudh Chandan",
    "Backend Engineer",
    "Systems Engineer",
    "Distributed Systems",
    "Node.js",
    "System Design",
    "PyDB",
    "B-Tree",
    "Software Engineer India",
  ],
  authors: [{ name: "Anirudh Chandan", url: SITE_URL }],
  creator: "Anirudh Chandan",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Anirudh Chandan",
    title: "Anirudh Chandan | Backend & Systems Engineer",
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: "Anirudh Chandan | Backend & Systems Engineer",
    description: DESCRIPTION,
  },
  robots: { index: true, follow: true },
};

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Anirudh Chandan",
  url: SITE_URL,
  jobTitle: "Backend & Systems Engineer",
  email: "mailto:anichandan124@gmail.com",
  sameAs: [
    "https://github.com/AnirudhChandan",
    "https://www.linkedin.com/in/anirudh-chandan/",
    "https://leetcode.com/u/crytondre/",
  ],
  knowsAbout: ["Distributed Systems", "Database Internals", "API Design", "System Design", "Node.js"],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="scroll-smooth" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${fraunces.variable} font-sans relative text-slate-200 antialiased`}
      >
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
        <a href="#home" className="skip-link">
          Skip to content
        </a>

        <World />
        <Navbar />

        {children}
        <CommandPalette />
        <Toaster />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
