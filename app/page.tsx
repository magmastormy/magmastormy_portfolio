import { Shadows_Into_Light } from "next/font/google";
import { Ripples } from "@/components/water/Ripples";
import { Table } from "@/components/table/Table";

const hand = Shadows_Into_Light({ subsets: ["latin"], weight: "400", variable: "--font-hand", display: "swap" });

export default function Home() {
  return (
    <>
      {/* the splash butterfly's ripples */}
      <Ripples />
      <Table className={hand.variable} />
    </>
  );
}
