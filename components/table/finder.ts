/**
 * "Show it one": click the glass over one butterfly and the table finds the rest.
 *
 * It stands in for few-shot segmentation. No model runs here: the table already
 * knows where its butterflies are, and the caption says so. The outlines are
 * real, though, traced from each picture's own pixels.
 */

type Box = { x: number; y: number; w: number; h: number };
type Target = {
  /** centre, size and turn on the table, in scene units */
  cx: number; cy: number; w: number; h: number; r: number;
  /** where the picture sits inside that box, as fractions of it */
  art: Box;
  /** the box crops the picture (a frame of film) */
  crop: boolean;
  src: string;
  label: string;
  /** paint under and over line art, which has no colour of its own */
  under?: string;
  ink?: string;
  /** the living butterfly is masked where it flies, not from a picture */
  live?: boolean;
};

type Desk = {
  root: HTMLElement;
  scene: HTMLElement;
  /** screen pixels per scene unit, and the size of the scene */
  size: () => { K: number; W: number; H: number };
  /** the living butterfly, in scene units */
  butterfly: () => { x: number; y: number; s: number };
  /** inside the glass, in scene coordinates */
  lens: HTMLElement;
  research: () => void;
};

const FOUND = { fill: "#3f6bff", line: "#c9d7ff" };
const SHOWN = { fill: "#ffb629", line: "#ffe9b0" };
const SIDE = 440, PAD = 20, ART = SIDE - PAD * 2;
const SPEED = 0.95; // scene units per ms, how fast the search spreads

const canvas = () => {
  const c = document.createElement("canvas");
  c.width = c.height = SIDE;
  return [c, c.getContext("2d", { willReadFrequently: true })!] as const;
};

const pictures = new Map<string, Promise<{ img: HTMLImageElement; shape: HTMLCanvasElement }>>();

/** The picture and its filled silhouette: everything the background can't reach from the corner. */
function trace(src: string) {
  let job = pictures.get(src);
  if (!job) {
    job = (async () => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const [shape, x] = canvas();
      x.drawImage(img, PAD, PAD, ART, ART);
      const data = x.getImageData(0, 0, SIDE, SIDE), px = data.data, n = SIDE * SIDE;
      const wall = new Uint8Array(n);
      for (let i = 0; i < n; i++) {
        if (px[i * 4 + 3] < 46) continue;
        // one pixel thicker, so a hairline gap in the drawing doesn't leak
        wall[i] = wall[i - 1] = wall[i + 1] = wall[i - SIDE] = wall[i + SIDE] = 1;
      }
      const out = new Uint8Array(n), stack = [0];
      out[0] = 1;
      while (stack.length) {
        const i = stack.pop()!, col = i % SIDE;
        for (const j of [col ? i - 1 : -1, col < SIDE - 1 ? i + 1 : -1, i - SIDE, i + SIDE]) {
          if (j < 0 || j >= n || out[j] || wall[j]) continue;
          out[j] = 1;
          stack.push(j);
        }
      }
      for (let i = 0; i < n; i++) {
        px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = 255;
        px[i * 4 + 3] = out[i] ? 0 : 255;
      }
      x.putImageData(data, 0, 0);
      return { img, shape };
    })();
    job.catch(() => pictures.delete(src));
    pictures.set(src, job);
  }
  return job;
}

function tinted(shape: CanvasImageSource, colour: string) {
  const [c, x] = canvas();
  x.drawImage(shape, 0, 0);
  x.globalCompositeOperation = "source-in";
  x.fillStyle = colour;
  x.fillRect(0, 0, SIDE, SIDE);
  return c;
}

/** The butterfly itself, lifted out of the dark. */
function lit(t: Target, img: HTMLImageElement, shape: HTMLCanvasElement) {
  const [c, x] = canvas();
  if (t.under) x.drawImage(tinted(shape, t.under), 0, 0);
  const [art, a] = canvas();
  a.drawImage(img, PAD, PAD, ART, ART);
  x.drawImage(t.ink ? tinted(art, t.ink) : art, 0, 0);
  return c;
}

/** The mask over it: a flat fill with a crisp edge. */
function mask(shape: HTMLCanvasElement, colour: typeof FOUND, edge: number) {
  const [c, x] = canvas(), line = tinted(shape, colour.line);
  for (let i = 0; i < 16; i++) x.drawImage(line, Math.cos((i / 8) * Math.PI) * edge, Math.sin((i / 8) * Math.PI) * edge);
  x.globalCompositeOperation = "destination-out";
  x.drawImage(shape, 0, 0);
  x.globalCompositeOperation = "source-over";
  x.globalAlpha = 0.4;
  x.drawImage(tinted(shape, colour.fill), 0, 0);
  return c;
}

