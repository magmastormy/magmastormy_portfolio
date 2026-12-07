import { BODY_BOX, bodySVG, forewingSVG, hindwingSVG } from "../butterfly/art";
import { paint } from "../butterfly/rasterize";

/**
 * A "species" is the hand-painted butterfly re-tinted per colour family and
 * re-seeded so its scatter (dots, spots, speckles) differs. Warm = the
 * oranges, cool = the blues, base = the dark browns. Neutrals stay put, so
 * the whites and blacks that make it read as a real wing survive.
 */
export type Shift = { h?: number; s?: number; l?: number };
export type Look = {
  warm?: Shift;
  cool?: Shift;
  base?: Shift;
  seed?: number;
  /** forewing length multiplier (pointier or rounder wings) */
  stretch?: number;
};

function hexToHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  return [h, s, l];
}

function hslToHex(h: number, s: number, l: number): string {
  h = ((h % 360) + 360) % 360;
  s = Math.min(1, Math.max(0, s));
  l = Math.min(1, Math.max(0, l));
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const to = (v: number) => Math.round(v * 255).toString(16).padStart(2, "0");
  return `#${to(f(0))}${to(f(8))}${to(f(4))}`;
}

function shift([h, s, l]: [number, number, number], sh?: Shift) {
  if (!sh) return hslToHex(h, s, l);
  return hslToHex(h + (sh.h ?? 0), s * (sh.s ?? 1), l + (sh.l ?? 0));
}

export function recolor(svg: string, look: Look): string {
  return svg.replace(/#[0-9a-fA-F]{6}\b/g, (hex) => {
    const hsl = hexToHsl(hex);
    const [h, s, l] = hsl;
    if (s < 0.12 || l > 0.94 || l < 0.06) return hex; // neutrals
    const warm = h < 62 || h > 335;
    const cool = h >= 165 && h <= 265;
    if (warm) return shift(hsl, l < 0.33 ? look.base : look.warm);
    if (cool) return shift(hsl, look.cool);
    return hex;
  });
}

/**
 * Paint a full, flat-mounted specimen (both sides + body) to a PNG object URL.
 * `px` is the output width/height in pixels.
 */
export async function paintSpecimen(look: Look, px = 1200): Promise<string> {
  const k = px / 1200; // specimen units -> pixels
  const W = Math.round(600 * k);
  const H = Math.round(1200 * k);
  const BW = Math.round(BODY_BOX.w * k);
  const BH = Math.round(BODY_BOX.h * k);
  const seed = look.seed ?? 1;

  const [fore, hind, body] = await Promise.all([
    paint(recolor(forewingSVG(W, H, 11 + seed * 7), look), W, H),
    paint(recolor(hindwingSVG(W, H, 29 + seed * 13), look), W, H),
    paint(recolor(bodySVG(BW, BH, 47 + seed), look), BW, BH),
  ]);

  const c = document.createElement("canvas");
  c.width = px;
  c.height = px;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  const stretch = look.stretch ?? 1;
  const root = { x: 600 * k, y: 600 * k };

  const side = (mirror: boolean) => {
    ctx.save();
    if (mirror) {
      ctx.translate(px, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(hind, 0, 0, W, H);
    // stretch the forewing away from its root for a different silhouette
    ctx.translate(root.x, root.y);
    ctx.scale(stretch, 1 / Math.sqrt(stretch));
    ctx.translate(-root.x, -root.y);
    ctx.drawImage(fore, 0, 0, W, H);
    ctx.restore();
  };
  side(false);
  side(true);
  ctx.drawImage(body, BODY_BOX.x * k, BODY_BOX.y * k, BW, BH);
  return toUrl(c);
}

const toUrl = (c: HTMLCanvasElement) =>
  new Promise<string>((res, rej) =>
    c.toBlob((b) => (b ? res(URL.createObjectURL(b)) : rej(new Error("toBlob"))), "image/png"),
  );

export type SpecimenParts = {
  /** the whole mounted specimen, flat (used for the case study) */
  full: string;
  /** the left wing pair on its own (left half of the square); mirror it for the right */
  wing: string;
  /** the body and antennae on their own (full square, transparent elsewhere) */
  body: string;
};

/**
 * The same specimen, but in movable parts so the wings can hinge on the pin.
 * Painting happens once; the three images share the painted wing art.
 */
export async function paintSpecimenParts(look: Look, px = 900): Promise<SpecimenParts> {
  const k = px / 1200;
  const W = Math.round(600 * k);
  const H = Math.round(1200 * k);
  const BW = Math.round(BODY_BOX.w * k);
  const BH = Math.round(BODY_BOX.h * k);
  const seed = look.seed ?? 1;
  const [fore, hind, body] = await Promise.all([
    paint(recolor(forewingSVG(W, H, 11 + seed * 7), look), W, H),
    paint(recolor(hindwingSVG(W, H, 29 + seed * 13), look), W, H),
    paint(recolor(bodySVG(BW, BH, 47 + seed), look), BW, BH),
  ]);
  const stretch = look.stretch ?? 1;
  const root = { x: 600 * k, y: 600 * k };

  const drawWing = (ctx: CanvasRenderingContext2D) => {
    ctx.drawImage(hind, 0, 0, W, H);
    ctx.save();
    ctx.translate(root.x, root.y);
    ctx.scale(stretch, 1 / Math.sqrt(stretch));
    ctx.translate(-root.x, -root.y);
    ctx.drawImage(fore, 0, 0, W, H);
    ctx.restore();
  };

  const wingC = document.createElement("canvas");
  wingC.width = Math.round(px / 2);
  wingC.height = px;
  drawWing(wingC.getContext("2d")!);

  const bodyC = document.createElement("canvas");
  bodyC.width = bodyC.height = px;
  bodyC.getContext("2d")!.drawImage(body, BODY_BOX.x * k, BODY_BOX.y * k, BW, BH);

  const fullC = document.createElement("canvas");
  fullC.width = fullC.height = px;
  const f = fullC.getContext("2d")!;
  f.drawImage(wingC, 0, 0);
  f.save();
  f.translate(px, 0);
  f.scale(-1, 1);
  f.drawImage(wingC, 0, 0);
  f.restore();
  f.drawImage(bodyC, 0, 0);

  const [full, wing, bodyUrl] = await Promise.all([toUrl(fullC), toUrl(wingC), toUrl(bodyC)]);
  return { full, wing, body: bodyUrl };
}
