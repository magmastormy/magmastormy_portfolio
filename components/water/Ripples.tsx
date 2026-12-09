"use client";

import { useEffect } from "react";
import { onTheme } from "@/lib/theme";

/**
 * The page itself is still water. Anything can drop into it:
 *
 *   window.dispatchEvent(new CustomEvent("water:drop", { detail: { x, y, r, s } }))
 *
 * x/y are viewport px, r the radius in px, s the strength. A small height-field
 * simulation (like the footer pond) turns drops into spreading rings, drawn as
 * soft shading *beneath* the text. When the water has gone still it stops
 * simulating and drawing entirely, so it costs nothing at rest.
 */

export type Drop = { x: number; y: number; r: number; s: number };

export function dropIntoWater(d: Drop) {
  window.dispatchEvent(new CustomEvent<Drop>("water:drop", { detail: d }));
}

const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const SIM = /* glsl */ `
precision highp float;
#define MAX_DROPS 6
uniform sampler2D uState;
uniform vec2 uRes;
uniform vec4 uDrops[MAX_DROPS]; // x, y (uv), radius (texels), strength
uniform float uDropN;
uniform float uDamp;
varying vec2 vUv;

void main() {
  vec2 t = 1.0 / uRes;
  vec4 s = texture2D(uState, vUv);
  float n = texture2D(uState, vUv + vec2(0.0, t.y)).r;
  float so = texture2D(uState, vUv - vec2(0.0, t.y)).r;
  float e = texture2D(uState, vUv + vec2(t.x, 0.0)).r;
  float w = texture2D(uState, vUv - vec2(t.x, 0.0)).r;
  float h = ((n + so + e + w) * 0.5 - s.g) * uDamp;

  // waves fade out at the screen edges instead of bouncing back
  float edge = smoothstep(0.0, 0.04, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)));
  h *= mix(0.9, 1.0, edge);

  for (int i = 0; i < MAX_DROPS; i++) {
    if (float(i) >= uDropN) break;
    vec4 d = uDrops[i];
    float k = length((vUv - d.xy) * uRes);
    h -= d.w * (1.0 - smoothstep(0.0, d.z, k));
  }
  gl_FragColor = vec4(h, s.r, 0.0, 1.0);
}
`;

const VIEW = /* glsl */ `
precision highp float;
uniform sampler2D uState;
uniform vec2 uRes;
uniform float uNight; // 0 = day (shaded flanks), 1 = night (light catching the ripples)
varying vec2 vUv;

void main() {
  vec2 t = 1.0 / uRes;
  vec2 grad = vec2(
    texture2D(uState, vUv + vec2(t.x, 0.0)).r - texture2D(uState, vUv - vec2(t.x, 0.0)).r,
    texture2D(uState, vUv + vec2(0.0, t.y)).r - texture2D(uState, vUv - vec2(0.0, t.y)).r
  );
  vec3 nrm = normalize(vec3(-grad * 6.0, 1.0));
  vec3 L = normalize(vec3(-0.45, 0.55, 0.75));
  float shade = dot(nrm, L) / L.z;          // 1.0 on still water
  // a small dead zone: faint, far-travelled rings vanish instead of lingering
  float dark = clamp((1.0 - shade) * 1.9 - 0.006, 0.0, 0.14);
  // by night only the slopes facing the light catch it: single, soft rings
  float lit = clamp((shade - 1.0) * 2.0 - 0.006, 0.0, 0.12);
  vec4 day = vec4(vec3(0.03, 0.06, 0.08) * dark, dark);      // premultiplied
  vec4 night = vec4(vec3(0.93, 0.9, 0.85) * lit, lit);
  gl_FragColor = mix(day, night, uNight);
}
`;

