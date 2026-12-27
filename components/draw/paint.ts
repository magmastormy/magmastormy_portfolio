import { OUT_H, OUT_W } from "@/lib/wing-net/engine";

/**
 * Paints wings from the network's six fields. The fields are only 32 x 64, but
 * they are smooth, so the edge, the veins and every mark can be drawn crisply at
 * any size. All marks are placed in wing coordinates (u across the veins, v out
 * from the root), which is why they fit whatever shape was drawn.
 */

export type Pigment = { name: string; base: string; warm: string; cool: string; pale: string; spark: string };

export const pigments: Pigment[] = [
  { name: "Tangerine", base: "#2b190f", warm: "#ea7a20", cool: "#a9d0ec", pale: "#fbf5ea", spark: "#2a76cf" },
  { name: "Morpho", base: "#0c1630", warm: "#1a63dc", cool: "#4cbcf5", pale: "#e6f5fc", spark: "#f4b63c" },
  { name: "Malachite", base: "#14180f", warm: "#23935a", cool: "#bfe58f", pale: "#f5f7e4", spark: "#ef8f2f" },
  { name: "Crimson", base: "#1d0e12", warm: "#d1234a", cool: "#f6bcb2", pale: "#fdf1ea", spark: "#f2c230" },
  { name: "Brimstone", base: "#43290c", warm: "#f3ad12", cool: "#fbe684", pale: "#fffbe6", spark: "#d8401f" },
  { name: "Emperor", base: "#1c1133", warm: "#6b3fcb", cool: "#cdb9f6", pale: "#f5effc", spark: "#f38a3d" },
  { name: "Moth", base: "#382e27", warm: "#a87d55", cool: "#dccfb7", pale: "#f6efe2", spark: "#8e3a2a" },
];

export const GENES = 8;
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

