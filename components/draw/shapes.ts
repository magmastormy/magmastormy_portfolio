/** Drawings to show it, for anyone who would rather watch. Specimen units, left half of the page. */
export type Stroke = [number, number][];

const poly = (pts: Stroke, per = 9): Stroke => pts.flatMap((a, i) => {
  const b = pts[i + 1];
  return b ? Array.from({ length: per }, (_, k): [number, number] => [a[0] + ((b[0] - a[0]) * k) / per, a[1] + ((b[1] - a[1]) * k) / per]) : [a];
});
/** A smooth line through the points. */
const curve = (p: Stroke, per = 10): Stroke => p.slice(0, -1).flatMap((b, i) => {
  const a = p[Math.max(0, i - 1)], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
  return Array.from({ length: per }, (_, k): [number, number] => {
    const t = k / per, f = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
    return [f(0), f(1)];
  });
}).concat([p[p.length - 1]]);
const star = Array.from({ length: 11 }, (_, i): [number, number] => {
  const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 125 : 300;
  return [310 + Math.cos(a) * r, 520 + Math.sin(a) * r];
});

export const shapes: { label: string; strokes: Stroke[] }[] = [
  {
    label: "a swallowtail",
    strokes: [
      curve([[584, 592], [470, 430], [330, 270], [190, 160], [96, 130], [82, 190], [120, 340], [160, 480], [200, 590], [330, 612], [470, 612], [584, 604]]),
      curve([[582, 646], [430, 630], [270, 650], [180, 720], [178, 830], [240, 930], [290, 990], [286, 1080], [300, 1140], [336, 1130], [342, 1050], [370, 1000], [450, 960], [520, 860], [582, 670]]),
    ],
  },
  { label: "one line", strokes: [curve([[584, 592], [500, 420], [390, 260], [270, 170], [180, 170], [150, 250]])] },
  { label: "a star", strokes: [poly(star)] },
  {
    label: "a cat",
    strokes: [
      curve([[560, 640], [470, 720], [330, 740], [200, 700], [130, 590], [128, 470], [150, 380]]),
      poly([[150, 380], [130, 210], [250, 300]]),
      curve([[250, 300], [330, 284], [410, 300]]),
      poly([[410, 300], [520, 200], [530, 380]]),
      curve([[530, 380], [566, 470], [572, 560], [560, 640]]),
    ],
  },
];
