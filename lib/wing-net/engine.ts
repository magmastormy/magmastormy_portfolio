/**
 * Runs the wing network. Typed arrays and one small WebAssembly loop, no libraries.
 *
 * The network reads a 64 x 128 drawing and returns six 32 x 64 fields: for each
 * wing, the distance to its edge, and where on the wing a point is (u from the
 * leading to the trailing edge, v from the root to the margin). It is trained
 * in ml/wing-net; export.py there writes the weights this file reads.
 */

import { convolve } from "./kernel.ts";

export const IN_W = 64, IN_H = 128, OUT_W = 32, OUT_H = 64;

type Layer = { name: string; in: number; out: number; stride: number; w: Float32Array; b: Float32Array };
/** channels first */
export type Map2D = { c: number; w: number; h: number; d: Float32Array };
export type Thought = { fields: Float32Array; maps: Record<"e1" | "e2" | "e3" | "m2", Map2D>; glance: Float32Array };

export function readWeights(file: ArrayBuffer) {
  const size = new DataView(file).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, size))) as { params: number; layers: { name: string; in: number; out: number; stride: number; at: number }[] };
  const layers: Record<string, Layer> = {};
  for (const l of head.layers) {
    const at = 4 + size + l.at, n = l.in * (l.stride ? 9 : 1);
    const scale = new Float32Array(file, at, l.out), b = new Float32Array(file, at + l.out * 4, l.out);
    const q = new Int8Array(file, at + l.out * 8, l.out * n), w = new Float32Array(l.out * n);
    for (let o = 0; o < l.out; o++) for (let i = 0; i < n; i++) w[o * n + i] = q[o * n + i] * scale[o];
    layers[l.name] = { ...l, w, b };
  }
  return { params: head.params, layers };
}

/** false = plain JavaScript only, to check one against the other */
let fast = true;
export const useKernel = (on: boolean) => { fast = on; return !!convolve; };

const relu = (d: Float32Array) => {
  for (let i = 0; i < d.length; i++) if (d[i] < 0) d[i] *= 0.1;
  return d;
};

/** 3 x 3 convolution with a border of zeros. */
function conv(x: Map2D, l: Layer, bent = true): Map2D {
  const { stride } = l, W = x.w + 2, H = x.h + 2, w = x.w / stride, h = x.h / stride;
  const pad = new Float32Array(x.c * W * H);
  for (let c = 0; c < x.c; c++) for (let y = 0; y < x.h; y++) pad.set(x.d.subarray((c * x.h + y) * x.w, (c * x.h + y + 1) * x.w), c * W * H + (y + 1) * W + 1);
  const d = new Float32Array(l.out * w * h);
  for (let o = 0; o < l.out; o++) d.fill(l.b[o], o * w * h, (o + 1) * w * h);
  if (fast && convolve) {
    if (stride === 1 && convolve(pad, l.w, d, x.c, l.out, w, h)) return { c: l.out, w, h, d: bent ? relu(d) : d };
    // four times the work, still quicker: do every pixel and keep one in four
    const all = stride === 2 ? new Float32Array(l.out * x.w * x.h) : null;
    if (all && convolve(pad, l.w, all, x.c, l.out, x.w, x.h)) {
      for (let o = 0, q = 0; o < l.out; o++) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) d[q++] += all[(o * x.h + j * 2) * x.w + i * 2];
      return { c: l.out, w, h, d: relu(d) };
    }
  }
  for (let o = 0; o < l.out; o++) {
    const to = o * w * h;
    for (let c = 0; c < x.c; c++) {
      const k = (o * x.c + c) * 9, f = l.w;
      const a0 = f[k], a1 = f[k + 1], a2 = f[k + 2], b0 = f[k + 3], b1 = f[k + 4], b2 = f[k + 5], c0 = f[k + 6], c1 = f[k + 7], c2 = f[k + 8];
      for (let y = 0; y < h; y++) {
        let p = c * W * H + y * stride * W, q = to + y * w;
        for (const end = q + w; q < end; q++, p += stride) {
          const r = p + W, s = r + W;
          d[q] += a0 * pad[p] + a1 * pad[p + 1] + a2 * pad[p + 2] + b0 * pad[r] + b1 * pad[r + 1] + b2 * pad[r + 2] + c0 * pad[s] + c1 * pad[s + 1] + c2 * pad[s + 2];
        }
      }
    }
  }
  return { c: l.out, w, h, d: bent ? relu(d) : d };
}

/** Double the size of `x`, then stack `y` behind it. */
function upWith(x: Map2D, y: Map2D): Map2D {
  const w = x.w * 2, h = x.h * 2, d = new Float32Array((x.c + y.c) * w * h);
  for (let c = 0, q = 0; c < x.c; c++) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) d[q++] = x.d[(c * x.h + (j >> 1)) * x.w + (i >> 1)];
  d.set(y.d, x.c * w * h);
  return { c: x.c + y.c, w, h, d };
}

/** One look at a drawing (0 = paper, 1 = pencil). */
export function think(ink: Float32Array, L: Record<string, Layer>): Thought {
  const n = IN_W * IN_H, d = new Float32Array(n * 3);
  d.set(ink);
  for (let y = 0, i = 0; y < IN_H; y++) for (let x = 0; x < IN_W; x++, i++) {
    d[n + i] = (2 * x) / (IN_W - 1) - 1;
    d[2 * n + i] = (2 * y) / (IN_H - 1) - 1;
  }
  const e1 = conv({ c: 3, w: IN_W, h: IN_H, d }, L.e1), e2 = conv(e1, L.e2), e3 = conv(e2, L.e3), m1 = conv(conv(e3, L.e4), L.m1);
  // the whole drawing at a glance, added to every cell
  const cells = m1.w * m1.h, mean = new Float32Array(m1.c), glance = new Float32Array(L.look.out);
  for (let c = 0; c < m1.c; c++) for (let i = 0; i < cells; i++) mean[c] += m1.d[c * cells + i] / cells;
  for (let o = 0; o < L.look.out; o++) {
    let s = L.look.b[o];
    for (let i = 0; i < L.look.in; i++) s += L.look.w[o * L.look.in + i] * mean[i];
    glance[o] = s < 0 ? s * 0.1 : s;
  }
  for (let c = 0; c < m1.c; c++) for (let i = 0; i < cells; i++) m1.d[c * cells + i] += glance[c];
  const m2 = conv(m1, L.m2);
  const d1 = conv(upWith(conv(upWith(conv(upWith(m2, e3), L.d3), e2), L.d2), e1), L.d1);
  return { fields: conv(d1, L.out, false).d, maps: { e1, e2, e3, m2 }, glance };
}
