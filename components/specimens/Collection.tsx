"use client";

import { useEffect, useRef, useState } from "react";
import { animate, stagger } from "animejs";
import type { Specimen } from "@/app/content";
import { paintSpecimenParts, type SpecimenParts } from "./species";

/** Entomologist's pin: a glossy head and a shaft whose shadow falls down-right. */
function Pin() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 40 40"
      className="pointer-events-none absolute left-1/2 top-[47%] h-[7%] w-[7%] -translate-x-1/2 -translate-y-1/2"
    >
      <defs>
        <radialGradient id="pinHead" cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#9a9a9a" />
          <stop offset="0.35" stopColor="#2b2b2b" />
          <stop offset="1" stopColor="#0c0c0c" />
        </radialGradient>
      </defs>
      <line x1="20" y1="20" x2="34" y2="32" stroke="#000" strokeOpacity="0.18" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="20" cy="20" r="6.5" fill="url(#pinHead)" />
      <circle cx="18" cy="17.6" r="1.6" fill="#fff" opacity="0.75" />
    </svg>
  );
}

/**
 * A specimen that is still alive: its wings hinge in 3D on the pin and slowly
 * open and close (each at its own pace), and flutter when you hover. Pure CSS
 * animations on two images, so it all runs on the compositor.
 */
function LiveSpecimen({ parts, alt, index }: { parts: SpecimenParts; alt: string; index: number }) {
  // deterministic per specimen, so the collection never breathes in unison
  const dur = 5.2 + ((index * 1.7) % 3.1);
  const delay = -((index * 2.3) % dur);
  const timing = { animationDuration: `${dur}s`, animationDelay: `${delay}s` };
  const shadow = "[filter:drop-shadow(0_10px_9px_rgba(40,28,18,0.16))]";
  return (
    <div
      role="img"
      aria-label={alt}
      className="absolute inset-0 transition-transform duration-700 ease-[cubic-bezier(.2,.7,.2,1)] [perspective:1100px] group-hover:-translate-y-2"
    >
      <div className="absolute inset-0 [transform-style:preserve-3d]">
        <div className="specimen-wing-l absolute left-0 top-0 h-full w-1/2" style={timing}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={parts.wing} alt="" draggable={false} className={`h-full w-full select-none ${shadow}`} />
        </div>
        <div className="specimen-wing-r absolute right-0 top-0 h-full w-1/2" style={timing}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={parts.wing} alt="" draggable={false} className={`h-full w-full -scale-x-100 select-none ${shadow}`} />
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={parts.body}
          alt=""
          draggable={false}
          className={`absolute inset-0 h-full w-full select-none [transform:translateZ(2px)] ${shadow}`}
        />
      </div>
    </div>
  );
}

function useSpecimenImages(items: Specimen[], rootRef: React.RefObject<HTMLElement | null>) {
  const [srcs, setSrcs] = useState<(SpecimenParts | null)[]>(() => items.map(() => null));

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    let cancelled = false;
    const made: string[] = [];

    // paint only once the collection is about to be seen, one species at a time
    const io = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        const px = Math.round(Math.min(900, 520 * Math.min(window.devicePixelRatio || 1, 1.5)));
        for (let i = 0; i < items.length; i++) {
          if (cancelled) return;
          // let the page breathe between species so scrolling stays smooth
          await new Promise((r) => ("requestIdleCallback" in window ? requestIdleCallback(() => r(null), { timeout: 600 }) : setTimeout(r, 60)));
          try {
            const url = await paintSpecimenParts(items[i].look, px);
            made.push(url.full, url.wing, url.body);
            if (cancelled) return;
            setSrcs((prev) => prev.map((s, j) => (j === i ? url : s)));
          } catch (err) {
            console.error("[collection] could not paint", items[i].title, err);
          }
        }
      },
      { rootMargin: "60% 0px" },
    );
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
      made.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [items, rootRef]);

  return srcs;
}

