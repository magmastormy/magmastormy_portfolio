/**
 * "The road so far": the data and the hand-inked map behind the passport.
 * Used twice: the passport that opens on the desk (plain DOM strings) and the
 * passport book on /about (React). Both render the same SVG string.
 */
import { education, experience } from "@/app/content";

type LL = [number, number];
type Box = { x: number; y: number; lon0: number; lat0: number; sx: number; sy: number };

/* China is drawn at the top right, Africa at the bottom left, as in the sketch. */
const CN: Box = { x: 150, y: 10, lon0: 73, lat0: 54, sx: 5.4, sy: 6.6 };
const AF: Box = { x: 40, y: 300, lon0: -18, lat0: 38, sx: 3.7, sy: 3.7 };
const at = (b: Box, [lon, lat]: LL): [number, number] => [b.x + (lon - b.lon0) * b.sx, b.y + (b.lat0 - lat) * b.sy];

/* Coarse coastlines (lon, lat), clockwise. They are smoothed into soft ink lines below. */
const AFRICA: LL[] = [
  [-5.9, 35.8], [3, 36.8], [10.2, 37.2], [10, 33.9], [15.5, 32.4], [19.5, 30.5], [20, 32.1], [25, 31.7], [29.9, 31.2], [32.3, 31.3],
  [32.5, 30], [33.8, 27.5], [35.5, 24], [37.2, 21], [37.5, 18.5], [39.5, 15.6], [42.7, 13], [43.1, 11.6], [44, 10.4], [47, 11.2],
  [51.3, 11.8], [51, 10.4], [49, 6], [46, 2], [42, -1], [39.7, -4], [39.3, -7], [40.5, -10.5], [40.6, -15], [36, -18.5],
  [34.9, -19.8], [35, -22], [35.5, -24], [33, -25.9], [32.9, -26.5], [31, -29.9], [27.9, -33], [25.6, -34], [20, -34.8], [18.4, -34],
  [18, -32], [16.5, -28.6], [15, -26.5], [14.5, -22.5], [13, -20], [12, -17], [11.8, -15.8], [13.5, -12], [13.2, -9], [12.2, -6],
  [9.5, -1], [9, 0.5], [9.5, 3.9], [6, 4.3], [4.5, 6.3], [0, 5.6], [-2, 4.8], [-4, 5.2], [-7.5, 4.4], [-10.7, 6.3],
  [-13.2, 8.5], [-15, 11.2], [-16.8, 12.5], [-17.5, 14.7], [-16.5, 19], [-17, 21], [-15, 25], [-13, 27.7], [-10, 29.5], [-9.8, 31],
  [-8.5, 33.5], [-6.8, 34],
];
const CHINA: LL[] = [
  [122.5, 53.4], [127.5, 50.2], [130, 48.8], [134.7, 48.3], [133, 45.5], [131, 44.9], [131, 42.5], [129.7, 42.4], [128, 41.5], [124.3, 40],
  [121.5, 38.9], [121.8, 40.5], [119.6, 39.9], [117.7, 38.9], [119, 37.7], [120.8, 37.8], [122.5, 37.4], [120.5, 36.2], [119.3, 35], [120.5, 33],
  [121.8, 31.5], [121, 30.3], [121.9, 29.8], [120.7, 28], [119.7, 26], [118, 24.5], [116.7, 23.3], [114.2, 22.3], [110.4, 21], [110.3, 20.3],
  [109.1, 21.5], [106.7, 22.8], [105.5, 23.2], [103.5, 22.6], [101, 21.2], [99.5, 22.1], [98.7, 24], [97.7, 25.5], [98.7, 27.5], [96, 29],
  [92, 27.8], [88, 27.9], [85, 28.3], [83, 29.9], [81, 30.2], [79, 32.5], [78.5, 34.5], [77, 35.5], [75, 37], [74.5, 38.5],
  [75, 40.4], [78, 41.3], [80.2, 42.2], [80.2, 45], [82.5, 45.2], [83, 47.2], [85.5, 47], [87.3, 49], [90.5, 47.8], [91, 45.2],
  [95.5, 44.2], [96.4, 42.7], [101.5, 42.5], [105, 41.6], [110, 42.6], [111.9, 43.7], [113, 44.7], [116, 45.8], [117.5, 46.6], [119.8, 46.7],
  [117.5, 49.6], [119.5, 50.3], [120.5, 52.5],
];

