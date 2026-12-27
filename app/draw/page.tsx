import type { Metadata } from "next";
import { Shadows_Into_Light } from "next/font/google";
import { Draw } from "@/components/draw/Draw";

const hand = Shadows_Into_Light({ subsets: ["latin"], weight: "400", variable: "--font-hand", display: "swap" });

export const metadata: Metadata = {
  title: "Draw half a wing · magmastormy",
  description: "Draw one wing and a small neural network, running in your browser, finishes the butterfly. Then let it go.",
};

export default function DrawPage() {
  return <Draw className={hand.variable} />;
}
