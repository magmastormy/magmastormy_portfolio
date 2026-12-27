import { ButterflyScene } from "@/components/butterfly/scene";
import { WingBeat } from "@/components/butterfly/wingbeat";
import type { FlightKind, FlightStyle } from "@/lib/flight-style";
import { onTheme } from "@/lib/theme";

type Spot = { x: number; y: number; s: number; r: number };
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Where each kind goes, as shares of the window, and the seconds between turns. */
const tours: Record<FlightKind, { every: number; via: [number, number][] }> = {
  glider: { every: 1.35, via: [[0.18, 0.36], [0.5, 0.12], [0.84, 0.3], [0.62, 0.7], [0.22, 0.6]] },
  darter: { every: 0.72, via: [[0.1, 0.18], [0.88, 0.14], [0.14, 0.62], [0.86, 0.74], [0.5, 0.12], [0.2, 0.3], [0.8, 0.44]] },
  flutterer: { every: 0.62, via: [[0.4, 0.2], [0.3, 0.38], [0.48, 0.2], [0.6, 0.4], [0.72, 0.18], [0.64, 0.56], [0.46, 0.44], [0.34, 0.62]] },
  looper: { every: 0.27, via: Array.from({ length: 22 }, (_, i) => { const a = -2.4 + i * 0.63, k = i / 21; return [0.24 + 0.52 * k + 0.13 * Math.cos(a), 0.4 + 0.2 * Math.sin(a)]; }) },
  wanderer: { every: 0.95, via: [[0.24, 0.3], [0.5, 0.14], [0.8, 0.36], [0.66, 0.74], [0.3, 0.68]] },
};

export type Loose = {
  /** once more round */
  lap(): void;
  /** off to this point on the screen, getting smaller on the way */
  leave(to: { x: number; y: number }): Promise<void>;
  stop(): void;
};

/** Lifts a finished drawing off the page, flies it the way its shape says and sets it down at `home`. */
export async function release(
  host: HTMLElement,
  wings: { fore: HTMLCanvasElement; hind: HTMLCanvasElement; body: HTMLCanvasElement },
  from: Spot,
  home: () => Spot,
  how: FlightStyle,
  on: { lift(): void; land(): void; /** page coordinates, for the dotted line it leaves; null starts a new one */ trail(at: [number, number] | null): void },
): Promise<Loose> {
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

  const beat = new WingBeat(how), p = { ...from, vx: 0, vy: 0, air: 0 }, { every, via } = tours[how.kind];
  let last = performance.now(), start = last, prevF = 0, prevH = 0, velF = 0, velH = 0, down = false, flown = false, slow = 0;
  let mark: [number, number] = [NaN, NaN], away: { x: number; y: number; since: number; done: () => void } | null = null;
  const pull = 7 * how.speed ** 1.6, drag = 3.9 * how.speed ** 0.8, sway = how.kind === "flutterer" ? 1.7 : 1;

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
    const h = home(), leg = Math.floor((t - 0.9) / every), rest = !away && t < 0.9, back = !away && (down || leg >= via.length);
    const g = away ? { x: away.x, y: away.y + scrollY, s: 0.045, r: 0 } : rest ? { ...p, r: flown ? h.r : from.r } : back ? h : { x: via[leg][0] * vw, y: via[leg][1] * vh + scrollY, s: h.s * 1.2, r: 0 };
    const dx = g.x - p.x, dy = g.y - p.y, far = Math.hypot(dx, dy), wob = rest ? 0 : Math.min(1, far / 200) * how.weave;
    p.vx += ((dx + Math.sin((now / 190) * sway) * 40 * wob) * pull - p.vx * drag) * dt;
    p.vy += ((dy + Math.cos((now / 240) * sway) * 46 * wob) * pull - p.vy * drag) * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.s += (g.s - p.s) * (1 - Math.exp(-dt * (away ? 3.4 : 2.2)));
    const want = rest ? clamp((t - 0.2) * 1.2, 0, 0.8) : back ? clamp(far / 160 + Math.hypot(p.vx, p.vy) / 400, 0, 1) : 1;
    p.air += (want - p.air) * (1 - Math.exp(-dt * 5));
    p.r += ((p.air > 0.25 && !rest ? clamp(p.vx / 16, -48, 48) : g.r) - p.r) * (1 - Math.exp(-dt * 4));
    draw(dt);
    if (away) { if (far < 26 || now - away.since > 1700) { over = true; away.done(); } return; }
    if (!down && !rest && !(Math.hypot(p.x - mark[0], p.y - mark[1]) < 9)) on.trail((mark = [p.x, p.y]));
    if (!down && back && far < 14) { down = true; if (!flown) on.land(); flown = true; }
  };

  if (still) Object.assign(p, home());
  draw(0.016);
  host.append(el);
  on.lift();
  if (still) { down = flown = true; on.land(); } else raf = requestAnimationFrame(frame);
  return {
    lap() {
      if (still || over || !down || away) return;
      down = false; start = performance.now() - 500; mark = [NaN, NaN];
      on.trail(null);
    },
    leave: (to) => new Promise<void>((done) => { if (still || over) return done(); away = { ...to, since: performance.now(), done }; }),
    stop() {
      over = true;
      cancelAnimationFrame(raf);
      removeEventListener("resize", size);
      stopTheme();
      scene.dispose();
      el.remove();
    },
  };
}
