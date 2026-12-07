import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import { Butterfly } from "@/components/butterfly/Butterfly";
import { Route } from "@/components/butterfly/Route";
import { EasterEggs } from "@/components/EasterEggs";
import { Ripples } from "@/components/water/Ripples";
import "./globals.css";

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

export const metadata: Metadata = {
  title: "magmastormy — Takudzwa Stanley Maguma",
  description:
    "Takudzwa Stanley Maguma: AI master’s student at NJUPT, computer science graduate and founder of Maridali Studio. Software, research, drawings and photographs.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${fraunces.variable}`}>
      <body className="text-neutral-900 antialiased">
        {/* the page is still water: things that land on it make ripples */}
        <Ripples />
        {/* lives in the layout so it stays on screen and flies between pages */}
        <Butterfly />
        {/* the route it has flown, down the right margin */}
        <Route />
        {/* for the curious */}
        <EasterEggs />
        {children}
      </body>
    </html>
  );
}