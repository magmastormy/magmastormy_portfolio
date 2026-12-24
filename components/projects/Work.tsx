"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { specimens, type Specimen } from "@/app/content";
import { Reveal } from "@/components/Reveal";
import { CaseStudy, useSpecimenImages } from "@/components/specimens/Collection";
import { Label, Perch, column } from "@/components/ui";
import { Diagram } from "./Diagram";
import { Focus } from "./Focus";
import { Ledger } from "./Ledger";
import { ShowOne } from "./ShowOne";
import { Votes } from "./Votes";
import "./projects.css";

/** The toy for each main project, and plainly what in it is real. */
const TOYS: Record<NonNullable<Specimen["toy"]>, { Toy: React.ComponentType; truth: string }> = {
  segment: { Toy: ShowOne, truth: "This really runs in your browser, but it only compares colour. The research builds on what large pretrained vision models see." },
  diagram: { Toy: Diagram, truth: "A few grammar rules stand in for the AI here. Architect Pro reads free text, long essays and code." },
  votes: { Toy: Votes, truth: "Fifteen textbook strategies on a price you made up. They aren’t the ones in the EA, and it isn’t trading advice." },
  focus: { Toy: Focus, truth: "Only a game: nothing on your computer is blocked." },
  ledger: { Toy: Ledger, truth: "The signatures are real, made with a key your browser just generated. The money isn’t." },
};

const main = specimens.filter((s) => s.toy);
const rest = specimens.filter((s) => !s.toy);
/** the order they are met on the page, so next and previous in a case study follow it */
const items = [...main, ...rest];
const num = (n: number) => String(n).padStart(2, "0");

export function Work() {
  const root = useRef<HTMLDivElement>(null);
  const srcs = useSpecimenImages(items, root);
  const [open, setOpen] = useState<number | null>(null);
  const origin = useRef<HTMLElement | null>(null);
  const read = (i: number) => (e: React.MouseEvent<HTMLElement>) => {
    origin.current = e.currentTarget.closest("[data-project]")?.querySelector<HTMLElement>("[data-specimen]") ?? null;
    setOpen(i);
  };
  const pinned = (i: number) => (
    // eslint-disable-next-line @next/next/no-img-element
    <span data-specimen className="pj-pin">{srcs[i] && <img src={srcs[i]!.full} alt="" draggable={false} />}</span>
  );

  return (
    <div ref={root}>
      {main.map((s, i) => {
        const { Toy, truth } = TOYS[s.toy!];
        return (
          <section key={s.title} data-section data-project data-label={s.short ?? s.title} className="relative z-10 py-12 md:py-16">
            <Reveal className={column}>
              <Perch />
              <Label n={num(i + 2)}>{s.kind}</Label>
              <div data-r className="pj-head">
                <div>
                  <h2 className="font-display">{s.title}</h2>
                  <p>{s.summary}</p>
                </div>
                {pinned(i)}
              </div>
              <div data-r><Toy /></div>
              <div data-r className="pj-foot">
                <p>{truth}</p>
                <span>
                  <button type="button" onClick={read(i)} aria-label={`Read about ${s.title}`}>How it’s built</button>
                  {(s.href || s.repo) && <a href={s.href ?? s.repo} target="_blank" rel="noopener noreferrer">{s.href ? "See it live" : "The code"} <span aria-hidden="true">↗</span></a>}
                </span>
              </div>
            </Reveal>
          </section>
        );
      })}

      <section data-section data-label="More projects" className="relative z-10 py-12 md:py-16">
        <Reveal className={column}>
          <Perch />
          <Label n={num(main.length + 2)}>More projects</Label>
          <ul className="pj-list">
            {rest.map((s, i) => (
              <li key={s.title} data-r data-project>
                <button type="button" onClick={read(main.length + i)}>
                  {pinned(main.length + i)}
                  <span className="pj-t"><b className="font-display">{s.title}</b>{s.summary}</span>
                  <span className="pj-y">{s.year}</span>
                </button>
              </li>
            ))}
          </ul>
        </Reveal>
      </section>

      {/* rendered at the top of the page so no section's layering can trap it beneath the butterfly */}
      {open !== null && createPortal(<CaseStudy items={items} srcs={srcs} index={open} onIndex={setOpen} origin={origin.current} onClose={() => setOpen(null)} />, document.body)}
    </div>
  );
}