export function makeFinder(desk: Desk) {
  const { root, scene } = desk;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s: string) => scene.querySelector<HTMLElement>(s);

  const layer = document.createElement("div");
  layer.id = "seg";
  layer.setAttribute("aria-hidden", "true");
  scene.insertBefore(layer, $("#o-lamp"));

  const words = document.createElement("div");
  words.id = "seg-words";
  words.hidden = true;
  words.innerHTML = `<p class="sw-a hand">You showed it one butterfly.</p>
    <p class="sw-b" role="status"></p>
    <div class="sw-c"><p>That’s my research: few-shot segmentation. A model sees one labelled example, then finds the same thing drawn, printed, pinned or painted.</p>
    <p class="sw-d">This desk is staged. The real one builds on large pretrained vision models, DINOv2 and SAM.</p>
    <p class="sw-e"><button type="button" class="sw-go">See the research</button><button type="button" class="sw-end">put the glass down</button></p></div>`;
  root.appendChild(words);

  const svg = document.createElement("div");
  svg.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${[["found", FOUND], ["shown", SHOWN]].map(([id, c]: any) => `<filter id="seg-${id}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
    <feComponentTransfer in="SourceAlpha" result="shape"><feFuncA type="linear" slope="9" intercept="-5" /></feComponentTransfer>
    <feMorphology in="shape" operator="dilate" radius="2" result="fat" />
    <feFlood flood-color="${c.line}" /><feComposite in2="fat" operator="in" result="edge" />
    <feFlood flood-color="${c.fill}" flood-opacity=".4" /><feComposite in2="shape" operator="in" result="fill" />
    <feComposite in="SourceGraphic" in2="shape" operator="in" result="art" />
    <feMerge><feMergeNode in="edge" /><feMergeNode in="art" /><feMergeNode in="fill" /></feMerge></filter>`).join("")}</svg>`;
  root.appendChild(svg);

  let on = false, run = 0, inLens: HTMLElement | null = null;
  let timers: number[] = [];

  /** Every butterfly on the table, measured where it lies now. */
  function survey(): Target[] {
    const { K, W, H } = desk.size(), b = scene.getBoundingClientRect();
    const lamp = $("#o-lamp")!.getBoundingClientRect();
    const all: Target[] = [];
    const add = (el: HTMLElement | null, src: string, label: string, art: Box = { x: 0, y: 0, w: 1, h: 1 }, more: Partial<Target> = {}) => {
      if (!el || !el.offsetWidth) return;
      const r = el.getBoundingClientRect(), sx = r.left + r.width / 2, sy = r.top + r.height / 2;
      const cx = (sx - b.left) / K, cy = (sy - b.top) / K;
      if (cx < 0 || cy < 0 || cx > W || cy > H) return;
      if (Math.hypot(sx - lamp.left - lamp.width / 2, sy - lamp.top - lamp.height / 2) < lamp.width / 2) return; // under the lamp
      let turn = 0;
      for (let n: HTMLElement | null = el; n && n !== scene; n = n.parentElement) {
        const s = getComputedStyle(n);
        if (s.rotate !== "none") turn += parseFloat(s.rotate) || 0;
        if (s.transform !== "none") { const m = new DOMMatrix(s.transform); turn += (Math.atan2(m.b, m.a) * 180) / Math.PI; }
      }
      all.push({ cx, cy, w: el.offsetWidth, h: el.offsetHeight, r: turn, art, crop: false, src, label, ...more });
    };
    /** where `background: x y / size` puts a square picture */
    const behind = (el: HTMLElement | null, size: number, x: number, y: number): Box => {
      const w = el?.offsetWidth || 1, h = el?.offsetHeight || 1, s = w * size;
      return { x: ((w - s) * x) / w, y: ((h - s) * y) / h, w: size, h: s / h };
    };

    const photo = $("#things .ph"), crest = $("#things .pp-crest"), bowl = $("#things .bowl canvas");
    add(photo, "/table/sp-gates.webp", "photograph", behind(photo, 0.94, 0.46, 0.52));
    add($("#things .page.r img"), "/table/sketch.webp", "pencil", undefined, { under: "#faf6ec" });
    add($("#things .postage img"), "/table/hero-full.webp", "stamp");
    scene.querySelectorAll<HTMLImageElement>("#things .cell img").forEach((el, i) => add(el, new URL(el.src).pathname, i ? "" : "pinned"));
    add(crest, "/table/sketch.webp", "gold foil", undefined, { under: "#17593f", ink: "#f3dc9f" });
    add(bowl, "/table/sketch.webp", "porcelain", { x: 85 / 300, y: 82 / 300, w: 130 / 300, h: 130 / 300 }, { under: "#e8f0f6", ink: "#1f3f9a" });
    let film = "film";
    scene.querySelectorAll<HTMLElement>("#things .film i").forEach((el) => {
      const s = el.style, [px, py] = s.getPropertyValue("--p").split(" ").map((v) => parseFloat(v) / 100);
      const src = s.getPropertyValue("--f").match(/\(["']?(.+?)["']?\)/)?.[1];
      const before = all.length;
      if (src) add(el, src, film, behind(el, 5.2, px, py), { crop: true });
      if (all.length > before) film = "";
    });
    const live = desk.butterfly();
    all.push({ cx: live.x, cy: live.y, w: 400 * live.s, h: 400 * live.s, r: 0, art: { x: 0, y: 0, w: 1, h: 1 }, crop: false, src: "/table/hero-full.webp", label: "alive", live: true });
    return all;
  }

  /** The butterfly under a point, if there is one. */
  function under(x: number, y: number, all = survey()) {
    let best: Target | null = null, near = Infinity;
    for (const t of all) {
      const d = Math.hypot(t.cx - x, t.cy - y);
      if (d < Math.max(46, Math.min(t.w, t.h) * 0.42) && d < near) { best = t; near = d; }
    }
    return best;
  }

  async function cutout(t: Target, colour: typeof FOUND) {
    const { img, shape } = await trace(t.src);
    const el = document.createElement("div");
    el.className = "sg";
    el.style.cssText = `left:${t.cx - t.w / 2}px;top:${t.cy - t.h / 2}px;width:${t.w}px;height:${t.h}px;rotate:${t.r}deg;${t.crop ? "overflow:hidden;" : ""}`;
    const grow = SIDE / ART, shown = t.w * t.art.w, a = t.art;
    // keep the edge the same thickness on the table whatever size the picture is
    const layers = [lit(t, img, shape), mask(shape, colour, Math.min(PAD - 4, (2.4 * ART) / shown))];
    layers.forEach((c, i) => {
      c.className = i ? "sg-mask" : "sg-lit";
      c.style.cssText = `left:${(a.x - (a.w * (grow - 1)) / 2) * 100}%;top:${(a.y - (a.h * (grow - 1)) / 2) * 100}%;width:${a.w * grow * 100}%;height:${a.h * grow * 100}%`;
      el.appendChild(c);
    });
    return el;
  }

  function note(t: Target, text: string, shown: boolean) {
    const { W, H } = desk.size(), s = document.createElement("span");
    s.className = `sg-note hand${shown ? " sg-shown" : ""}`;
    s.textContent = text;
    // the living one has the caption right below it, so its note goes beside the wing
    s.style.left = `${Math.min(W - 60, Math.max(60, t.live ? t.cx + t.w * 0.47 : t.crop ? t.cx - t.w * 1.1 : t.cx))}px`;
    s.style.top = `${Math.min(H - 34, t.live ? t.cy + t.h * 0.02 : t.crop ? t.cy : t.cy + Math.min(t.h, 260) * 0.46 + 6)}px`;
    return s;
  }

  const show = (el: HTMLElement, delay: number, frames: Keyframe[], duration: number) => {
    if (still) return;
    el.animate(frames, { delay, duration, easing: "cubic-bezier(.16,1,.3,1)", fill: "backwards" });
  };

  /** Start from the butterfly under this point. False if there is none, or it is already running. */
  function start(x: number, y: number) {
    if (on) return false;
    const all = survey(), first = under(x, y, all);
    if (!first) return false;
    on = true;
    from = scrollY;
    const mine = ++run, { K } = desk.size();
    const rest = all.filter((t) => t !== first).map((t) => ({ t, d: Math.hypot(t.cx - first.cx, t.cy - first.cy) })).sort((a, b) => a.d - b.d);
    const count = words.querySelector<HTMLElement>(".sw-b")!;
    count.textContent = "";
    words.classList.remove("sw-done");
    words.hidden = false;
    root.classList.add("seeing");

    const sky = root.querySelector<HTMLElement>("#splash-sky"), tw = root.querySelector<HTMLElement>("#bf .bf-in");
    const alive = (id: string) => {
      const b = scene.getBoundingClientRect(), live = desk.butterfly(), half = 270 * live.s * K;
      const real = root.classList.contains("real");
      const f = root.querySelector(`#seg-${id}`)!;
      const at = real ? [b.left + live.x * K - half, b.top + live.y * K - half, half * 2] : [-60, -60, 520];
      f.setAttribute("x", String(at[0])); f.setAttribute("y", String(at[1])); f.setAttribute("width", String(at[2])); f.setAttribute("height", String(at[2]));
      const el = real ? sky : tw;
      if (el) el.style.filter = `url(#seg-${id})`;
    };

    void (async () => {
      const cut = await Promise.all([cutout(first, SHOWN), cutout(first, SHOWN), ...rest.map(({ t }) => (t.live ? null : cutout(t, FOUND)))]);
      if (mine !== run || !on) return;
      const [ex, exLens, ...others] = cut;
      const dim = document.createElement("div");
      dim.className = "sg-dim";
      layer.replaceChildren(dim);
      show(dim, 0, [{ opacity: 0 }, { opacity: 1 }], 700);

      if (first.live) alive("shown");
      else {
        layer.append(ex!);
        show(ex!, 60, [{ opacity: 0 }, { opacity: 1 }], 420);
        inLens = exLens;
        desk.lens.append(exLens!);
        show(exLens!, 60, [{ opacity: 0 }, { opacity: 1 }], 420);
      }
      layer.append(note(first, "this one", true));

      const lead = still ? 0 : 900, far = rest.length ? rest[rest.length - 1].d : 0;
      const ring = document.createElement("div");
      ring.className = "sg-ring";
      ring.style.cssText = `left:${first.cx}px;top:${first.cy}px;width:${far * 2}px;height:${far * 2}px;margin:${-far}px 0 0 ${-far}px`;
      layer.append(ring);
      if (!still) ring.animate([{ scale: 0, opacity: 1 }, { scale: 1, opacity: 0 }], { delay: lead, duration: far / SPEED, fill: "both" });

      rest.forEach(({ t, d }, i) => {
        const at = still ? 0 : lead + d / SPEED, el = others[i];
        if (el) {
          layer.append(el);
          show(el, at, [{ opacity: 0, scale: 1.22 }, { opacity: 1, scale: 1 }], 560);
          const m = el.querySelector<HTMLElement>(".sg-mask")!;
          if (!still) m.animate([{ filter: "brightness(2.2)" }, { filter: "none" }], { delay: at, duration: 700, fill: "backwards" });
        }
        if (t.label) { const n = note(t, t.label, false); layer.append(n); show(n, at + 160, [{ opacity: 0 }, { opacity: 1 }], 400); }
        timers.push(window.setTimeout(() => { if (t.live) alive("found"); count.innerHTML = `It found <b>${i + 1}</b> more.`; }, at));
      });
      const told = still ? 0 : lead + far / SPEED + 500;
      timers.push(window.setTimeout(() => words.classList.add("sw-done"), told));
      // it says its piece and leaves, unless someone is on their way to the buttons
      const leave = () => (words.querySelector(".sw-e")!.matches(":hover, :focus-within") ? timers.push(window.setTimeout(leave, 3000)) : end());
      timers.push(window.setTimeout(leave, told + 10000));
    })().catch((err) => { console.error("[finder]", err); end(); });
    return true;
  }

  function end() {
    if (!on) return;
    on = false;
    run++;
    timers.forEach((t) => window.clearTimeout(t));
    timers = [];
    root.classList.remove("seeing");
    words.hidden = true;
    layer.replaceChildren();
    inLens?.remove();
    inLens = null;
    root.querySelectorAll<HTMLElement>("#splash-sky, #bf .bf-in").forEach((el) => (el.style.filter = ""));
  }

  // a click anywhere ends it, without also splashing the water underneath
  layer.addEventListener("pointerdown", (e) => e.stopPropagation());
  layer.addEventListener("click", (e) => { e.stopPropagation(); end(); });
  // so does scrolling on
  let from = 0;
  const scrolled = () => { if (on && Math.abs(scrollY - from) > 90) end(); };
  window.addEventListener("scroll", scrolled, { passive: true });
  words.querySelector(".sw-end")!.addEventListener("click", end);
  words.querySelector(".sw-go")!.addEventListener("click", () => { end(); desk.research(); });

  return { start, end, under, survey, get on() { return on; }, stop() { end(); window.removeEventListener("scroll", scrolled); layer.remove(); words.remove(); svg.remove(); } };
}
