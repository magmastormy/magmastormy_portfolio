/**
 * A drawn butterfly as a link. Only the pencil lines, the colours and a first
 * name go in, in the part after the #, which browsers never send to a server.
 * Whoever opens it gets the butterfly by running the network on the lines again.
 */
type Line = [number, number][];
export type Gift = { strokes: Line[]; pigment: number; genes: number[]; from: string };

const VERSION = 1, STEP = 4, MOST_LINES = 60, MOST_POINTS = 1200;

/** Letters, numbers and a little punctuation: a name, never an address. */
export const cleanName = (s: string) => s.normalize("NFC").replace(/[^\p{L}\p{M}\p{N} '’-]/gu, "").replace(/\s+/g, " ").trimStart().slice(0, 24);

/** Drops the points a straight line would pass within `slack` of anyway. */
function simplify(p: Line, slack: number): Line {
  if (p.length < 3) return p;
  const [ax, ay] = p[0], [bx, by] = p[p.length - 1], len = Math.hypot(bx - ax, by - ay);
  let worst = 0, at = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const [x, y] = p[i], d = len < 1 ? Math.hypot(x - ax, y - ay) : Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / len;
    if (d > worst) { worst = d; at = i; }
  }
  return worst <= slack ? [p[0], p[p.length - 1]] : [...simplify(p.slice(0, at + 1), slack), ...simplify(p.slice(at), slack).slice(1)];
}

export function pack({ strokes, pigment, genes, from }: Gift): string {
  // a busy drawing is told a little more roughly, until it fits
  let lines: Line[] = [];
  for (let slack = 2.5; slack < 200; slack *= 1.25) {
    lines = strokes.slice(-MOST_LINES).map((s) => simplify(s, slack));
    if (lines.reduce((n, l) => n + l.length, 0) <= MOST_POINTS) break;
  }
  const out = [VERSION, pigment, ...genes.map((g) => Math.round(g * 255))];
  const num = (v: number) => { for (; v > 127; v >>>= 7) out.push((v & 127) | 128); out.push(v); };
  const signed = (v: number) => num(v < 0 ? -v * 2 - 1 : v * 2);
  const name = new TextEncoder().encode(cleanName(from).trim());
  num(name.length); out.push(...name);
  num(lines.length);
  for (const l of lines) {
    num(l.length);
    let px = 0, py = 0;
    for (const [x, y] of l) { const qx = Math.round(x / STEP), qy = Math.round(y / STEP); signed(qx - px); signed(qy - py); px = qx; py = qy; }
  }
  return btoa(String.fromCharCode(...out)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** null for anything that isn't a whole, sensible butterfly: links get cut off, and anyone can write one. */
export function unpack(code: string, pigments: number, genes: number): Gift | null {
  try {
    if (!code || code.length > 8000) return null;
    const b = Uint8Array.from(atob(code.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    let i = 0;
    const byte = () => { if (i >= b.length) throw new Error("cut off"); return b[i++]; };
    const num = () => { let v = 0, shift = 0, c; do { c = byte(); v |= (c & 127) << shift; shift += 7; } while (c & 128 && shift < 28); return v; };
    const signed = () => { const v = num(); return v & 1 ? -(v + 1) / 2 : v / 2; };
    if (byte() !== VERSION) return null;
    const pigment = byte(), g = Array.from({ length: genes }, () => byte() / 255), size = num();
    if (pigment >= pigments || size > 100) return null;
    const from = cleanName(new TextDecoder().decode(Uint8Array.from({ length: size }, byte))).trim(), count = num();
    if (!count || count > MOST_LINES) return null;
    let points = 0;
    const strokes = Array.from({ length: count }, () => {
      const n = num();
      if (!n || (points += n) > MOST_POINTS) throw new Error("too long");
      let x = 0, y = 0;
      return Array.from({ length: n }, (): [number, number] => {
        x += signed(); y += signed();
        return [Math.min(597, Math.max(8, x * STEP)), Math.min(1192, Math.max(8, y * STEP))];
      });
    });
    return { strokes, pigment, genes: g, from };
  } catch {
    return null;
  }
}
