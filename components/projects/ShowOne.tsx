"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Few-shot segmentation at its smallest: average the example, then compare every
 * pixel with that average. It really runs, but on plain colour. That is why it
 * is fooled by the yellow stone, and why the research builds on large pretrained vision models.
 */

const W = 1000, H = 600;
/** the comparison runs at half size */
const w = W / 2, h = H / 2;

type Kind = "leaf" | "berry" | "beetle" | "stone";
type Thing = { kind: Kind; x: number; y: number; r: number; s: number; yellow?: boolean };
const PLURAL: Record<Kind, string> = { leaf: "leaves", berry: "berries", beetle: "beetles", stone: "stones" };

const THINGS: Thing[] = [
  { kind: "leaf", x: 130, y: 135, r: -20, s: 1.05 },
  { kind: "leaf", x: 455, y: 112, r: 48, s: 0.9 },
  { kind: "leaf", x: 800, y: 118, r: 165, s: 1.1 },
  { kind: "leaf", x: 610, y: 468, r: -62, s: 1.15 },
  { kind: "leaf", x: 232, y: 470, r: 112, s: 0.95 },
  { kind: "berry", x: 300, y: 205, r: 10, s: 1 },
  { kind: "berry", x: 580, y: 268, r: 130, s: 1.1 },
  { kind: "berry", x: 905, y: 262, r: -70, s: 0.95 },
  { kind: "berry", x: 415, y: 505, r: 60, s: 1.05 },
  { kind: "beetle", x: 628, y: 118, r: 32, s: 1 },
  { kind: "beetle", x: 372, y: 345, r: -48, s: 1.15 },
  { kind: "beetle", x: 768, y: 330, r: 84, s: 0.95 },
  { kind: "beetle", x: 88, y: 520, r: 15, s: 0.9 },
  { kind: "stone", x: 118, y: 318, r: 12, s: 1.1 },
  { kind: "stone", x: 880, y: 480, r: -28, s: 1.2 },
  { kind: "stone", x: 745, y: 520, r: 40, s: 0.75 },
  { kind: "stone", x: 498, y: 392, r: -14, s: 0.9, yellow: true },
];

const LEAF = "M60 92C40 84 16 72 5 58C2 48 14 30 26 22C34 14 46 12 52 14C55 20 57 30 59 40C62 28 64 20 68 13C78 11 92 16 100 26C110 36 119 48 115 58C104 72 80 84 60 92Z";