/** closed Catmull-Rom spline as an SVG path: coarse points become a soft, hand-drawn coastline */
function blob(pts: [number, number][]) {
  const n = pts.length;
  const p = (i: number) => pts[(i + n) % n];
  let d = `M${p(0)[0].toFixed(1)} ${p(0)[1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const a = p(i - 1), b = p(i), c = p(i + 1), e = p(i + 2);
    d += `C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(1)} ${(c[1] - (e[1] - b[1]) / 6).toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`;
  }
  return d + "Z";
}

export type RouteKey = "chinhoyi" | "harare" | "alberton" | "wenzhou" | "nanjing";
/** small landmarks off the route: the club in Lesotho, and the places I take photographs */
export type StopKey = "lesotho" | "durban" | "capetown" | "chinaphotos";
export type PlaceKey = RouteKey | StopKey;

type Place = {
  title: string;
  body: string;
  city: string;
  sub: string;
  color: string;
  stamp: "round" | "rect" | "hex" | "lens";
  ll: LL;
  box: Box;
  /** label position and the end of the leader line from the pin */
  label: { x: number; y: number; anchor: "start" | "end"; lx: number; ly: number };
  /** when the route reaches it, in seconds */
  at: number;
};

export const places: Record<RouteKey, Place> = {
  chinhoyi: {
    title: "Chinhoyi, Zimbabwe",
    body: "The first mark in the passport: where this route began, before the work had a name or a map.",
    city: "CHINHOYI", sub: "Zimbabwe", color: "#2c7a55", stamp: "hex",
    ll: [30.2, -17.36], box: AF, label: { x: 190, y: 456, anchor: "end", lx: 196, ly: 462 }, at: 1.3,
  },
  harare: {
    title: "Harare, Zimbabwe",
    body: "The capital, about 115 km down the road from Chinhoyi, and the way south out of Zimbabwe.",
    city: "HARARE", sub: "Zimbabwe", color: "#b4631f", stamp: "round",
    ll: [31.05, -17.83], box: AF, label: { x: 238, y: 466, anchor: "start", lx: 234, ly: 472 }, at: 1.55,
  },
  alberton: {
    title: "Alberton, South Africa",
    body: "A South African stop in the record, one of the places that widened the route before the move to China.",
    city: "ALBERTON", sub: "S.A.", color: "#8a3fa0", stamp: "round",
    ll: [28.12, -26.27], box: AF, label: { x: 192, y: 520, anchor: "end", lx: 198, ly: 527 }, at: 1.95,
  },
  wenzhou: {
    title: "Wenzhou, 2021–2025",
    body: "Computer science became a practice here: four years of learning how to turn an idea into something that can run.",
    city: "WENZHOU", sub: "2021", color: "#23489c", stamp: "rect",
    ll: [120.7, 28], box: CN, label: { x: 434, y: 214, anchor: "start", lx: 428, ly: 206 }, at: 5.2,
  },
  nanjing: {
    title: "Nanjing, 2025–now",
    body: "The current stamp: an AI master’s at NJUPT, alongside building Maridali Studio and the work in this portfolio.",
    city: "NANJING", sub: "2025", color: "#c5372c", stamp: "round",
    ll: [118.8, 32.06], box: CN, label: { x: 440, y: 150, anchor: "start", lx: 436, ly: 154 }, at: 5.8,
  },
};

const routeKeys = Object.keys(places) as RouteKey[];
const xy = (k: RouteKey) => at(places[k].box, places[k].ll);

type Stop = {
  title: string;
  body: string;
  city: string;
  sub: string;
  color: string;
  stamp: "lens" | "hex";
  glyph: "lens" | "diamond";
  marks: { ll: LL; box: Box; name: string; side: "l" | "r"; lab?: { x: number; y: number } }[];
  at: number;
};

export const stops: Record<StopKey, Stop> = {
  lesotho: {
    title: "Lesotho",
    body: "I lead the four-person tech team at CYCi, Christian Youth Club International. The country management system we’re building starts its pilot here in 2027.",
    city: "LESOTHO", sub: "CYCi", color: "#1f7a8c", stamp: "hex", glyph: "diamond", at: 2.4,
    marks: [{ ll: [28.25, -29.55], box: AF, name: "Lesotho", side: "l" }],
  },
  durban: {
    title: "Durban, South Africa",
    body: "A camera stop: pictures I’ve taken here.",
    city: "DURBAN", sub: "PHOTOS", color: "#9a6b2f", stamp: "lens", glyph: "lens", at: 2.6,
    marks: [{ ll: [31.03, -29.86], box: AF, name: "Durban", side: "r" }],
  },
  capetown: {
    title: "Cape Town, South Africa",
    body: "Another camera stop: more pictures from along the road.",
    city: "CAPE TOWN", sub: "PHOTOS", color: "#9a6b2f", stamp: "lens", glyph: "lens", at: 2.8,
    marks: [{ ll: [18.42, -33.92], box: AF, name: "Cape Town", side: "l" }],
  },
  chinaphotos: {
    title: "Five cities, one camera",
    body: "Guangzhou, Beijing, Shanghai, Hangzhou and Zhengzhou: cities in China where I’ve taken photographs.",
    city: "CHINA", sub: "5 CITIES", color: "#9a6b2f", stamp: "lens", glyph: "lens", at: 6.3,
    marks: [
      { ll: [113.26, 23.13], box: CN, name: "Guangzhou", side: "l" },
      { ll: [116.4, 39.9], box: CN, name: "Beijing", side: "r" },
      { ll: [121.47, 31.23], box: CN, name: "Shanghai", side: "r", lab: { x: 428, y: 177 } },
      { ll: [120.15, 30.27], box: CN, name: "Hangzhou", side: "r", lab: { x: 428, y: 192 } },
      { ll: [113.65, 34.75], box: CN, name: "Zhengzhou", side: "l" },
    ],
  },
};
const stopKeys = Object.keys(stops) as StopKey[];

const card = (k: PlaceKey): { title: string; body: string; city: string; sub: string; color: string; stamp: "round" | "rect" | "hex" | "lens" } =>
  k in places ? places[k as RouteKey] : stops[k as StopKey];

/** a rubber stamp, drawn from numbers */
export function stampSvg(k: PlaceKey) {
  const { city, sub, color, stamp } = card(k);
  if (stamp === "round")
    return `<svg viewBox="0 0 160 160" width="96" aria-hidden="true"><g fill="none" stroke="${color}" stroke-width="4"><circle cx="80" cy="80" r="72"/><circle cx="80" cy="80" r="50" stroke-width="2"/></g><path id="sa-${k}" d="M24 80a56 56 0 0 1 112 0" fill="none"/><text font-family="Inter,system-ui,sans-serif" font-weight="600" font-size="15" letter-spacing="3" fill="${color}"><textPath href="#sa-${k}" startOffset="50%" text-anchor="middle">${city}</textPath></text><text x="80" y="88" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="700" font-size="21" fill="${color}">${sub}</text></svg>`;
  if (stamp === "lens")
    return `<svg viewBox="0 0 160 160" width="96" aria-hidden="true"><g fill="none" stroke="${color}" stroke-width="4"><circle cx="80" cy="80" r="72"/><circle cx="80" cy="80" r="50" stroke-width="2"/></g><path id="sa-${k}" d="M24 80a56 56 0 0 1 112 0" fill="none"/><text font-family="Inter,system-ui,sans-serif" font-weight="600" font-size="15" letter-spacing="3" fill="${color}"><textPath href="#sa-${k}" startOffset="50%" text-anchor="middle">${city}</textPath></text><g transform="translate(80 78)" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round"><rect x="-23" y="-14" width="46" height="31" rx="5"/><path d="M-9 -14l3-6h12l3 6"/><circle r="9"/><circle r="3" fill="${color}" stroke="none"/></g><text x="80" y="118" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="700" font-size="11" letter-spacing="2" fill="${color}">${sub}</text></svg>`;
  if (stamp === "rect")
    return `<svg viewBox="0 0 210 110" width="116" aria-hidden="true"><rect x="4" y="4" width="202" height="102" rx="10" fill="none" stroke="${color}" stroke-width="4"/><path d="M4 36h202" stroke="${color}" stroke-width="2"/><text x="105" y="27" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="600" font-size="14" letter-spacing="4" fill="${color}">ARRIVED</text><text x="105" y="70" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="700" font-size="25" fill="${color}">${city}</text><text x="105" y="94" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="500" font-size="15" fill="${color}">${sub}</text></svg>`;
  return `<svg viewBox="0 0 180 156" width="100" aria-hidden="true"><path d="M46 6h88l42 72-42 72H46L4 78z" fill="none" stroke="${color}" stroke-width="4"/><text x="90" y="76" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="700" font-size="21" fill="${color}">${city}</text><text x="90" y="102" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="500" font-size="15" fill="${color}">${sub}</text></svg>`;
}

