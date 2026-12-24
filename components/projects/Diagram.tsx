"use client";

import { useEffect, useMemo, useRef, useState } from "react";

/** Plain language in, diagram out. A few grammar rules stand in for the language model. */

type Node = { id: number; label: string; type: "start" | "step" | "if" | "end"; x: number; y: number };
type Edge = { d: string; label?: string; lx?: number; ly?: number; key: string };

const EXAMPLES = [
  ["Signing in", "User signs in, check the password, if it is correct, open the dashboard, otherwise ask again"],
  ["My morning", "Alarm rings, if it is a weekday, get up, otherwise sleep again, make coffee, then open the laptop"],
  ["A pull request", "Push the branch, run the tests, if they pass, ask for review, otherwise fix it and go back, merge, then deploy"],
];
const CELL = 200, NODE_W = 164, NODE_H = 62;

function wrap(s: string, n = 18) {
  const lines: string[] = [];
  s.split(" ").forEach((word) => { const l = lines[lines.length - 1]; if (l !== undefined && (l + " " + word).length <= n) lines[lines.length - 1] = l + " " + word; else lines.push(word); });
  if (lines.length > 3) return [lines[0], lines[1], lines[2].slice(0, n - 1) + "…"];
  return lines.map((l) => (l.length > n + 3 ? l.slice(0, n + 2) + "…" : l));
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** "it is correct" -> "Is it correct?" */
const ask = (s: string) => cap(s.replace(/^(it|he|she|they|the \S+|\S+)\s+(is|are|was|were|has|can)\s+/i, (_, who, verb) => `${verb.toLowerCase()} ${who.toLowerCase() === "i" ? "I" : who} `)) + "?";

function read(text: string) {
  const parts = text.split(/\s*(?:,|;|\.|\n|→|->)\s*|\s+then\s+/i).map((p) => p.trim().replace(/^(?:and\s+then|and|then)\s+/i, "")).filter(Boolean).slice(0, 12);
  const main: { label: string; test?: boolean; no?: { label: string; back: boolean } }[] = [];
  let test = -1;
  for (const p of parts) {
    const no = /^(?:otherwise|or else|else|if not)\b[\s:]*(.*)$/i.exec(p);
    if (no && test >= 0) { if (no[1]) main[test].no = { label: cap(no[1]), back: /\b(again|back|retry|repeat)\b/i.test(no[1]) }; continue; }
    const yes = /^(?:if|when)\s+(.+)$/i.exec(p);
    if (yes) { test = main.length; main.push({ label: ask(yes[1]), test: true }); } else main.push({ label: cap(p) });
  }
  return main;
}

function layout(text: string, across: number) {
  const main = read(text), nodes: Node[] = [], edges: Edge[] = [];
  let y = 60, id = 0;
  const at: Node[] = [];
  for (let r = 0; r * across < main.length; r++) {
    const row = main.slice(r * across, (r + 1) * across), deep = row.some((m) => m.no), gutter = y + (deep ? 172 : 74);
    row.forEach((m, i) => {
      const k = r * across + i, x = CELL * (i + 0.5), type = m.test ? "if" : k === 0 ? "start" : k === main.length - 1 ? "end" : "step";
      const node: Node = { id: id++, label: m.label, type, x, y };
      nodes.push(node); at[k] = node;
      const from = at[k - 1], yes = main[k - 1]?.test ? "yes" : undefined, half = (n: Node) => (n.type === "if" ? 88 : NODE_W / 2);
      if (from && from.y === y) edges.push({ key: `m${k}`, d: `M${from.x + half(from)} ${y}H${x - half(node) - 7}`, label: yes, lx: (from.x + half(from) + x - half(node)) / 2 - 2, ly: y - 8 });
      else if (from) { const g = y - (type === "if" ? 88 : 74); edges.push({ key: `m${k}`, d: `M${from.x + half(from)} ${from.y}h8V${g}H${x}V${y - (type === "if" ? 46 : NODE_H / 2) - 7}`, label: yes, lx: from.x + half(from) - 6, ly: from.y + 40 }); }
      if (m.no) {
        const b: Node = { id: id++, label: m.no.label, type: m.no.back ? "step" : "end", x, y: y + 118 };
        nodes.push(b);
        edges.push({ key: `n${k}`, d: `M${x} ${y + 46}V${b.y - NODE_H / 2 - 7}`, label: "no", lx: x + 16, ly: y + 68 });
        const to = i > 0 ? at[k - 1] : null;
        if (m.no.back) edges.push({ key: `b${k}`, d: to ? `M${x - NODE_W / 2} ${b.y}H${to.x}V${y + (to.type === "if" ? 46 : NODE_H / 2) + 7}` : `M${x - NODE_W / 2} ${b.y}h-10V${y + 24}h22` });
      }
    });
    y = gutter + (main[(r + 1) * across]?.test ? 88 : 74);
    if ((r + 1) * across >= main.length) y = gutter - 20;
  }
  return { main, nodes, edges, height: Math.max(y, 120) };
}

function mermaid(text: string) {
  const main = read(text), q = (s: string) => `"${s.replace(/"/g, "'")}"`;
  const out = ["flowchart LR"];
  main.forEach((m, i) => {
    out.push(`  n${i}${m.test ? `{${q(m.label)}}` : `[${q(m.label)}]`}`);
    if (i) out.push(`  n${i - 1} -->${main[i - 1].test ? "|yes|" : ""} n${i}`);
    if (m.no) { out.push(`  x${i}[${q(m.no.label)}]`, `  n${i} -->|no| x${i}`); if (m.no.back) out.push(`  x${i} --> n${Math.max(0, i - 1)}`); }
  });
  return out.join("\n");
}

export function Diagram() {
  const [text, setText] = useState(EXAMPLES[0][1]);
  const [across, setAcross] = useState(4);
  const [copied, setCopied] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setAcross(e.contentRect.width < 520 ? 2 : 4));
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);
  const { nodes, edges, height, main } = useMemo(() => layout(text, across), [text, across]);

  return (
    <div className="toy toy-plan" ref={box}>
      <label>
        <span>Describe any process. Commas, “then”, “if” and “otherwise” do the work.</span>
        <textarea value={text} maxLength={320} rows={2} spellCheck={false} onChange={(e) => { setText(e.target.value); setCopied(false); }} />
      </label>
      <svg viewBox={`0 0 ${across * CELL} ${height}`} role="img" aria-label={`Diagram: ${main.map((m) => m.label).join(", ")}`}>
        <defs><marker id="plan-tip" viewBox="0 0 8 8" refX="1.5" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#3b4cc0" /></marker></defs>
        {edges.map((e) => (
          <g key={e.key + e.d}>
            <path className="pl-edge" d={e.d} pathLength={1} />
            <path d={e.d} className="pl-tip" markerEnd="url(#plan-tip)" />
            {e.label && <text className="pl-yn" x={e.lx} y={e.ly} textAnchor="middle">{e.label}</text>}
          </g>
        ))}
        {nodes.map((n) => {
          const lines = wrap(n.label, n.type === "if" ? 14 : 18);
          return (
            <g key={n.id + n.type} className={`pl-node pl-${n.type}`} style={{ transformOrigin: `${n.x}px ${n.y}px`, animationDelay: `${n.id * 45}ms` }}>
              {n.type === "if" ? <path d={`M${n.x} ${n.y - 46}L${n.x + 88} ${n.y}L${n.x} ${n.y + 46}L${n.x - 88} ${n.y}Z`} /> : <rect x={n.x - NODE_W / 2} y={n.y - NODE_H / 2} width={NODE_W} height={NODE_H} rx={n.type === "step" ? 3 : NODE_H / 2} />}
              <text x={n.x} y={n.y + 5 - (lines.length - 1) * 8.5} textAnchor="middle">{lines.map((l, i) => <tspan key={i} x={n.x} dy={i ? 17 : 0}>{l}</tspan>)}</text>
            </g>
          );
        })}
      </svg>
      <div className="toy-keys">
        {EXAMPLES.map(([name, t]) => <button key={name} type="button" onClick={() => { setText(t); setCopied(false); }}>{name}</button>)}
        <button type="button" className="quiet" onClick={() => navigator.clipboard?.writeText(mermaid(text)).then(() => setCopied(true), () => {})}>{copied ? "Copied" : "Copy as Mermaid"}</button>
      </div>
    </div>
  );
}