function draw(c: CanvasRenderingContext2D, t: Thing) {
  c.save();
  c.translate(t.x, t.y);
  c.rotate((t.r * Math.PI) / 180);
  c.scale(t.s, t.s);
  if (t.kind === "leaf") {
    c.scale(1.15, 1.15);
    c.translate(-60, -62);
    c.strokeStyle = "#b98f2c"; c.lineWidth = 3; c.lineCap = "round";
    c.beginPath(); c.moveTo(60, 90); c.quadraticCurveTo(61, 108, 53, 126); c.stroke();
    const g = c.createLinearGradient(20, 10, 90, 95);
    g.addColorStop(0, "#f8c93c"); g.addColorStop(1, "#e2a01c");
    c.fillStyle = g;
    const p = new Path2D(LEAF);
    c.fill(p); c.clip(p);
    c.strokeStyle = "#b9820f"; c.globalAlpha = 0.4; c.lineWidth = 0.9;
    for (let i = 0; i <= 20; i++) {
      const a = ((-158 + i * 6.8) * Math.PI) / 180;
      c.beginPath(); c.moveTo(60, 92); c.lineTo(60 + Math.cos(a) * 60, 92 + Math.sin(a) * 84); c.stroke();
    }
  } else if (t.kind === "berry") {
    c.strokeStyle = "#6d5a34"; c.lineWidth = 3; c.lineCap = "round";
    const at = [[-22, 14], [18, 22], [4, -20]];
    at.forEach(([x, y]) => { c.beginPath(); c.moveTo(6, -58); c.quadraticCurveTo(x * 0.4, -34, x, y); c.stroke(); });
    at.forEach(([x, y]) => {
      const g = c.createRadialGradient(x - 6, y - 7, 2, x, y, 21);
      g.addColorStop(0, "#f0604a"); g.addColorStop(0.5, "#cf2a22"); g.addColorStop(1, "#971713");
      c.fillStyle = g; c.beginPath(); c.arc(x, y, 20, 0, 7); c.fill();
      c.fillStyle = "#ffd9cf"; c.globalAlpha = 0.8; c.beginPath(); c.ellipse(x - 7, y - 8, 4, 2.6, -0.7, 0, 7); c.fill(); c.globalAlpha = 1;
    });
  } else if (t.kind === "beetle") {
    c.strokeStyle = "#12382a"; c.lineWidth = 3.4; c.lineCap = "round";
    [-20, 0, 22].forEach((y, i) => [-1, 1].forEach((m) => { c.beginPath(); c.moveTo(m * 18, y); c.lineTo(m * 36, y - 8 + i * 8); c.lineTo(m * 43, y - 2 + i * 14); c.stroke(); }));
    [-1, 1].forEach((m) => { c.beginPath(); c.moveTo(m * 5, -48); c.quadraticCurveTo(m * 10, -64, m * 22, -66); c.stroke(); });
    c.fillStyle = "#1c5a41"; c.beginPath(); c.ellipse(0, -38, 15, 13, 0, 0, 7); c.fill();
    const g = c.createLinearGradient(-26, -20, 26, 30);
    g.addColorStop(0, "#3fb27c"); g.addColorStop(0.45, "#1f8259"); g.addColorStop(1, "#14694a");
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 6, 27, 40, 0, 0, 7); c.fill();
    c.strokeStyle = "#0d3d2b"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -30); c.lineTo(0, 46); c.stroke();
    c.beginPath(); c.moveTo(-25, -18); c.quadraticCurveTo(0, -30, 25, -18); c.stroke();
  } else {
    const g = c.createRadialGradient(-14, -14, 4, 0, 0, 58);
    if (t.yellow) { g.addColorStop(0, "#f7cd52"); g.addColorStop(0.6, "#e6ab2c"); g.addColorStop(1, "#cf921d"); }
    else { g.addColorStop(0, "#93a9c6"); g.addColorStop(0.6, "#6883a6"); g.addColorStop(1, "#4b658a"); }
    c.fillStyle = g;
    c.beginPath(); c.moveTo(-50, 4); c.bezierCurveTo(-50, -34, -12, -42, 18, -36); c.bezierCurveTo(52, -28, 58, 12, 38, 28); c.bezierCurveTo(12, 46, -48, 42, -50, 4); c.fill();
    c.strokeStyle = "#ffffff"; c.globalAlpha = 0.28; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(-40, 8); c.quadraticCurveTo(0, -12, 44, 4); c.stroke();
  }
  c.restore();
}

