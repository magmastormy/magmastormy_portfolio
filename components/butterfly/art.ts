/**
 * Procedural painter for the butterfly.
 *
 * Everything is drawn in a 1200 x 1200 "specimen" space with the body axis on
 * x = 600. Wings are painted for the LEFT side only (x 0..600); the right side
 * is the same bitmap mirrored in CSS. Each part is a standalone SVG string that
 * gets rasterized once to a bitmap, so the browser never re-renders the filters
 * while the butterfly is animating.
 */

type P = [number, number];

export const SPACE = 1200;
export const AXIS = 600;
export const WING_BOX = { x: 0, y: 0, w: 600, h: 1200 };
export const BODY_BOX = { x: 480, y: 220, w: 240, h: 880 };

/* ------------------------------------------------------------------ */
/* geometry helpers                                                    */
/* ------------------------------------------------------------------ */

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function catmull(pts: P[], per = 20): P[] {
  const out: P[] = [];
  const n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(i + 2, n - 1)];
    for (let s = 0; s < per; s++) {
      const t = s / per;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (k: 0 | 1) =>
        0.5 *
        (2 * p1[k] +
          (-p0[k] + p2[k]) * t +
          (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 +
          (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
      out.push([f(0), f(1)]);
    }
  }
  out.push(pts[n - 1]);
  return out;
}

function resample(pts: P[], step: number): P[] {
  const out: P[] = [pts[0]];
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    let [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    let seg = Math.hypot(bx - ax, by - ay);
    while (carry + seg >= step) {
      const t = (step - carry) / seg;
      ax = ax + (bx - ax) * t;
      ay = ay + (by - ay) * t;
      out.push([ax, ay]);
      seg = Math.hypot(bx - ax, by - ay);
      carry = 0;
    }
    carry += seg;
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** Outward unit normals (pointing away from `center`). */
function normals(pts: P[], center: P): P[] {
  return pts.map((p, i) => {
    const a = pts[Math.max(i - 1, 0)];
    const b = pts[Math.min(i + 1, pts.length - 1)];
    let nx = -(b[1] - a[1]);
    let ny = b[0] - a[0];
    const len = Math.hypot(nx, ny) || 1;
    nx /= len;
    ny /= len;
    if (nx * (p[0] - center[0]) + ny * (p[1] - center[1]) < 0) {
      nx = -nx;
      ny = -ny;
    }
    return [nx, ny];
  });
}

/** Offset a polyline along its outward normals by `d(t)` (negative = inward). */
function offset(pts: P[], ns: P[], d: (t: number, i: number) => number): P[] {
  const n = pts.length - 1 || 1;
  return pts.map((p, i) => {
    const k = d(i / n, i);
    return [p[0] + ns[i][0] * k, p[1] + ns[i][1] * k];
  });
}

function scallop(pts: P[], center: P, count: number, depth: number): P[] {
  const ns = normals(pts, center);
  return offset(pts, ns, (t) => {
    const f = (t * count) % 1;
    const bump = Math.pow(Math.sin(Math.PI * f), 0.55);
    return depth * (bump - 0.55);
  });
}

const r1 = (v: number) => Math.round(v * 10) / 10;

function d(pts: P[], close = false): string {
  let s = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) s += `L${r1(pts[i][0])} ${r1(pts[i][1])}`;
  return close ? s + "Z" : s;
}

/** Quadratic path helper for veins. */
function q(a: P, c: P, b: P) {
  return `M${r1(a[0])} ${r1(a[1])}Q${r1(c[0])} ${r1(c[1])} ${r1(b[0])} ${r1(b[1])}`;
}

function lerpP(a: P, b: P, t: number): P {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function at(pts: P[], t: number): P {
  const i = Math.min(pts.length - 1, Math.max(0, Math.round(t * (pts.length - 1))));
  return pts[i];
}

function blob(cx: number, cy: number, rx: number, ry: number, rot: number, rand: () => number, wob = 0.18): string {
  const pts: P[] = [];
  const n = 10;
  const cr = Math.cos((rot * Math.PI) / 180);
  const sr = Math.sin((rot * Math.PI) / 180);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + (rand() - 0.5) * 2 * wob;
    const x = Math.cos(a) * rx * k;
    const y = Math.sin(a) * ry * k;
    pts.push([cx + x * cr - y * sr, cy + x * sr + y * cr]);
  }
  const closed = catmull([...pts, pts[0], pts[1]], 8).slice(0, -8);
  return d(closed, true);
}

/* ------------------------------------------------------------------ */
/* shared defs                                                         */
/* ------------------------------------------------------------------ */

const FILTERS = `
<filter id="rough" x="-20%" y="-20%" width="140%" height="140%">
  <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="4" result="t"/>
  <feDisplacementMap in="SourceGraphic" in2="t" scale="16" xChannelSelector="R" yChannelSelector="G" result="d"/>
  <feGaussianBlur in="d" stdDeviation="0.8"/>
</filter>
<filter id="roughFine" x="-20%" y="-20%" width="140%" height="140%">
  <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="9" result="t"/>
  <feDisplacementMap in="SourceGraphic" in2="t" scale="7" xChannelSelector="R" yChannelSelector="G" result="d"/>
  <feGaussianBlur in="d" stdDeviation="0.5"/>
</filter>
<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter>
<filter id="softer" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="16"/></filter>
<filter id="dotBlur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="0.9"/></filter>
<filter id="grainDark" x="0" y="0" width="100%" height="100%">
  <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="13"/>
  <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.6 0 0 0 -0.72"/>
</filter>
<filter id="grainLight" x="0" y="0" width="100%" height="100%">
  <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="2" seed="21"/>
  <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 1.6 0 0 -0.78"/>
</filter>`;

/** Fine radial "scale rows": hundreds of hairline strokes fanning from the wing root. */
function scaleRows(root: P, edge: P[], rand: () => number, count: number, colors: string[]): string {
  let s = "";
  for (let i = 0; i < count; i++) {
    const tip = at(edge, rand());
    const jitter: P = [tip[0] + (rand() - 0.5) * 30, tip[1] + (rand() - 0.5) * 30];
    const start = lerpP(root, jitter, rand() * 0.25);
    const end = lerpP(root, jitter, 0.75 + rand() * 0.25);
    const c = colors[Math.floor(rand() * colors.length)];
    s += `<path d="M${r1(start[0])} ${r1(start[1])}L${r1(end[0])} ${r1(end[1])}" stroke="${c}" stroke-width="${r1(0.4 + rand() * 0.7)}" opacity="${(0.012 + rand() * 0.028).toFixed(3)}"/>`;
  }
  return `<g fill="none" stroke-linecap="round">${s}</g>`;
}

function svgOpen(box: { x: number; y: number; w: number; h: number }, pxW: number, pxH: number) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${pxW}" height="${pxH}" viewBox="${box.x} ${box.y} ${box.w} ${box.h}">`;
}

/* ------------------------------------------------------------------ */
/* forewing                                                            */
/* ------------------------------------------------------------------ */

export function forewingSVG(pxW: number, pxH: number, seed = 11): string {
  const rand = rng(seed);
  const center: P = [330, 380];

  const costa = catmull(
    [
      [590, 598],
      [576, 560],
      [544, 506],
      [494, 440],
      [424, 356],
      [344, 262],
      [258, 178],
      [172, 112],
      [112, 86],
      [78, 88],
      [60, 106],
    ],
    16,
  );
  const marginRaw = resample(
    catmull(
      [
        [60, 106],
        [54, 152],
        [57, 212],
        [65, 272],
        [75, 332],
        [87, 392],
        [100, 452],
        [114, 512],
        [130, 562],
        [146, 600],
        [164, 617],
      ],
      16,
    ),
    2,
  );
  const margin = scallop(marginRaw, center, 9, 3.2);
  const inner = catmull(
    [
      [164, 617],
      [205, 623],
      [285, 625],
      [385, 622],
      [470, 619],
      [540, 620],
      [592, 612],
    ],
    14,
  );
  const outline = [...costa, ...margin.slice(1), ...inner.slice(1)];
  const outlineD = d(outline, true);
  const mN = normals(margin, center);
  const inset = (k: number) => offset(margin, mN, () => -k);

  const root: P = [584, 592];

  // ---- patches -------------------------------------------------------
  const blueBand = d(
    catmull(
      [
        [140, 372],
        [215, 382],
        [300, 404],
        [372, 432],
        [428, 470],
        [436, 500],
        [400, 512],
        [330, 506],
        [250, 494],
        [160, 478],
        [118, 452],
        [112, 400],
        [140, 372],
      ],
      10,
    ),
    true,
  );
  const paleLower = d(
    catmull(
      [
        [130, 498],
        [220, 512],
        [312, 528],
        [350, 560],
        [330, 604],
        [240, 618],
        [160, 616],
        [128, 570],
        [130, 498],
      ],
      10,
    ),
    true,
  );
  const orange = d(
    catmull(
      [
        [320, 584],
        [348, 540],
        [404, 506],
        [462, 474],
        [508, 438],
        [548, 478],
        [578, 540],
        [592, 598],
        [520, 610],
        [420, 614],
        [340, 606],
        [320, 584],
      ],
      10,
    ),
    true,
  );
  const costaStreak = d(
    catmull(
      [
        [440, 372],
        [500, 434],
        [552, 500],
        [586, 576],
        [572, 588],
        [530, 520],
        [480, 462],
        [432, 400],
        [440, 372],
      ],
      10,
    ),
    true,
  );

  // white subapical cells + discal bar
  const cells = [
    blob(246, 312, 50, 17, -14, rand, 0.22),
    blob(302, 276, 44, 15, -28, rand, 0.22),
    blob(348, 246, 32, 13, -38, rand, 0.25),
    blob(214, 346, 26, 11, -6, rand, 0.25),
    blob(392, 228, 16, 8, -44, rand, 0.3),
    blob(400, 402, 62, 13, 10, rand, 0.2),
    blob(470, 420, 18, 9, 18, rand, 0.25),
    blob(196, 394, 22, 12, 4, rand, 0.25),
  ];

  // submarginal white dot rows (parallel to the outer margin)
  let dots = "";
  const row1 = resample(inset(13), 22);
  row1.forEach((p, i) => {
    if (i === 0 || i > row1.length - 2) return;
    const t = i / row1.length;
    const r = 4.6 - t * 1.6 + rand() * 0.8;
    dots += `<ellipse cx="${r1(p[0])}" cy="${r1(p[1])}" rx="${r1(r * 0.85)}" ry="${r1(r)}" fill="#fbf7ef" opacity="${(0.92 - t * 0.35).toFixed(2)}"/>`;
  });
  const row2 = resample(inset(34), 30);
  row2.forEach((p, i) => {
    if (i === 0 || i > row2.length * 0.78) return;
    const t = i / row2.length;
    const r = 7 - t * 3 + rand() * 1.2;
    dots += `<ellipse cx="${r1(p[0])}" cy="${r1(p[1])}" rx="${r1(r * 1.15)}" ry="${r1(r * 0.8)}" fill="#fffdf8"/>`;
  });
  const row3 = resample(inset(62), 34);
  row3.forEach((p, i) => {
    if (i === 0 || i > row3.length * 0.42) return;
    const r = 7.5 + rand() * 2.5;
    dots += `<rect x="${r1(p[0] - r)}" y="${r1(p[1] - r * 0.6)}" width="${r1(r * 2)}" height="${r1(r * 1.2)}" rx="${r1(r * 0.5)}" fill="#fffdf8" opacity="0.95"/>`;
  });

  // veins: root -> margin
  const veinTargets = [0.0, 0.05, 0.13, 0.24, 0.37, 0.5, 0.63, 0.77, 0.9, 1.0];
  let veins = "";
  veinTargets.forEach((t, i) => {
    const tip = at(margin, t);
    const start: P = [root[0] - i * 2.5, root[1] - 18 + i * 2];
    const mid = lerpP(start, tip, 0.5);
    const c: P = [mid[0] + 18, mid[1] - 24 + i * 2];
    veins += `<path d="${q(start, c, tip)}"/>`;
  });
  // discal cell closure
  veins += `<path d="M452 382Q440 430 430 470"/>`;
  const veinsSvg = `
    <g fill="none" stroke="#120a06" stroke-width="2.6" stroke-linecap="round" opacity="0.3" filter="url(#dotBlur)">${veins}</g>
    <g fill="none" stroke="#c99b6c" stroke-width="0.7" stroke-linecap="round" opacity="0.14" transform="translate(-1.4 -1)">${veins}</g>`;

  const rows = scaleRows(root, margin, rand, 420, ["#000", "#3d2616", "#a77c55", "#fff"]);

  return `${svgOpen(WING_BOX, pxW, pxH)}
<defs>
  ${FILTERS}
  <clipPath id="clip"><path d="${outlineD}"/></clipPath>
  <radialGradient id="base" cx="584" cy="592" r="620" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#2a170d"/>
    <stop offset="0.45" stop-color="#2b1a10"/>
    <stop offset="0.8" stop-color="#3d281a"/>
    <stop offset="1" stop-color="#5a3e2a"/>
  </radialGradient>
  <linearGradient id="orangeG" x1="340" y1="600" x2="560" y2="460" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#c9520f"/>
    <stop offset="0.45" stop-color="#e9781f"/>
    <stop offset="1" stop-color="#f6a24a"/>
  </linearGradient>
  <linearGradient id="blueG" x1="120" y1="400" x2="430" y2="490" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#d9ecf8"/>
    <stop offset="0.5" stop-color="#b3d7f0"/>
    <stop offset="1" stop-color="#8fc0e6"/>
  </linearGradient>
  <linearGradient id="sheen" x1="60" y1="100" x2="590" y2="600" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#fff" stop-opacity="0.10"/>
    <stop offset="0.5" stop-color="#fff" stop-opacity="0"/>
    <stop offset="1" stop-color="#000" stop-opacity="0.12"/>
  </linearGradient>
</defs>
<g clip-path="url(#clip)">
  <rect x="0" y="0" width="600" height="700" fill="url(#base)"/>
  <path d="${d(inset(30))}" fill="none" stroke="#6d4c33" stroke-width="64" opacity="0.55" filter="url(#soft)"/>
  <path d="${d(inset(6))}" fill="none" stroke="#1a0f09" stroke-width="12" opacity="0.7" filter="url(#dotBlur)"/>

  <g filter="url(#rough)">
    <path d="${blueBand}" fill="url(#blueG)"/>
    <path d="${paleLower}" fill="#cfe6f5"/>
    <path d="${orange}" fill="url(#orangeG)"/>
    <path d="${costaStreak}" fill="#e46d1c"/>
  </g>
  <g filter="url(#soft)">
    <ellipse cx="282" cy="452" rx="58" ry="20" transform="rotate(12 282 452)" fill="#1272d0" opacity="0.95"/>
    <ellipse cx="300" cy="458" rx="30" ry="10" transform="rotate(12 300 458)" fill="#0f5fc0"/>
    <ellipse cx="490" cy="520" rx="70" ry="26" transform="rotate(-38 490 520)" fill="#ffb460" opacity="0.6"/>
  </g>
  <!-- dark separating band between blue and orange -->
  <path d="M190 498Q300 512 360 548Q392 578 372 610" fill="none" stroke="#24140b" stroke-width="22" opacity="0.8" filter="url(#rough)"/>
  <path d="M330 470Q410 470 470 430" fill="none" stroke="#1b0f08" stroke-width="20" opacity="0.75" filter="url(#rough)"/>

  <g filter="url(#roughFine)" fill="#fffcf4">${cells.map((p) => `<path d="${p}"/>`).join("")}</g>
  <g filter="url(#dotBlur)">${dots}</g>

  ${rows}
  ${veinsSvg}

  <rect width="600" height="700" filter="url(#grainDark)" opacity="0.55"/>
  <rect width="600" height="700" filter="url(#grainLight)" opacity="0.35"/>
  <rect width="600" height="700" fill="url(#sheen)"/>
  <path d="${outlineD}" fill="none" stroke="#0d0704" stroke-width="18" opacity="0.45" filter="url(#soft)"/>
</g>
<path d="${outlineD}" fill="none" stroke="#120a06" stroke-width="2.2" stroke-linejoin="round"/>
<path d="${d(margin)}" fill="none" stroke="#efe6d8" stroke-width="2.4" stroke-dasharray="1.2 3.4" opacity="0.6" transform="translate(-1.5 0)"/>
</svg>`;
}

/* ------------------------------------------------------------------ */
/* hindwing                                                            */
/* ------------------------------------------------------------------ */

export function hindwingSVG(pxW: number, pxH: number, seed = 29): string {
  const rand = rng(seed);
  const center: P = [420, 860];

  const upper = catmull(
    [
      [592, 604],
      [546, 607],
      [462, 612],
      [362, 620],
      [272, 638],
      [204, 668],
      [158, 712],
    ],
    14,
  );
  const marginRaw = resample(
    catmull(
      [
        [158, 712],
        [140, 772],
        [141, 842],
        [154, 912],
        [178, 982],
        [212, 1042],
        [256, 1094],
        [308, 1132],
        [364, 1154],
        [420, 1160],
      ],
      16,
    ),
    2,
  );
  const margin = scallop(marginRaw, center, 9, 11);
  const innerM = catmull(
    [
      [420, 1160],
      [456, 1122],
      [500, 1044],
      [540, 952],
      [566, 852],
      [580, 762],
      [590, 690],
      [592, 604],
    ],
    14,
  );
  const outline = [...upper, ...margin.slice(1), ...innerM.slice(1)];
  const outlineD = d(outline, true);

  // band geometry built from the un-scalloped margin so bands stay smooth
  const mN = normals(marginRaw, center);
  const band = (k: number, wobble = 0) =>
    offset(marginRaw, mN, (t) => -k + Math.sin(t * Math.PI * 9) * wobble);
  // fade bands near the inner-margin end so they meet the body softly
  const root: P = [582, 652];

  // per-scallop lunules / dashes
  let lunules = "";
  const scN = 9;
  for (let i = 0; i < scN; i++) {
    const t = (i + 0.5) / scN;
    const idx = Math.round(t * (marginRaw.length - 1));
    const p = marginRaw[idx];
    const n = mN[idx];
    const ang = (Math.atan2(n[1], n[0]) * 180) / Math.PI + 90;
    const place = (k: number): P => [p[0] - n[0] * k, p[1] - n[1] * k];
    const w1 = place(8);
    const b1 = place(36);
    const w2 = place(52);
    lunules += `<path d="M-12 0Q0 -9 12 0Q0 -4 -12 0Z" fill="#fff8ee" transform="translate(${r1(w1[0])} ${r1(w1[1])}) rotate(${r1(ang)}) scale(1.15)"/>`;
    lunules += `<ellipse cx="0" cy="0" rx="${r1(11 + rand() * 4)}" ry="5.5" fill="#1f86d6" transform="translate(${r1(b1[0])} ${r1(b1[1])}) rotate(${r1(ang)})"/>`;
    lunules += `<ellipse cx="0" cy="0" rx="${r1(8 + rand() * 3)}" ry="3.2" fill="#eaf6ff" opacity="0.9" transform="translate(${r1(w2[0])} ${r1(w2[1])}) rotate(${r1(ang)})"/>`;
  }

  // black spots in the orange band
  const spots: [number, number, number][] = [
    [252, 740, 19],
    [300, 796, 10],
    [256, 860, 23],
    [318, 878, 8],
    [292, 962, 20],
    [356, 1024, 25],
    [420, 1082, 15],
  ];
  const spotSvg = spots
    .map(([x, y, r]) => `<path d="${blob(x, y, r, r * 0.92, rand() * 90, rand, 0.12)}"/>`)
    .join("");

  // speckles over the pale area
  let speckles = "";
  for (let i = 0; i < 340; i++) {
    const a = rand() * Math.PI * 2;
    const rr = Math.sqrt(rand());
    const x = 445 + Math.cos(a) * 150 * rr;
    const y = 800 + Math.sin(a) * 190 * rr;
    const orangeFleck = rand() < 0.22;
    const r = orangeFleck ? 1 + rand() * 1.3 : 0.6 + rand() * 1.1;
    speckles += `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="${orangeFleck ? "#c7701f" : "#3a2a22"}" opacity="${(0.25 + rand() * 0.4).toFixed(2)}"/>`;
  }

  // veins
  const vt = [0.03, 0.14, 0.26, 0.39, 0.52, 0.65, 0.78, 0.9];
  let veins = "";
  vt.forEach((t, i) => {
    const tip = at(margin, t);
    const start: P = [root[0] - 6, root[1] + 10 + i * 3];
    const mid = lerpP(start, tip, 0.45);
    const c: P = [mid[0] + 10, mid[1] - 14];
    veins += `<path d="${q(start, c, tip)}"/>`;
  });
  veins += `<path d="M560 700Q520 760 506 820"/>`;

  const rows = scaleRows(root, margin, rand, 360, ["#000", "#6a4b33", "#ffffff", "#7fb6dc"]);

  return `${svgOpen(WING_BOX, pxW, pxH)}
<defs>
  ${FILTERS}
  <clipPath id="clip"><path d="${outlineD}"/></clipPath>
  <radialGradient id="paleG" cx="500" cy="760" r="330" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#e7eef0"/>
    <stop offset="0.45" stop-color="#c6deec"/>
    <stop offset="1" stop-color="#a9cbe2"/>
  </radialGradient>
  <linearGradient id="orangeH" x1="200" y1="700" x2="440" y2="1120" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#f19a3a"/>
    <stop offset="0.5" stop-color="#ec8424"/>
    <stop offset="1" stop-color="#e4741a"/>
  </linearGradient>
  <linearGradient id="creamG" x1="590" y1="700" x2="470" y2="1100" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#f3e6cc"/>
    <stop offset="0.6" stop-color="#e9cf9f"/>
    <stop offset="1" stop-color="#e6a65a"/>
  </linearGradient>
  <linearGradient id="sheen" x1="160" y1="700" x2="580" y2="1150" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#fff" stop-opacity="0.08"/>
    <stop offset="0.6" stop-color="#fff" stop-opacity="0"/>
    <stop offset="1" stop-color="#000" stop-opacity="0.1"/>
  </linearGradient>
</defs>
<g clip-path="url(#clip)">
  <rect x="0" y="560" width="600" height="640" fill="url(#paleG)"/>
  <path d="M520 700Q600 800 560 1000Q520 1100 470 1150L600 1150L600 640Z" fill="url(#creamG)" filter="url(#softer)"/>
  <path d="M600 630L200 640Q260 700 380 690Q520 680 600 700Z" fill="#e3eaec" filter="url(#soft)"/>

  <g filter="url(#rough)">
    <path d="${d(band(125, 6))}" fill="none" stroke="url(#orangeH)" stroke-width="104" stroke-linecap="round"/>
    <path d="${d(band(62, 4))}" fill="none" stroke="#151011" stroke-width="26" stroke-linecap="round"/>
    <path d="${d(band(36))}" fill="none" stroke="#86c6ee" stroke-width="30"/>
    <path d="${d(band(10))}" fill="none" stroke="#0f0b0c" stroke-width="30"/>
  </g>
  <path d="${d(band(182, 8))}" fill="none" stroke="#1a1213" stroke-width="10" opacity="0.65" filter="url(#rough)"/>
  <!-- the black bar on the inner edge of the orange band -->
  <g filter="url(#rough)" fill="#141011">
    <path d="${blob(368, 760, 13, 54, -8, rand, 0.15)}"/>
    <path d="${blob(392, 836, 10, 26, -12, rand, 0.2)}"/>
    ${spotSvg}
  </g>
  <g filter="url(#dotBlur)">${lunules}</g>
  <g>${speckles}</g>

  ${rows}
  <g fill="none" stroke="#b9772f" stroke-width="2" stroke-linecap="round" opacity="0.22" filter="url(#dotBlur)">${veins}</g>
  <g fill="none" stroke="#fff" stroke-width="0.7" stroke-linecap="round" opacity="0.18" transform="translate(-1.2 -0.8)">${veins}</g>

  <rect y="560" width="600" height="640" filter="url(#grainDark)" opacity="0.45"/>
  <rect y="560" width="600" height="640" filter="url(#grainLight)" opacity="0.3"/>
  <rect y="560" width="600" height="640" fill="url(#sheen)"/>
  <path d="${outlineD}" fill="none" stroke="#0b0809" stroke-width="16" opacity="0.4" filter="url(#soft)"/>
</g>
<path d="${outlineD}" fill="none" stroke="#0e0a0b" stroke-width="2" stroke-linejoin="round"/>
<path d="${d(margin)}" fill="none" stroke="#f6f1ea" stroke-width="2.6" stroke-dasharray="1.2 3.2" opacity="0.75" transform="translate(-1 1)"/>
</svg>`;
}

/* ------------------------------------------------------------------ */
/* body                                                                */
/* ------------------------------------------------------------------ */

export function bodySVG(pxW: number, pxH: number, seed = 47): string {
  const rand = rng(seed);

  const abdomen =
    "M600 690C633 700 637 782 632 862C627 962 616 1040 600 1084C584 1040 573 962 568 862C563 782 567 700 600 690Z";

  let stripes = "";
  for (let i = 0, y = 846; y < 1090; i++, y += 19) {
    const c = i % 2 === 0 ? "#4d7896" : "#dcbd80";
    stripes += `<path d="M556 ${y}Q600 ${y + 9} 644 ${y}L644 ${y + 19}Q600 ${y + 28} 556 ${y + 19}Z" fill="${c}"/>`;
  }

  // thorax: broad at the shoulders (where the wings hinge), tapering to the waist
  const thorax =
    "M600 552C624 552 646 566 648 592C650 622 640 652 628 676C620 692 610 704 600 708C590 704 580 692 572 676C560 652 550 622 552 592C554 566 576 552 600 552Z";
  const head = "M600 528C620 528 630 538 629 550C628 562 616 568 600 568C584 568 572 562 571 550C570 538 580 528 600 528Z";

  // hair strands: they sweep backward (down the body) and lean outward toward the sides
  const strands = (n: number, x0: number, x1: number, y0: number, y1: number, colors: string[], len: [number, number], op: [number, number], width: [number, number]) => {
    let out = "";
    for (let i = 0; i < n; i++) {
      const x = x0 + rand() * (x1 - x0);
      const y = y0 + rand() * (y1 - y0);
      const lean = ((x - 600) / 48) * 0.9;
      const dir = Math.PI / 2 - lean + (rand() - 0.5) * 0.5;
      const l = len[0] + rand() * (len[1] - len[0]);
      const ex = Math.cos(dir) * l;
      const ey = Math.sin(dir) * l;
      const c = colors[Math.floor(rand() * colors.length)];
      out += `<path d="M${r1(x)} ${r1(y)}q${r1(ex * 0.5 + (rand() - 0.5) * 2)} ${r1(ey * 0.5)} ${r1(ex)} ${r1(ey)}" stroke="${c}" stroke-width="${r1(width[0] + rand() * (width[1] - width[0]))}" opacity="${(op[0] + rand() * (op[1] - op[0])).toFixed(2)}"/>`;
    }
    return out;
  };
  const furColors = ["#8a6a4a", "#c9a777", "#3a2a1e", "#b89a70", "#e2cfa8", "#5b4330", "#a3825c"];
  const fur = strands(1500, 550, 650, 548, 712, furColors, [6, 13], [0.3, 0.7], [0.45, 1]);
  const collar = strands(260, 566, 634, 552, 576, ["#e6d4b0", "#cdb38a", "#f1e6cc"], [5, 9], [0.4, 0.8], [0.4, 0.9]);
  const headFur = strands(380, 572, 628, 528, 570, ["#3a2a1e", "#2a1f18", "#5b4330", "#7a5c3f"], [3, 6], [0.4, 0.8], [0.4, 0.8]);
  // iridescent blue hairs along the shoulders and wing roots (not blobs: fine, overlapping strands)
  const blueColors = ["#1f8fe8", "#5cc0ff", "#0d5fb8", "#3aa6f0"];
  const blue =
    strands(150, 552, 572, 574, 662, blueColors, [4, 9], [0.45, 0.85], [0.4, 0.9]) +
    strands(150, 628, 648, 574, 662, blueColors, [4, 9], [0.45, 0.85], [0.4, 0.9]) +
    strands(70, 584, 616, 566, 600, blueColors, [3, 6], [0.3, 0.6], [0.35, 0.7]);

  // compound eyes: fine facets under a soft, low sheen
  let facets = "";
  for (let gy = 526; gy < 560; gy += 2.6) {
    for (let gx = 562; gx < 640; gx += 2.6) {
      const ox = (Math.round((gy - 526) / 2.6) % 2) * 1.3;
      facets += `<circle cx="${r1(gx + ox)}" cy="${r1(gy)}" r="0.75"/>`;
    }
  }

  const antenna = (sx: number, ex: number) => {
    const mx = (sx + ex) / 2 + (ex < 600 ? 10 : -10);
    const path = `M${sx} 528C${sx + (ex - sx) * 0.25} 450 ${mx} 340 ${ex} 262`;
    return `
      <path d="${path}" stroke="#2a2522" stroke-width="5.2" fill="none" stroke-linecap="round"/>
      <path d="${path}" stroke="#d9dcde" stroke-width="2.8" fill="none" stroke-linecap="round"/>
      <path d="${path}" stroke="#3b3633" stroke-width="2.8" fill="none" stroke-dasharray="1.2 5" opacity="0.6"/>
      <ellipse cx="${ex}" cy="256" rx="5.5" ry="11" transform="rotate(${ex < 600 ? -16 : 16} ${ex} 256)" fill="#2a2522"/>
      <ellipse cx="${ex}" cy="249" rx="3" ry="4.5" transform="rotate(${ex < 600 ? -16 : 16} ${ex} 249)" fill="#e9e4dc"/>`;
  };

  return `${svgOpen(BODY_BOX, pxW, pxH)}
<defs>
  ${FILTERS}
  <clipPath id="abd"><path d="${abdomen}"/></clipPath>
  <linearGradient id="cyl" x1="566" y1="0" x2="634" y2="0" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#000" stop-opacity="0.55"/>
    <stop offset="0.38" stop-color="#fff" stop-opacity="0.18"/>
    <stop offset="0.55" stop-color="#fff" stop-opacity="0"/>
    <stop offset="1" stop-color="#000" stop-opacity="0.6"/>
  </linearGradient>
  <linearGradient id="abdBase" x1="0" y1="690" x2="0" y2="1084" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#9a7a55"/>
    <stop offset="0.4" stop-color="#cfb184"/>
    <stop offset="1" stop-color="#b38f5c"/>
  </linearGradient>
  <radialGradient id="eye" cx="0.38" cy="0.32" r="0.85">
    <stop offset="0" stop-color="#5a4f42"/>
    <stop offset="0.45" stop-color="#2e261f"/>
    <stop offset="1" stop-color="#120e0b"/>
  </radialGradient>
  <radialGradient id="thoraxG" cx="596" cy="600" r="70" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#7d5f42"/>
    <stop offset="0.6" stop-color="#55402d"/>
    <stop offset="1" stop-color="#2e2017"/>
  </radialGradient>
  <clipPath id="th"><path d="${thorax}"/></clipPath>
  <clipPath id="hd"><path d="${head}"/></clipPath>
  <clipPath id="eyes"><ellipse cx="579" cy="544" rx="10.5" ry="12"/><ellipse cx="621" cy="544" rx="10.5" ry="12"/></clipPath>
</defs>
${antenna(592, 528)}
${antenna(608, 672)}
<g clip-path="url(#abd)">
  <rect x="560" y="680" width="80" height="420" fill="url(#abdBase)"/>
  <g filter="url(#roughFine)">${stripes}</g>
  <rect x="560" y="680" width="80" height="420" filter="url(#grainDark)" opacity="0.5"/>
  <rect x="560" y="680" width="80" height="420" fill="url(#cyl)"/>
</g>
<!-- soft halo of fur just beyond the outline (no spikes) -->
<path d="${thorax}" fill="none" stroke="#8a6a4a" stroke-width="7" opacity="0.45" filter="url(#soft)"/>
<path d="${thorax}" fill="url(#thoraxG)"/>
<g clip-path="url(#th)">
  <g fill="none" stroke-linecap="round" filter="url(#dotBlur)">${fur}</g>
  <g fill="none" stroke-linecap="round" filter="url(#dotBlur)">${blue}</g>
  <rect x="540" y="540" width="120" height="180" fill="url(#cyl)" opacity="0.55"/>
</g>
<g clip-path="url(#th)" fill="none" stroke-linecap="round" filter="url(#dotBlur)">${collar}</g>
<!-- head -->
<path d="${head}" fill="none" stroke="#3a2a1e" stroke-width="5" opacity="0.5" filter="url(#soft)"/>
<path d="${head}" fill="#2a1f18"/>
<g clip-path="url(#hd)" fill="none" stroke-linecap="round" filter="url(#dotBlur)">${headFur}</g>
<!-- palps -->
<path d="M594 530C592 522 594 516 597 513" stroke="#3a2a1e" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.85"/>
<path d="M606 530C608 522 606 516 603 513" stroke="#3a2a1e" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.85"/>
<!-- eyes -->
<g>
  <ellipse cx="579" cy="544" rx="10.5" ry="12" fill="url(#eye)"/>
  <ellipse cx="621" cy="544" rx="10.5" ry="12" fill="url(#eye)"/>
  <g clip-path="url(#eyes)" fill="#c8b9a2" opacity="0.22">${facets}</g>
  <ellipse cx="576" cy="539" rx="4" ry="3" fill="#fff" opacity="0.18" filter="url(#dotBlur)"/>
  <ellipse cx="618" cy="539" rx="4" ry="3" fill="#fff" opacity="0.18" filter="url(#dotBlur)"/>
</g>
</svg>`;
}
