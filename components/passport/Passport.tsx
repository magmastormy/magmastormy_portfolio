"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { noteHtml, roadMapSvg, roadRows, runDot, thud, type PlaceKey } from "./road";
import "./passport.css";

/**
 * "The road so far" as a passport book: the ledger on the left page, the inked
 * map on the right. The route draws itself in the first time the book scrolls
 * into view; tapping a pin stamps its note.
 */
export function Passport() {
  const [key, setKey] = useState<PlaceKey>("chinhoyi");
  const book = useRef<HTMLDivElement>(null);
  const map = useRef<HTMLDivElement>(null);
  const svg = useMemo(() => roadMapSvg("wait"), []);

  useEffect(() => {
    const el = map.current;
    if (!el) return;
    const rm = el.querySelector(".rm");
    if (!rm) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        rm.classList.replace("wait", "play");
        runDot(rm);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    map.current?.querySelectorAll("[data-stamp]").forEach((p) => p.setAttribute("aria-pressed", String(p.getAttribute("data-stamp") === key)));
  }, [key]);

  const pick = (t: EventTarget | null) => {
    const k = (t as Element | null)?.closest?.("[data-stamp]")?.getAttribute("data-stamp") as PlaceKey | null | undefined;
    if (k) {
      setKey(k);
      thud(t);
    }
  };

  return (
    <div ref={book} className="ppspread">
      <div className="pp-left">
        <h2 className="text-4xl">The road so far</h2>
        <ol>
          {roadRows.map((r) => (
            <li key={r.title + r.years}>
              <span>{r.years}</span>
              <div>
                <b>{r.title}</b>
                <span>{r.where}</span>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-5 text-sm">
          <Link className="more" href="#experience">
            All of it, in detail
          </Link>
        </p>
      </div>
      <div
        className="pp-right"
        onClick={(e) => pick(e.target)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            pick(e.target);
          }
        }}
      >
        <div className="pp-map" ref={map} dangerouslySetInnerHTML={{ __html: svg }} />
        <aside className="stamp-note" data-stamp-note aria-live="polite" dangerouslySetInnerHTML={{ __html: noteHtml(key) }} />
      </div>
    </div>
  );
}