const VERT = `#version 300 es
in vec2 p; out vec2 at; uniform vec4 uView;
void main() { at = uView.xy + (p * vec2(.5, -.5) + .5) * uView.zw; gl_Position = vec4(p, 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 at; out vec4 ink;
uniform sampler2D uFore, uHind;
uniform vec3 uBase, uWarm, uCool, uPale, uSpark;
uniform float uG[${GENES}];
uniform float uWet;    // how far the paint has spread from the root, 0..1.4
uniform float uRead;   // 1 = show how the network reads the wing instead of the paint
uniform vec2 uOnly;    // which wings to paint: fore, hind

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return noise(p) * .55 + noise(p * 2.1 + 7.) * .3 + noise(p * 4.3 + 3.) * .15; }

vec3 field(sampler2D t, vec2 q) { // cubic B-spline over the small grid
  vec2 g = q / vec2(600., 1200.) * vec2(${OUT_W}., ${OUT_H}.) - .5, i = floor(g), f = g - i;
  vec4 wx, wy; vec2 f2 = f * f, f3 = f2 * f;
  vec2 a = (1. - 3. * f + 3. * f2 - f3) / 6., b = (4. - 6. * f2 + 3. * f3) / 6., c = (1. + 3. * f + 3. * f2 - 3. * f3) / 6., d = f3 / 6.;
  wx = vec4(a.x, b.x, c.x, d.x); wy = vec4(a.y, b.y, c.y, d.y);
  vec3 s = vec3(0.);
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) s += texelFetch(t, clamp(ivec2(i) + ivec2(x - 1, y - 1), ivec2(0), ivec2(${OUT_W - 1}, ${OUT_H - 1})), 0).xyz * wx[x] * wy[y];
  return s;
}
float over(float edge, float x, float w) { return smoothstep(edge - w, edge + w, x); }

vec4 wing(sampler2D tex, vec2 q, float hind, float shade) {
  vec3 f = field(tex, q);
  float unit = max(length(vec2(dFdx(q.x), dFdy(q.y))) * .707, .2);       // specimen units per pixel
  // slopes first: they are undefined once some pixels have returned early
  float u = clamp(f.y, 0., 1.), v = clamp(f.z, 0., 1.05), n = hind > .5 ? 7. : 8.;
  float cu = (u + .035 * sin(v * 3.1) * (.5 - u)) * n;                               // veins bow a little on their way out
  float sc = max(length(vec2(dFdx(cu), dFdy(cu))), 1e-4), sv = max(length(vec2(dFdx(v), dFdy(v))), 1e-5), su = max(length(vec2(dFdx(u), dFdy(u))), 1e-5);
  float d = f.x * 120. + (fbm(q * .035) - .5) * 5.;
  float body = 1. - smoothstep(-unit, unit, d);
  if (body <= 0.) return vec4(0.);

  float id = floor(cu), x = fract(cu) - .5;      // the cell between two veins, and where across it
  float wide = min(unit / sc, 170.);             // width of a cell here
  float along = min(unit / sv, 900.);            // root to margin
  float side = (.5 - abs(x)) * wide;                                                // to the nearest vein
  vec2 cell = vec2(id, hind * 9. + 2.);
  float h1 = hash(cell + floor(uG[0] * 5.)), h2 = hash(cell * 1.7 + 4.), rag = (fbm(q * .045) - .5) * .05, arch = x * x;
  float w = 1.6 / along * unit + .006;

  // ground: dark, warmer towards the margin
  vec3 c = mix(uBase * .82, mix(uBase, uWarm, .2), smoothstep(.35, 1., v));

  // the cool field
  float c0 = mix(.3, .46, uG[1]) + (h1 - .5) * .1 - hind * .22, c1 = mix(.62, .8, uG[2]) + (h2 - .5) * .1 + hind * .06;
  float cool = over(c0 - arch * .22 + rag, v, w * 2.) * (1. - over(c1 - arch * .34 + rag, v, w));
  cool *= hind > .5 ? 1. : over(.18 + uG[3] * .28, u + rag, .012);
  vec3 coolC = mix(mix(uCool, uPale, .5 * (1. - smoothstep(c0, c1, v)) + hind * .25), uCool * .86, smoothstep(.2, .5, abs(x)) * .35);
  c = mix(c, coolC, cool);

  // the warm patch: at the root of the forewing, an outer band on the hindwing
  float a1 = mix(.3, .52, uG[4]) + (h2 - .5) * .13;
  float warm = hind > .5
    ? over(mix(.52, .64, uG[4]) + (h1 - .5) * .07 + arch * .3 + rag, v, w) * (1. - over(.845 - arch * .22 + rag, v, w)) * over(.1, u, .02)
    : (1. - over(a1 - arch * .4 + rag, v, w)) * over(.05, u + rag, .012);
  vec3 warmC = mix(uWarm * .8, mix(uWarm, uPale, .24), hind > .5 ? smoothstep(.9, .5, v) : smoothstep(0., .5, v));
  c = mix(c, warmC, warm);

  // pale bar near the tip of the forewing
  float tip = (hind > .5 ? 0. : 1.) * step(1., id) * step(id, 2. + floor(uG[5] * 3.));
  float bar = tip * over(.005, .055 - abs(v - .69 - (id - 2.) * .022 - rag), .008) * over(3.5, side, 1.5);
  c = mix(c, uPale, bar);

  // rows of dots along the margin, one or two to a cell
  float row = length(vec2(x * wide, (v - .93) * along)), r1 = min(wide * .17, 7.5);
  c = mix(c, uPale, 1. - smoothstep(r1 - unit, r1 + unit, row));
  float row2 = length(vec2((abs(x) - .25) * wide, (v - .972) * along)), r2 = min(wide * .07, 3.4);
  c = mix(c, uPale, (1. - smoothstep(r2 - unit, r2 + unit, row2)) * .9);

  // hindwing: a crescent of colour at the edge of every cell
  float moon = hind * over(.9 + arch * .16, v, w) * (1. - over(.965 - arch * .1, v, w)) * over(2.5, side, 1.);
  c = mix(c, mix(uCool, uSpark, .35 + .4 * h1), moon);

  // eyespots
  float eyes = hind > .5 ? step(.38, hash(cell + 21. + floor(uG[6] * 6.))) : step(.5, uG[7]) * (1. - step(.5, abs(id - 4. - floor(uG[6] * 2.))));
  float ev = hind > .5 ? .735 : .8, er = min(wide * .36, 27.) * mix(.6, 1., hash(cell + 3.));
  float e = length(vec2(x * wide, (v - ev) * along)), aa = unit;
  if (eyes > .5 && er > 3.) {
    c = mix(c, uBase * .7, 1. - smoothstep(er - aa, er + aa, e));
    c = mix(c, mix(uSpark, uPale, .12), (1. - smoothstep(er * .74 - aa, er * .74 + aa, e)) * step(.35, uG[7] + hind * .2));
    c = mix(c, uBase * .5, 1. - smoothstep(er * .5 - aa, er * .5 + aa, e));
    c = mix(c, uPale, 1. - smoothstep(er * .16 - aa, er * .16 + aa, length(vec2((x + .05) * wide, (v - ev + .01) * along))));
  }

  // veins, dark margin, and the thousands of scales
  float vein = (1. - smoothstep(.9, 2.6 + (1. - v) * 1.6, side)) * smoothstep(.04, .2, v);
  c = mix(c, uBase * .72, vein * .8);
  c = mix(c, uBase * .72, smoothstep(-13., -5., d + (fbm(q * .09) - .5) * 7.) * (1. - moon));
  float ray = noise(vec2(u * 330., v * 26.)), dust = hash(floor(q * 1.15));
  c *= .9 + .16 * ray + .07 * (dust - .5);
  c = mix(c, uPale, step(.987, hash(floor(q * .55) + 9.)) * .16);
  c *= mix(.72, 1., smoothstep(0., .22, v));
  c *= mix(1., .9, smoothstep(.3, .5, abs(x)) * .8);
  c += .05 * (1. - u) * smoothstep(.1, .8, v);
  c *= mix(1., .62, shade);

  // how the network reads it: the wing as a map, ruled in its own coordinates
  if (uRead > 0.) {
    // not fract(): Intel's Direct3D compiler turns fract(u * 9. - .5) into a constant
    float gu = u * 9., gv = v * 9.;
    float lu = abs(gu - floor(gu + .5)) / (su * 9.), lv = abs(gv - floor(gv + .5)) / (sv * 9.);
    vec3 paper = vec3(.985, .955, .89), tint = mix(vec3(.85, .25, .12), vec3(.13, .38, .72), hind);
    vec3 m = mix(paper, tint, .05 + .8 * v * v + .13 * mod(floor(gu) + floor(gv), 2.));
    m = mix(m, tint * .3, (1. - smoothstep(.35, 1.3, min(lu, lv))) * smoothstep(.02, .14, v) * .8);
    m = mix(m, tint * .3, smoothstep(-5., -2.5, d));
    c = mix(c, m, uRead);
  }

  // it is painted from the root outwards, with a wet edge
  float front = uWet - (fbm(q * .016 + 3.) - .5) * .34;
  float laid = 1. - smoothstep(front - .035, front, v);
  c = mix(c, c * .7, smoothstep(front - .14, front - .03, v) * step(uWet, 1.3) * .7);
  return vec4(c, body * laid);
}

void main() {
  vec2 q = vec2(at.x > 600. ? 1200. - at.x : at.x, at.y);
  vec4 h = uOnly.y > .5 ? wing(uHind, q, 1., 0.) : vec4(0.);
  vec4 f = uOnly.x > .5 ? wing(uFore, q, 0., 0.) : vec4(0.);
  if (uOnly.x > .5 && uOnly.y > .5) h.rgb *= mix(1., .55, (1. - smoothstep(-6., 30., field(uFore, q + vec2(-4., -12.)).x * 120.)) * (1. - uRead));
  vec3 c = mix(h.rgb, f.rgb, f.a);
  float a = f.a + h.a * (1. - f.a);
  if (a <= 0.) { ink = vec4(0.); return; }
  c = (f.rgb * f.a + h.rgb * h.a * (1. - f.a));
  ink = vec4(c, a);
}`;