export function Collection({ items }: { items: Specimen[] }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const srcs = useSpecimenImages(items, rootRef);
  const [open, setOpen] = useState<number | null>(null);
  const originRef = useRef<HTMLElement | null>(null);

  return (
    <div ref={rootRef}>
      <ul className="mt-14 grid grid-cols-1 gap-x-10 gap-y-16 sm:grid-cols-2">
        {items.map((s, i) => (
          <li key={s.title} data-r>
            <button
              type="button"
              onClick={(e) => {
                originRef.current = e.currentTarget.querySelector("[data-specimen]");
                setOpen(i);
              }}
              className="group block w-full text-left"
              aria-label={`Open ${s.title}`}
            >
              <div data-specimen className="relative mx-auto aspect-square w-[78%] max-w-[340px]">
                {srcs[i] ? (
                  <LiveSpecimen parts={srcs[i]!} alt={`${s.latin}, the specimen for ${s.title}`} index={i} />
                ) : (
                  <span className="absolute inset-0 grid place-items-center text-[10px] uppercase tracking-[0.3em] text-neutral-300">
                    mounting…
                  </span>
                )}
                {srcs[i] && <Pin />}
              </div>
              <div className="mt-6 text-center">
                <p className="font-display text-[22px] italic leading-tight text-neutral-900">{s.latin}</p>
                <p className="mt-2 text-[10px] uppercase tracking-[0.28em] text-neutral-400">
                  {s.title} <span className="mx-1.5">·</span> {s.kind} <span className="mx-1.5">·</span> {s.year}
                </p>
                <p className="mx-auto mt-3 max-w-[38ch] text-[13px] leading-relaxed text-neutral-600">{s.summary}</p>
              </div>
            </button>
          </li>
        ))}
      </ul>

      {open !== null && (
        <CaseStudy
          item={items[open]}
          src={srcs[open]?.full ?? null}
          origin={originRef.current}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}

function CaseStudy({
  item,
  src,
  origin,
  onClose,
}: {
  item: Specimen;
  src: string | null;
  origin: HTMLElement | null;
  onClose: () => void;
}) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const figRef = useRef<HTMLDivElement>(null);
  const closing = useRef(false);

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    const sheet = sheetRef.current;
    if (!sheet) return onClose();
    animate(sheet, { opacity: [1, 0], duration: 420, ease: "inQuad", onComplete: onClose });
  };

  useEffect(() => {
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);

    const sheet = sheetRef.current;
    const fig = figRef.current;
    if (sheet && fig) {
      sheet.querySelector<HTMLElement>("[data-close]")?.focus();
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!reduce) {
        animate(sheet, { opacity: [0, 1], duration: 360, ease: "outQuad" });
        // lift the specimen off its pin: fly from its spot in the grid to here
        if (origin) {
          const a = origin.getBoundingClientRect();
          const b = fig.getBoundingClientRect();
          animate(fig, {
            x: [a.left + a.width / 2 - (b.left + b.width / 2), 0],
            y: [a.top + a.height / 2 - (b.top + b.height / 2), 0],
            scale: [a.width / b.width, 1],
            rotate: [0, -6, 0],
            duration: 1200,
            ease: "outExpo",
          });
        }
        animate(sheet.querySelectorAll("[data-c]"), {
          opacity: [0, 1],
          y: [18, 0],
          duration: 1100,
          delay: stagger(70, { start: 260 }),
          ease: "outExpo",
        });
      }
    }
    return () => {
      document.documentElement.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={sheetRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${item.title} case study`}
      className="fixed inset-0 z-50 overflow-y-auto bg-white"
    >
      <button
        type="button"
        data-close
        onClick={close}
        className="fixed right-6 top-6 z-10 text-[10px] uppercase tracking-[0.3em] text-neutral-500 transition-colors hover:text-neutral-900 md:right-10 md:top-10"
      >
        Close <span aria-hidden="true">✕</span>
      </button>

      <div className="mx-auto grid min-h-full max-w-6xl items-center gap-12 px-6 py-24 md:grid-cols-[1.05fr_1fr] md:gap-20 md:px-12">
        <div ref={figRef} className="relative mx-auto aspect-square w-full max-w-[520px]">
          {src && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src}
              alt={item.latin}
              className="absolute inset-0 h-full w-full select-none [filter:drop-shadow(0_30px_26px_rgba(40,28,18,0.18))]"
              draggable={false}
            />
          )}
        </div>

        <div>
          <p data-c className="text-[10px] uppercase tracking-[0.3em] text-neutral-400">
            {item.kind} <span className="mx-1.5">·</span> {item.year}
          </p>
          <h3 data-c className="font-display mt-6 text-4xl tracking-[-0.02em] text-neutral-900 md:text-5xl">
            {item.title}
          </h3>
          <p data-c className="font-display mt-2 text-lg italic text-neutral-500">
            {item.latin}
          </p>
          <p data-c className="mt-8 max-w-[48ch] text-[15px] leading-[1.75] text-neutral-700">
            {item.summary}
          </p>
          <ul className="mt-8 max-w-[52ch] space-y-3">
            {item.notes.map((n) => (
              <li key={n} data-c className="flex gap-4 text-[14px] leading-relaxed text-neutral-600">
                <span aria-hidden="true" className="mt-[0.7em] h-px w-4 shrink-0 bg-neutral-300" />
                {n}
              </li>
            ))}
          </ul>
          <dl data-c className="mt-10 grid max-w-[52ch] grid-cols-[6rem_1fr] gap-y-3 border-t border-neutral-200 pt-6 text-[13px]">
            <dt className="text-[10px] uppercase tracking-[0.26em] text-neutral-400">Role</dt>
            <dd className="text-neutral-700">{item.role}</dd>
            <dt className="text-[10px] uppercase tracking-[0.26em] text-neutral-400">Built with</dt>
            <dd className="text-neutral-700">{item.stack.join(" · ")}</dd>
          </dl>
          {item.href && (
            <a
              data-c
              href={item.href}
              className="mt-10 inline-block border-b border-neutral-900 pb-1 text-sm transition-opacity hover:opacity-60"
            >
              Visit project
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
