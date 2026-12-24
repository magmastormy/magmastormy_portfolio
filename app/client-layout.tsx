"use client";

import { Fraunces, Inter } from "next/font/google";
import { usePathname } from "next/navigation";
import { Butterfly } from "@/components/butterfly/Butterfly";
import { EasterEggs } from "@/components/EasterEggs";
import { Ripples } from "@/components/water/Ripples";
import { Route } from "@/components/butterfly/Route";
import { SiteNav } from "@/components/SiteNav";
import { VisitAnalytics } from "@/components/VisitAnalytics";
import "./globals.css";
import { THEME_SCRIPT } from "@/lib/theme";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  weight: "300",
  style: ["normal", "italic"],
});

export function ClientLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // the butterfly, its route and the page ripples live in the root layout so
  // they stay mounted (and keep their WebGL contexts) while the visitor moves
  // between pages — no repaint, no shader recompile on every switch.
  const pathname = usePathname();
  const reading = pathname !== "/";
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
        {/* the visible way between pages, on every page */}
        <SiteNav />
        {reading && (
          <>
            {/* the page is still water: things that land on it make ripples */}
            <Ripples />
            {/* lives in the layout so it stays on screen and flies between pages */}
            <Butterfly />
            {/* the route it has flown, down the right margin */}
            <Route />
          </>
        )}
        {children}
      </body>
    </html>
  );
}
