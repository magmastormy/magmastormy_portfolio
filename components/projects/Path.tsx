"use client";

import { useEffect, useRef } from "react";
import type { Specimen } from "@/app/content";

/** One thing followed through the system, from one end to the other. It only runs while it is on screen. */
export function Path({ title, stops, back }: NonNullable<Specimen["path"]>) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-on", e.isIntersecting), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} data-r className="path" data-back={back ? "" : undefined} style={{ "--n": stops.length } as React.CSSProperties}>
      <h3>{title}</h3>
      <div className="path-line">
      <ol>
        {stops.map((s, i) => (
          <li key={s.name} data-kind={s.kind} style={{ "--i": i } as React.CSSProperties}>
            <i aria-hidden="true" />
            <b>{s.name}</b>
            <small>{s.note}</small>
          </li>
        ))}
      </ol>
      <span aria-hidden="true" className="path-run" />
      {back && <p className="path-back" data-route={`${stops[back.from].name} No: back to “${stops[back.to].name}”.`} style={{ "--from": back.from, "--to": back.to } as React.CSSProperties}><span>{back.note}</span></p>}
      </div>
    </div>
  );
}
