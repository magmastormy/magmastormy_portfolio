"use client";

import { useEffect, useRef } from "react";
import { animate } from "animejs";
import { onTheme } from "@/lib/theme";

/**
 * Still water. A height-field wave simulation runs on the GPU. Moving the
 * pointer pushes the surface and the wave equation does the rest: the swell
 * travels outward, bends and dies down.
 *
 * Nothing is drawn along the pointer's path. The surface remembers where waves
 * have passed (`stir`), and that is where it turns clear and refracts what lies
 * underneath (see `paintUnderneath`). The clearing spreads with the waves and
 * drifts shut as the water settles back into plain white paper.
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
uniform sampler2D uState; // height, previous height, stir
uniform vec2 uRes;      // simulation size in texels
uniform vec2 uA;        // where the pointer was (uv)
uniform vec2 uB;        // where it is now (uv)
uniform float uRadius;  // how wide the push is (texels)
uniform float uPush;    // how hard it pushes this step
uniform float uSettle;  // how much of the stir survives this step
varying vec2 vUv;

float segDist(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  return length(pa - ba * h);
}

void main() {
  vec2 t = 1.0 / uRes;
  vec3 s = texture2D(uState, vUv).rgb;
  vec3 n = texture2D(uState, vUv + vec2(0.0, t.y)).rgb;
  vec3 o = texture2D(uState, vUv - vec2(0.0, t.y)).rgb;
  vec3 e = texture2D(uState, vUv + vec2(t.x, 0.0)).rgb;
  vec3 w = texture2D(uState, vUv - vec2(t.x, 0.0)).rgb;
  vec3 diag = texture2D(uState, vUv + t).rgb + texture2D(uState, vUv - t).rgb
    + texture2D(uState, vUv + vec2(t.x, -t.y)).rgb + texture2D(uState, vUv + vec2(-t.x, t.y)).rgb;
  // eight neighbours, so rings stay round instead of turning into diamonds
  vec3 lap = (4.0 * (n + o + e + w) + diag - 20.0 * s) / 6.0;

  // a little viscosity smooths out scratchy, texel-thin ripples and leaves the swell
  float v = (s.r - s.g) * 0.996 + 0.3 * lap.r + 0.09 * (lap.r - lap.g);
  float h = (s.r + v) * 0.9985;

  // waves die out at the edges and under the words instead of bouncing back.
  // The top band is wide: that is where the water fades into the page.
  float top = smoothstep(0.0, 0.3, 1.0 - vUv.y);
  float sides = smoothstep(0.0, 0.012, min(vUv.x, 1.0 - vUv.x)) * smoothstep(0.0, 0.03, vUv.y);
  h *= mix(0.88, 1.0, top * sides);
  h *= mix(0.95, 1.0, smoothstep(-12.0, 14.0, padDist(vUv * uSize)));

  // pressed down in the middle, up around it: no water is added or lost
  float q = segDist(vUv * uRes, uA * uRes, uB * uRes) / uRadius;
  q *= q;
  h -= uPush * (1.0 - q) * exp(-q);

  // passing waves stir the surface; the stir spreads a little, then settles
  float moving = abs(h - s.r) * 5.0 + abs(h) * 0.9 + length(vec2(e.r - w.r, n.r - o.r)) * 1.6;
  float stir = (s.b + lap.b * 0.12) * uSettle;
  stir += (1.0 - stir) * smoothstep(0.035, 0.3, moving) * 0.09;
  gl_FragColor = vec4(h, s.r, clamp(stir, 0.0, 1.0), 1.0);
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
uniform float uTime;
uniform float uBeach; // px from the bottom: the last line of text stands on dry paper
uniform float uShore; // uv height of the footer's top edge (the water above it is "shallow")
varying vec2 vUv;

void main() {
  vec2 t = 1.0 / uRes;
  float h = texture2D(uState, vUv).r;
  vec2 grad = vec2(
    texture2D(uState, vUv + vec2(t.x, 0.0)).r - texture2D(uState, vUv - vec2(t.x, 0.0)).r,
    texture2D(uState, vUv + vec2(0.0, t.y)).r - texture2D(uState, vUv - vec2(0.0, t.y)).r
  );
  // stirred water keeps swaying for a while after the waves have moved on
  float stir = texture2D(uState, vUv + grad * 0.12).b;
  vec2 px = vUv * uSize;
  vec2 sway = vec2(
    sin(px.x * 0.013 + px.y * 0.021 + uTime * 1.1) + 0.6 * sin(px.y * 0.034 - px.x * 0.009 - uTime * 1.6),
    sin(px.y * 0.017 - px.x * 0.015 + uTime * 0.9) + 0.6 * sin(px.x * 0.031 + px.y * 0.011 + uTime * 1.4)
  ) * 0.035 * stir;
  vec2 slope = grad + sway;
  vec3 nrm = normalize(vec3(-slope * 5.0, 1.0));

  // above the footer the water turns shallow: first the reveal fades out,
  // then even the shimmer, so there is never an edge to see
  float above = (1.0 - uShore);
  float revealFade = 1.0 - smoothstep(uShore - 0.04, uShore + above * 0.55, vUv.y);
  float shimmerFade = 1.0 - smoothstep(uShore + above * 0.2, 1.0, vUv.y);
  // a calm halo around every word keeps the text readable on white
  // its edge laps in and out with the water, always away from the letters
  float lap = clamp(length(slope) * 5.0, 0.0, 1.0) * 12.0;
  float calm = smoothstep(2.0, 26.0, padDist(px) - lap);
  // the shore under the last line of text is a wet, uneven edge rather than a box
  float coast = 6.0 * sin(px.x * 0.011 + uTime * 0.5) + 3.0 * sin(px.x * 0.027 - uTime * 0.8);
  calm *= smoothstep(uBeach + 6.0, uBeach + 40.0, px.y + coast - lap);
  // clear where the water has been stirred; the edge of the clearing rides the waves.
  // by night it is never fully see-through, so it melts into the ink
  float open = smoothstep(0.1, 0.5, stir + clamp(h, -0.2, 0.2) * 0.3 * (1.0 - stir) + (sway.x + sway.y) * 0.7);
  float reveal = open * mix(1.0, 0.72, uNight) * uReady * revealFade * calm;

  // refraction: what's underneath bends with the slope of the water
  vec3 under = texture2D(uUnder, vUv + slope * 0.07).rgb;
  // by night what lies beneath sinks into the dark: quieter colour, pulled toward the page's ink
  float lum = dot(under, vec3(0.299, 0.587, 0.114));
  vec3 ink = vec3(0.075, 0.067, 0.059);
  vec3 nightUnder = mix(ink, mix(vec3(lum), under, 0.55), 0.55);
  under = mix(under, nightUnder, uNight);
  // slopes facing the light brighten, slopes turned away darken: the swell has a body
  float lean = dot(slope, vec2(0.63, -0.77));
  under *= 1.0 + clamp(lean * 2.2, -0.4, 0.55);

  // the paper surface itself catches a whisper of light on the ripples
  vec3 L = normalize(vec3(-0.45, 0.55, 0.75));
  float lightness = 0.55 + 0.45 * dot(nrm, L) / L.z; // 1.0 on still water
  float shimmer = shimmerFade * smoothstep(0.0, 16.0, padDist(px)) * smoothstep(uBeach - 30.0, uBeach + 40.0, px.y);
  // calm water is fully transparent, so the page (and its texture) shows through;
  // ripples show as faint shading by day and faint light by night
  // (rolling off softly: a hard limit would show up as flat grey bands)
  float dayA = 0.09 * (1.0 - exp(-max(1.0 - lightness, 0.0) * 7.0)) * shimmer;
  float nightA = 0.055 * (1.0 - exp(-abs(1.0 - lightness) * 8.0)) * shimmer; // soft rims by night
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
          uSettle: { value: 1 },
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
          uTime: { value: 0 },
          uShore: { value: 1 },
          uBeach: { value: 0 },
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
        const beach = zone.querySelector("[data-beach]")?.getBoundingClientRect();
        view.uniforms.uBeach.value = beach ? hr.bottom - beach.top : 0;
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
      const stick = { x: -1, y: -1, lx: -1, ly: -1, moved: false, inside: false };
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

      // fingers: a tap drops a stone, a sideways swipe stirs; vertical drags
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
        const { x, y } = toUv(e);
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
      let owed = 0; // simulation steps not yet run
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
        // real time, not frames: the water moves at the same pace on every screen
        owed = Math.min(6, owed + dt * 180);
        const steps = Math.floor(owed);
        if (!steps) return;
        owed -= steps;

        // one push per frame, shared out along the path the pointer took
        let push = 0;
        const from = { x: 0, y: 0 };
        const to = { x: 0, y: 0 };
        const at = (x: number, y: number) => {
          from.x = to.x = x;
          from.y = to.y = y;
        };
        if (tap) {
          at(tap.x, tap.y);
          sim.uniforms.uRadius.value = 15;
          push = 1.1;
          tap = null;
        } else if (stick.moved && stick.inside) {
          Object.assign(from, { x: stick.lx, y: stick.ly });
          Object.assign(to, { x: stick.x, y: stick.y });
          const dist = Math.hypot((to.x - from.x) * W, (to.y - from.y) * H);
          sim.uniforms.uRadius.value = 9;
          push = Math.min(0.42, dist * 0.014);
        } else if (!touched && dropsLeft > 0 && now > idleDrop) {
          dropsLeft--;
          // until someone touches it, a drop now and then hints that it's water
          at(0.2 + Math.random() * 0.6, shore * (0.25 + Math.random() * 0.5));
          sim.uniforms.uRadius.value = 8;
          push = 0.6;
          idleDrop = now + 3200 + Math.random() * 2600;
        }
        stick.lx = stick.x;
        stick.ly = stick.y;
        stick.moved = false;

        sim.uniforms.uPush.value = push / steps;
        sim.uniforms.uSettle.value = Math.exp(-0.55 / 180);
        for (let i = 0; i < steps; i++) {
          sim.uniforms.uState.value = rtA.texture;
          const a = i / steps;
          const b = (i + 1) / steps;
          sim.uniforms.uA.value.set(from.x + (to.x - from.x) * a, from.y + (to.y - from.y) * a);
          sim.uniforms.uB.value.set(from.x + (to.x - from.x) * b, from.y + (to.y - from.y) * b);
          renderer.setRenderTarget(rtB);
          renderer.render(simScene, camera);
          [rtA, rtB] = [rtB, rtA];
        }
        view.uniforms.uTime.value = now / 1000;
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
