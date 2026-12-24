"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

/** Draw a price and fifteen small textbook strategies vote on it, live. */

const N = 120, WARM = 24;

const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };
function ema(p: number[], n: number) { const k = 2 / (n + 1), out = [p[0]]; for (let i = 1; i < p.length; i++) out.push(p[i] * k + out[i - 1] * (1 - k)); return out; }
const vote = (v: number, dead: number) => (v > dead ? 1 : v < -dead ? -1 : 0);

/** Each looks at the price up to and including moment t: 1 buy, -1 sell, 0 wait. */
type Rule = (p: number[], t: number, e: Record<number, number[]>) => number;
const back = (p: number[], t: number, n: number) => p.slice(Math.max(0, t - n + 1), t + 1);
const RULES: [string, Rule][] = [
  ["Fast average", (p, t) => vote(mean(back(p, t, 5)) - mean(back(p, t, 20)), 0.006)],
  ["Slow average", (p, t, e) => vote(e[8][t] - e[21][t], 0.006)],
  ["Above trend", (p, t) => vote(p[t] - mean(back(p, t, 24)), 0.012)],
  ["Momentum", (p, t) => vote(p[t] - p[t - 10], 0.03)],
  ["Quick push", (p, t) => vote(p[t] - p[t - 3], 0.015)],
  ["Breakout", (p, t) => { const b = back(p, t - 1, 20); return p[t] > Math.max(...b) ? 1 : p[t] < Math.min(...b) ? -1 : 0; }],
  ["MACD", (p, t, e) => { const m = (i: number) => e[12][i] - e[24][i]; return vote(m(t) - (m(t - 1) + m(t - 2) + m(t - 3) + m(t - 4)) / 4, 0.0018); }],
  ["Slope", (p, t) => { const b = back(p, t, 12); let s = 0; b.forEach((v, i) => (s += (i - 5.5) * v)); return vote(s / 143, 0.0025); }],
  ["Structure", (p, t) => { const a = back(p, t, 8), b = back(p, t - 8, 8); return Math.min(...a) > Math.min(...b) && Math.max(...a) > Math.max(...b) ? 1 : Math.min(...a) < Math.min(...b) && Math.max(...a) < Math.max(...b) ? -1 : 0; }],
  ["Speeding up", (p, t) => vote(p[t] - 2 * p[t - 5] + p[t - 10], 0.02)],
  ["Pullback", (p, t) => { const up = mean(back(p, t, 10)) - mean(back(p, t, 24)); return up > 0.015 && p[t] > p[t - 1] ? 1 : up < -0.015 && p[t] < p[t - 1] ? -1 : 0; }],
  ["RSI", (p, t) => { let u = 0, d = 0; for (let i = t - 13; i <= t; i++) { const c = p[i] - p[i - 1]; if (c > 0) u += c; else d -= c; } const r = 100 * (u / (u + d || 1)); return u + d < 0.01 ? 0 : r < 28 ? 1 : r > 72 ? -1 : 0; }],
  ["Bollinger", (p, t) => { const b = back(p, t, 20), s = sd(b); return s < 0.004 ? 0 : -vote((p[t] - mean(b)) / s, 2); }],
  ["Stochastic", (p, t) => { const b = back(p, t, 14), lo = Math.min(...b), hi = Math.max(...b), k = (p[t] - lo) / (hi - lo || 1); return hi - lo < 0.02 ? 0 : k < 0.1 ? 1 : k > 0.9 ? -1 : 0; }],
  ["Too far", (p, t) => { const b = back(p, t, 24), s = sd(b); return s < 0.004 ? 0 : -vote((p[t] - mean(b)) / s, 1.9); }],
];

