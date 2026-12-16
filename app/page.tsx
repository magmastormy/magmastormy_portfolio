import { Shadows_Into_Light } from "next/font/google";
import { Table } from "@/components/table/Table";

const hand = Shadows_Into_Light({ subsets: ["latin"], weight: "400", variable: "--font-hand", display: "swap" });

export default function Home() {
  return <Table className={hand.variable} />;
}
