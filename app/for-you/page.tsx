import type { Metadata } from "next";
import { Shadows_Into_Light } from "next/font/google";
import { Draw } from "@/components/draw/Draw";

const hand = Shadows_Into_Light({ subsets: ["latin"], weight: "400", variable: "--font-hand", display: "swap" });

const title = "Someone drew you a butterfly", description = "Open it and watch it come alive. Then draw one back.";
/** Where a sent butterfly opens. The drawing is after the # in the link, so this page is the same for everyone. */
export const metadata: Metadata = {
  title: `${title} · magmastormy`,
  description,
  robots: { index: false },
  openGraph: { type: "website", siteName: "magmastormy", title, description },
  twitter: { card: "summary_large_image", title, description },
};

export default function ForYouPage() {
  return <Draw gift className={hand.variable} />;
}
