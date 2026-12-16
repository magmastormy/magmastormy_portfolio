/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * The table is still water. A click on bare table drops a ripple; the ripples
 * swell; then a foaming wave breaks outward from that spot and floods the table
 * into the big pool. Two canvases share one WebGL context: the water itself
 * (under the objects) and the crest's foam (over them).
 *
 * Phases: still -> swell -> rush -> pool -> drain -> still
 */
const VERT = `#version 300 es
in vec2 a; out vec2 uv; uniform float uFlip;
void main(){ uv = vec2(a.x*.5+.5, mix(a.y*.5+.5, .5-a.y*.5, uFlip)); gl_Position = vec4(a,0.,1.); }`;

const SIM = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D uS; uniform vec2 uRes, uPx; uniform vec4 uDrop[8]; uniform int uDropN; uniform float uDamp;
void main(){
  vec2 t = 1./uRes; vec4 s = texture(uS, uv);
  float h = ((texture(uS,uv+vec2(t.x,0.)).r+texture(uS,uv-vec2(t.x,0.)).r+texture(uS,uv+vec2(0.,t.y)).r+texture(uS,uv-vec2(0.,t.y)).r)*.5 - s.g)*uDamp;
  h *= mix(.92,1.,smoothstep(0.,.03,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y))));
  for(int i=0;i<8;i++){ if(i>=uDropN) break; h -= uDrop[i].w*(1.-smoothstep(0.,uDrop[i].z,length(uv*uPx-uDrop[i].xy))); }
  o = vec4(clamp(h,-4.,4.), s.r, 0., 1.);
}`;

const VIEW = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D uS, uU, uN; uniform vec2 uRes, uPx; uniform vec4 uSw[4]; uniform vec3 uF; uniform float uT, uWall, uSwirl, uPull, uOver;
float n(vec2 p){ vec2 i = floor(p), f = p-i; f = f*f*(3.-2.*f); return texture(uN, (i+f+.5)/256.).r; }
float fbm(vec2 p){ return n(p)*.55 + n(p*2.1+17.)*.3 + n(p*4.3+41.)*.15; }
float prof(float x){ return x<0. ? exp(-x*x/420.) : exp(-x*x/7000.); }
float hgt(vec2 p){ float h = texture(uS,p/uPx).r; for(int i=0;i<4;i++) if(uSw[i].w>0.) h += uSw[i].w*1.7*prof(uSw[i].z-length(p-uSw[i].xy)); if(uPull>0.){ float r = length(p-uF.xy); h -= uPull*2.4*exp(-r/120.); } return h; }
void main(){
  vec2 P = uv*uPx, e = uPx/uRes;
  vec2 g = vec2(hgt(P+vec2(e.x,0.))-hgt(P-vec2(e.x,0.)), hgt(P+vec2(0.,e.y))-hgt(P-vec2(0.,e.y)));
  g /= 1.+length(g)*3.2; // steep water stays glassy instead of going black
  vec3 N = normalize(vec3(-g*4.2,1.)), L = normalize(vec3(.5,-.55,.75));
  float shade = dot(N,L)/L.z;
  float k = clamp(uF.z/280.,0.,1.), ragged = uF.z>0. ? n(P*.11+uT*3.)-.5 : 0., big = uF.z>0. ? (fbm(P*.022)-.5)*210.*k : 0.;
  float s = uF.z>0. ? uF.z-length(P-uF.xy)+big+ragged*54.*k : -1e4;
  // the plug: water near the drain turns fastest, so everything on it winds into spirals
  vec2 q = P-uF.xy; float rr = length(q), arms = 0., turn = 0.;
  if(uPull>0.){
    turn = uSwirl/(.34+rr/300.);
    float ph = 3.*(atan(q.y,q.x)+uSwirl*(.9+90./(rr+60.)))+5.2*log(rr+26.);
    float ca = cos(turn), sa = sin(turn); q = mat2(ca,sa,-sa,ca)*q;
    arms = sin(ph)+(fbm(q*.05)-.5)*1.5;
    s += uPull*sin(ph)*min(80.,rr*.35);
  }

  // foam riding on each crest, torn into lace
  float crest = 0., veil = 0.;
  float lc = -1.;
  for(int i=0;i<4;i++){ if(uSw[i].w<=0.) continue;
    float x = uSw[i].z-length(P-uSw[i].xy)+ragged*46.+big; if(x<-90.||x>260.) continue;
    float b = uSw[i].w*(x<14. ? exp(-(x-14.)*(x-14.)/260.) : exp(-(x-14.)*(x-14.)/5200.));
    if(lc<0.) lc = fbm(P*.075+normalize(P-uSw[i].xy+.01)*-uT*7.);
    float lace = smoothstep(.38,.60,lc);
    crest += b*mix(lace*.85,1.25,smoothstep(.45,.95,b)); veil += b;
  }
  float wet = smoothstep(0.,7.,s);
  if(uOver>.5){ if(veil<.01){ o = vec4(0.); return; }
    float f = smoothstep(.12,.75,crest)*wet; float v = clamp(veil,0.,1.)*.42*wet;
    vec3 c = mix(vec3(.10,.58,.68), vec3(.98,1.,1.), smoothstep(.15,.6,f)); float a = clamp(f*.95+v,0.,.96);
    o = vec4(c*a,a); return;
  }
  // dry table: soft shading of small ripples, and the wall's shadow just ahead of it
  float dark = .24*(1.-exp(-max((1.-shade)*2.1-.008,0.)/.24)); // rounds off softly, so big waves keep their shape
  float ahead = uWall*.34*exp(min(s,0.)/30.)*step(-400.,s);
  float da = max(dark,ahead); vec4 dry = vec4(vec3(.04,.21,.29)*da, da);
  if(s<-12.){ o = dry; return; }
  // flooded: turquoise in the shallows, deep below
  float depth = smoothstep(0.,430.,s);
  vec3 deep = texture(uU, (uF.xy+q)/uPx + g*.055).rgb;
  float ridge = pow(1.-abs(fbm(P*.026+g*18.+uT*.5)*2.-1.),7.);
  vec3 c = mix(vec3(.36,.82,.83)+ridge*.22, deep+ridge*vec3(.03,.07,.08), depth);
  c += clamp(shade-1.,-.20,.5)*vec3(.5,.8,.85);
  vec3 H = normalize(L+vec3(0.,0.,1.)); c += pow(max(dot(N,H),0.),70.)*.0 + smoothstep(.12,.5,shade-1.)*.25;
  c = mix(c, vec3(.2,.74,.78), clamp(veil,0.,1.)*.4);
  if(uPull>0.){
    float lines = smoothstep(.30,1.05,arms)*(.45+.55*smoothstep(.36,.6,fbm(q*.09)));
    c *= 1.-.28*uPull*smoothstep(.1,-1.,arms);
    c = mix(c, vec3(.94,.99,1.), clamp(lines*uPull*(.35+.65*exp(-rr/520.)),0.,.92));
    float hole = 34.+46.*uPull, dk = smoothstep(hole*1.25,hole*.35,rr);
    c += uPull*.55*exp(-pow((rr-hole*1.4)/17.,2.));
    c = mix(c, vec3(.005,.045,.085), dk*uPull);
  }
  float edge = exp(-abs(s-8.)/13.)*smoothstep(.40,.60,n(P*.09)), trail = s>800. ? 0. : exp(-max(s,0.)/190.)*smoothstep(.46,.64,fbm(P*.055+uT*.8))*(.35+.65*uWall);
  c = mix(c, vec3(.97,.99,1.), clamp(edge+trail+crest*.9,0.,1.));
  float a = wet*mix(.74,1.,max(depth,clamp(edge+crest,0.,1.)));
  o = vec4(c*a,a) + dry*(1.-a);
}`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function makeWater({ under, over, size, bodies, deep, onPhase, hole }: any) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gl: WebGL2RenderingContext | null = under.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl || !gl.getExtension("EXT_color_buffer_float")) return null;
  const o2 = over.getContext("2d");
  const prog = (f: string) => {
    const p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, f]] as [number, string][]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    gl.bindAttribLocation(p, 0, "a"); gl.linkProgram(p); const c: Record<string, WebGLUniformLocation | null> = {}; return { p, u: (n: string) => (c[n] ??= gl.getUniformLocation(p, n)) };
  };
  const sim = prog(SIM), view = prog(VIEW);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const tex = (w: number, h: number, f16: boolean, data?: Uint8Array<ArrayBuffer> | null, wrap?: number) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, f16 ? gl.RGBA16F : gl.RGBA, w, h, 0, gl.RGBA, f16 ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, data || null); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, wrap || gl.CLAMP_TO_EDGE); return t; };
  const nd = new Uint8Array(256 * 256 * 4); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 255;
  const noise = tex(256, 256, false, nd, gl.REPEAT), deepT = tex(1, 1, false, new Uint8Array([10, 60, 84, 255]));

  let longest = 960, slow = 0;
  let PW = 1, PH = 1, SW = 1, SH = 1, A: any, B: any;
  const target = () => { const t = tex(SW, SH, true), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); return { t, f }; };
  async function resize() {
    const { w, h } = size(); PW = w; PH = h;
    const q = Math.min(1, longest / Math.max(w, h)); // water is soft: keep it light
    under.width = over.width = Math.round(w * q); under.height = over.height = Math.round(h * q);
    SW = Math.max(16, Math.round(w * 0.3)); SH = Math.max(16, Math.round(h * 0.3)); A = target(); B = target(); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    // This is a background texture, not the simulated surface. Keeping it below
    // the display resolution avoids a large canvas allocation competing with the
    // intro while preserving the soft, underwater detail.
    const deepWidth = Math.min(1280, w);
    const c = await deep(deepWidth, Math.round(deepWidth * h / w)); if (dead) return; gl.bindTexture(gl.TEXTURE_2D, deepT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); wake();
  }

  /* ---- the story ---- */
  let phase: string = "still", t0 = 0, C = [0, 0], R = 0, D = 1, wall = 0, swirl = 0, pull = 0, quiet = 0;
  const swells: any[] = [], drops: any[] = [], later: any[] = [];
  // Pointer movement can generate ripples much faster than a frame can consume
  // them. Keep the newest disturbances so the surface follows the hand instead
  // of working through an ever-growing backlog.
  const drop = (x, y, r, w) => { if (drops.length >= 16) drops.shift(); drops.push([x, y, r, w]); wake(); };
  const set = (p) => { phase = p; t0 = performance.now(); onPhase(p, { x: C[0], y: C[1] }); };
  const far = (x, y) => Math.hypot(Math.max(x, PW - x), Math.max(y, PH - y));

  function strike(x, y) {
    wake(); quiet = performance.now();
    if (phase === "pool") { // already flooded: send another wave through it
      drop(x, y, 34, 0.9); if (swells.length < 4) swells.push({ x, y, R: 10, amp: 0.95, v: 560, d: far(x, y) }); return;
    }
    if (phase !== "still") return drop(x, y, 18, 0.5);
    if (still) return;
    C = [x, y]; D = far(x, y); drop(x, y, 10, 0.3);
    // Double-tap should feel like a decisive action, not a long loading beat.
    const now = performance.now(); later.push([now + 220, () => drop(x, y, 14, 0.6)], [now + 440, () => drop(x, y, 20, 1)], [now + 660, () => drop(x, y, 28, 1.5)]);
    set("swell");
  }
  /** one huge ripple, all the way to the edges, without flooding anything */
  function wave(x: number, y: number) {
    if (still || phase !== "still" || swells.length > 1) return drop(x, y, 26, 1.1);
    const d = far(x, y);
    drop(x, y, 30, 1.6);
    [[0, 0.34], [105, 0.2], [205, 0.12], [300, 0.07]].forEach(([lag, amp]) => swells.push({ x, y, R: 8 - lag, amp, v: 920, d }));
    wake();
  }
  function drain() { if (phase === "pool") { swells.length = 0; C = hole(); D = far(C[0], C[1]); set("drain"); wake(); } }

  function story(now, dt) {
    for (let i = later.length; i--; ) if (now > later[i][0]) later.splice(i, 1)[0][1]();
    const t = (now - t0) / 1000;
    for (const s of swells) { if (s.v) { s.R += s.v * dt; s.amp = Math.max(0, s.amp0 ??= s.amp) && s.amp0 * Math.min(1, Math.max(0, 1.25 - s.R / s.d)); } }
    for (let i = swells.length; i--; ) if (swells[i].v && swells[i].R > swells[i].d + 160) swells.splice(i, 1);
    if (phase === "swell" && t > 0.9) { swells.length = 0; swells.push({ lag: 0, amp: 1 }, { lag: 230, amp: 0.8 }, { lag: 500, amp: 0.6 }); for (const s of swells) { s.x = C[0]; s.y = C[1]; s.R = 0; s.d = D; } set("rush"); }
    if (phase === "rush") {
      const k = Math.min(1, t / 1.7); R = (D + 760) * (0.18 * k + 0.82 * k ** 1.9); wall = Math.min(1, t * 3.8) * (1 - Math.max(0, (k - 0.85) / 0.15));
      for (const s of swells) s.R = Math.max(0, R - s.lag);
      if (Math.random() < 0.25) drop(Math.random() * PW, Math.random() * PH, 18, 0.3);
      if (k >= 1) { swells.length = 0; wall = 0; quiet = now; set("pool"); }
    }
    if (phase === "pool") { R = D + 760; if (Math.random() < Math.max(0.004, 0.09 - t * 0.03)) drop(Math.random() * PW, Math.random() * PH, 16, 0.22); if (now - quiet > 15000) drain(); }
    if (phase === "drain") {
// it spins up at once; the level drops while it turns, faster and faster
      const k = Math.min(1, t / 1.35), e = Math.max(0, (k - 0.16) / 0.84); R = (D + 60) * (1 - e ** 1.7); wall = 0.2; pull = Math.min(1, k * 7); swirl = -(1.4 * k + 7.2 * k * k);
      if (k >= 1) { R = 0; wall = swirl = pull = 0; set("still"); }
    }
  }

  let raf = 0, last = 0, awake = 0, dead = false;
  function wake() { awake = performance.now(); if (!raf && !dead) { last = performance.now(); raf = requestAnimationFrame(step); } }
  function quad() { gl.drawArrays(gl.TRIANGLES, 0, 3); }
  function bind(p, unit, t, name) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u(name), unit); }
  function step(now) {
    if (dead) return;
    raf = requestAnimationFrame(step);
    const real = now - last, dt = Math.min(0.05, real / 1000); last = now;
    // a struggling machine gets coarser water rather than a slideshow
    if (phase !== "still" && real > 30 && real < 250) { if (++slow === 24 && longest > 560) { longest = Math.round(longest * 0.72); slow = 0; const q = Math.min(1, longest / Math.max(PW, PH)); under.width = over.width = Math.round(PW * q); under.height = over.height = Math.round(PH * q); } } else if (slow) slow--;
    story(now, dt);
    if (phase !== "still" || swells.length) awake = now;
    if (now - awake > 4500) { cancelAnimationFrame(raf); raf = 0; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); return; }
    // simulate
    gl.disable(gl.BLEND); gl.useProgram(sim.p); gl.viewport(0, 0, SW, SH); gl.uniform1f(sim.u("uFlip"), 0); gl.uniform2f(sim.u("uRes"), SW, SH); gl.uniform2f(sim.u("uPx"), PW, PH); gl.uniform1f(sim.u("uDamp"), phase === "pool" ? 0.993 : 0.984);
    const dr = drops.splice(0, 8); gl.uniform4fv(sim.u("uDrop"), new Float32Array(32).map((_, i) => dr[i >> 2]?.[i & 3] ?? 0));
    for (let i = 0; i < 2; i++) { gl.uniform1i(sim.u("uDropN"), i ? 0 : dr.length); bind(sim, 0, A.t, "uS"); gl.bindFramebuffer(gl.FRAMEBUFFER, B.f); quad(); [A, B] = [B, A]; }
    // draw
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, under.width, under.height); gl.useProgram(view.p); gl.uniform1f(view.u("uFlip"), 1);
    bind(view, 0, A.t, "uS"); bind(view, 1, deepT, "uU"); bind(view, 2, noise, "uN");
    gl.uniform2f(view.u("uRes"), SW, SH); gl.uniform2f(view.u("uPx"), PW, PH); gl.uniform3f(view.u("uF"), C[0], C[1], R); gl.uniform1f(view.u("uT"), (now / 1000) % 1000); gl.uniform1f(view.u("uWall"), wall); gl.uniform1f(view.u("uSwirl"), swirl); gl.uniform1f(view.u("uPull"), pull);
    const sw = new Float32Array(16); swells.slice(0, 4).forEach((s, i) => sw.set([s.x, s.y, s.R, s.R > 4 ? s.amp : 0], i * 4)); gl.uniform4fv(view.u("uSw"), sw);
    o2.clearRect(0, 0, over.width, over.height);
    if (swells.length) { gl.uniform1f(view.u("uOver"), 1); quad(); o2.drawImage(under, 0, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    gl.uniform1f(view.u("uOver"), 0); quad();
    bodies({ phase, dt, now, c: C, R, D, wall, swells });
  }

  resize();
  return { stop() { dead = true; cancelAnimationFrame(raf); raf = 0; }, strike, drop, wave, drain, resize, quietly: () => (quiet = performance.now()), get phase() { return phase; } };
}
