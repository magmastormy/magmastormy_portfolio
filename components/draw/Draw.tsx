"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BODY_BOX, bodySVG } from "@/components/butterfly/art";
import { paint as rasterize } from "@/components/butterfly/rasterize";
import { IN_H, IN_W, OUT_H, OUT_W, type Map2D, type Thought } from "@/lib/wing-net/engine";
import { onTheme } from "@/lib/theme";
import { cleanName, pack, unpack } from "@/lib/butterfly-link";
import { flew, flightOf, promise, type FlightKind } from "@/lib/flight-style";
import { keepButterfly, visitorButterfly } from "@/lib/visitor-butterfly";
import { GENES, WingPainter, genesFrom, pigments } from "./paint";
import type { Loose } from "./release";
import { shapes, type Stroke } from "./shapes";
import "./draw.css";

type Reply = ({ kind: "thought"; id: number; ms: number } & Thought) | { kind: "ready"; params: number; bytes: number } | { kind: "failed"; message: string };
type Phase = "blank" | "drawing" | "flying" | "landed";

const FIRST = ["Lineola", "Umbra", "Graphis", "Stella", "Aurora", "Ventus", "Papyra", "Fabula"];
const LAST = ["dimidia", "somnians", "manualis", "errans", "subita", "nocturna", "inventa", "levis", "curiosa", "repentina"];
/** Rounded the way a link rounds them, so a butterfly keeps its name when it is sent. */
const step = (g: number) => Math.round(g * 255) / 255;
const nameFrom = (g: number[]) => `${FIRST[Math.floor(step(g[0]) * 7.99)]} ${LAST[Math.floor(step(g[3]) * 9.99)]}`;

/** Points no further apart than a hand would leave them: a link only keeps the corners. */
const drawn = (line: Stroke): Stroke => line.flatMap((a, i) => {
  const b = line[i + 1];
  if (!b) return [a];
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 15));
  return Array.from({ length: n }, (_, k): [number, number] => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
});

/** Several maps of one layer, side by side, on one small canvas. */
function contact(cv: HTMLCanvasElement, m: Map2D, cols: number, count: number) {
  const rows = Math.ceil(count / cols), n = m.w * m.h;
  cv.width = cols * (m.w + 1) - 1;
  cv.height = rows * (m.h + 1) - 1;
  const x = cv.getContext("2d")!, im = x.createImageData(cv.width, cv.height);
  for (let c = 0; c < count; c++) {
    let lo = Infinity, hi = -Infinity;
    for (let i = c * n; i < (c + 1) * n; i++) { lo = Math.min(lo, m.d[i]); hi = Math.max(hi, m.d[i]); }
    const ox = (c % cols) * (m.w + 1), oy = Math.floor(c / cols) * (m.h + 1);
    for (let j = 0; j < m.h; j++) for (let i = 0; i < m.w; i++) {
      const v = (m.d[c * n + j * m.w + i] - lo) / (hi - lo || 1), o = ((oy + j) * cv.width + ox + i) * 4;
      im.data[o] = 40 + 215 * Math.min(1, v * 1.5); im.data[o + 1] = 18 + 215 * v ** 1.5; im.data[o + 2] = 12 + 190 * v ** 3.2; im.data[o + 3] = 255;
    }
  }
  x.putImageData(im, 0, 0);
}