export type Look = { pigment: Pigment; genes: ArrayLike<number> };

export class WingPainter {
  readonly canvas = document.createElement("canvas");
  private gl: WebGL2RenderingContext;
  private prog: WebGLProgram;
  private tex: WebGLTexture[] = [];
  private at = new Map<string, WebGLUniformLocation | null>();

  constructor() {
    const gl = this.canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
    if (!gl) throw new Error("WebGL 2 unavailable");
    this.gl = gl;
    const make = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      this.parts.push(s);
      return s;
    };
    const prog = (this.prog = gl.createProgram()!);
    gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
  }

  private parts: WebGLShader[] = [];

  /**
   * Resolves once the shaders are compiled, and nothing can be painted before
   * that. Asking a driver how it is getting on makes the whole page wait for the
   * answer, seconds on some, so it is only asked when it has said it is done.
   */
  async ready() {
    const { gl, prog } = this, later = gl.getExtension("KHR_parallel_shader_compile");
    while (later && !gl.isContextLost() && !gl.getProgramParameter(prog, later.COMPLETION_STATUS_KHR)) await new Promise((done) => setTimeout(done, 16));
    for (const s of this.parts) if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link");
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    ["uFore", "uHind"].forEach((name, i) => {
      const t = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
      gl.uniform1i(this.u(name), i);
      this.tex.push(t);
    });
  }

  private u(name: string) {
    if (!this.at.has(name)) this.at.set(name, this.gl.getUniformLocation(this.prog, name));
    return this.at.get(name)!;
  }

  /** The six fields, channels first, as the network returns them. */
  setFields(f: Float32Array) {
    const gl = this.gl, n = OUT_W * OUT_H;
    for (let k = 0; k < 2; k++) {
      const px = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) px[i * 4 + c] = f[(k * 3 + c) * n + i];
      gl.activeTexture(gl.TEXTURE0 + k);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, OUT_W, OUT_H, 0, gl.RGBA, gl.FLOAT, px);
    }
  }

  /** `view` is the part of specimen space to paint: x, y, width, height. */
  paint({ pigment, genes }: Look, w: number, h: number, view = [0, 0, 1200, 1200], wet = 2, read = 0, only = [1, 1]) {
    const gl = this.gl, c = this.canvas;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    gl.viewport(0, 0, w, h);
    gl.uniform4fv(this.u("uView"), view);
    gl.uniform3fv(this.u("uBase"), rgb(pigment.base));
    gl.uniform3fv(this.u("uWarm"), rgb(pigment.warm));
    gl.uniform3fv(this.u("uCool"), rgb(pigment.cool));
    gl.uniform3fv(this.u("uPale"), rgb(pigment.pale));
    gl.uniform3fv(this.u("uSpark"), rgb(pigment.spark));
    gl.uniform1fv(this.u("uG[0]"), Float32Array.from(genes));
    gl.uniform1f(this.u("uWet"), wet);
    gl.uniform1f(this.u("uRead"), read);
    gl.uniform2fv(this.u("uOnly"), only);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  clear() {
    this.gl.clearColor(0, 0, 0, 0);
    this.gl.clear(this.gl.COLOR_BUFFER_BIT);
  }

  /** One wing on its own, on a plain canvas, for the 3D butterfly. */
  cut(look: Look, which: "fore" | "hind", w: number, h: number) {
    this.paint(look, w, h, [0, 0, 600, 1200], 2, 0, which === "fore" ? [1, 0] : [0, 1]);
    const out = document.createElement("canvas");
    out.width = w;
    out.height = h;
    out.getContext("2d")!.drawImage(this.canvas, 0, 0);
    return out;
  }

  dispose() {
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}

/**
 * The pattern comes from the network's glance at the whole drawing, so the same
 * drawing always grows the same pattern. `shake` asks for a different one.
 */
export function genesFrom(glance: ArrayLike<number>, shake = 0): number[] {
  return Array.from({ length: GENES }, (_, k) => {
    let s = shake * (1.7 + k * 0.61);
    for (let i = 0; i < glance.length; i++) s += glance[i] * Math.sin((i + 1) * (k + 1) * 12.9898) * 0.45;
    return 0.5 + 0.5 * Math.sin(s + k * 2.4);
  });
}
