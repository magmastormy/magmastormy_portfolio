import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import { EasterEggs } from "@/components/EasterEggs";
import { VisitAnalytics } from "@/components/VisitAnalytics";
import "./globals.css";
import { siteUrl } from "./site-url";
import { THEME_SCRIPT } from "@/lib/theme";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  weight: "300",
  style: ["normal", "italic"],
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#13110f" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "magmastormy · Takudzwa Stanley Maguma",
  description:
    "Takudzwa Stanley Maguma: software engineer and AI master’s student at NJUPT, Nanjing. Founder of Maridali Studio. Open to AI, ML, SE and full-stack roles from mid-2027.",
  openGraph: {
    type: "website",
    siteName: "magmastormy",
    title: "Takudzwa Stanley Maguma · magmastormy",
    description: "Software engineer and AI master’s student in Nanjing. Research, products and side projects.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Takudzwa Stanley Maguma · magmastormy",
    description: "Software engineer and AI master’s student in Nanjing.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${fraunces.variable}`} suppressHydrationWarning>
      <head>
        {/* Day / Night, applied before first paint so there is no flash */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="text-neutral-900 antialiased">
        {/* for the curious */}
        <EasterEggs />
        {/* anonymous, cookie-free page views (Vercel); personal ?ref= links show per company */}
        <VisitAnalytics />
        {children}
      </body>
    </html>
  );
}