function walk(seed: number) {
  let a = seed * 9301 + 49297;
  const rnd = () => ((a = (a * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const f1 = 0.035 + rnd() * 0.03, f2 = 0.1 + rnd() * 0.08, o = rnd() * 6;
  let j = 0;
  return Array.from({ length: N }, (_, i) => { j = j * 0.86 + (rnd() - 0.5) * 0.05; return Math.min(0.95, Math.max(0.05, 0.5 + 0.24 * Math.sin(i * f1 * 2 + o) + 0.08 * Math.sin(i * f2 * 2 + o * 2) + j)); });
}

function count(price: number[]) {
  const e = { 8: ema(price, 8), 12: ema(price, 12), 21: ema(price, 21), 24: ema(price, 24) };
  return price.map((_, t) => (t < WARM ? RULES.map(() => 0) : RULES.map(([, r]) => r(price, t, e))));
}

export function Votes() {
  const [price, setPrice] = useState(() => walk(4));
  const [need, setNeed] = useState(10);
  const [look, setLook] = useState(N - 1);
  const [drawn, setDrawn] = useState(false);
  const seed = useRef(4);
  const cv = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ i: number; v: number } | null>(null);
  const votes = useMemo(() => count(price), [price]);
  const tally = votes.map((v) => ({ buy: v.filter((x) => x > 0).length, sell: v.filter((x) => x < 0).length }));
  const side = (t: number) => (tally[t].buy >= need ? 1 : tally[t].sell >= need ? -1 : 0);
  // a trade is the first moment enough of them agree
  const trades = tally.map((_, t) => (t && side(t) && side(t) !== side(t - 1) ? side(t) : 0));
  const made = trades.filter(Boolean).length;

  const paint = useCallback(() => {
    const c = cv.current;
    if (!c) return;
    const b = c.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    if (!b.width) return;
    c.width = b.width * dpr; c.height = b.height * dpr;
    const x = c.getContext("2d")!; x.scale(dpr, dpr);
    const X = (i: number) => 14 + (i / (N - 1)) * (b.width - 28), Y = (v: number) => 34 + (1 - v) * (b.height - 68);
    x.strokeStyle = "#ffffff12"; x.lineWidth = 1;
    for (let i = 0; i <= 12; i++) { x.beginPath(); x.moveTo(X((i / 12) * (N - 1)), 0); x.lineTo(X((i / 12) * (N - 1)), b.height); x.stroke(); }
    for (let i = 0; i <= 5; i++) { x.beginPath(); x.moveTo(0, Y(i / 5)); x.lineTo(b.width, Y(i / 5)); x.stroke(); }
    // agreement: a glow behind every moment, brighter the more they agree
    tally.forEach((t, i) => { const m = Math.max(t.buy, t.sell); if (m < 5) return; x.fillStyle = t.buy > t.sell ? "#c9e265" : "#ff8a66"; x.globalAlpha = ((m - 4) / 11) ** 1.5 * 0.5; x.fillRect(X(i - 0.5), 0, X(1) - X(0) + 0.6, b.height); });
    x.globalAlpha = 1;
    x.strokeStyle = "#f4f1e4"; x.lineWidth = 2.4; x.lineJoin = "round"; x.beginPath();
    price.forEach((v, i) => (i ? x.lineTo(X(i), Y(v)) : x.moveTo(X(i), Y(v)))); x.stroke();
    trades.forEach((s, i) => {
      if (!s) return;
      const y = Y(price[i]) + s * 24;
      x.fillStyle = s > 0 ? "#c9e265" : "#ff8a66"; x.beginPath(); x.moveTo(X(i), y - s * 9); x.lineTo(X(i) - 8, y + s * 6); x.lineTo(X(i) + 8, y + s * 6); x.fill();
    });
    x.strokeStyle = "#ffffff66"; x.setLineDash([3, 5]); x.lineWidth = 1; x.beginPath(); x.moveTo(X(look), 0); x.lineTo(X(look), b.height); x.stroke(); x.setLineDash([]);
    x.fillStyle = "#fff"; x.beginPath(); x.arc(X(look), Y(price[look]), 4.5, 0, 7); x.fill();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [price, need, look]);
  useEffect(() => {
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(cv.current!);
    return () => ro.disconnect();
  }, [paint]);

  const spot = (e: React.PointerEvent) => {
    const b = cv.current!.getBoundingClientRect(), c = (v: number, a: number, z: number) => Math.min(z, Math.max(a, v));
    return { i: Math.round(c((e.clientX - b.left - 14) / (b.width - 28), 0, 1) * (N - 1)), v: c(1 - (e.clientY - b.top - 34) / (b.height - 68), 0, 1) };
  };
  const move = (e: React.PointerEvent) => {
    const s = spot(e);
    setLook(Math.max(WARM, s.i));
    const from = last.current;
    if (!from) return;
    setPrice((p) => { const q = p.slice(), a = Math.min(from.i, s.i), b = Math.max(from.i, s.i); for (let i = a; i <= b; i++) { const f = from.i === s.i ? 1 : (i - from.i) / (s.i - from.i); q[i] = from.v + (s.v - from.v) * f; } return q; });
    last.current = s; setDrawn(true);
  };
  const now = votes[look], t = tally[look], s = side(look);

  return (
    <div className="toy toy-votes">
      <canvas
        ref={cv} role="img" aria-label="A price chart you can draw on"
        onPointerDown={(e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} last.current = spot(e); move(e); }}
        onPointerMove={move} onPointerUp={() => (last.current = null)} onPointerCancel={() => (last.current = null)}
      />
      {!drawn && <span className="vt-hint" aria-hidden="true">draw your own price here</span>}
      <ul>
        {RULES.map(([name], i) => <li key={name} data-v={now[i]}><span aria-hidden="true">{now[i] > 0 ? "▲" : now[i] < 0 ? "▼" : "–"}</span>{name}<span className="sr-only">{now[i] > 0 ? ": buy" : now[i] < 0 ? ": sell" : ": wait"}</span></li>)}
      </ul>
      <div className="toy-bar">
        <p><b data-v={s}>{s > 0 ? "Buy" : s < 0 ? "Sell" : "No trade"}</b> {t.buy} say buy, {t.sell} say sell. {made === 1 ? "1 trade" : `${made} trades`} on this chart.</p>
        <label>
          <span>{need} of 15 must agree</span>
          <input type="range" min={5} max={14} value={need} onChange={(e) => setNeed(+e.target.value)} />
        </label>
      </div>
      <div className="toy-keys"><button type="button" onClick={() => { setPrice(walk(++seed.current)); setLook(N - 1); }}>Give me another price</button></div>
    </div>
  );
}
