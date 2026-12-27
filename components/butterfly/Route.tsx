"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { flight, onFlight } from "./flight";

type Pt = { x: number; y: number };

/** A smooth curve through points (Catmull–Rom), sampled to a polyline. */
function smooth(pts: Pt[], per = 18): Pt[] {
  if (pts.length < 2) return pts;
  const out: Pt[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let s = 0; s < per; s++) {
      const t = s / per;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) });
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

type Geometry = { d: string; length: number; ys: number[]; lens: number[]; nodes: Pt[]; end: Pt; height: number };

/**
 * The migration route. The butterfly perches beside each section; this draws
 * the route between those perches down the empty right margin, page by page.
 * The road ahead is faint, the road already flown is drawn up to the
 * butterfly, and it ends in an open ring: the next stop isn't known yet.
 * No labels — the journey is told by the line alone. Desktop only.
 */
export function Route() {
  const pathname = usePathname();
  const [geo, setGeo] = useState<Geometry | null>(null);
  const flownRef = useRef<SVGPathElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const nodesRef = useRef<SVGGElement>(null);
  const circlesRef = useRef<Element[]>([]);

  // measure the perches and lay out the route
  useEffect(() => {
    let raf = 0;
    const measure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (window.innerWidth < 768) return setGeo(null);
        const sy = window.scrollY;
        const anchors = Array.from(document.querySelectorAll<HTMLElement>("[data-perch]"))
          .map((el) => el.getBoundingClientRect())
          .filter((r) => r.width > 0)
          .map((r) => ({ x: r.left + r.width / 2, y: r.top + sy + r.height / 2 + 60 }));
        if (anchors.length < 2) return setGeo(null);

        // gentle sway between stops, like a real flight path
        const pts: Pt[] = [];
        anchors.forEach((a, i) => {
          pts.push(a);
          const b = anchors[i + 1];
          if (b) pts.push({ x: (a.x + b.x) / 2 + (i % 2 ? 26 : -26), y: (a.y + b.y) / 2 });
        });
        const last = anchors[anchors.length - 1];
        const end = { x: last.x + 34, y: last.y + 150 };
        pts.push({ x: last.x + 30, y: last.y + 80 }, end);

        const line = smooth(pts);
        const lens = [0];
        for (let i = 1; i < line.length; i++) {
          lens.push(lens[i - 1] + Math.hypot(line[i].x - line[i - 1].x, line[i].y - line[i - 1].y));
        }
        const d = line.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("");
        circlesRef.current = Array.from(nodesRef.current?.querySelectorAll("circle") ?? []);
        setGeo({
          d,
          length: lens[lens.length - 1],
          ys: line.map((p) => p.y),
          lens,
          nodes: anchors,
          end,
          height: document.documentElement.scrollHeight,
        });
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    window.addEventListener("resize", measure);
    const late = window.setTimeout(measure, 1200); // fonts / reveal animations settle
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", measure);
      window.clearTimeout(late);
    };
  }, [pathname]);

  // follow the butterfly: draw the route flown so far up to where it is now
  useEffect(() => {
    if (!geo) return;
    let lastLen = -1;
    return onFlight(() => {
      const svg = svgRef.current;
      const flown = flownRef.current;
      if (!svg || !flown) return;
      svg.style.opacity = String(Math.max(0, (flight.perched - 0.6) / 0.4));
      const y = window.scrollY + flight.y;
      let i = 0;
      while (i < geo.ys.length - 1 && geo.ys[i] < y) i++;
      const len = geo.lens[i];
      if (Math.abs(len - lastLen) < 0.5) return;
      lastLen = len;
      flown.style.strokeDashoffset = String(geo.length - len);
      circlesRef.current.forEach((c) => {
        // the stop it is resting at counts as reached (it sits just below the butterfly)
        const node = c as HTMLElement;
        node.classList.toggle("is-passed", Number(node.dataset.y) <= y + 70);
      });
    });
  }, [geo]);

  if (!geo) return null;
  return (
    <svg
      ref={svgRef}
      aria-hidden="true"
      className="pointer-events-none absolute left-0 top-0 z-10 hidden w-full md:block"
      style={{ height: geo.height, opacity: 0, mixBlendMode: "difference", ["--ink" as string]: "214 208 200" }}
    >
      <defs>
        <mask id="route-flown" maskUnits="userSpaceOnUse">
          <path
            ref={flownRef}
            d={geo.d}
            fill="none"
            stroke="#fff"
            strokeWidth="12"
            strokeDasharray={`${geo.length} ${geo.length}`}
            strokeDashoffset={geo.length}
          />
        </mask>
      </defs>
      {/* the road ahead, barely there */}
      <path d={geo.d} fill="none" style={{ stroke: "rgb(var(--ink))" }} strokeOpacity="0.16" strokeWidth="2" strokeLinecap="round" strokeDasharray="0.1 8" />
      {/* the road already flown */}
      <path
        d={geo.d}
        fill="none"
        style={{ stroke: "rgb(var(--ink))" }}
        strokeOpacity="0.55"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeDasharray="0.1 8"
        mask="url(#route-flown)"
      />
      {/* stops */}
      <g ref={nodesRef}>
        {geo.nodes.map((n) => (
          <circle key={`${n.x}-${n.y}`} data-y={n.y} cx={n.x} cy={n.y} r="2.6" className="route-node" />
        ))}
      </g>
      {/* next stop: unknown */}
      <g transform={`translate(${geo.end.x} ${geo.end.y})`}>
        <circle r="6" className="route-next" />
      </g>
    </svg>
  );
}
