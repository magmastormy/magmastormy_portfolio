"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { nav } from "@/app/content";
import "./site-nav.css";

/** The way between pages: a paper slip that stays in the same spot on all of them. */
export function SiteNav() {
  const pathname = usePathname();
  return (
    <nav className="site-nav" aria-label="Main">
      {nav.map((item) => {
        const here = item.href === pathname;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={here ? "page" : undefined}
            onClick={(e) => {
              if (!here) return;
              e.preventDefault();
              const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
              window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
            }}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
