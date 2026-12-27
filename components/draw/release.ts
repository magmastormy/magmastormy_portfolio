import { BODY_BOX } from "@/components/butterfly/art";
import { ButterflyScene } from "@/components/butterfly/scene";
import { WingBeat } from "@/components/butterfly/wingbeat";
import { onTheme } from "@/lib/theme";

type Spot = { x: number; y: number; s: number; r: number };
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Lifts a finished drawing off the page, flies it once around the window and sets it down at `home`. */
export async function release(host: HTMLElement, wings: { fore: HTMLCanvasElement; hind: HTMLCanvasElement; body: HTMLCanvasElement }, from: Spot, home: () => Spot, onLift: () => void, onLand: () => void) {
  const scene = new ButterflyScene(wings);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stopTheme = onTheme((night) => scene.setNight(night));
  const el = scene.renderer.domElement;
  el.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  let vw = innerWidth, vh = innerHeight, raf = 0, over = false;
  const size = () => { vw = innerWidth; vh = innerHeight; scene.resize(vw, vh, devicePixelRatio || 1); };
  size();
  await scene.warm();
  addEventListener("resize", size);

  const beat = new WingBeat(), p = { ...from, vx: 0, vy: 0, air: 0 };
  let last = performance.now(), prevF = 0, prevH = 0, velF = 0, velH = 0, landed = false, slow = 0;
  const start = last;
  // waypoints, as shares of the window, and when (in seconds) it turns for each
  const tour = [[0.24, 0.3, 1.5], [0.5, 0.14, 2.3], [0.8, 0.36, 3.1], [0.66, 0.74, 3.9], [0.3, 0.68, 4.7]];

  const draw = (dt: number) => {
    const { fore, hind } = still ? { fore: 6, hind: 6 } : beat.step(dt, p.air, 1), inv = 1 / Math.max(dt, 1e-3);
    velF += ((fore - prevF) * inv - velF) * Math.min(1, dt * 30);
    velH += ((hind - prevH) * inv - velH) * Math.min(1, dt * 30);
    prevF = fore; prevH = hind;
    const span = 1092 * p.s;
    scene.render({ x: p.x, y: p.y - scrollY, s: p.s, rot: p.r, pitch: p.air * 10, roll: clamp(p.vx / 60, -16, 16) * p.air, fore, hind, foreVel: velF, hindVel: velH, alt: span * (0.03 + 0.16 * p.air), shadow: 0.24 - 0.1 * p.air });
  };
  const frame = (now: number) => {
    if (over) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000), t = (now - start) / 1000;
    last = now;
    if (!scene.lowPower && dt > 0.034 && ++slow > 30) scene.setLowPower();
    const next = tour.findLast((w) => t >= w[2]), rest = t < 0.9, going = t >= 5.5 || t < 1.5 && rest;
    const h = home();
    const g = rest ? from : going ? h : next ? { x: next[0] * vw, y: next[1] * vh + scrollY, s: h.s * 1.25, r: 0 } : { ...from, y: from.y - vh * 0.06, r: 0 };
    const dx = g.x - p.x, dy = g.y - p.y, far = Math.hypot(dx, dy), wob = Math.min(1, far / 200) * (rest ? 0 : 1);
    p.vx += ((dx + Math.sin(now / 190) * 40 * wob) * 7 - p.vx * 3.9) * dt;
    p.vy += ((dy + Math.cos(now / 240) * 46 * wob) * 7 - p.vy * 3.9) * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.s += (g.s - p.s) * (1 - Math.exp(-dt * 2.2));
    const want = rest ? clamp((t - 0.2) * 1.2, 0, 0.8) : going ? clamp(far / 160 + Math.hypot(p.vx, p.vy) / 400, 0, 1) : 1;
    p.air += (want - p.air) * (1 - Math.exp(-dt * 5));
    p.r += ((p.air > 0.25 && !rest ? clamp(p.vx / 16, -48, 48) : g.r) - p.r) * (1 - Math.exp(-dt * 4));
    draw(dt);
    if (!landed && going && t > 5.5 && far < 14) { landed = true; onLand(); }
  };

  if (still) Object.assign(p, home());
  draw(0.016);
  host.append(el);
  onLift();
  if (still) { landed = true; onLand(); } else raf = requestAnimationFrame(frame);
  return () => {
    over = true;
    cancelAnimationFrame(raf);
    removeEventListener("resize", size);
    stopTheme();
    scene.dispose();
    el.remove();
  };
}

export { BODY_BOX };
