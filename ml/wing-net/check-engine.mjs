/**
 * Does the browser engine agree with PyTorch? Runs both of its versions (the
 * WebAssembly loop and the plain JavaScript one) on the same drawing and writes
 * results/parity.csv. node ml/wing-net/check-engine.mjs (Node 24 or later)
 */
import { readFileSync, writeFileSync } from "node:fs";
import { think, readWeights, useKernel } from "../../lib/wing-net/engine.ts";

const here = new URL(".", import.meta.url), bin = readFileSync(new URL("../../public/wing-net.bin", here));
const { params, layers } = readWeights(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength));
const { ink, fields } = JSON.parse(readFileSync(new URL("results/parity.json", here), "utf8"));
const drawing = Float32Array.from(ink, (v) => v / 255);

const rows = [true, false].map((fast) => {
  const there = useKernel(fast);
  if (fast && !there) throw new Error("the WebAssembly loop did not load");
  const mine = think(drawing, layers).fields;
  let worst = mine.length === fields.length ? 0 : Infinity, total = 0;
  mine.forEach((v, i) => { const d = Math.abs(v - fields[i]); worst = Math.max(worst, d); total += d; });
  const times = Array.from({ length: 45 }, () => { const t = performance.now(); think(drawing, layers); return performance.now() - t; }).slice(15).sort((a, b) => a - b);
  return { engine: fast ? "webassembly" : "javascript", parameters: params, file_bytes: bin.length, values_compared: mine.length, largest_difference: worst.toExponential(2), mean_difference: (total / mine.length).toExponential(2), median_ms_in_node: times[15].toFixed(2) };
});
writeFileSync(new URL("results/parity.csv", here), [Object.keys(rows[0]), ...rows.map(Object.values)].map((r) => r.join(",")).join("\n") + "\n");
console.table(rows);
if (rows.some((r) => !(Number(r.largest_difference) < 0.01))) { console.error("the browser engine does not match PyTorch"); process.exit(1); }
