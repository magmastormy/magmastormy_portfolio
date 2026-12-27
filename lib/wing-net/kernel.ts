/**
 * The one loop that matters, in WebAssembly: a 3 x 3 convolution, stride 1, four
 * pixels at a time. It is small enough to assemble here by hand, so there is no
 * compiler, no build step and no extra file to download.
 *
 *   for each output channel, for each input channel, for each row:
 *     out[x..x+3] += the nine weights * the nine neighbours of x..x+3
 */
const get = (i: number) => [0x20, i], set = (i: number) => [0x21, i];
const num = (n: number) => { // signed LEB128
  const b = [0x41];
  for (;;) { const s = n & 127; n >>= 7; if ((n === 0 && !(s & 64)) || (n === -1 && s & 64)) return [...b, s]; b.push(s | 128); }
};
const ADD = 0x6a, SUB = 0x6b, MUL = 0x6c, LESS = 0x49;
const step = (i: number, by: number) => [...get(i), ...num(by), ADD, ...set(i)];
const loop = (body: number[], again: number[]) => [0x03, 0x40, ...body, ...again, 0x0d, 0, 0x0b];
const countdown = (i: number) => [...get(i), ...num(1), SUB, 0x22, i];
const size = (n: number) => { const b = []; do { b.push((n & 127) | (n > 127 ? 128 : 0)); n >>= 7; } while (n); return b; };
const section = (id: number, body: number[]) => [id, ...size(body.length), ...body];

function assemble() {
  // parameters, then locals; the nine weights are splatted into K..K+8
  const [pad, k, out, ins, outs, w, h, row, c, r0, q, y, end, r1, r2] = Array.from({ length: 15 }, (_, i) => i), K = 15;
  const nine = Array.from({ length: 9 }, (_, i) => i);
  const pixels = [
    ...get(q), ...get(q), 0xfd, 0, 2, 0, // v128.load
    ...nine.flatMap((i) => [...get([r0, r1, r2][Math.floor(i / 3)]), 0xfd, 0, 2, (i % 3) * 4, ...get(K + i), 0xfd, 0xe6, 1, 0xfd, 0xe4, 1]), // f32x4.mul, f32x4.add
    0xfd, 0x0b, 2, 0, // v128.store
    ...step(r0, 16), ...step(r1, 16), ...step(r2, 16), ...step(q, 16),
  ];
  const line = [
    ...get(r0), ...get(row), ADD, ...set(r1), ...get(r1), ...get(row), ADD, ...set(r2),
    ...get(q), ...get(w), ...num(4), MUL, ADD, ...set(end),
    ...loop(pixels, [...get(q), ...get(end), LESS]),
    ...step(r0, 8), // past the border on either side
  ];
  const channel = [
    ...nine.flatMap((i) => [...get(k), 0xfd, 9, 2, i * 4, ...set(K + i)]), ...step(k, 36), // v128.load32_splat
    ...get(out), ...set(q), ...get(h), ...set(y),
    ...loop(line, countdown(y)),
    ...get(r0), ...get(row), ...num(2), MUL, ADD, ...set(r0),
  ];
  const all = [
    ...get(w), ...num(2), ADD, ...num(4), MUL, ...set(row),
    ...loop([...get(pad), ...set(r0), ...get(ins), ...set(c), ...loop(channel, countdown(c)), ...get(q), ...set(out)], countdown(outs)),
  ];
  const code = [2, 8, 0x7f, 9, 0x7b, ...all, 0x0b]; // 8 more i32, 9 v128
  return new Uint8Array([
    0, 0x61, 0x73, 0x6d, 1, 0, 0, 0,
    ...section(1, [1, 0x60, 7, ...Array(7).fill(0x7f), 0]),
    ...section(3, [1, 0]),
    ...section(5, [1, 0, PAGES]),
    ...section(7, [2, 1, 0x6d, 2, 0, 1, 0x66, 0, 0]), // exports: m, the memory, and f
    ...section(10, [1, ...size(code.length), ...code]),
  ]);
}

const PAGES = 16;
type Convolve = (pad: Float32Array, weights: Float32Array, out: Float32Array, ins: number, outs: number, w: number, h: number) => boolean;

/** Adds the convolution of `pad` to `out`. Null where SIMD is missing; false if this one does not fit. */
export const convolve: Convolve | null = (() => {
  try {
    const { m, f } = new WebAssembly.Instance(new WebAssembly.Module(assemble())).exports as { m: WebAssembly.Memory; f: (...a: number[]) => void };
    const mem = new Float32Array(m.buffer);
    return (pad, weights, out, ins, outs, w, h) => {
      const a = pad.length, b = a + weights.length;
      if (w % 4 || b + out.length > mem.length) return false;
      mem.set(pad); mem.set(weights, a); mem.set(out, b);
      f(0, a * 4, b * 4, ins, outs, w, h);
      out.set(mem.subarray(b, b + out.length));
      return true;
    };
  } catch {
    return null;
  }
})();
