"use client";

import { useEffect, useRef } from "react";
import { animate, stagger } from "animejs";

/**
 * Fades its `[data-r]` descendants up into place the first time the section
 * scrolls into view. Without JS (or with reduced motion) everything is visible.
 */
export function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const items = Array.from(el.querySelectorAll<HTMLElement>("[data-r]"));
    items.forEach((i) => (i.style.opacity = "0"));

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        animate(items, {
          opacity: [0, 1],
          y: [24, 0],
          duration: 1400,
          delay: stagger(90),
          ease: "outExpo",
        });
      },
      { threshold: 0.18 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