export function Ripples() {
  useEffect(() => {
    let disposed = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      const THREE = await import("three");
      if (disposed) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      let renderer: import("three").WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ alpha: true, premultipliedAlpha: true, antialias: false });
      } catch {
        return;
      }
      renderer.setClearColor(0x000000, 0);
      renderer.setPixelRatio(1);
      renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
      const canvas = renderer.domElement;
      // beneath all content (negative z paints just above the page background)
      // normally beneath everything; a case study can lift it above its own backdrop via --water-z
      canvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;z-index:var(--water-z,-1);pointer-events:none";
      canvas.setAttribute("aria-hidden", "true");
      document.body.appendChild(canvas);

      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const quad = new THREE.PlaneGeometry(2, 2);
      const opts = {
        type: THREE.HalfFloatType,
        format: THREE.RGBAFormat,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        depthBuffer: false,
        stencilBuffer: false,
      } as const;
      let a = new THREE.WebGLRenderTarget(4, 4, opts);
      let b = new THREE.WebGLRenderTarget(4, 4, opts);

      const MAX_DROPS = 6;
      const sim = new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: SIM,
        uniforms: {
          uState: { value: a.texture },
          uRes: { value: new THREE.Vector2(4, 4) },
          uDrops: { value: Array.from({ length: MAX_DROPS }, () => new THREE.Vector4()) },
          uDropN: { value: 0 },
          uDamp: { value: 0.986 },
        },
        depthTest: false,
        depthWrite: false,
      });
      const view = new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: VIEW,
        uniforms: { uState: { value: a.texture }, uRes: { value: new THREE.Vector2(4, 4) }, uNight: { value: 0 } },
        transparent: true,
        depthTest: false,
        depthWrite: false,
      });
      const simScene = new THREE.Scene();
      const viewScene = new THREE.Scene();
      simScene.add(new THREE.Mesh(quad, sim));
      viewScene.add(new THREE.Mesh(quad, view));

      const SCALE = 0.3; // one simulation texel per ~3 px
      let VW = 1;
      let VH = 1;
      const resize = () => {
        VW = window.innerWidth;
        VH = window.innerHeight;
        renderer.setSize(VW, VH, false);
        const sw = Math.max(16, Math.round(VW * SCALE));
        const sh = Math.max(16, Math.round(VH * SCALE));
        a.setSize(sw, sh);
        b.setSize(sw, sh);
        for (const rt of [a, b]) {
          renderer.setRenderTarget(rt);
          renderer.clear();
        }
        renderer.setRenderTarget(null);
        renderer.clear();
        sim.uniforms.uRes.value.set(sw, sh);
        view.uniforms.uRes.value.set(sw, sh);
      };
      resize();

      /* ---- drops + a loop that only runs while the water moves ---- */
      const queue: Drop[] = [];
      let raf = 0;
      let wokeAt = 0;
      const wake = () => {
        wokeAt = performance.now();
        if (!raf) raf = requestAnimationFrame(step);
      };
      const onDrop = (e: Event) => {
        const d = (e as CustomEvent<Drop>).detail;
        if (!d || document.hidden) return;
        queue.push(d);
        if (queue.length > 24) queue.shift();
        wake();
      };

      const step = (now: number) => {
        // let it run ~5 s after the last drop, then go back to sleep (and clear)
        if (now - wokeAt > 5000) {
          raf = 0;
          renderer.setRenderTarget(null);
          renderer.clear();
          return;
        }
        raf = requestAnimationFrame(step);

        const drops = queue.splice(0, MAX_DROPS);
        drops.forEach((d, i) => {
          sim.uniforms.uDrops.value[i].set(d.x / VW, 1 - d.y / VH, Math.max(1.5, d.r * SCALE), d.s);
        });

        for (let i = 0; i < 2; i++) {
          sim.uniforms.uDropN.value = i === 0 ? drops.length : 0;
          sim.uniforms.uState.value = a.texture;
          renderer.setRenderTarget(b);
          renderer.render(simScene, camera);
          [a, b] = [b, a];
        }
        renderer.setRenderTarget(null);
        view.uniforms.uState.value = a.texture;
        renderer.render(viewScene, camera);
      };

      window.addEventListener("water:drop", onDrop);
      window.addEventListener("resize", resize);

      const stopTheme = onTheme((dark) => (view.uniforms.uNight.value = dark ? 1 : 0));

      cleanup = () => {
        stopTheme();
        cancelAnimationFrame(raf);
        window.removeEventListener("water:drop", onDrop);
        window.removeEventListener("resize", resize);
        a.dispose();
        b.dispose();
        sim.dispose();
        view.dispose();
        quad.dispose();
        renderer.dispose();
        canvas.remove();
      };
      if (disposed) cleanup();
    })().catch((err) => console.error("[water] failed to start", err));

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, []);

  return null;
}
