import { BODY_BOX, bodySVG, forewingSVG, hindwingSVG } from "@/components/butterfly/art";
import { paint } from "@/components/butterfly/rasterize";
import { WingBeat } from "@/components/butterfly/wingbeat";
import { dropIntoWater } from "@/components/water/Ripples";
import { onTheme } from "@/lib/theme";
import { visitorButterfly, wingsOf } from "@/lib/visitor-butterfly";

/**
 * The splash, and the loading screen: it plays for everyone, on every load.
 *
 * A tiny butterfly circles at the bottom left (plain CSS, from the first paint).
 * When the 3D one is ready it takes over in mid-air and grows until it fills the
 * screen. Once the table behind it has loaded, the white clears and the
 * butterfly shrinks down to its place above the name. A tap or a key skips ahead.
 * From then on it is the table's butterfly: same wings, steered by the table.
 */

type Pose = { x: number; y: number; s: number; r: number };
/** where the table wants the butterfly: screen px, px per specimen unit, degrees, and 0 resting .. 1 flying */
export type Flight = Pose & { air: number };

const SPAN = 1092;
const HEIGHT = 1076;
const PI2 = Math.PI * 2;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** shortest signed difference between two angles, in degrees */
const angleDiff = (a: number, b: number) => ((((a - b) % 360) + 540) % 360) - 180;
const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

// fetched while the page is still starting up, not after
const sceneModule = typeof window === "undefined" ? null : import("@/components/butterfly/scene");
sceneModule?.catch(() => {}); // runSplash deals with it

/** Full screen, shifted left so a little white runs down the right side. */
function heroPose(vw: number, vh: number): Pose {
  const portrait = vh > vw;
  const s = portrait ? (vh * 0.95) / HEIGHT : Math.max((vw * 1.22) / SPAN, (vh * 1.18) / HEIGHT);
  return { x: Math.max(vw * 0.32, vw * 0.955 - 590 * s), y: vh * (portrait ? 0.5 : 0.56), s, r: 9 };
}

/* seconds */
// This is an arrival, not a loading screen. Keep the butterfly moment, but
// get visitors to the desk and their name quickly.
const FLY = 1.45;
const BEAT = 0.15;
const SHRINK = 0.72;

