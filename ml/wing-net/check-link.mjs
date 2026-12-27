/**
 * Does a butterfly survive being sent as a link? Packs the example drawings and
 * one mad scribble, opens them again and measures how far any line moved.
 * node ml/wing-net/check-link.mjs (Node 24 or later). Writes results/links.csv.
 *
 * With a file of 32-bit fields (drawings x 6 x 64 x 32) as an argument it also
 * counts which kind of flyer each one becomes: results/flight-kinds.csv.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { shapes } from "../../components/draw/shapes.ts";
import { pack, unpack } from "../../lib/butterfly-link.ts";
import { flightOf } from "../../lib/flight-style.ts";

const save = (name, rows) => { writeFileSync(new URL(`results/${name}`, import.meta.url), [Object.keys(rows[0]), ...rows.map(Object.values)].map((r) => r.join(",")).join("\n") + "\n"); console.table(rows); };
const toLine = ([x, y], l) => Math.min(...l.slice(1).map(([bx, by], i) => {
  const [ax, ay] = l[i], vx = bx - ax, vy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy || 1)));
  return Math.hypot(x - ax - vx * t, y - ay - vy * t);
}));
const genes = Array.from({ length: 8 }, (_, i) => i / 7), first = pack({ strokes: shapes[0].strokes, pigment: 0, genes, from: "" });
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const scribble = Array.from({ length: 12 }, () => { let x = 300, y = 600; return Array.from({ length: 300 }, () => [(x = Math.min(590, Math.max(10, x + (rand() - 0.5) * 60))), (y = Math.min(1180, Math.max(10, y + (rand() - 0.5) * 60)))]); });

const rows = [...shapes, { label: "a mad scribble", strokes: scribble }].map(({ label, strokes }) => {
  const code = pack({ strokes, pigment: 3, genes, from: "Åsa O’Neil" }), back = unpack(code, 7, 8);
  if (back?.from !== "Åsa O’Neil" || back.pigment !== 3) throw new Error(`${label} came back wrong`);
  return { drawing: label, points: strokes.flat().length, link_characters: code.length, furthest_a_line_moved: Math.max(...strokes.flatMap((s, i) => s.map((p) => toLine(p, back.strokes[i])))).toFixed(1), out_of: 1200 };
});
save("links.csv", rows);
for (let i = 0; i < first.length - 1; i++) if (unpack(first.slice(0, i), 7, 8)) throw new Error(`a link cut off at ${i} was accepted`);
if (process.argv[2]) {
  const b = readFileSync(process.argv[2]), y = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), n = 6 * 64 * 32, count = {};
  for (let i = 0; i < y.length / n; i++) { const { kind } = flightOf(y.subarray(i * n, i * n + n)); count[kind] = (count[kind] ?? 0) + 1; }
  save("flight-kinds.csv", Object.entries(count).map(([kind, wings]) => ({ kind, wings, share: (wings / (y.length / n)).toFixed(3) })));
}
