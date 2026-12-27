import type { FlightStyle } from "./flight-style";

/**
 * The butterfly a visitor drew. It is kept in their own browser and takes the
 * place of the usual one everywhere: on the desk, in the menu and on the
 * reading pages. What is stored is the network's reading of the drawing, not a
 * picture, so it can be painted again at any size.
 */
const KEY = "mgm:butterfly";
/** fired on window when it changes, for anything already on screen */
export const CHANGED = "mgm:butterfly";
const SCALE = 8000;
export type Saved = {
  name: string; pigment: number; genes: number[]; how: FlightStyle;
  /** six fields, 16 bits a number, base64 */
  fields: string;
  /** the left wings at 120 x 240, for the places that can't wait */
  small: string;
};

export function visitorButterfly(): Saved | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return s?.fields && s?.small && s?.how ? s : null;
  } catch {
    return null;
  }
}

/** Both left wings on one canvas, hindwing underneath. */
export function together(fore: HTMLCanvasElement, hind: HTMLCanvasElement, w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const x = c.getContext("2d")!;
  x.imageSmoothingQuality = "high";
  x.drawImage(hind, 0, 0, w, h);
  x.drawImage(fore, 0, 0, w, h);
  return c;
}

/** Returns false if the browser wouldn't keep it (private mode, storage full). */
export function keepButterfly(b: Omit<Saved, "fields" | "small">, fields: Float32Array, fore: HTMLCanvasElement, hind: HTMLCanvasElement): boolean {
  const bytes = new Uint8Array(Int16Array.from(fields, (v) => Math.round(Math.min(4, Math.max(-4, v)) * SCALE)).buffer);
  let text = "";
  for (let i = 0; i < bytes.length; i += 4096) text += String.fromCharCode(...bytes.subarray(i, i + 4096));
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...b, fields: btoa(text), small: together(fore, hind, 120, 240).toDataURL("image/webp", 0.92) }));
    dispatchEvent(new Event(CHANGED));
    return true;
  } catch {
    return false;
  }
}

export function freeButterfly() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}

/** Its left wings, painted fresh at this size. */
export async function wingsOf(s: Saved, w: number, h: number) {
  const { WingPainter, pigments } = await import("@/components/draw/paint");
  const raw = Uint8Array.from(atob(s.fields), (c) => c.charCodeAt(0)), painter = new WingPainter();
  try {
    await painter.ready();
    painter.setFields(Float32Array.from(new Int16Array(raw.buffer), (v) => v / SCALE));
    const look = { pigment: pigments[s.pigment] ?? pigments[0], genes: s.genes };
    return { fore: painter.cut(look, "fore", w, h), hind: painter.cut(look, "hind", w, h) };
  } finally {
    painter.dispose();
  }
}