/** the note under the list: the stamp for the chosen place and a line about it */
export const noteHtml = (k: PlaceKey) =>
  `<span class="pp-stamp" style="--c:${card(k).color}">${stampSvg(k)}</span><span class="pp-note-t"><span class="stamp-note-k">${card(k).title}</span><span>${card(k).body}</span></span>`;

/** the ledger on the left page: the degrees, then the two roles that shaped the route */
export const roadRows = [
  education.find((e) => e.title.startsWith("M.S.")),
  education.find((e) => e.title.startsWith("B.S.")),
  experience.find((e) => e.where.startsWith("CYCi")),
  experience.find((e) => e.where.startsWith("Project Antioch")),
]
  .filter((r): r is NonNullable<typeof r> => !!r)
  .map((r) => ({ years: r.years, title: r.title, where: r.where.split(" · ")[0] }));

/**
 * The map: China on top, Africa below, one inked route from Chinhoyi to Nanjing.
 * `state` "play" draws the route in at once (desk); "wait" holds it back until the
 * page adds `play` (About, on scroll). Without motion everything simply shows.
 */
export function roadMapSvg(state: "play" | "wait", selected: PlaceKey = "chinhoyi") {
  const [cx, cy] = xy("chinhoyi"), [hx, hy] = xy("harare"), [ax, ay] = xy("alberton"), [wx, wy] = xy("wenzhou"), [nx, ny] = xy("nanjing");
  const ground = `M${cx.toFixed(1)} ${cy.toFixed(1)}L${hx.toFixed(1)} ${hy.toFixed(1)}C${(hx - 2).toFixed(1)} ${(hy + 14).toFixed(1)} ${(ax + 3).toFixed(1)} ${(ay - 14).toFixed(1)} ${ax.toFixed(1)} ${ay.toFixed(1)}`;
  const arc = `M${ax.toFixed(1)} ${ay.toFixed(1)}C${(ax + 80).toFixed(1)} ${(ay + 62).toFixed(1)} ${(wx - 78).toFixed(1)} ${(wy + 158).toFixed(1)} ${wx.toFixed(1)} ${wy.toFixed(1)}`;
  const last = `M${wx.toFixed(1)} ${wy.toFixed(1)}L${nx.toFixed(1)} ${ny.toFixed(1)}`;

  const af = blob(AFRICA.map((p) => at(AF, p))), cn = blob(CHINA.map((p) => at(CN, p)));
  // little hand-drawn wave marks that bob in the open water
  const waves = [[96, 172], [128, 218], [70, 246], [452, 338], [428, 402], [472, 436], [330, 560]]
    .map(([x, y], i) => `<path class="rm-bob" d="M${x} ${y}q4 -4.5 8 0t8 0t8 0" style="--b:${(1.6 + i * 0.35).toFixed(2)}s"/>`)
    .join("");

  const pins = routeKeys
    .map((k) => {
      const p = places[k], [x, y] = xy(k), l = p.label;
      const here = k === "nanjing";
      return `<g class="rm-pin" data-stamp="${k}" role="button" tabindex="0" aria-label="Read the note for ${p.title}" aria-pressed="${k === selected}" style="--b:${p.at}s;--c:${p.color}">
        <path class="rm-lead" d="M${x.toFixed(1)} ${y.toFixed(1)}L${l.lx} ${l.ly}"/>
        ${here ? `<circle class="rm-ring" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9"/>` : ""}
        <circle class="rm-core" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${k === "harare" || k === "chinhoyi" ? 3.4 : 4.6}"/>
        <circle class="rm-hit" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="13"/>
        <text class="rm-name" x="${l.x}" y="${l.y}" text-anchor="${l.anchor}">${p.city[0]}${p.city.slice(1).toLowerCase()}</text>
        <text class="rm-sub" x="${l.x}" y="${l.y + 13}" text-anchor="${l.anchor}">${p.sub.toUpperCase()}</text>
      </g>`;
    })
    .join("");

  // small landmarks: a diamond for the club in Lesotho, a lens ring for each place I take photographs
  const stopPins = stopKeys
    .map((k) => {
      const st = stops[k];
      const marks = st.marks
        .map((m, i) => {
          const [x, y] = at(m.box, m.ll), tx = m.lab ? m.lab.x : m.side === "r" ? x + 8 : x - 8, ty = m.lab ? m.lab.y : y + 3.6, anchor = m.lab || m.side === "r" ? "start" : "end";
          const glyph =
            st.glyph === "diamond"
              ? `<path class="rm-dia" d="M${x.toFixed(1)} ${(y - 5.4).toFixed(1)}l5.4 5.4l-5.4 5.4l-5.4 -5.4z"/>`
              : `<circle class="rm-lens" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.4"/>`;
          return `<g class="rm-mk" style="--i:${i}">${glyph}<circle class="rm-core rm-mini" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.7"/><circle class="rm-hit" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="8"/>${m.lab ? `<path class="rm-mlead" d="M${x.toFixed(1)} ${y.toFixed(1)}L${(m.lab.x - 3).toFixed(1)} ${(m.lab.y - 4).toFixed(1)}"/>` : ""}<text class="rm-mname" x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="${anchor}">${m.name}</text></g>`;
        })
        .join("");
      return `<g class="rm-stop" data-stamp="${k}" role="button" tabindex="0" aria-label="Read the note for ${st.title}" aria-pressed="${k === selected}" style="--b:${st.at}s;--c:${st.color}">${marks}</g>`;
    })
    .join("");

  return `<svg class="rm ${state}" viewBox="0 0 500 600" role="group" aria-label="A map of the route from Chinhoyi, Zimbabwe, through Harare and Alberton, to Wenzhou and Nanjing in China, with small marks for the club in Lesotho and the places I take photographs">
  <defs>
    <filter id="rm-ink" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" result="w"/>
      <feDisplacementMap in="SourceGraphic" in2="w" scale="3" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="4" result="n"/>
      <feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.2 2.35" result="m"/>
      <feComposite in="d" in2="m" operator="in"/>
    </filter>
    <filter id="rm-rough" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="7" result="w"><animate data-alive attributeName="baseFrequency" values="0.03;0.039;0.03" dur="7s" begin="indefinite" repeatCount="1"/></feTurbulence><feDisplacementMap in="SourceGraphic" in2="w" scale="2.6"/></filter>
    <pattern id="rm-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(38)" x="0"><line x1="0" y1="0" x2="0" y2="7" stroke="#17593f" stroke-opacity=".24" stroke-width="1"/><animate data-alive attributeName="x" values="0;7" keyTimes="0;1" calcMode="spline" keySplines=".25 .5 .3 1" dur="7s" begin="indefinite" fill="freeze"/></pattern>
    <mask id="rm-arcmask" maskUnits="userSpaceOnUse" x="0" y="0" width="500" height="600"><path class="rm-seg rm-mask" pathLength="1" d="${arc}" fill="none" stroke="#fff" stroke-width="6" style="--b:2s;--d:3.1s"/></mask>
    <path id="rm-arc" d="${arc}" fill="none"/>
    <path id="rm-ground" d="${ground}" fill="none"/>
    <path id="rm-last" d="${last}" fill="none"/>
  </defs>
  <g class="rm-waves" fill="none" aria-hidden="true">
    <path class="rm-wave" d="${af}" style="--b:2.6s"/><path class="rm-wave" d="${af}" style="--b:5.2s"/>
    <path class="rm-wave" d="${cn}" style="--b:2.9s"/><path class="rm-wave" d="${cn}" style="--b:5.5s"/>
  </g>
  <g class="rm-seas" fill="none" aria-hidden="true">${waves}</g>
  <g class="rm-fills" aria-hidden="true">
    <path class="rm-shore" d="${cn}"/><path class="rm-shore" d="${af}"/>
    <path class="rm-fill rm-tint" d="${cn}" style="--b:1.05s"/><path class="rm-fill rm-tint" d="${af}" style="--b:.8s"/>
    <path class="rm-fill rm-hatch" d="${cn}" style="--b:1.2s" fill="url(#rm-hatch)"/><path class="rm-fill rm-hatch" d="${af}" style="--b:.95s" fill="url(#rm-hatch)"/>
  </g>
  <g class="rm-lines" filter="url(#rm-rough)" aria-hidden="true">
    <path class="rm-seg rm-coast" pathLength="1" d="${af}" style="--b:0s;--d:1.9s"/>
    <path class="rm-seg rm-coast" pathLength="1" d="${cn}" style="--b:.3s;--d:1.9s"/>
  </g>
  <g class="rm-compass" aria-hidden="true"><g class="rm-needle"><path d="M62 96V40M62 40l-6 13M62 40l6 13"/><text x="62" y="30" text-anchor="middle">N</text></g></g>
  <text class="rm-region" x="266" y="124" text-anchor="middle" aria-hidden="true">CHINA</text>
  <text class="rm-region" x="132" y="404" text-anchor="middle" aria-hidden="true">AFRICA</text>
  <g class="rm-route" fill="none">
    <path class="rm-seg" pathLength="1" d="${ground}" style="--b:1.4s;--d:.55s"/>
    <path class="rm-air" d="${arc}" mask="url(#rm-arcmask)"/>
    <path class="rm-seg" pathLength="1" d="${last}" style="--b:5.1s;--d:.6s"/>
    <text class="rm-km" dy="-7" aria-hidden="true"><textPath href="#rm-arc" startOffset="44%">roughly 13,000 km</textPath></text>
  </g>
  <circle class="rm-dot" r="4.2" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" aria-hidden="true">
    <animateMotion dur=".55s" begin="indefinite" fill="freeze"><mpath href="#rm-ground"/></animateMotion>
    <animateMotion dur="3.1s" begin="indefinite" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".45 .05 .55 .95"><mpath href="#rm-arc"/></animateMotion>
    <animateMotion dur=".6s" begin="indefinite" fill="freeze"><mpath href="#rm-last"/></animateMotion>
  </circle>
  <g class="rm-legend" aria-hidden="true"><circle class="rm-lens" cx="46" cy="592" r="4.4" style="--c:#9a6b2f"/><circle class="rm-core rm-mini" cx="46" cy="592" r="1.7" style="--c:#9a6b2f"/><text x="56" y="596">camera stops</text><path class="rm-dia" d="M156 586.6l5.4 5.4l-5.4 5.4l-5.4 -5.4z" style="--c:#1f7a8c"/><text x="168" y="596">CYCi club</text></g>
  ${pins}
  ${stopPins}
</svg>`;
}