export function runSplash(
  host: HTMLElement,
  landing: () => Flight,
  /** the table is uncovered; `real` is false if this device can't draw the 3D butterfly */
  onDone: (real: boolean) => void,
  /** a wingbeat pushed air at the water: screen px, wingspan px, and how hard it is flying */
  onBeat: (x: number, y: number, span: number, air: number) => void,
): () => void {
  const cover = host.querySelector<HTMLElement>("#splash");
  const sky = host.querySelector<HTMLElement>("#splash-sky");
  if (!cover || !sky) {
    onDone(false);
    return () => {};
  }
  const doc = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let over = false;
  let raf = 0;
  let dispose = () => {};

  window.scrollTo(0, 0);
  doc.style.overflow = "hidden";
  doc.style.setProperty("--water-z", "101"); // the ripples show above the cover while it is up

  // Only the objects visible at first landing gate the reveal. The rest of the
  // desk can continue decoding behind the cover instead of holding the page up.
  let loaded = false;
  const pictures = Array.from(host.querySelectorAll<HTMLImageElement>("#o-about img, #o-work img, #o-hello img")).map((i) => i.decode().catch(() => {}));
  void Promise.race([Promise.all([document.fonts.ready, ...pictures]), wait(1800)]).then(() => (loaded = true));

  const release = () => {
    doc.style.overflow = "";
    doc.style.removeProperty("--water-z");
  };
  let live = false; // the splash is over and the table is steering
  const finish = (real: boolean) => {
    if (over || live) return;
    live = real;
    release();
    window.removeEventListener("keydown", onSkip);
    cover.style.display = "none";
    sky.classList.add("landed");
    onDone(real);
  };
  const uncover = () => {
    cover.style.opacity = "0";
    cover.style.pointerEvents = "none";
  };

  let skipTo = () => {};
  const onSkip = () => skipTo();
  window.addEventListener("keydown", onSkip);
  cover.addEventListener("pointerdown", onSkip);

  (async () => {
    const dpr = window.devicePixelRatio || 1;
    const nav = navigator as Navigator & { deviceMemory?: number };
    const weak = (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4 || window.matchMedia("(pointer: coarse)").matches;
    const k = clamp(heroPose(innerWidth, innerHeight).s * Math.min(dpr, 1.5), 1, weak ? 1.6 : 2.4);
    const size = { W: Math.round(600 * k), H: Math.round(1200 * k), BW: Math.round(BODY_BOX.w * k), BH: Math.round(BODY_BOX.h * k) };
    // the one they drew, if they have let one fly on /draw
    const theirs = visitorButterfly();
    const [{ ButterflyScene }, { fore, hind }, body] = await Promise.all([
      sceneModule ?? import("@/components/butterfly/scene"),
      (theirs ? wingsOf(theirs, size.W, size.H).catch(() => null) : Promise.resolve(null)).then(
        async (w) => w ?? { fore: await paint(forewingSVG(size.W, size.H), size.W, size.H), hind: await paint(hindwingSVG(size.W, size.H), size.W, size.H) },
      ),
      paint(bodySVG(size.BW, size.BH), size.BW, size.BH),
    ]);
    if (over) return;

    const scene = new ButterflyScene({ fore, hind, body });
    scene.light.x *= -1; // lit by the lamp, top right, like everything else on the table
    const stopTheme = onTheme((night) => scene.setNight(night));
    dispose = () => {
      stopTheme();
      scene.dispose();
      scene.renderer.domElement.remove();
    };
    if (weak) scene.setLowPower();
    let vw = innerWidth;
    let vh = innerHeight;
    scene.resize(vw, vh, dpr);
    await scene.warm();
    if (over) return dispose();
    const canvas = scene.renderer.domElement;
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    // The first frame is the slow one (textures, shadow shaders). Draw it out of
    // sight, wait until the GPU is really done, and only then take over.
    const full = heroPose(vw, vh);
    scene.render({ ...full, rot: full.r, pitch: 0, roll: 0, fore: 10, hind: 10, foreVel: 0, hindVel: 0, alt: 40, shadow: 0.13 });
    const ctx = scene.renderer.getContext();
    ctx.readPixels(0, 0, 1, 1, ctx.RGBA, ctx.UNSIGNED_BYTE, new Uint8Array(4));
    await new Promise((done) => requestAnimationFrame(done));
    await new Promise((done) => requestAnimationFrame(done));
    if (over) return dispose();

    // where the little one is right now, and which way it is heading
    const seed = cover.querySelector<HTMLElement>(".seed");
    const box = seed?.getBoundingClientRect();
    const from = {
      x: box ? box.left + box.width / 2 : vw * 0.07,
      y: box ? box.top + box.height / 2 : vh * 0.9,
      s: (Math.max(vw * 0.05, 34) * 0.92) / SPAN,
      r: (seed && parseFloat(getComputedStyle(seed).rotate)) || 0,
    };
    sky.append(canvas);
    performance.mark("splash:flying"); // visible in DevTools, Performance
    cover.classList.add("flying"); // the little one hands over

    const wings = new WingBeat(theirs?.how);
    let clock = reduce ? FLY : 0;
    let glideFrom = Infinity; // when it starts shrinking into place
    let heading: number | null = null;
    let prevF = 0, prevH = 0, velF = 0, velH = 0, bob = 0, sign0 = 0;
    let touched = false;
    let slow = 0;
    let last = performance.now();
    skipTo = () => {
      loaded = true;
      clock = Math.max(clock, FLY + BEAT);
    };

    /* ---- after the splash: wherever the table sends it ---- */
    let odd = false;
    const fly = (dt: number, now: number) => {
      if (host.classList.contains("away")) return; // something is open in front of it
      const at = landing();
      const f = at.air;
      // only breathing: every other frame is plenty, and halves the work
      odd = !odd;
      owed += dt;
      if (odd && f < 0.05) return;
      dt = owed;
      owed = 0;
      const { fore: aF, hind: aH } = reduce ? { fore: 4, hind: 4 } : wings.step(dt, f, 1);
      const inv = 1 / Math.max(dt, 1e-3);
      velF += ((aF - prevF) * inv - velF) * Math.min(1, dt * 30);
      velH += ((aH - prevH) * inv - velH) * Math.min(1, dt * 30);
      prevF = aF;
      prevH = aH;
      bob += (clamp(-velF, -900, 900) - bob) * Math.min(1, dt * 10);
      const px = SPAN * at.s;
      const t = now / 1000;
      const sign = velF < -12 ? -1 : velF > 12 ? 1 : 0;
      if (sign === -1 && sign0 !== -1) onBeat(at.x, at.y, px, f);
      if (sign) sign0 = sign;
      scene.render({
        x: at.x,
        y: at.y - f * px * 0.00004 * bob,
        s: at.s,
        rot: at.r + f * 3 * Math.sin(t * PI2 * 0.23 + 0.8),
        // A little more banking makes the real depth legible without turning
        // the quiet resting pose into a spectacle.
        pitch: f * (9 + bob * 0.005),
        roll: f * 8 * Math.sin(t * PI2 * 0.23 + 0.3),
        fore: aF,
        hind: aH,
        foreVel: velF,
        hindVel: velH,
        alt: lerp(px * 0.05, Math.min(px * 0.4, Math.min(vw, vh) * 0.06), f),
        shadow: lerp(0.26, 0.14, f),
      });
    };
    let owed = 0;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const real = (now - last) / 1000, dt = Math.min(0.05, real);
      last = now;
      // the opening runs on real time: a slow machine sees fewer frames of it, not a longer wait
      clock += Math.min(0.25, real);
      if (!scene.lowPower && dt > 0.03 && ++slow > 40) scene.setLowPower();
      if (innerWidth !== vw || innerHeight !== vh) {
        vw = innerWidth;
        vh = innerHeight;
        scene.resize(vw, vh, dpr);
      }

      if (live) return fly(dt, now);
      const p = clamp(clock / FLY, 0, 1);
      const land = clamp((clock - 1.8) / 1.5, 0, 1);
      if (glideFrom === Infinity && clock > FLY + BEAT && loaded) {
        glideFrom = clock;
        uncover();
      }
      const gl = clamp((clock - glideFrom) / SHRINK, 0, 1);
      const c = gl < 0.5 ? 4 * gl ** 3 : 1 - (-2 * gl + 2) ** 3 / 2;

      const away = 1 - land;
      const f = away * away * (3 - 2 * away);
      const { fore: aF, hind: aH } = reduce ? { fore: 4, hind: 4 } : wings.step(dt, f, c * 0.5);
      const inv = 1 / Math.max(dt, 1e-3);
      velF += ((aF - prevF) * inv - velF) * Math.min(1, dt * 30);
      velH += ((aH - prevH) * inv - velH) * Math.min(1, dt * 30);
      prevF = aF;
      prevH = aH;
      bob += (clamp(-velF, -900, 900) - bob) * Math.min(1, dt * 10);

      // one gentle arc from wherever it took over, leaving at the speed it already had
      const hero = heroPose(vw, vh);
      const s0 = from.s;
      const pp = lerp(0.5 - 0.5 * Math.cos(Math.PI * p), p, 0.45);
      const u = 1 - pp;
      const a = from;
      const nose = ((from.r - 90) * Math.PI) / 180;
      const lead = Math.hypot(hero.x - a.x, hero.y - a.y) * 0.3;
      const b = { x: a.x + Math.cos(nose) * lead, y: a.y + Math.sin(nose) * lead };
      const d = { x: lerp(a.x, hero.x, 0.78), y: lerp(a.y, hero.y, 0.7) };
      const at = (i: "x" | "y") => u * u * u * a[i] + 3 * u * u * pp * b[i] + 3 * u * pp * pp * d[i] + pp * pp * pp * hero[i];
      const tan = (i: "x" | "y") => 3 * u * u * (b[i] - a[i]) + 6 * u * pp * (d[i] - b[i]) + 3 * pp * pp * (hero[i] - d[i]);
      const grow = lerp(p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2, p, 0.3); // it starts growing at once
      const flown = s0 * Math.pow(hero.s / s0, grow);
      const course = (Math.atan2(tan("y"), tan("x")) * 180) / Math.PI + 90;
      const flownR = hero.r + angleDiff(course, hero.r) * (1 - smoothstep(0.35, 1, p));

      // then down into its place on the table
      const home = landing();
      const s = Math.exp(lerp(Math.log(flown), Math.log(home.s), c));
      const r = lerp(flownR, home.r, c);
      const t = clock;
      const px = SPAN * s;
      const drift = f * (1 - pp) * Math.min(vw, vh) * 0.012;
      const x = lerp(at("x"), home.x, c) + drift * Math.sin(t * PI2 * 0.23);
      const y = lerp(at("y"), home.y, c) + drift * 0.6 * Math.sin(t * PI2 * 0.31 + 1) - f * px * 0.00004 * bob;
      heading = heading === null ? r : heading + angleDiff(r, heading) * Math.min(1, dt * (c > 0 ? 8 : 6));

      // each downstroke leaves a ring on the water below; a heavier one where it settles
      const sign = velF < -40 ? -1 : velF > 40 ? 1 : 0;
      if (!reduce && sign === -1 && sign0 !== -1 && f > 0.3) dropIntoWater({ x, y, r: clamp(px * 0.12, 4, 40), s: 0.1 + 0.28 * f });
      if (sign) sign0 = sign;
      if (!touched && clock > FLY) {
        touched = true;
        if (!reduce) dropIntoWater({ x: hero.x, y: hero.y, r: Math.min(70, SPAN * hero.s * 0.06), s: 0.55 });
      }

      scene.render({
        x,
        y,
        s,
        rot: heading + f * 3 * Math.sin(t * PI2 * 0.23 + 0.8),
        pitch: f * (9 + bob * 0.005),
        roll: f * 8 * Math.sin(t * PI2 * 0.23 + 0.3),
        fore: aF,
        hind: aH,
        foreVel: velF,
        hindVel: velH,
        alt: lerp(px * 0.03, Math.min(px * 0.4, Math.min(vw, vh) * 0.06), f),
        shadow: lerp(0.2, 0.13, f),
      });
      if (gl >= 1) finish(true);
    };
    frame(performance.now()); // at once: the canvas still holds the frame drawn out of sight
  })().catch((err) => {
    // no WebGL: the waiting butterfly was the loading screen; just uncover the table
    console.error("[splash]", err);
    uncover();
    setTimeout(() => finish(false), 700);
  });

  return () => {
    window.removeEventListener("keydown", onSkip);
    cover.removeEventListener("pointerdown", onSkip);
    over = true;
    release();
    cancelAnimationFrame(raf);
    dispose();
  };
}
