import { OUT_H, OUT_W } from "./wing-net/engine.ts";

/**
 * How a drawn butterfly flies, worked out from its shape. The rules are mine,
 * not the network's: big wings beat slowly and coast, long narrow ones go fast
 * and straight, tails make it loop. The limits are quartiles of the wings the
 * network was tested on, so every kind turns up.
 */
export type FlightKind = "glider" | "darter" | "flutterer" | "looper" | "wanderer";
export type FlightStyle = {
  kind: FlightKind;
  /** seconds per wingbeat in the air */
  period: number;
  /** chance of a glide after a beat, and how long glides last compared with usual */
  glide: number;
  coast: number;
  /** 1 = usual */
  speed: number;
  weave: number;
};

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** `fields` are the network's six: distance, u and v for the forewing, then the hindwing. Lengths are in specimen units. */
export function flightOf(fields: ArrayLike<number>): FlightStyle {
  const n = OUT_W * OUT_H, cell = 600 / OUT_W, hindAt = 3 * n;
  let fore = 0, hind = 0, tip = OUT_W, widest = 0, tailRows = 0;
  const rows: number[] = [];
  for (let y = 0; y < OUT_H; y++) {
    let across = 0;
    for (let x = 0; x < OUT_W; x++) {
      const i = y * OUT_W + x;
      if (fields[i] < 0) { fore++; tip = Math.min(tip, x); }
      if (fields[hindAt + i] < 0) { hind++; across++; }
    }
    rows.push(across);
    widest = Math.max(widest, across);
  }
  // a tail is a narrow strip hanging below the wide part of the hindwing
  for (let y = OUT_H - 1; y >= 0 && rows[y] < widest * 0.34; y--) if (rows[y]) tailRows++;
  const area = (fore + hind) * cell * cell, reach = (OUT_W - tip) * cell, slim = (reach * reach) / Math.max(1, fore * cell * cell);

  const big = clamp((area - 65_000) / 185_000), long = clamp((slim - 1.2) / 2.4);
  const kind: FlightKind = tailRows * cell > 110 ? "looper" : area > 169_000 ? "glider" : slim > 2.76 ? "darter" : area < 105_000 ? "flutterer" : "wanderer";
  return { kind, period: 0.22 + 0.4 * big, glide: 0.03 + 0.5 * big, coast: 0.6 + 1.6 * big, speed: 0.85 + 0.75 * long, weave: 1.5 - 1.1 * long };
}

/** Said while they are still drawing. */
export const promise: Record<FlightKind, string> = {
  glider: "big wings: this one will glide",
  darter: "long wings: this one will dart",
  flutterer: "small wings: this one will flutter",
  looper: "tails: this one will fly loops",
  wanderer: "this one will wander",
};

/** Said once it has flown. */
export const flew = ({ kind, period }: FlightStyle) => {
  const beats = Math.round(1 / period);
  return {
    glider: `A glider. Wings this big beat about ${beats} times a second, then coast.`,
    darter: "A darter. Long, narrow wings take it fast and straight.",
    flutterer: `A flutterer. Wings this small have to beat about ${beats} times a second.`,
    looper: "A looper. You gave it tails, so it flies in circles.",
    wanderer: "A wanderer. Not big, not narrow, and in no hurry.",
  }[kind];
};
