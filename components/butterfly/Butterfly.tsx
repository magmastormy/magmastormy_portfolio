"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { animate, createTimeline, createTimer, stagger } from "animejs";
import { nav } from "@/app/content";
import { BODY_BOX, bodySVG, forewingSVG, hindwingSVG } from "./art";
import { paint } from "./rasterize";
import { WingBeat } from "./wingbeat";
import { dropIntoWater } from "../water/Ripples";
import { emitFlight, flight as perchState, placeFor } from "./flight";
import type { ButterflyScene } from "./scene";

type Pose = { x: number; y: number; s: number; r: number };

/** Wing span / height of the specimen, in specimen units. */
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

/**
 * Splash rest pose: big enough to flood the canvas, shifted left so the right
 * wings' outline stays inside the viewport and leaves a white gap running down
 * the right side (narrow at the top, wider below).
 */
function heroPose(vw: number, vh: number): Pose {
  const portrait = vh > vw;
  const s = portrait ? (vh * 0.95) / HEIGHT : Math.max((vw * 1.22) / SPAN, (vh * 1.18) / HEIGHT);
  return {
    x: Math.max(vw * 0.32, vw * 0.955 - 590 * s),
    y: vh * (portrait ? 0.5 : 0.56),
    s,
    r: 9,
  };
}

/** Wingspan (px) while it perches beside the text. */
const perchSpan = (vw: number, vh: number) =>
  vw < 768 ? clamp(vw * 0.17, 64, 96) : clamp(Math.min(vw, vh) * 0.17, 92, 168);