const lin = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const cbrt = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
/** colour as people see it (CIELAB), with brightness turned down so shadows matter less */
function lab(r: number, g: number, b: number): [number, number, number] {
  const R = lin(r), G = lin(g), B = lin(b);
  const x = cbrt((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.9505), y = cbrt(0.2126 * R + 0.7152 * G + 0.0722 * B), z = cbrt((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.089);
  return [(116 * y - 16) * 0.35, 500 * (x - y), 200 * (y - z)];
}

type Table = { photo: HTMLCanvasElement; id: Int16Array; feat: Float32Array };

function setTable(): Table {
  const photo = document.createElement("canvas");
  photo.width = W * 1.6; photo.height = H * 1.6;
  const c = photo.getContext("2d")!;
  c.scale(1.6, 1.6);
  const bg = c.createRadialGradient(W * 0.7, H * 0.1, 40, W * 0.5, H * 0.5, W * 0.75);
  bg.addColorStop(0, "#f6f2e6"); bg.addColorStop(1, "#dcd5c2");
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  // woven cloth
  c.strokeStyle = "#8f8567"; c.lineWidth = 0.7;
  for (let x = 0; x < W; x += 5) { c.globalAlpha = 0.07 + 0.05 * Math.abs(Math.sin(x * 1.7)); c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  for (let y = 0; y < H; y += 5) { c.globalAlpha = 0.07 + 0.05 * Math.abs(Math.sin(y * 2.3)); c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  c.globalAlpha = 1;
  THINGS.forEach((t) => {
    c.save(); c.shadowColor = "rgba(58,44,20,.42)"; c.shadowBlur = 16; c.shadowOffsetX = -9; c.shadowOffsetY = 13;
    const one = document.createElement("canvas"); one.width = photo.width; one.height = photo.height;
    const o = one.getContext("2d")!; o.scale(1.6, 1.6); draw(o, t);
    c.drawImage(one, 0, 0, W, H); c.restore();
  });

  // which thing is where: only used for the example's outline and for marking the answer
  const id = new Int16Array(w * h).fill(-1);
  const tiny = document.createElement("canvas"); tiny.width = w; tiny.height = h;
  const q = tiny.getContext("2d", { willReadFrequently: true })!;
  THINGS.forEach((t, i) => {
    q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, w, h); q.scale(0.5, 0.5); draw(q, t);
    const d = q.getImageData(0, 0, w, h).data;
    for (let k = 0; k < id.length; k++) if (d[k * 4 + 3] > 128) id[k] = i;
  });

  // what the comparison sees: the photo itself, lightly blurred
  q.setTransform(1, 0, 0, 1, 0, 0); q.drawImage(photo, 0, 0, w, h);
  const d = q.getImageData(0, 0, w, h).data, raw = new Float32Array(w * h * 3), feat = new Float32Array(w * h * 3);
  for (let k = 0; k < w * h; k++) raw.set(lab(d[k * 4], d[k * 4 + 1], d[k * 4 + 2]), k * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let n = 0, a = 0, b = 0, e = 0;
    for (let v = Math.max(0, y - 2); v <= Math.min(h - 1, y + 2); v++) for (let u = Math.max(0, x - 2); u <= Math.min(w - 1, x + 2); u++) { const k = (v * w + u) * 3; a += raw[k]; b += raw[k + 1]; e += raw[k + 2]; n++; }
    feat.set([a / n, b / n, e / n], (y * w + x) * 3);
  }
  return { photo, id, feat };
}

type Answer = { kind: Kind; found: number; of: number; wrong: string[]; missed: string[]; iou: number };

function compare({ id, feat }: Table, shot: number) {
  // the prototype: the average of the one example
  const m = [0, 0, 0]; let n = 0;
  for (let k = 0; k < id.length; k++) if (id[k] === shot) { m[0] += feat[k * 3]; m[1] += feat[k * 3 + 1]; m[2] += feat[k * 3 + 2]; n++; }
  m.forEach((_, i) => (m[i] /= n));
  const like = new Float32Array(id.length), hits = THINGS.map(() => 0), area = THINGS.map(() => 0);
  const kind = THINGS[shot].kind; let both = 0, either = 0;
  for (let k = 0; k < id.length; k++) {
    const d = (feat[k * 3] - m[0]) ** 2 + (feat[k * 3 + 1] - m[1]) ** 2 + (feat[k * 3 + 2] - m[2]) ** 2;
    like[k] = Math.exp(-d / 900);
    const i = id[k], yes = like[k] > 0.5;
    if (i >= 0) { area[i]++; if (yes) hits[i]++; }
    if (i === shot) continue;
    const truth = i >= 0 && THINGS[i].kind === kind;
    if (truth && yes) both++;
    if (truth || yes) either++;
  }
  const answer: Answer = { kind, found: 0, of: 0, wrong: [], missed: [], iou: either ? both / either : 0 };
  THINGS.forEach((t, i) => {
    if (i === shot) return;
    const got = hits[i] / area[i] > 0.4, name = t.kind === "stone" ? (t.yellow ? "yellow stone" : "blue stone") : t.kind;
    if (t.kind === kind) { answer.of++; if (got) answer.found++; else answer.missed.push(name); }
    else if (got) answer.wrong.push(name);
  });
  return { like, answer };
}

const list = (names: string[]) => {
  const n = new Map<string, number>();
  names.forEach((x) => n.set(x, (n.get(x) ?? 0) + 1));
  return [...n].map(([x, k]) => (k === 1 ? `the ${x}` : `${k} ${PLURAL[x as Kind] ?? x + "s"}`)).join(" and ");
};

function say(a: Answer) {
  let s = a.found === a.of ? `It found the other ${a.of} ${PLURAL[a.kind]}.` : `It found ${a.found} of the other ${a.of} ${PLURAL[a.kind]}.`;
  if (a.missed.length) s += ` It missed ${list(a.missed)}.`;
  if (a.wrong.length) s += ` It also took ${list(a.wrong)}.`;
  if (a.missed.length || a.wrong.length) s += " Colour alone isn’t enough, which is why my research builds on large pretrained vision models.";
  return s;
}

export function ShowOne() {
  const ref = useRef<HTMLCanvasElement>(null);
  const table = useRef<Table | null>(null);
  const raf = useRef(0);
  const [answer, setAnswer] = useState<Answer | null>(null);

  const paint = useCallback(() => {
    const cv = ref.current;
    if (!cv) return null;
    table.current ??= setTable();
    const c = cv.getContext("2d")!;
    c.drawImage(table.current.photo, 0, 0);
    return c;
  }, []);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); paint(); } }, { rootMargin: "50% 0px" });
    io.observe(cv);
    return () => { io.disconnect(); cancelAnimationFrame(raf.current); };
  }, [paint]);

  const show = useCallback((shot: number) => {
    if (!paint()) return;
    const t = table.current!, { like, answer } = compare(t, shot), cv = ref.current!, c = cv.getContext("2d")!;
    setAnswer(answer);
    const veil = document.createElement("canvas"); veil.width = w; veil.height = h;
    const v = veil.getContext("2d")!, px = v.createImageData(w, h), d = px.data;
    const yes = (k: number) => like[k] > 0.5, cx = THINGS[shot].x / 2, cy = THINGS[shot].y / 2;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches, t0 = performance.now();
    cancelAnimationFrame(raf.current);
    const frame = (now: number) => {
      const reach = still ? 9999 : Math.max(0, now - t0 - 260) * 0.42;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const k = y * w + x, o = k * 4, far = Math.hypot(x - cx, y - cy), mine = t.id[k] === shot;
        let r = 14, g = 15, b = 24, a = still ? 150 : Math.min(150, (now - t0) * 0.45);
        if (mine) { r = 255; g = 190; b = 40; a = 90; }
        else if (far < reach) {
          const edge = yes(k) && !(yes(k - 1) && yes(k + 1) && yes(k - w) && yes(k + w));
          if (edge) { r = 214; g = 224; b = 255; a = 255; }
          else if (yes(k)) { r = 48; g = 92; b = 255; a = 196; }
          else if (reach - far < 46) { const q = like[k] * (1 - (reach - far) / 46); r = 90; g = 130; b = 255; a = 150 + 60 * q; }
        }
        d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = a;
      }
      v.putImageData(px, 0, 0);
      c.drawImage(t.photo, 0, 0);
      c.drawImage(veil, 0, 0, cv.width, cv.height);
      if (reach < 620) raf.current = requestAnimationFrame(frame);
    };
    raf.current = requestAnimationFrame(frame);
  }, [paint]);

  const pick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const b = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - b.left) / b.width) * W, y = ((e.clientY - b.top) / b.height) * H;
    let best = -1, near = 78;
    THINGS.forEach((t, i) => { const d = Math.hypot(t.x - x, t.y - y); if (d < near) { near = d; best = i; } });
    if (best >= 0) show(best);
  };

  return (
    <div className="toy toy-one">
      <canvas ref={ref} width={W * 1.6} height={H * 1.6} onClick={pick} role="img" aria-label="A tray of leaves, berries, beetles and stones" />
      <div className="toy-bar">
        <p aria-live="polite">{answer ? say(answer) : "Click one thing in the tray."}</p>
        {answer && <p className="toy-score" title="Intersection over union: how much of its answer overlaps the right one">Overlap (IoU) <b>{(answer.iou * 100).toFixed(0)}%</b></p>}
      </div>
      <div className="toy-keys">
        {(Object.keys(PLURAL) as Kind[]).map((k) => (
          <button key={k} type="button" onClick={() => show(THINGS.findIndex((t) => t.kind === k))}>Show it a {k}</button>
        ))}
      </div>
    </div>
  );
}
