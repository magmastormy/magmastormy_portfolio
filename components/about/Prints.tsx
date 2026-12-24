import Image from "next/image";
import { Shadows_Into_Light } from "next/font/google";
import type { Print } from "./readPrints";
import "./prints.css";

const hand = Shadows_Into_Light({ subsets: ["latin"], weight: "400", variable: "--font-hand", display: "swap" });

/** The shape of each place on the table, so the set reads as a spread and not a grid. */
const PLACES = [
  { span: 7, ratio: "3 / 2", shape: "landscape 3:2", turn: -1.6, drop: 0 },
  { span: 5, ratio: "4 / 5", shape: "portrait 4:5", turn: 2.2, drop: 46 },
  { span: 4, ratio: "4 / 5", shape: "portrait 4:5", turn: 1.4, drop: -10 },
  { span: 4, ratio: "1 / 1", shape: "square", turn: -2.4, drop: 34 },
  { span: 4, ratio: "4 / 5", shape: "portrait 4:5", turn: 1.1, drop: 4 },
  { span: 8, ratio: "16 / 10", shape: "wide 16:10", turn: 0.8, drop: 0 },
  { span: 4, ratio: "4 / 5", shape: "portrait 4:5", turn: -2, drop: 28 },
  { span: 4, ratio: "1 / 1", shape: "square", turn: 2, drop: -6 },
  { span: 4, ratio: "4 / 5", shape: "portrait 4:5", turn: -1.2, drop: 20 },
  { span: 4, ratio: "1 / 1", shape: "square", turn: 1.6, drop: 0 },
];

export function Prints({ prints }: { prints: Print[] }) {
  return (
    <ul className={`prints ${hand.variable}`}>
      {prints.map((p, i) => {
        const s = PLACES[i % PLACES.length];
        const style = { "--span": s.span, "--turn": `${s.turn}deg`, "--drop": `${s.drop}px` } as React.CSSProperties;
        return (
          <li key={p?.src ?? i} data-r style={style}>
            <figure className={`print${i % 3 === 0 ? " taped" : ""}`}>
              <div className={`print-pic${p ? "" : " empty"}`} style={{ aspectRatio: s.ratio }}>
                {p ? (
                  <Image src={p.src} alt={p.caption || "Photograph"} fill sizes={`(max-width: 640px) 92vw, ${Math.round((s.span / 12) * 900)}px`} className="object-cover" />
                ) : (
                  <span>
                    <b>{String(i + 1).padStart(2, "0")}</b>
                    {s.shape}
                  </span>
                )}
              </div>
              <figcaption>{p ? p.caption : "place, or what it is"}</figcaption>
            </figure>
          </li>
        );
      })}
    </ul>
  );
}
