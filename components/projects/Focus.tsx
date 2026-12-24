"use client";

import { useEffect, useRef, useState } from "react";

/** Do nothing for twenty seconds while the page tries to tempt you. */

const GOAL = 20;
const BAIT: [number, string, string][] = [
  [2.5, "Messages", "hey are you up?"],
  [5.5, "Video", "You won’t believe what this cat did"],
  [8, "Shop", "Your cart misses you"],
  [10.5, "Game", "Your energy is full again"],
  [13, "Messages", "??"],
  [15, "News", "One simple trick, and 14 others"],
  [17.5, "Browser", "47 tabs are waiting"],
];
const WHY = { move: "You moved.", key: "You pressed a key.", scroll: "You scrolled.", touch: "You touched the screen.", away: "You left the tab." };
type Phase = { at: "idle" | "ready" | "on" | "won" } | { at: "lost"; why: keyof typeof WHY };

export function Focus() {
  const [phase, setPhase] = useState<Phase>({ at: "idle" });
  const [time, setTime] = useState(0);
  const [best, setBest] = useState(0);
  const clock = useRef(0);

  // a moment to let go of the mouse
  useEffect(() => {
    if (phase.at !== "ready") return;
    const id = window.setTimeout(() => { setTime(0); setPhase({ at: "on" }); }, 1600);
    return () => window.clearTimeout(id);
  }, [phase]);

  useEffect(() => {
    if (phase.at !== "on") return;
    const t0 = performance.now(), quit = new AbortController(), on = { signal: quit.signal, passive: true, capture: true };
    const passed = () => Math.min(GOAL, (performance.now() - t0) / 1000);
    const stop = (p: Phase) => { quit.abort(); window.clearInterval(clock.current); const t = passed(); setTime(t); setBest((b) => Math.max(b, t)); setPhase(p); };
    const lose = (why: keyof typeof WHY) => stop({ at: "lost", why });
    clock.current = window.setInterval(() => { const t = passed(); setTime(t); if (t >= GOAL) stop({ at: "won" }); }, 100);
    let from: { x: number; y: number } | null = null;
    window.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; from ??= { x: e.clientX, y: e.clientY }; if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 5) lose("move"); }, on);
    window.addEventListener("pointerdown", (e) => lose(e.pointerType === "mouse" ? "move" : "touch"), on);
    window.addEventListener("wheel", () => lose("scroll"), on);
    window.addEventListener("keydown", () => lose("key"), on);
    document.addEventListener("visibilitychange", () => document.hidden && lose("away"), on);
    return () => { quit.abort(); window.clearInterval(clock.current); };
  }, [phase]);

  const running = phase.at === "on", shut = running || phase.at === "ready" || phase.at === "won";
  const bait = running ? BAIT.filter(([t]) => time >= t && time < t + 2.4) : [];
  const start = () => setPhase({ at: "ready" });

  return (
    <div className="toy toy-focus" data-shut={shut} data-at={phase.at}>
      <div className="fc-door l" aria-hidden="true" /><div className="fc-door r" aria-hidden="true" />
      {bait.map(([t, who, what], i) => (
        <div key={t} className="fc-bait" data-side={BAIT.findIndex((b) => b[0] === t) % 2 ? "r" : "l"} style={{ top: `${14 + ((t * 7 + i) % 5) * 15}%` }} aria-hidden="true"><b>{who}</b>{what}<i>blocked</i></div>
      ))}
      <div className="fc-mid">
        {phase.at === "idle" && <><h3>Do nothing for 20 seconds.</h3><p>Don’t move, scroll, type or switch tabs. The page will try to get you to.</p><button type="button" onClick={start}>Shut the gate</button></>}
        {phase.at === "ready" && <><h3>Hands off.</h3><p>Starting now.</p></>}
        {running && (
          <div className="fc-dial" role="timer" aria-label="Focus timer">
            <svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="90" /><circle className="go" cx="100" cy="100" r="90" pathLength={1} style={{ strokeDashoffset: 1 - time / GOAL }} /></svg>
            <strong>{Math.max(0, Math.ceil(GOAL - time))}</strong>
          </div>
        )}
        {phase.at === "lost" && <><h3>{WHY[phase.why]}</h3><p>You lasted {time.toFixed(1)} seconds. {best > time ? `Your best is ${best.toFixed(1)}. ` : ""}Gates makes this easier by blocking the apps and sites for you.</p><button type="button" onClick={start}>Try again</button></>}
        {phase.at === "won" && <><h3>Twenty seconds of nothing.</h3><p>Seven things tried to interrupt you and none got in. Gates does that for a whole work session.</p><button type="button" onClick={start}>Again</button></>}
        <p className="sr-only" aria-live="polite">{phase.at === "lost" ? `${WHY[phase.why]} ${time.toFixed(1)} seconds.` : phase.at === "won" ? "You did it." : ""}</p>
      </div>
    </div>
  );
}
