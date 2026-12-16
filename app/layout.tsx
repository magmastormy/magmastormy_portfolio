import type { Metadata, Viewport } from "next";
import { ClientLayout } from "./client-layout";
import { siteUrl } from "./site-url";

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
  return <ClientLayout>{children}</ClientLayout>;
}
