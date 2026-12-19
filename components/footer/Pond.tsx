"use client";

import { useEffect, useRef } from "react";
import { animate } from "animejs";
import { onTheme } from "@/lib/theme";

/**
 * Still water. A height-field wave simulation runs on the GPU (two-channel
 * ping-pong: current + previous height). Dragging the pointer acts like a
 * stick pulled through the surface: every frame the segment between the last
 * and current pointer positions presses the water down, and the wave equation
 * turns that into a V-shaped wake.
 *
 * Where the surface is calm it renders as plain white paper. Where it is
 * disturbed it becomes transparent and refracts what lies underneath (see
 * `paintUnderneath`), then heals back to white as the ripples die out.
 */

const SIM_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

/**
 * Words float on the water like lily pads: each text block is a rounded box
 * (CSS px, y up from the bottom of the pond). Shared by both shaders.
 */
const PADS = /* glsl */ `
#define MAX_PADS 24
uniform vec4 uPads[MAX_PADS]; // x0, y0, x1, y1
uniform float uPadN;
uniform vec2 uSize;           // pond size in CSS px

float padDist(vec2 p) {
  float d = 1e5;
  for (int i = 0; i < MAX_PADS; i++) {
    if (float(i) >= uPadN) break;
    vec4 r = uPads[i];
    vec2 c = (r.xy + r.zw) * 0.5;
    vec2 b = (r.zw - r.xy) * 0.5;
    vec2 q = abs(p - c) - b;
    d = min(d, length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 6.0);
  }
  return d;
}
`;

const SIM_FRAG = /* glsl */ `
precision highp float;
${PADS}
uniform sampler2D uState;
uniform vec2 uRes;      // simulation size in texels
uniform vec2 uA;        // stick segment start (uv)
uniform vec2 uB;        // stick segment end (uv)
uniform float uRadius;  // stick radius (texels)
uniform float uPush;    // how hard the stick presses this step
uniform float uDamp;
uniform float uHeal;    // how much of an open window survives this step
uniform float uOpen;    // touch: how far a finger opens a window in the water (0 = not touching)
uniform float uOpenR;   // touch: the window's radius (texels)
varying vec2 vUv;

float segDist(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}

void main() {
  vec2 t = 1.0 / uRes;
  vec4 s = texture2D(uState, vUv);
  float n = texture2D(uState, vUv + vec2(0.0, t.y)).r;
  float so = texture2D(uState, vUv - vec2(0.0, t.y)).r;
  float e = texture2D(uState, vUv + vec2(t.x, 0.0)).r;
  float w = texture2D(uState, vUv - vec2(t.x, 0.0)).r;
  float h = ((n + so + e + w) * 0.5 - s.g) * uDamp;

  // absorbing edges ("sponge"): waves die out before they can reflect.
  // The top band is wide — that is where the water fades into the page.
  float top = smoothstep(0.0, 0.3, 1.0 - vUv.y);
  float sides = smoothstep(0.0, 0.04, min(vUv.x, 1.0 - vUv.x)) * smoothstep(0.0, 0.03, vUv.y);
  float sponge = mix(0.88, 1.0, top * sides);
  h *= sponge;

  // the water is held still under each word, so waves bounce off them
  h *= smoothstep(-2.0, 4.0, padDist(vUv * uSize));

  float d = segDist(vUv * uRes, uA * uRes, uB * uRes);
  h -= uPush * (1.0 - smoothstep(0.0, uRadius, d));

  // the window holds for a moment, then heals
  float open = max(s.b * uHeal, uOpen * (1.0 - smoothstep(uOpenR * 0.45, uOpenR, d)));
  gl_FragColor = vec4(h, s.r, open, 1.0);
}
`;