/** Starts the little traveller on the route. Called whenever a map begins to play. */
export function runDot(svg: Element | null) {
  const dot = svg?.querySelector(".rm-dot");
  if (!svg || !dot || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  // the ink wobbles and the hatching drifts while the map draws, then both settle
  svg.querySelectorAll<SVGAnimationElement>("animate[data-alive]").forEach((a) => a.beginElement());
  const m = dot.querySelectorAll("animateMotion") as NodeListOf<SVGAnimationElement>;
  [1.4, 2.0, 5.1].forEach((s, i) => m[i]?.beginElementAt(s));
}

/* ---------------------------------------------------------------- the thud */
/**
 * The stamp lands: the book jolts, ink blooms from the pin that was clicked,
 * and the stamp slams down again. No sound.
 * Call it right after the note has changed.
 */
export function thud(from: EventTarget | null) {
  const el = from as Element | null;
  const book = el?.closest?.(".ppspread");
  if (!book) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (calm) return;

  book.classList.remove("thud");
  void (book as HTMLElement).offsetWidth;
  book.classList.add("thud");

  // the stamp slams down again, even when the same pin is chosen twice
  const st = book.querySelector<SVGElement>(".pp-stamp svg");
  if (st) {
    st.style.animation = "none";
    void st.getBoundingClientRect();
    st.style.animation = "";
  }

  // ink spreads from the pin
  const pin = el?.closest?.("[data-stamp]");
  const core = pin?.querySelector(".rm-core");
  if (pin && core) {
    const ring = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    ring.setAttribute("class", "rm-splash");
    ring.setAttribute("cx", core.getAttribute("cx") ?? "0");
    ring.setAttribute("cy", core.getAttribute("cy") ?? "0");
    ring.setAttribute("r", "6");
    ring.addEventListener("animationend", () => ring.remove());
    pin.append(ring);
  }
}
