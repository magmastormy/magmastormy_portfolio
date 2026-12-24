import Image from "next/image";
import { Shadows_Into_Light } from "next/font/google";
import type { Print } from "./readPrints";
import "./prints.css";

const hand = Shadows_Into_Light({ subsets: ["latin"], weight: "400", variable: "--font-hand", display: "swap" });

/**
 * Each place on the table: one large print, two stacked beside it, three below.
 * The ratios are the photographs' own, so nothing is cropped.
 */
const PLACES = [
  { span: 8, rows: 2, ratio: "3 / 4", turn: -1.2, drop: 0 },
  { span: 4, rows: 1, ratio: "3 / 4", turn: 2.2, drop: 14 },
  { span: 4, rows: 1, ratio: "3 / 4", turn: -1.6, drop: 0 },
  { span: 4, rows: 1, ratio: "2 / 3", turn: 1.4, drop: 6 },
  { span: 4, rows: 1, ratio: "3 / 4", turn: -2, drop: 40 },
  { span: 4, rows: 1, ratio: "3 / 4", turn: 1.2, drop: 12 },
];

export function Prints({ prints }: { prints: Print[] }) {
  return (
    <ul className={`prints ${hand.variable}`}>
      {prints.map((p, i) => {
        const s = PLACES[i % PLACES.length];
        const style = { "--span": s.span, "--rows": s.rows, "--turn": `${s.turn}deg`, "--drop": `${s.drop}px` } as React.CSSProperties;
        return (
          <li key={p.src} data-r style={style}>
            <figure className={`print${i % 3 === 0 ? " taped" : ""}`}>
              <div className="print-pic" style={{ aspectRatio: s.ratio }}>
                <Image src={p.src} alt={p.caption || "Photograph"} fill sizes={`(max-width: 640px) 92vw, ${Math.round((s.span / 12) * 900)}px`} className="object-cover" />
              </div>
              <figcaption>{p.caption.split(/(\d+)/).map((t, k) => (k % 2 ? <span key={k} className="num">{t}</span> : t))}</figcaption>
            </figure>
          </li>
        );
      })}
    </ul>
  );
}