export function Butterfly() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const homeRef = useRef(isHome);
  homeRef.current = isHome;

  const hostRef = useRef<HTMLDivElement>(null);
  const hitRef = useRef<HTMLButtonElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  const hintRef = useRef<HTMLSpanElement>(null);
  const menuRef = useRef<HTMLElement>(null);
  const revealRef = useRef<(() => void) | null>(null);
  const landedRef = useRef(false);

  /* ---- the menu the butterfly carries ---- */
  const [open, setOpen] = useState(false);
  const openRef = useRef(false);
  openRef.current = open;
  const closeTimer = useRef(0);
  // easter egg: press and hold the butterfly and it follows your cursor for a while
  const follow = useRef({ active: false, until: 0 });
  const holdTimer = useRef(0);
  const swallowClick = useRef(false);
  const show = useCallback(() => {
    if (follow.current.active) return;
    window.clearTimeout(closeTimer.current);
    setOpen(true);
  }, []);
  const startHold = useCallback(() => {
    window.clearTimeout(holdTimer.current);
    holdTimer.current = window.setTimeout(() => {
      follow.current = { active: true, until: performance.now() + 15000 };
      swallowClick.current = true;
      setOpen(false);
      // the next press anywhere lets it go home
      const release = () => {
        follow.current.active = false;
        window.removeEventListener("pointerdown", release, true);
      };
      window.setTimeout(() => window.addEventListener("pointerdown", release, true), 0);
    }, 650);
  }, []);
  const cancelHold = useCallback(() => window.clearTimeout(holdTimer.current), []);
  const hideSoon = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpen(false), 320);
  }, []);

  // unfold / fold the menu items
  useEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    const items = menu.querySelectorAll("li");
    menu.style.pointerEvents = open ? "auto" : "none";
    animate(items, open
      ? { opacity: [0, 1], x: [14, 0], duration: 700, delay: stagger(55), ease: "outExpo" }
      : { opacity: 0, x: 8, duration: 220, ease: "inQuad" });
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // close on navigation; when arriving home after the intro, show the splash text
  useEffect(() => {
    setOpen(false);
    if (isHome && landedRef.current) revealRef.current?.();
  }, [pathname, isHome]);

  useEffect(() => {
    const host = hostRef.current;
    const hit = hitRef.current;
    const ring = ringRef.current;
    const hint = hintRef.current;
    const menu = menuRef.current;
    if (!host || !hit || !ring || !hint || !menu) return;

    let disposed = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      /* 1 — paint the specimen once, at the resolution it will be seen at */
      const dpr = window.devicePixelRatio || 1;
      const k = clamp(heroPose(window.innerWidth, window.innerHeight).s * Math.min(dpr, 1.5), 1, 2.4);
      const W = Math.round(600 * k);
      const H = Math.round(1200 * k);
      const BW = Math.round(BODY_BOX.w * k);
      const BH = Math.round(BODY_BOX.h * k);
      const [{ ButterflyScene }, fore, hind, body] = await Promise.all([
        import("./scene"),
        paint(forewingSVG(W, H), W, H),
        paint(hindwingSVG(W, H), W, H),
        paint(bodySVG(BW, BH), BW, BH),
      ]);
      if (disposed) return;

      let scene: ButterflyScene;
      try {
        scene = new ButterflyScene({ fore, hind, body });
      } catch (err) {
        console.error("[butterfly] WebGL unavailable", err);
        return;
      }
      const canvas = scene.renderer.domElement;
      canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0";
      host.prepend(canvas);

      /* 2 — fly */
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let vw = window.innerWidth;
      let vh = window.innerHeight;
      scene.resize(vw, vh, window.devicePixelRatio || 1);
      const onResize = () => {
        vw = window.innerWidth;
        vh = window.innerHeight;
        scene.resize(vw, vh, window.devicePixelRatio || 1);
      };

      // pointer: normalised (for parallax) and in px with speed (for startling)
      const pointer = { tx: 0, ty: 0, x: 0, y: 0, px: -1e4, py: -1e4, speed: 0, t: 0 };
      const onPointer = (e: PointerEvent) => {
        const now = performance.now();
        const dtp = Math.max(1, now - pointer.t) / 1000;
        const v = Math.hypot(e.clientX - pointer.px, e.clientY - pointer.py) / dtp;
        pointer.speed = pointer.t ? lerp(pointer.speed, Math.min(v, 6000), 0.5) : 0;
        pointer.t = now;
        pointer.px = e.clientX;
        pointer.py = e.clientY;
        pointer.tx = (e.clientX / vw) * 2 - 1;
        pointer.ty = (e.clientY / vh) * 2 - 1;
      };
      const onLeave = () => {
        pointer.px = pointer.py = -1e4;
        pointer.speed = 0;
      };
      window.addEventListener("resize", onResize);
      window.addEventListener("pointermove", onPointer, { passive: true });
      // presses count too (a press-and-hold may come before any movement)
      window.addEventListener("pointerdown", onPointer, { passive: true });
      document.addEventListener("pointerleave", onLeave);

      /* ---- the sections it perches beside ---- */
      const sections = () => Array.from(document.querySelectorAll<HTMLElement>("[data-section]"));
      const activeIndex = (list: HTMLElement[]) => {
        let idx = -1;
        list.forEach((el, i) => {
          if (el.getBoundingClientRect().top <= vh * 0.45) idx = i;
        });
        return idx;
      };
      // animated scalars, driven by anime.js. The intro only plays when the site
      // is entered on the home page; anywhere else it is already perched.
      const skipIntro = reduce || !homeRef.current;
      const st = { p: skipIntro ? 1 : 0, land: skipIntro ? 1 : 0, show: skipIntro ? 1 : 0 };

      const wings = new WingBeat();
      let heading: number | null = null;
      let read = skipIntro && !homeRef.current ? 1 : 0; // 0 = splash, 1 = reading (smoothed)
      let activity = 0; // extra "in flight" while it relocates
      let hover = 0;
      let bob = 0;
      let prevF = 0;
      let prevH = 0;
      let velF = 0;
      let velH = 0;
      // perch position follows its target on a soft spring, like a real landing
      const spring = { x: vw * 0.85, y: vh * 0.2, vx: 0, vy: 0, init: false };
      const startle = { until: 0, ox: 0, oy: 0 };
      // errands it runs on its own while nobody needs it
      const visit: { el: HTMLElement | null; greeted: boolean; until: number } = { el: null, greeted: false, until: 0 };
      const endVisit = () => {
        visit.el = null;
      };
      const restless = { until: 0, next: 0, ox: 0, oy: 0 };
      let lastBusy = performance.now();
      // arriving at a stop: the caption under it briefly names the place, then reads "Menu" again
      let announced = "";
      let caption = "Menu";
      let pendingCaption: string | null = null;
      let captionSwapAt = 0;
      let captionBackAt = Infinity;
      const setCaption = (text: string, now: number) => {
        pendingCaption = text;
        captionSwapAt = now;
      };
      let nextErrand = performance.now() + 9000;
      let last = performance.now();
      const t0 = last;

      /* ---- the page is water: wingbeats and landings drop into it ---- */
      const ripple = (cx: number, cy: number, r: number, strength: number) => {
        // hidden behind an open case study, it keeps its ripples to itself
        if (!reduce && !document.querySelector('[aria-modal="true"]')) dropIntoWater({ x: cx, y: cy, r, s: strength });
      };
      let prevVelSign = 0;
      let airborne = false;
      let idle = false;
      let menuH = 0; // measured occasionally (reading layout every frame would be costly)
      let menuMeasureAt = 0; // nothing much moving: draw at half rate

      const render = (fixedDt?: number) => {
        const now = performance.now();
        const dt = fixedDt ?? Math.min(0.05, (now - last) / 1000);
        last = now;
        const t = (now - t0) / 1000;

        /* ---- scroll: splash (0) <-> reading (1) ---- */
        // only the home page has a splash; every other page is read from the start
        const readTarget = homeRef.current ? clamp(window.scrollY / (vh * 0.55), 0, 1) : 1;
        const prevRead = read;
        read += (readTarget - read) * Math.min(1, dt * 2.6);
        const scrolling = clamp((Math.abs(read - prevRead) / Math.max(dt, 1e-3)) * 2.2, 0, 1);
        const m = read * read * (3 - 2 * read);

        /* ---- where it wants to perch: beside the section being read ---- */
        const span = perchSpan(vw, vh);
        const pad = Math.max(20, vw * 0.04);
        const list = sections();
        const idx = Math.max(0, activeIndex(list));
        let px = vw - pad - span * 0.5;
        // keep it clear of the top edge so its menu has room above and below
        const minY = Math.max(pad, vw < 768 ? 24 : 72) + span * 0.5;
        let py = minY;
        const anchor = list[idx]?.querySelector<HTMLElement>("[data-perch]");
        const ar = anchor?.getBoundingClientRect();
        if (ar && ar.width > 0) {
          px = ar.left + ar.width / 2;
          py = clamp(ar.top + ar.height / 2, minY, vh * 0.42);
        }

        // startled by a quick cursor nearby: dart away, then come back
        const dx = pointer.px - spring.x;
        const dy = pointer.py - spring.y;
        const near = Math.hypot(dx, dy);
        // (only a quick flick does it, and never while its menu is open)
        if (!reduce && !openRef.current && !follow.current.active && m > 0.6 && now > startle.until && near < span * 1.3 && pointer.speed > 1400) {
          const away = Math.atan2(-dy, -dx) + (Math.random() - 0.5) * 1.2;
          const dist = span * 1.4 + 60 + Math.random() * 120;
          startle.ox = Math.cos(away) * dist;
          startle.oy = Math.sin(away) * dist;
          startle.until = now + 1400 + Math.random() * 1000;
        }
        const startled = now < startle.until;

        /* ---- errands: visiting a specimen, or restless at the last stop ---- */
        const label = list[idx]?.dataset.label;
        // anything the visitor does takes priority over an errand
        // held and released: it follows the cursor (until a click, a while, or the cursor leaves)
        const fol = follow.current;
        if (fol.active && (now > fol.until || pointer.px < -1000)) fol.active = false;
        const following = fol.active && m > 0.6;
        const busy =
          following ||
          openRef.current || startled || near < span * 1.6 || scrolling > 0.05 || !!document.querySelector('[aria-modal="true"]');
        if (busy) {
          lastBusy = now;
          if (visit.el) endVisit();
        }
        // visit a specimen in the collection; it flutters once in greeting
        if (!visit.el && !reduce && m > 0.9 && st.land > 0.9 && now - lastBusy > 7000 && now > nextErrand && label !== "Contact") {
          const nearby = Array.from(document.querySelectorAll<HTMLElement>("[data-specimen]")).filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.top > 90 && r.bottom < vh - 30;
          });
          if (nearby.length) {
            visit.el = nearby[Math.floor(Math.random() * nearby.length)];
            visit.greeted = false;
            visit.until = now + 9000;
          }
          nextErrand = now + 12000 + Math.random() * 8000;
        }
        let visiting = false;
        let vx = 0;
        let vy = 0;
        if (visit.el) {
          const r = visit.el.getBoundingClientRect();
          vx = r.left + r.width / 2;
          vy = r.top + r.height * 0.08;
          visiting = true;
          if (!visit.greeted && Math.hypot(spring.x - vx, spring.y - vy) < 26) {
            visit.greeted = true;
            const el = visit.el;
            el.classList.add("is-greeted");
            window.setTimeout(() => el.classList.remove("is-greeted"), 1500);
            visit.until = now + 1800;
          }
          if (now > visit.until || r.bottom < 0 || r.top > vh) endVisit();
        }
        // at the last stop it never quite settles: next stop?
        if (!reduce && label === "Contact" && m > 0.9 && !busy && now > restless.until && now > restless.next) {
          restless.ox = (Math.random() - 0.5) * span * 0.9;
          restless.oy = -span * (0.35 + Math.random() * 0.45);
          restless.until = now + 1300;
          restless.next = now + 5500 + Math.random() * 4500;
        }
        const wandering = now < restless.until;

        let gx = px + (startled ? startle.ox : wandering ? restless.ox : 0);
        let gy = py + (startled ? startle.oy : wandering ? restless.oy : 0);
        if (following) {
          gx = pointer.px + span * 0.55;
          gy = pointer.py - span * 0.45;
        } else if (visiting && !startled) {
          gx = vx;
          gy = vy;
        }
        const tx = clamp(gx, span * 0.6, vw - span * 0.6);
        const ty = clamp(gy, span * 0.6, vh - span * 0.6);

        if (!spring.init) {
          spring.x = tx;
          spring.y = ty;
          spring.init = true;
        }
        const K = 16;
        const C = 2 * Math.sqrt(K) * 0.82;
        spring.vx += ((tx - spring.x) * K - spring.vx * C) * dt;
        spring.vy += ((ty - spring.y) * K - spring.vy * C) * dt;
        spring.x += spring.vx * dt;
        spring.y += spring.vy * dt;
        const flying = clamp(Math.hypot(spring.vx, spring.vy) / 240, 0, 1) * m;

        // slow approach = curiosity: it perks up and offers to lead on
        const greet = !reduce && m > 0.6 && !startled && near < span * 0.8 ? 1 : 0;
        hover += (greet - hover) * Math.min(1, dt * 6);

        const want = Math.max(scrolling, flying, startled ? 0.8 : 0, visiting || wandering || following ? 0.6 : 0);
        activity += (want - activity) * Math.min(1, dt * (want > activity ? 6 : 1.6));
        // settled at a new stop: name the place for a moment
        const stopKey = `${window.location.pathname}:${idx}`;
        if (m > 0.9 && st.land > 0.9 && activity < 0.15 && !visiting && stopKey !== announced) {
          announced = stopKey;
          const place = placeFor(idx, list.length);
          if (place) {
            setCaption(place, now);
            captionBackAt = now + 3400;
          }
        }
        if (now > captionBackAt) {
          captionBackAt = Infinity;
          setCaption("Menu", now);
        }
        // touched down beside a section: ripple
        if (m > 0.6) {
          const speed = Math.hypot(spring.vx, spring.vy);
          if (activity > 0.45) airborne = true;
          else if (airborne && activity < 0.12 && speed < 30) {
            airborne = false;
            // perched beside the text: a small, quick touchdown, easy on the eyes
            ripple(spring.x, spring.y, span * 0.1, 0.16);
          }
        } else airborne = false;

        /* ---- how "airborne" it is ---- */
        const introF = 1 - st.land;
        const f = Math.max(introF * introF * (3 - 2 * introF), activity * 0.9, hover * 0.16);
        idle = f < 0.04 && !openRef.current && Math.abs(read - readTarget) < 0.002;

        /* ---- wingbeat ---- */
        const { fore: aF, hind: aH } = reduce ? { fore: 4, hind: 4 } : wings.step(dt, f, m);
        const inv = 1 / Math.max(dt, 1e-3);
        velF += ((aF - prevF) * inv - velF) * Math.min(1, dt * 30);
        velH += ((aH - prevH) * inv - velH) * Math.min(1, dt * 30);
        prevF = aF;
        prevH = aH;
        bob += (clamp(-velF, -900, 900) - bob) * Math.min(1, dt * 10);

        /* ---- intro flight: one gentle arc from bottom-left into the splash pose ---- */
        const hero = heroPose(vw, vh);
        const s0 = (vw * 0.045) / SPAN;
        const p = st.p;
        const pp = 0.5 - 0.5 * Math.cos(Math.PI * p);
        const p0 = { x: vw * 0.07, y: vh * 0.9 };
        const p3 = { x: hero.x, y: hero.y };
        const p1 = { x: lerp(p0.x, p3.x, 0.38), y: lerp(p0.y, p3.y, 0.2) };
        const p2 = { x: lerp(p0.x, p3.x, 0.78), y: lerp(p0.y, p3.y, 0.7) };
        const u = 1 - pp;
        const ix = u * u * u * p0.x + 3 * u * u * pp * p1.x + 3 * u * pp * pp * p2.x + pp * pp * pp * p3.x;
        const iy = u * u * u * p0.y + 3 * u * u * pp * p1.y + 3 * u * pp * pp * p2.y + pp * pp * pp * p3.y;
        const tgx = 3 * u * u * (p1.x - p0.x) + 6 * u * pp * (p2.x - p1.x) + 3 * pp * pp * (p3.x - p2.x);
        const tgy = 3 * u * u * (p1.y - p0.y) + 6 * u * pp * (p2.y - p1.y) + 3 * pp * pp * (p3.y - p2.y);
        const g = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        const is = s0 * Math.pow(hero.s / s0, g);
        const introHeading = lerp((Math.atan2(tgy, tgx) * 180) / Math.PI + 90, hero.r, smoothstep(0.35, 1, p));

        /* ---- blend splash <-> perched ---- */
        const s = Math.exp(lerp(Math.log(is), Math.log(span / SPAN), m));
        const size = SPAN * s;
        let x = lerp(ix, spring.x, m);
        let y = lerp(iy, spring.y, m);

        const drift = f * (1 - pp * (1 - m)) * Math.min(vw, vh) * 0.012;
        x += drift * Math.sin(t * PI2 * 0.23);
        y += drift * 0.6 * Math.sin(t * PI2 * 0.31 + 1) - f * size * 0.00004 * bob;

        // perched it faces up-left toward the text; in flight it faces where it's going
        const travel = (Math.atan2(spring.vy, spring.vx) * 180) / Math.PI + 90;
        const perchHeading = lerp(-16, travel, smoothstep(0.15, 0.6, flying));
        const target = introHeading + angleDiff(perchHeading, introHeading) * m;
        if (heading === null) heading = target;
        heading += angleDiff(target, heading) * Math.min(1, dt * 3);
        const rot = heading + f * 3 * Math.sin(t * PI2 * 0.23 + 0.8);

        /* ---- 3D attitude + parallax at rest ---- */
        const kp = Math.min(1, dt * 2.5);
        pointer.x += (pointer.tx - pointer.x) * kp;
        pointer.y += (pointer.ty - pointer.y) * kp;
        const calm = reduce ? 0 : st.land * (1 - m);
        const roll = f * 5 * Math.sin(t * PI2 * 0.23 + 0.3) + calm * pointer.x * 5;
        const pitch = f * (6 + bob * 0.004) + calm * -pointer.y * 4;

        canvas.style.opacity = String(st.show);
        perchState.x = x;
        perchState.y = y;
        perchState.perched = m;
        // every downstroke pushes air at the water below: a trail of rings while it flies
        // (perched, its slow open-and-close is gentler, so it needs a lower threshold)
        const th = f > 0.3 ? 40 : 12;
        const sign = velF < -th ? -1 : velF > th ? 1 : 0;
        if (sign === -1 && prevVelSign !== -1) {
          if (f > 0.3) {
            // full trail on the splash; once it is the menu, only faint little taps
            const small = 1 - 0.85 * m;
            ripple(x, y, clamp(size * 0.12 * (1 - 0.6 * m), 4, 40), (0.1 + 0.28 * f) * small);
          } else if (m > 0.6 && st.land > 0.9) {
            // perched as the menu, closing its wings on its own: one tiny, short ring
            ripple(x, y, span * 0.08, 0.12);
          }
        }
        if (sign) prevVelSign = sign;

        scene.render({
          x,
          y,
          s,
          rot,
          pitch,
          roll,
          fore: aF,
          hind: aH,
          foreVel: velF,
          hindVel: velH,
          alt: lerp(size * lerp(0.03, 0.07, m), Math.min(size * 0.4, Math.min(vw, vh) * 0.06), f),
          shadow: lerp(lerp(0.2, 0.26, m), 0.13, f),
        });

        /* ---- the butterfly is the navbar: ring + "menu" hint, hover target, menu ---- */
        const live = m > 0.6 && st.land > 0.9;
        const isOpen = openRef.current;
        hit.style.display = live ? "block" : "none";
        if (!live && isOpen) setOpen(false);
        const box = span * 1.2;
        hit.style.width = hit.style.height = `${box}px`;
        hit.style.transform = `translate3d(${x - box / 2}px, ${y - box / 2}px, 0)`;

        // a hairline ring breathes around it so it reads as something you can touch
        const ringD = span * 1.28;
        ring.style.width = ring.style.height = `${ringD}px`;
        ring.style.transform = `translate3d(${x - ringD / 2}px, ${y - ringD / 2}px, 0)`;
        ring.style.opacity = String(live ? (isOpen ? 0 : clamp(1 - activity * 1.5, 0, 1)) : 0);
        hint.style.transform = `translate3d(${x}px, ${y + ringD / 2 + 10}px, 0) translateX(-50%)`;
        // caption cross-fade: dip out, swap the words, rise back in
        let dip = clamp((now - captionSwapAt) / 260, 0, 1);
        if (pendingCaption !== null) {
          dip = 1 - dip;
          if (now - captionSwapAt >= 260) {
            caption = pendingCaption;
            pendingCaption = null;
            hint.textContent = caption;
            captionSwapAt = now;
            dip = 0;
          }
        }
        const isPlace = caption !== "Menu";
        hint.style.opacity = String(
          live ? (isOpen ? 0 : isPlace ? 0.85 : 0.55 + hover * 0.45) * clamp(1 - activity * 1.5, 0, 1) * dip : 0,
        );

        // the menu unfolds beside it, on whichever side has room, and never off-screen
        if (now > menuMeasureAt) {
          menuH = menu.offsetHeight || menuH;
          menuMeasureAt = now + 500;
        }
        const leftSide = x > vw * 0.5;
        const edge = 40;
        const top = clamp(y - menuH / 2, edge, Math.max(edge, vh - menuH - edge));
        menu.style.transform = leftSide
          ? `translate3d(${x - span * 0.72}px, ${top}px, 0) translateX(-100%)`
          : `translate3d(${x + span * 0.72}px, ${top}px, 0)`;
        menu.dataset.side = leftSide ? "left" : "right";
        emitFlight();
      };

      const reveal = () =>
        animate("[data-reveal]", {
          opacity: [0, 1],
          y: [14, 0],
          duration: 1200,
          delay: stagger(120),
          ease: "outExpo",
        });

      let odd = false;
      const ticker = createTimer({
        onUpdate: () => {
          // while it only breathes, every other frame is plenty (and halves GPU work)
          odd = !odd;
          if (idle && odd) return;
          render();
        },
      });
      let flight: ReturnType<typeof createTimeline> | undefined;
      revealRef.current = reveal;
      const landed = () => {
        landedRef.current = true;
        if (!skipIntro && homeRef.current && window.scrollY < vh * 0.2) {
          const hp = heroPose(vw, vh);
          // a heavy touchdown: the rings spread out past its wings into the white gap
          ripple(hp.x, hp.y, Math.min(110, SPAN * hp.s * 0.1), 1.4);
        }
        if (homeRef.current) reveal();
      };
      if (skipIntro) landed();
      else
        flight = createTimeline()
          .add(st, { show: 1, duration: 600, ease: "linear" }, 0)
          .add(st, { p: 1, duration: 8200, ease: "linear" }, 0)
          .add(st, { land: 1, duration: 3200, ease: "linear" }, 5600)
          .call(landed, 7600);

      if (process.env.NODE_ENV !== "production") {
        // dev-only: jump the intro to a moment and settle (for inspecting stills)
        (window as unknown as { __butterfly?: unknown }).__butterfly = {
          state: () => ({ follow: { ...follow.current }, pointer: { x: pointer.px, y: pointer.py } }),
          seek(ms: number) {
            flight?.pause().seek(ms);
            for (let i = 0; i < 120; i++) render(1 / 60);
          },
        };
      }

      cleanup = () => {
        window.removeEventListener("resize", onResize);
        window.removeEventListener("pointermove", onPointer);
        window.removeEventListener("pointerdown", onPointer);
        document.removeEventListener("pointerleave", onLeave);
        ticker.cancel();
        flight?.cancel();
        scene.dispose();
        canvas.remove();
      };
      if (disposed) cleanup();
    })().catch((err) => console.error("[butterfly] failed to start", err));

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, []);

  return (
    <div ref={hostRef} className="pointer-events-none fixed inset-0 z-20">
      {/* a breathing hairline ring + "menu": the butterfly is something you can touch */}
      <span ref={ringRef} aria-hidden="true" className="absolute left-0 top-0 opacity-0">
        <span className="block h-full w-full animate-[breathe_3.6s_ease-in-out_infinite] rounded-full border border-neutral-900/20" />
      </span>
      <span
        ref={hintRef}
        aria-hidden="true"
        className="absolute left-0 top-0 whitespace-nowrap text-[9px] font-medium uppercase tracking-[0.34em] text-neutral-500 opacity-0"
      >
        Menu
      </span>

      <button
        ref={hitRef}
        type="button"
        onPointerEnter={(e) => e.pointerType === "mouse" && show()}
        onPointerLeave={(e) => e.pointerType === "mouse" && hideSoon()}
        onPointerDown={startHold}
        onPointerUp={cancelHold}
        onPointerCancel={cancelHold}
        onClick={() => {
          if (swallowClick.current) {
            swallowClick.current = false;
            return;
          }
          if (open) setOpen(false);
          else show();
        }}
        onFocus={show}
        className="pointer-events-auto absolute left-0 top-0 hidden cursor-pointer rounded-full focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-neutral-400"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="butterfly-menu"
      />

      <nav
        ref={menuRef}
        id="butterfly-menu"
        aria-label="Main"
        onPointerEnter={show}
        onPointerLeave={hideSoon}
        className="group/menu absolute left-0 top-0"
        style={{ pointerEvents: "none" }}
      >
        <ul className="flex flex-col gap-3 py-4 group-data-[side=left]/menu:items-end group-data-[side=right]/menu:items-start">
          {nav.map((item) => {
            const active = item.href === pathname;
            return (
              <li key={item.href} className="opacity-0">
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  onBlur={hideSoon}
                  onFocus={show}
                  aria-current={active ? "page" : undefined}
                  className="group/link flex items-center gap-3 whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.3em] text-neutral-500 [text-shadow:0_0_12px_#fff,0_0_6px_#fff,0_0_2px_#fff] transition-colors hover:text-neutral-950 aria-[current=page]:text-neutral-950"
                >
                  <span
                    aria-hidden="true"
                    className="h-px w-0 bg-neutral-900 transition-all duration-500 group-hover/link:w-6 group-aria-[current=page]/link:w-6"
                  />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