/** `gift`: the page was opened from a link somebody sent, and plays their drawing. */
export function Draw({ className = "", gift = false }: { className?: string; gift?: boolean }) {
  const router = useRouter();
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const wingsAt = useRef<HTMLDivElement>(null);
  const lines = useRef<HTMLCanvasElement>(null);
  const body = useRef<HTMLCanvasElement>(null);
  const sky = useRef<HTMLDivElement>(null);
  const trail = useRef<SVGPathElement>(null);
  const film = useRef<(HTMLCanvasElement | null)[]>([]);
  const act = useRef<Record<"undo" | "clear" | "shuffle" | "free" | "save" | "lap", () => void> & { lead(): Promise<void>; link(from: string): string; show(i: number): void; tint(i: number): void; read(on: boolean): void }>(null);

  const [phase, setPhase] = useState<Phase>("blank");
  const [tint, setTint] = useState(0);
  const [reading, setReading] = useState(false);
  const [ms, setMs] = useState<number | null>(null);
  const [net, setNet] = useState<{ params: number; bytes: number } | null>(null);
  const [name, setName] = useState("");
  const [kept, setKept] = useState(true);
  const [will, setWill] = useState<FlightKind | null>(null);
  const [did, setDid] = useState("");
  const [sending, setSending] = useState(false);
  const [from, setFrom] = useState("");
  const [sent, setSent] = useState("");
  // a link: still looking, whose it is ("" = no name given), or null if it held no butterfly
  const [sender, setSender] = useState<string | null | undefined>(gift ? undefined : null);
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    const box = stage.current!, page = lines.current!, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let painter: WingPainter;
    let worker: Worker;
    try {
      painter = new WingPainter();
      worker = new Worker(new URL("../../lib/wing-net/worker.ts", import.meta.url), { type: "module" });
    } catch (err) {
      console.error("[draw]", err);
      setBroken(true);
      return;
    }
    wingsAt.current!.append(painter.canvas);
    const present = gift ? unpack(location.hash.slice(1), pigments.length, GENES) : null;
    if (gift) setSender(present ? present.from : null);
    let dry = false; // the shaders are compiled
    const mixed = painter.ready().then(() => { if (!dead) { dry = true; wake(); } }, (err) => { if (!dead) { console.error("[draw]", err); setBroken(true); } });

    const quit = new AbortController(), on = { signal: quit.signal };
    let strokes: Stroke[] = [], now: Phase = "blank", dead = false;
    let pigment = pigments[0], shake = 0, glance: Float32Array = new Float32Array(64), genes = genesFrom(glance), goal = genes.slice();
    let have: Float32Array | null = null, want: Float32Array | null = null;
    let wet = 0, read = 0, readGoal = 0, raf = 0, last = 0, px = 600, night = false;
    let busy = false, again = false, asked = 0, voided = 0, showing = 0;
    let loose: Loose | null = null, path = "", given: number[] | null = null, playing = false;
    const enter = (p: Phase) => { now = p; setPhase(p); };

    /* ---- pencil ---- */
    const small = document.createElement("canvas");
    small.width = IN_W; small.height = IN_H;
    const sx = small.getContext("2d", { willReadFrequently: true })!;
    const drawLines = () => {
      const x = page.getContext("2d")!, k = page.width / 1200;
      x.clearRect(0, 0, page.width, page.height);
      x.lineCap = x.lineJoin = "round";
      for (const side of [1, -1]) {
        x.strokeStyle = night ? "#efe7da" : "#35302c";
        for (const s of strokes) for (let i = 1; i < s.length; i++) {
          const [ax, ay] = s[i - 1], [bx, by] = s[i], f = (v: number) => (side === 1 ? v : 1200 - v) * k;
          // a soft lead: the faster it moves, the thinner and paler it gets
          const fast = Math.min(1, Math.hypot(bx - ax, by - ay) / 60), grain = ((i * 7919) % 17) / 17;
          x.globalAlpha = (0.86 - 0.3 * fast - 0.18 * grain) * (side === 1 ? 1 : 0.34);
          x.lineWidth = (4.6 - 1.9 * fast + grain * 0.9) * k;
          x.beginPath(); x.moveTo(f(ax), ay * k); x.lineTo(f(bx), by * k); x.stroke();
        }
      }
      x.globalAlpha = 1;
    };

    /* ---- the network looks after every bit of line ---- */
    const look = () => {
      if (busy) { again = true; return; }
      busy = true; again = false;
      sx.clearRect(0, 0, IN_W, IN_H);
      sx.lineCap = sx.lineJoin = "round"; sx.lineWidth = 1.7; sx.strokeStyle = "#000";
      for (const s of strokes) {
        sx.beginPath();
        s.forEach(([x, y], i) => sx[i ? "lineTo" : "moveTo"]((x / 600) * IN_W, (y / 1200) * IN_H));
        sx.stroke();
      }
      const d = sx.getImageData(0, 0, IN_W, IN_H).data, ink = new Float32Array(IN_W * IN_H);
      for (let i = 0; i < ink.length; i++) ink[i] = d[i * 4 + 3] / 255;
      worker.postMessage({ id: ++asked, ink }, [ink.buffer]);
    };
    const heard = (t: Extract<Reply, { kind: "thought" }>) => {
      busy = false;
      if (t.id > voided) {
        want = t.fields;
        have ??= t.fields.slice();
        glance = t.glance; goal = given ?? genesFrom(glance, shake);
        setWill(flightOf(want).kind);
        setMs((m) => (m === null ? t.ms : m * 0.7 + t.ms * 0.3));
        const f = film.current;
        if (f[0]) { f[0].width = IN_W; f[0].height = IN_H; f[0].getContext("2d")!.drawImage(small, 0, 0); }
        if (f[1]) contact(f[1], t.maps.e1, 4, 8);
        if (f[2]) contact(f[2], t.maps.e2, 8, 32);
        if (f[3]) contact(f[3], t.maps.e3, 12, 48);
        if (f[4]) contact(f[4], t.maps.m2, 16, 64);
        wake();
      }
      if (again) look();
    };
    worker.onerror = () => setBroken(true);
    worker.onmessage = (e: MessageEvent<Reply>) => {
      if (dead) return;
      if (e.data.kind === "thought") heard(e.data);
      else if (e.data.kind === "ready") { setNet({ params: e.data.params, bytes: e.data.bytes }); if (gift) void unwrap(); }
      else { console.error("[draw]", e.data.message); setBroken(true); }
    };

    /* ---- paint, only while something is changing ---- */
    const frame = (t: number) => {
      raf = 0;
      if (dead || !dry || !have || !want || now === "flying" || now === "landed") return;
      const dt = Math.min(0.2, (t - last) / 1000), e = still ? 1 : 1 - Math.exp(-dt * 9);
      last = t;
      let moving = 0;
      for (let i = 0; i < have.length; i++) { const d = want[i] - have[i]; have[i] += d * e; moving = Math.max(moving, Math.abs(d)); }
      genes = genes.map((g, i) => { moving = Math.max(moving, Math.abs(goal[i] - g)); return g + (goal[i] - g) * e; });
      wet = still ? 2 : Math.min(2, wet + dt * (wet < 1.3 ? 0.95 : 3));
      read += (readGoal - read) * (still ? 1 : 1 - Math.exp(-dt * 7));
      painter.setFields(have);
      painter.paint({ pigment, genes }, px, px, undefined, wet, read);
      body.current!.style.opacity = String(Math.min(1, wet * 1.6));
      if (moving > 0.004 || wet < 2 || Math.abs(readGoal - read) > 0.004) raf = requestAnimationFrame(frame);
    };
    const wake = () => { if (!raf && !dead) { last = performance.now(); raf = requestAnimationFrame(frame); } };

    const fit = () => {
      const w = box.clientWidth, dpr = Math.min(devicePixelRatio || 1, 2);
      page.width = page.height = Math.round(w * dpr);
      px = Math.round(Math.min(w * dpr, 1100));
      drawLines(); wake();
    };
    const seen = new ResizeObserver(fit);
    seen.observe(box);
    const stopTheme = onTheme((d) => { night = d; drawLines(); });
    const bw = BODY_BOX.w * 1.4, bh = BODY_BOX.h * 1.4;
    const bodyArt = rasterize(bodySVG(bw, bh), bw, bh);
    void bodyArt.then((c) => { const b = body.current; if (!b || dead) return; b.width = bw; b.height = bh; b.getContext("2d")!.drawImage(c, 0, 0); });

    /* ---- hands ---- */
    let hand: Stroke | null = null, held = -1;
    const isLine = (s: Stroke) => s.length > 3 || (s.length > 1 && Math.hypot(s[0][0] - s[s.length - 1][0], s[0][1] - s[s.length - 1][1]) > 24);
    const at = (e: PointerEvent): [number, number] => {
      const r = box.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * 1200, y = ((e.clientY - r.top) / r.height) * 1200;
      return [Math.min(597, Math.max(8, x > 600 ? 1200 - x : x)), Math.min(1192, Math.max(8, y))]; // either side will do
    };
    box.addEventListener("pointerdown", (e) => {
      if (now === "landed" && !e.button) loose?.lap(); // touch it and it goes round again
      if (e.button || playing || now === "flying" || now === "landed" || held >= 0) return;
      held = e.pointerId; showing++;
      box.setPointerCapture(e.pointerId);
      strokes.push((hand = [at(e)]));
    }, on);
    box.addEventListener("pointermove", (e) => {
      if (!hand || e.pointerId !== held) return;
      for (const c of e.getCoalescedEvents?.() ?? [e]) {
        const p = at(c), q = hand[hand.length - 1];
        if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 5) hand.push(p);
      }
      if (isLine(hand) && now === "blank") enter("drawing");
      drawLines();
      if (now === "drawing") look();
    }, on);
    const lift = (e: PointerEvent) => {
      if (e.pointerId !== held) return;
      if (hand && !isLine(hand)) strokes.pop(); // a tap is not a line
      hand = null; held = -1;
      drawLines();
      if (strokes.length) look();
    };
    box.addEventListener("pointerup", lift, on);
    box.addEventListener("pointercancel", lift, on);

    /* the dotted line it leaves behind, on the page and not on the window */
    const leaveTrail = (at: [number, number] | null) => {
      const line = trail.current;
      if (!line) return;
      if (!at) path = "";
      else { const r = line.ownerSVGElement!.getBoundingClientRect(); path += `${path ? "L" : "M"}${(at[0] - r.left).toFixed(0)} ${(at[1] - scrollY - r.top).toFixed(0)}`; }
      line.setAttribute("d", path);
    };
    addEventListener("resize", () => leaveTrail(null), on);

    const clear = () => {
      showing++; voided = asked; again = false;
      loose?.stop(); loose = null; given = null; playing = false; leaveTrail(null);
      setWill(null); setSending(false); setSent("");
      strokes = []; have = want = null; wet = 0; shake = 0; readGoal = read = 0;
      setReading(false);
      painter.clear(); body.current!.style.opacity = "0";
      film.current.forEach((c) => c && (c.width = c.width));
      drawLines(); enter("blank");
    };
    const wings = () => {
      const w = 900, h = 1800;
      if (!dry || !have || !want) return null;
      have.set(want); genes = goal.slice();
      painter.setFields(have);
      return { fore: painter.cut({ pigment, genes }, "fore", w, h), hind: painter.cut({ pigment, genes }, "hind", w, h) };
    };
    /** Draws these lines at the speed of a hand. Resolves true once they are all there and nobody has interrupted. */
    const play = (all: Stroke[], pace: number) => new Promise<boolean>((end) => {
      const mine = ++showing;
      enter("drawing");
      if (still) { strokes = all.map((s) => s.slice()); drawLines(); look(); return end(true); }
      let s = 0, k = 0, t0 = performance.now();
      const step = (t: number) => {
        if (dead || mine !== showing) return end(false);
        for (let due = Math.max(1, Math.round((t - t0) / pace)); due > 0 && s < all.length; due--) {
          if (k === 0) strokes.push([]);
          strokes[strokes.length - 1].push(all[s][k++]);
          if (k >= all[s].length) { s++; k = 0; }
        }
        t0 = t;
        drawLines(); look();
        if (s < all.length) requestAnimationFrame(step); else end(true);
      };
      requestAnimationFrame(step);
    });
    const pause = (ms: number) => new Promise((done) => setTimeout(done, still ? 0 : ms));
    /** Opens a link: their lines, one by one, then the butterfly takes off on its own. */
    const unwrap = async () => {
      const g = present;
      if (!g) return;
      clear();
      given = g.genes; playing = true;
      pigment = pigments[g.pigment]; setTint(g.pigment);
      await pause(700); // long enough to read who it is from
      const all = g.strokes.map(drawn), points = all.reduce((n, s) => n + s.length, 0);
      if (dead || !(await play(all, Math.min(20, 6500 / points)))) return;
      await mixed; // the lines can go down before the paint is ready
      while (!dead && (busy || again || !want)) await new Promise((done) => setTimeout(done, 60));
      await pause(1500);
      if (!dead) await act.current?.free();
      playing = false;
    };
    if (gift) addEventListener("hashchange", () => location.reload(), on);
    act.current = {
      undo() { showing++; strokes.pop(); if (!strokes.length) return clear(); drawLines(); look(); },
      clear,
      shuffle() { shake++; goal = genesFrom(glance, shake); wake(); },
      tint(i) { pigment = pigments[i]; setTint(i); wake(); },
      read(v) { readGoal = v ? 1 : 0; setReading(v); wake(); },
      /** draws one of the examples, at the speed of a hand */
      show(i) {
        clear();
        void play(shapes[i].strokes, 11);
      },
      async free() {
        const cut = now === "drawing" && wings();
        if (!cut) return;
        const called = nameFrom(genes), r = box.getBoundingClientRect(), s = r.width / 1200;
        painter.paint({ pigment, genes }, px, px);
        const how = flightOf(have!);
        enter("flying");
        setName(called); setDid(flew(how));
        // somebody else's butterfly never replaces one they drew themselves
        setKept(gift && visitorButterfly() ? false : keepButterfly({ name: called, pigment: pigments.indexOf(pigment), genes, how }, have!, cut.fore, cut.hind));
        const put = () => { const b = box.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + scrollY + b.height * 0.3, s: (b.width / 1200) * 0.46, r: -7 }; };
        try {
          const { release } = await import("./release");
          const it = await release(sky.current!, { ...cut, body: await bodyArt }, { x: r.left + r.width / 2, y: r.top + scrollY + r.height / 2, s, r: 0 }, put, how, {
            lift() { painter.clear(); body.current!.style.opacity = "0"; },
            land() { if (!dead && now === "flying") enter("landed"); },
            trail: leaveTrail,
          });
          if (dead || (now as Phase) === "blank") it.stop(); else loose = it;
        } catch (err) {
          console.error("[draw]", err); // no 3D here: it stays on the page
          enter("landed");
        }
      },
      lap() { loose?.lap(); },
      /** off to the menu, which is where it sits on every other page */
      async lead() {
        const m = document.querySelector(".bmenu-btn")?.getBoundingClientRect();
        leaveTrail(null);
        if (m) await loose?.leave({ x: m.left + m.width / 2, y: m.top + m.height * 0.3 });
      },
      link: (name) => `${location.origin}/for-you#${pack({ strokes, pigment: pigments.indexOf(pigment), genes, from: name })}`,
      async save() {
        const cut = wings();
        if (!cut) return;
        const n = 1600, c = document.createElement("canvas"), x = c.getContext("2d")!;
        c.width = n; c.height = n + 150;
        x.fillStyle = night ? "#171310" : "#fdfdfc"; x.fillRect(0, 0, n, n + 150);
        x.drawImage(page, 0, 0, n, n);
        for (const side of [1, -1]) { x.save(); if (side < 0) { x.translate(n, 0); x.scale(-1, 1); } x.drawImage(cut.hind, 0, 0, n / 2, n); x.drawImage(cut.fore, 0, 0, n / 2, n); x.restore(); }
        x.drawImage(await bodyArt, (BODY_BOX.x / 1200) * n, (BODY_BOX.y / 1200) * n, (BODY_BOX.w / 1200) * n, (BODY_BOX.h / 1200) * n);
        x.fillStyle = night ? "#f2ebdf" : "#1b1917"; x.textAlign = "center";
        x.font = `italic 300 64px ${getComputedStyle(root.current!).getPropertyValue("--font-fraunces") || "Georgia"}, Georgia, serif`;
        x.fillText(nameFrom(genes), n / 2, n + 60);
        const a = document.createElement("a");
        a.download = "my-butterfly.png"; a.href = c.toDataURL("image/png"); a.click();
        if (now === "drawing") wake(); else painter.clear();
      },
    };
    addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && now === "drawing") { e.preventDefault(); act.current?.undo(); }
    }, on);

    return () => {
      dead = true;
      quit.abort(); cancelAnimationFrame(raf); seen.disconnect(); stopTheme(); worker.terminate(); loose?.stop();
      painter.canvas.remove(); painter.dispose();
    };
  }, [gift]);

  const lead = async (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    router.prefetch("/projects");
    await act.current?.lead();
    router.push("/projects");
  };
  const share = async (how: "share" | "copy") => {
    const url = act.current!.link(from), who = cleanName(from).trim();
    try {
      if (how === "share") await navigator.share({ title: "A butterfly for you", text: who ? `${who} drew you a butterfly` : "I drew you a butterfly", url });
      else { await navigator.clipboard.writeText(url); setSent("copied"); }
    } catch (err) {
      if ((err as Error).name !== "AbortError") setSent(url); // some in-app browsers allow neither: show it instead
    }
  };

  const done = phase === "landed", flying = phase === "flying";
  const theirs = gift && sender !== null, who = sender || "Someone";
  return (
    <main ref={root} className={`draw-root ${className}`} data-phase={phase} data-gift={theirs || undefined}>
      <div ref={sky} className="dw-sky" aria-hidden="true" />
      <section className="dw-desk" aria-label="Drawing">
        <header className="dw-words">
          <h1>{theirs ? (sender === undefined ? "Something is here for you." : `${who} drew you a butterfly.`) : <>Draw half a&nbsp;wing.</>}</h1>
          <p>{broken ? "This browser can’t run the painter, which needs WebGL 2. The rest of the site works fine."
            : theirs ? "These are their own pencil lines. A small neural network is turning them into a butterfly, right here in your browser."
            : gift && phase === "blank" ? "That link lost its butterfly on the way, so here is an empty page instead. Draw one and send it back."
            : reading ? "This is all the network says: which wing each point is on, how far out from the body, and how far back from the front edge. The paint follows these lines."
            : "A small neural network finishes the butterfly. Its shape decides how it flies. Then it’s yours to keep, or to send to someone."}</p>
        </header>

        <svg className="dw-trail" aria-hidden="true"><path ref={trail} /></svg>
        <div ref={stage} className="dw-stage" role="img" aria-label={phase === "blank" ? "A blank page. Draw a wing outwards from the middle, or choose one of the examples." : "Your drawing, painted as a butterfly by the network."}>
          <svg className="dw-guide" viewBox="0 0 1200 1200" aria-hidden="true">
            <path d="M600 300V1010" />
            <path className="ghost" d="M584 592C500 440 360 280 200 170C140 130 90 130 84 190C90 330 120 470 170 590C180 618 210 622 260 622" />
            <circle cx="584" cy="592" r="9" />
          </svg>
          <span className="dw-start" aria-hidden="true">start here</span>
          <div ref={wingsAt} className="dw-wings" />
          <canvas ref={body} className="dw-body" />
          <canvas ref={lines} className="dw-lines" />
        </div>

        <div className="dw-film" aria-hidden="true">
          <p>{ms === null ? "what it sees" : `one look: ${ms < 10 ? ms.toFixed(1) : Math.round(ms)} ms`}</p>
          <div>
            {[0, 1, 2, 3, 4].map((i) => (
              <canvas key={i} ref={(el) => { film.current[i] = el; }} />
            ))}
          </div>
        </div>

        <div className="dw-tools" inert={flying || done || theirs}>
          <fieldset className="dw-pans">
            <legend>Paint</legend>
            {pigments.map((p, i) => (
              <button key={p.name} type="button" aria-pressed={tint === i} aria-label={p.name} title={p.name} onClick={() => act.current?.tint(i)}
                style={{ "--a": p.warm, "--b": p.cool, "--c": p.base } as React.CSSProperties} />
            ))}
          </fieldset>
          {phase === "blank" ? (
            <p className="dw-shapes">
              <span>Or show it</span>
              {shapes.map((s, i) => <button key={s.label} type="button" disabled={broken} onClick={() => act.current?.show(i)}>{s.label}</button>)}
            </p>
          ) : (
            <p className="dw-shapes">
              <button type="button" onClick={() => act.current?.undo()}>undo</button>
              <button type="button" onClick={() => act.current?.clear()}>start over</button>
              <button type="button" onClick={() => act.current?.shuffle()}>another pattern</button>
              <button type="button" aria-pressed={reading} onClick={() => act.current?.read(!reading)}>{reading ? "back to paint" : "how it reads the wing"}</button>
            </p>
          )}
          {phase !== "blank" && (
            <div className="dw-next">
              <p className="dw-will" role="status">{will && promise[will]}</p>
              <button type="button" className="dw-go" onClick={() => act.current?.free()}>Watch it fly</button>
            </div>
          )}
        </div>

        {done && (
          <div className="dw-done">
            <div role="status">
              <h2>{name}</h2>
              <p>{did} {!gift && kept && "It lives here now. Next time you visit, it flies in first."}</p>
            </div>
            {theirs ? (
              <>
                <Link className="dw-go" href="/draw">Draw one back</Link>
                <p className="dw-links">
                  <Link href="/">Who made this?</Link>
                  <button type="button" onClick={() => act.current?.lap()}>Fly again</button>
                  <button type="button" onClick={() => act.current?.save()}>Save a picture</button>
                </p>
              </>
            ) : sending ? (
              <form className="dw-send" onSubmit={(e) => { e.preventDefault(); void share(typeof navigator.share === "function" && matchMedia("(pointer: coarse)").matches ? "share" : "copy"); }}>
                <label>From <input value={from} onChange={(e) => { setFrom(cleanName(e.target.value)); setSent(""); }} placeholder="your first name" autoComplete="given-name" enterKeyHint="done" autoFocus /></label>
                <button type="submit" className="dw-go">{sent === "copied" ? "Copied" : typeof navigator.share === "function" && matchMedia("(pointer: coarse)").matches ? "Send the link" : "Copy the link"}</button>
                {sent && sent !== "copied" && <input className="dw-link" readOnly value={sent} aria-label="The link, to copy yourself" onFocus={(e) => e.target.select()} />}
                <p role="status">{sent === "copied" ? "Now paste it to someone. They’ll watch you draw it, line by line." : "They’ll watch you draw it, line by line, then it takes off. The drawing is inside the link and is never uploaded."}</p>
                <button type="button" className="dw-back" onClick={() => setSending(false)}>{sent ? "done" : "not now"}</button>
              </form>
            ) : (
              <>
                <button type="button" className="dw-go" onClick={() => setSending(true)}>Send it to someone</button>
                <p className="dw-links">
                  <Link href="/projects" onClick={lead}>Follow it to my projects</Link>
                  <button type="button" onClick={() => act.current?.lap()}>Fly again</button>
                  <button type="button" onClick={() => act.current?.save()}>Save a picture</button>
                  <button type="button" onClick={() => act.current?.clear()}>Draw another</button>
                </p>
              </>
            )}
          </div>
        )}
      </section>

      <section className="dw-how">
        <h2>It has only ever seen wings.</h2>
        <div>
          <p>So it finds wings in everything. Draw it a cat and it will do its best.</p>
          <p>It learned from 14,000 wings drawn by a program, each with a shaky, half-finished sketch beside it. Its one job is to look at the sketch and say, for every point on the paper, whether that point is on a wing, which wing, and where on it.</p>
          <p>That reading is all it gives back: six small maps, 32 by 64. A shader paints the veins, bands and eyespots in those coordinates, which is why they fit whatever you draw.</p>
          <p>My research asks a bigger version of the same question: how much can a model work out from a single example? <Link href="/projects">See the real one</Link>.</p>
        </div>
        <dl>
          <div><dt>The whole network</dt><dd>{net ? `${net.params.toLocaleString("en")} numbers in ${Math.round(net.bytes / 1024)} KB` : "loading"}</dd></div>
          <div><dt>One look, on your device</dt><dd>{ms === null ? "draw something and I’ll time it" : `${ms < 10 ? ms.toFixed(1) : Math.round(ms)} milliseconds`}</dd></div>
          <div><dt>Libraries used to run it</dt><dd>none. The heavy loop is a small piece of WebAssembly, put together in your browser when the page opens</dd></div>
          <div><dt>Overlap with the right answer</dt><dd>92% for a wing you drew, about 60% for one it has to guess, on new drawings from the same program</dd></div>
        </dl>
      </section>
    </main>
  );
}