const VIEW_FRAG = /* glsl */ `
precision highp float;
${PADS}
uniform sampler2D uState;
uniform sampler2D uUnder;
uniform vec2 uRes;
uniform float uReady;
uniform float uNight;
uniform float uTouch; // 1 on touch screens: taps open a window, rings only shimmer
uniform float uShore; // uv height of the footer's top edge (the water above it is "shallow")
varying vec2 vUv;

void main() {
  vec2 t = 1.0 / uRes;
  float h = texture2D(uState, vUv).r;
  vec2 grad = vec2(
    texture2D(uState, vUv + vec2(t.x, 0.0)).r - texture2D(uState, vUv - vec2(t.x, 0.0)).r,
    texture2D(uState, vUv + vec2(0.0, t.y)).r - texture2D(uState, vUv - vec2(0.0, t.y)).r
  );
  vec3 nrm = normalize(vec3(-grad * 5.0, 1.0));

  // how far the surface has opened up
  float energy = abs(h) * 1.4 + length(grad) * 2.6;
  // above the footer the water turns shallow: first the reveal fades out,
  // then even the shimmer, so there is never an edge to see
  float above = (1.0 - uShore);
  float revealFade = 1.0 - smoothstep(uShore - 0.04, uShore + above * 0.55, vUv.y);
  float shimmerFade = 1.0 - smoothstep(uShore + above * 0.2, 1.0, vUv.y);
  // a calm halo around every word keeps the text readable on white
  float calm = smoothstep(2.0, 22.0, padDist(vUv * uSize));
  // by day the water opens crisply; by night it opens more gently and is never
  // fully see-through, so the reveal melts into the ink instead of cutting a hole
  float openDay = smoothstep(0.06, 0.38, energy);
  float openNight = smoothstep(0.08, 0.7, energy);
  openNight = openNight * openNight * (3.0 - 2.0 * openNight) * 0.6;
  float byWave = mix(openDay, openNight, uNight) * (1.0 - 0.8 * uTouch);
  // a tapped window; its rim wobbles with the ripples passing through it
  float window = smoothstep(0.14, 0.6, texture2D(uState, vUv + grad * 0.12).b) * mix(1.0, 0.75, uNight);
  float reveal = max(byWave, window) * uReady * revealFade * calm;

  // refraction: what's underneath bends with the slope of the water
  vec3 under = texture2D(uUnder, vUv + grad * 0.035).rgb;
  // by night what lies beneath sinks into the dark: quieter colour, pulled toward the page's ink
  float lum = dot(under, vec3(0.299, 0.587, 0.114));
  vec3 ink = vec3(0.075, 0.067, 0.059);
  vec3 nightUnder = mix(ink, mix(vec3(lum), under, 0.55), 0.55);
  under = mix(under, nightUnder, uNight);

  // the paper surface itself catches a whisper of light on the ripples
  vec3 L = normalize(vec3(-0.45, 0.55, 0.75));
  float lightness = 0.55 + 0.45 * dot(nrm, L) / L.z; // 1.0 on still water
  float shimmer = shimmerFade * smoothstep(0.0, 16.0, padDist(vUv * uSize));
  // calm water is fully transparent, so the page (and its texture) shows through;
  // ripples show as faint shading by day and faint light by night
  float dayA = clamp(1.0 - lightness, 0.0, 0.1) * shimmer;
  float nightA = clamp(abs(1.0 - lightness) * 0.6, 0.0, 0.055) * shimmer; // soft rims by night
  float surfA = mix(dayA, nightA, uNight);
  vec3 surf = mix(vec3(0.0), vec3(0.93, 0.9, 0.85), uNight) * surfA;

  // glints on the open water
  vec3 R = reflect(-L, nrm);
  float glint = pow(max(R.z, 0.0), 80.0) * mix(0.35, 0.12, uNight) * reveal;

  // premultiplied: what lies underneath where it's open, the surface elsewhere
  vec3 rgb = under * reveal + surf * (1.0 - reveal) + glint;
  float a = clamp(reveal + surfA * (1.0 - reveal) + glint, 0.0, 1.0);
  gl_FragColor = vec4(rgb, a);
}
`;

/** Paint the hidden layer: deep water, the butterfly asleep beneath it, and the name. */
async function paintUnderneath(w: number, fullH: number, top: number): Promise<HTMLCanvasElement> {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = fullH;
  const ctx = c.getContext("2d")!;
  // everything is composed inside the footer part of the water (below `top`)
  ctx.translate(0, top);
  const h = fullH - top;

  // deep, still water (also filling the shallows above the footer)
  const g = ctx.createLinearGradient(0, -top, 0, h);
  g.addColorStop(0, "#1b2928");
  g.addColorStop(top / fullH, "#14201f");
  g.addColorStop(1, "#0a1112");
  ctx.fillStyle = g;
  ctx.fillRect(0, -top, w, fullH);

  const portrait = h > w * 1.3; // phones: everything fits the screen's width

  // the butterfly, large and slightly turned, sunk under the surface
  try {
    const { paintSpecimen } = await import("../specimens/species");
    const size = portrait ? w * 1.35 : Math.max(w * 1.05, h * 1.6);
    const px = portrait ? Math.min(1000, Math.round(size)) : Math.min(1400, Math.round(Math.max(w, h) * 0.9));
    const url = await paintSpecimen({ seed: 2 }, px);
    const img = new Image();
    img.src = url;
    await img.decode();
    ctx.save();
    ctx.translate(w * (portrait ? 0.58 : 0.62), h * (portrait ? 0.55 : 0.64));
    ctx.rotate((-12 * Math.PI) / 180);
    ctx.globalAlpha = 0.92;
    ctx.drawImage(img, -size / 2, -size / 2, size, size);
    ctx.restore();
    URL.revokeObjectURL(url);
  } catch {
    // the water and the name still work without it
  }

  // depth: the water darkens toward the edges
  const v = ctx.createRadialGradient(w * 0.55, h * 0.5, h * 0.2, w * 0.55, h * 0.5, Math.max(w, h) * 0.75);
  v.addColorStop(0, "rgba(6,12,13,0.15)");
  v.addColorStop(1, "rgba(6,12,13,0.7)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);

  // the name, written on the bottom of the pond
  const family = getComputedStyle(document.body).getPropertyValue("--font-fraunces").trim() || "Georgia, serif";
  const size = Math.round(portrait ? w * 0.2 : Math.min(w * 0.14, h * 0.26));
  if (portrait) {
    // runs down the right-hand side, where no text floats
    ctx.translate(w * 0.78, h * 0.55);
    ctx.rotate(Math.PI / 2);
    ctx.translate(-w / 2, -h * 0.5);
  }
  const font = `italic 300 ${size}px ${family}`;
  try {
    await document.fonts.load(font);
  } catch {}
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  const ny = portrait ? h * 0.5 : h * 0.7;
  ctx.fillText("magmastormy", w / 2, ny);
  ctx.font = `500 ${Math.round(size * 0.085)}px ${getComputedStyle(document.body).fontFamily}`;
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${Math.round(size * 0.03)}px`;
  ctx.fillText("TAKUDZWA STANLEY MAGUMA", w / 2, ny + size * 0.62);
  return c;
}

export function Pond({ className }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      const THREE = await import("three");
      if (disposed) return;

      let renderer: import("three").WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, premultipliedAlpha: true });
      } catch {
        return; // no WebGL: the footer simply stays white
      }
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // shaders write display values directly
      const canvas = renderer.domElement;
      canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y";
      host.appendChild(canvas);

      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const quad = new THREE.PlaneGeometry(2, 2);
      const simScene = new THREE.Scene();
      const viewScene = new THREE.Scene();

      const rtOpts = {
        type: THREE.HalfFloatType,
        format: THREE.RGBAFormat,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        depthBuffer: false,
        stencilBuffer: false,
      } as const;
      let rtA = new THREE.WebGLRenderTarget(4, 4, rtOpts);
      let rtB = new THREE.WebGLRenderTarget(4, 4, rtOpts);

      const blank = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
      blank.needsUpdate = true;

      // lily pads, shared by both passes
      const MAX_PADS = 24;
      const pads = {
        uPads: { value: Array.from({ length: MAX_PADS }, () => new THREE.Vector4()) },
        uPadN: { value: 0 },
        uSize: { value: new THREE.Vector2(1, 1) },
      };

      const sim = new THREE.ShaderMaterial({
        vertexShader: SIM_VERT,
        fragmentShader: SIM_FRAG,
        uniforms: {
          ...pads,
          uState: { value: rtA.texture },
          uRes: { value: new THREE.Vector2(4, 4) },
          uA: { value: new THREE.Vector2(-1, -1) },
          uB: { value: new THREE.Vector2(-1, -1) },
          uRadius: { value: 3 },
          uPush: { value: 0 },
          uDamp: { value: 0.991 },
          uHeal: { value: 1 },
          uOpen: { value: 0 },
          uOpenR: { value: 30 },
        },
        depthTest: false,
        depthWrite: false,
      });
      const view = new THREE.ShaderMaterial({
        vertexShader: SIM_VERT,
        fragmentShader: VIEW_FRAG,
        uniforms: {
          ...pads,
          uState: { value: rtA.texture },
          uUnder: { value: blank },
          uRes: { value: new THREE.Vector2(4, 4) },
          uReady: { value: 0 },
          uNight: { value: 0 },
          uTouch: { value: window.matchMedia("(pointer: coarse)").matches ? 1 : 0 },
          uShore: { value: 1 },
        },
        depthTest: false,
        depthWrite: false,
      });
      simScene.add(new THREE.Mesh(quad, sim));
      viewScene.add(new THREE.Mesh(quad, view));

      /* ---- sizing ---- */
      let wokeAt = performance.now(); // last time the water was disturbed
      const zone = host.parentElement ?? host; // the footer: where the stick can touch
      const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
      let shore = 1;
      let W = 1;
      let H = 1;
      let under: import("three").Texture | null = null;
      let painting = 0;
      const SIM_SCALE = 0.42; // one simulation texel per 2 CSS px: fine, thin ripples
      // big screens: 1x is plenty for water. Phones: small canvas, dense screen, so draw it sharp
      const pixelRatio = () => (W < 768 ? Math.min(window.devicePixelRatio || 1, 2) : 1);

      const repaintUnder = async () => {
        const id = ++painting;
        const k = Math.min(pixelRatio(), 2048 / W, 2048 / H); // one scale for both axes: no stretching
        const cw = Math.round(W * k);
        const ch = Math.round(H * k);
        const c = await paintUnderneath(cw, ch, Math.round(ch * (1 - shore)));
        if (disposed || id !== painting) return;
        under?.dispose();
        under = new THREE.CanvasTexture(c);
        under.colorSpace = THREE.NoColorSpace;
        under.minFilter = THREE.LinearFilter;
        under.generateMipmaps = false;
        view.uniforms.uUnder.value = under;
        animate(view.uniforms.uReady, { value: 1, duration: 600, ease: "outQuad" });
      };

      /** Measure every [data-pad] text block, in pond px with y up from the bottom. */
      const measurePads = () => {
        const hr = host.getBoundingClientRect();
        pads.uSize.value.set(hr.width, hr.height);
        const els = Array.from(zone.querySelectorAll<HTMLElement>("[data-pad]")).slice(0, MAX_PADS);
        els.forEach((el, i) => {
          const r = el.getBoundingClientRect();
          pads.uPads.value[i].set(r.left - hr.left, hr.bottom - r.bottom, r.right - hr.left, hr.bottom - r.top);
        });
        pads.uPadN.value = els.length;
      };

      const resize = () => {
        const r = host.getBoundingClientRect();
        W = Math.max(1, Math.round(r.width));
        H = Math.max(1, Math.round(r.height));
        // the footer is the deep part; the rest of the water is shallows above it
        const fr = zone.getBoundingClientRect();
        shore = clamp01(fr.height / Math.max(1, r.height));
        view.uniforms.uShore.value = shore;
        renderer.setPixelRatio(pixelRatio());
        renderer.setSize(W, H, false);
        const sw = Math.max(16, Math.round(W * SIM_SCALE));
        const sh = Math.max(16, Math.round(H * SIM_SCALE));
        rtA.setSize(sw, sh);
        rtB.setSize(sw, sh);
        // start from flat water (height 0), then restore the white page clear
        renderer.setClearColor(0x000000, 0);
        renderer.setRenderTarget(rtA);
        renderer.clear();
        renderer.setRenderTarget(rtB);
        renderer.clear();
        renderer.setRenderTarget(null);
        renderer.setClearColor(0x000000, 0);
        sim.uniforms.uRes.value.set(sw, sh);
        view.uniforms.uRes.value.set(sw, sh);
        measurePads();
        wokeAt = performance.now(); // draw again after a resize
      };
      resize();

      /* ---- the stick ---- */
      const stick = { x: -1, y: -1, lx: -1, ly: -1, speed: 0, moved: false, inside: false };
      let touched = false;
      const toUv = (e: PointerEvent) => {
        const r = host.getBoundingClientRect();
        return { x: (e.clientX - r.left) / r.width, y: 1 - (e.clientY - r.top) / r.height, r };
      };
      const noteTouched = () => {
        if (touched) return;
        touched = true;
        const hint = document.querySelector<HTMLElement>("[data-pond-hint]");
        if (hint) animate(hint, { opacity: 0, duration: 1200, ease: "outQuad" });
      };

      // fingers: a tap opens a window, a sideways swipe paints a trail; vertical drags
      // stay with the browser so the page scrolls normally
      const finger = { down: false, swiping: false, x: 0, y: 0, at: 0 };
      let tap: { x: number; y: number } | null = null;
      zone.style.touchAction = "pan-y pinch-zoom";
      const onDown = (e: PointerEvent) => {
        if (e.pointerType !== "touch" || !e.isPrimary) return;
        Object.assign(finger, { down: true, swiping: false, x: e.clientX, y: e.clientY, at: performance.now() });
        stick.inside = false;
      };
      const onUp = (e: PointerEvent) => {
        if (e.pointerType !== "touch" || !finger.down) return;
        finger.down = false;
        const still = Math.hypot(e.clientX - finger.x, e.clientY - finger.y) < 12;
        if (still && !finger.swiping && performance.now() - finger.at < 600) {
          const { x, y } = toUv(e);
          tap = { x, y };
          noteTouched();
        }
        finger.swiping = false;
      };
      const onCancel = () => {
        finger.down = finger.swiping = false;
      };
      zone.addEventListener("pointerdown", onDown, { passive: true });
      window.addEventListener("pointerup", onUp, { passive: true });
      window.addEventListener("pointercancel", onCancel, { passive: true });

      const onMove = (e: PointerEvent) => {
        if (e.pointerType === "touch") {
          if (!finger.down) return;
          const mx = Math.abs(e.clientX - finger.x);
          if (!finger.swiping && !(mx > 10 && mx > Math.abs(e.clientY - finger.y))) return;
          finger.swiping = true;
        }
        const { x, y, r } = toUv(e);
        // the stick only touches the water inside the footer; ripples travel beyond it
        const fr = zone.getBoundingClientRect();
        const inside =
          e.clientX >= fr.left && e.clientX <= fr.right && e.clientY >= fr.top && e.clientY <= fr.bottom;
        if (!inside) {
          stick.inside = false;
          return;
        }
        if (!stick.inside) {
          stick.lx = x;
          stick.ly = y;
        }
        stick.inside = true;
        stick.x = x;
        stick.y = y;
        const dpx = Math.hypot((x - stick.lx) * r.width, (y - stick.ly) * r.height);
        stick.speed = Math.max(stick.speed, dpx);
        stick.moved = true;
        noteTouched();
      };
      window.addEventListener("pointermove", onMove, { passive: true });

      /* ---- run only while the pond is on screen ---- */
      let visible = false;
      let raf = 0;
      let idleDrop = performance.now() + 2500;
      let dropsLeft = 3; // a few hint drops per visit, not forever
      let nextMeasure = 0;
      let lastStep = performance.now();
      const step = (now: number) => {
        raf = requestAnimationFrame(step);
        const pending = !!tap || (stick.moved && stick.inside) || (!touched && dropsLeft > 0 && now > idleDrop);
        if (pending) wokeAt = now;
        // still water costs nothing: once the last ripple has died out, stop drawing
        if (now - wokeAt > 7000) return;

        // words can reflow (fonts loading, reveal animations): re-measure now and then,
        // but only while the pond is actually disturbed — still water measures nothing
        if (now > nextMeasure && pending) {
          measurePads();
          nextMeasure = now + 400;
        }

        const dt = Math.min(0.1, (now - lastStep) / 1000);
        lastStep = now;
        let push = 0;
        let open = 0;
        if (tap) {
          sim.uniforms.uA.value.set(tap.x, tap.y);
          sim.uniforms.uB.value.set(tap.x, tap.y);
          sim.uniforms.uRadius.value = 9;
          sim.uniforms.uOpenR.value = 88 * SIM_SCALE;
          push = 0.4;
          open = 1;
          tap = null;
        } else if (stick.moved && stick.inside) {
          if (finger.swiping) {
            open = 0.9;
            sim.uniforms.uOpenR.value = 58 * SIM_SCALE;
          } else if (!view.uniforms.uTouch.value) {
            // a mouse leaves a clearing that lingers, like wiping fog off glass:
            // a couple of strokes are enough to see what lies beneath
            open = 0.85;
            sim.uniforms.uOpenR.value = 46 * SIM_SCALE;
          }
          // faster strokes press harder; a slow drag still leaves a gentle wake
          push = Math.min(0.3, 0.04 + stick.speed * 0.006);
          sim.uniforms.uA.value.set(stick.lx, stick.ly);
          sim.uniforms.uB.value.set(stick.x, stick.y);
          sim.uniforms.uRadius.value = 4.5;
        } else if (!touched && dropsLeft > 0 && now > idleDrop) {
          dropsLeft--;
          // until someone touches it, a drop now and then hints that it's water
          const x = 0.2 + Math.random() * 0.6;
          const y = shore * (0.25 + Math.random() * 0.5);
          sim.uniforms.uA.value.set(x, y);
          sim.uniforms.uB.value.set(x, y);
          sim.uniforms.uRadius.value = 3;
          push = view.uniforms.uTouch.value ? 0.12 : 0.22;
          idleDrop = now + 3200 + Math.random() * 2600;
        }
        stick.lx = stick.x;
        stick.ly = stick.y;
        stick.speed = 0;
        stick.moved = false;

        // three simulation steps per frame: ripples travel ~6 CSS px per frame
        for (let i = 0; i < 3; i++) {
          sim.uniforms.uState.value = rtA.texture;
          sim.uniforms.uPush.value = i === 0 ? push : 0;
          sim.uniforms.uOpen.value = i === 0 ? open : 0;
          // real time, not frames: a window closes in ~3 s on fast and slow screens alike
          sim.uniforms.uHeal.value = i === 0 ? Math.exp(-dt * 0.65) : 1;
          renderer.setRenderTarget(rtB);
          renderer.render(simScene, camera);
          [rtA, rtB] = [rtB, rtA];
        }
        renderer.setRenderTarget(null);
        view.uniforms.uState.value = rtA.texture;
        renderer.render(viewScene, camera);
      };

      const io = new IntersectionObserver(
        ([entry]) => {
          const now = entry.isIntersecting;
          if (now === visible) return;
          visible = now;
          if (visible) {
            if (!under && !painting) void repaintUnder();
            raf = requestAnimationFrame(step);
          } else cancelAnimationFrame(raf);
        },
        { rootMargin: "120px 0px" },
      );
      io.observe(host);

      let resizeTimer = 0;
      const ro = new ResizeObserver(() => {
        resize();
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(() => {
          if (under) void repaintUnder();
        }, 300);
      });
      ro.observe(host);

      const stopTheme = onTheme((dark) => {
        view.uniforms.uNight.value = dark ? 1 : 0;
        wokeAt = performance.now(); // redraw once in the new light
      });

      cleanup = () => {
        stopTheme();
        cancelAnimationFrame(raf);
        io.disconnect();
        ro.disconnect();
        window.clearTimeout(resizeTimer);
        window.removeEventListener("pointermove", onMove);
        zone.removeEventListener("pointerdown", onDown);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onCancel);
        zone.style.touchAction = "";
        rtA.dispose();
        rtB.dispose();
        sim.dispose();
        view.dispose();
        quad.dispose();
        under?.dispose();
        blank.dispose();
        renderer.dispose();
        canvas.remove();
      };
      if (disposed) cleanup();
    })().catch((err) => console.error("[pond] failed to start", err));

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, []);

  return <div ref={hostRef} aria-hidden="true" className={className} />;
}
