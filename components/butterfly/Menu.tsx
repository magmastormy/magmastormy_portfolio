"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Shadows_Into_Light } from "next/font/google";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { nav } from "@/app/content";
import { followSystem, onTheme, setTheme } from "@/lib/theme";
import { carried } from "./flight";
import { CHANGED, freeButterfly, visitorButterfly } from "@/lib/visitor-butterfly";
import "./menu.css";

// the same handwriting as the labels on the desk
const hand = Shadows_Into_Light({ subsets: ["latin"], weight: "400", variable: "--font-hand", display: "swap" });

const sectionEls = () => Array.from(document.querySelectorAll<HTMLElement>("[data-section]"));

/**
 * The way around the site, on every page: a butterfly sitting on a tag that
 * says "menu". Hover, tap or press Enter to open it.
 */
export function Menu() {
  const pathname = usePathname();
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef(0);
  const holdTimer = useRef(0);
  const swallowClick = useRef(false);
  // opened by a click or tap: it stays until it is dismissed, not until the mouse leaves
  const pinned = useRef(false);

  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [secs, setSecs] = useState<string[]>([]);
  const [active, setActive] = useState(-1);
  const [theirs, setTheirs] = useState<string | null>(null);
  const [wing, setWing] = useState("/table/menu-wing.webp");

  const close = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    pinned.current = false;
    setOpen(false);
  }, []);
  const hoverIn = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    setOpen(true);
  }, []);
  const hoverOut = useCallback(() => {
    window.clearTimeout(holdTimer.current);
    window.clearTimeout(closeTimer.current);
    if (!pinned.current) closeTimer.current = window.setTimeout(close, 320);
  }, [close]);

  useEffect(() => {
    carried.anchor = rootRef.current;
    const stopFollowing = followSystem();
    const stopWatching = onTheme(setDark);
    return () => {
      carried.anchor = null;
      stopFollowing();
      stopWatching();
    };
  }, []);

  useEffect(close, [pathname, close]);

  // a butterfly the visitor drew sits on the tag as well
  useEffect(() => {
    const look = () => {
      const b = visitorButterfly();
      setTheirs(b?.name ?? null);
      if (b) setWing(b.small);
    };
    look();
    window.addEventListener(CHANGED, look);
    return () => window.removeEventListener(CHANGED, look);
  }, []);

  useEffect(() => {
    carried.open = open;
    const root = rootRef.current;
    const panel = panelRef.current;
    if (!open || !root || !panel) return;

    // beside the butterfly, but never past the top or bottom of the window
    const place = () => {
      const y = root.getBoundingClientRect().top;
      const h = panel.offsetHeight;
      const top = Math.max(16, Math.min(y - h / 2, window.innerHeight - h - 16));
      panel.style.setProperty("--top", `${top - y}px`);
    };
    const locate = () => {
      const els = sectionEls();
      setActive(els.findLastIndex((el) => el.getBoundingClientRect().top <= window.innerHeight * 0.45));
    };
    setSecs(sectionEls().map((el) => el.dataset.label ?? ""));
    locate();
    const raf = requestAnimationFrame(place); // after the sections are in

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      if (panel.contains(document.activeElement)) buttonRef.current?.focus();
      close();
    };
    const onPress = (e: PointerEvent) => {
      if (!root.contains(e.target as Node)) close();
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onPress, true);
    window.addEventListener("scroll", locate, { passive: true });
    window.addEventListener("resize", place);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onPress, true);
      window.removeEventListener("scroll", locate);
      window.removeEventListener("resize", place);
    };
  }, [open, close]);

  const glideTo = (top: number) => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
    close();
  };

  return (
    <div
      ref={rootRef}
      className={`bmenu ${hand.variable}`}
      data-open={open || undefined}
      onPointerEnter={(e) => e.pointerType === "mouse" && hoverIn()}
      onPointerLeave={(e) => e.pointerType === "mouse" && hoverOut()}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) close();
      }}
    >
      <span className="bmenu-scrim" aria-hidden="true" onClick={close} />
      <button
        ref={buttonRef}
        type="button"
        className="bmenu-btn"
        aria-expanded={open}
        aria-controls="site-menu"
        onPointerDown={(e) => {
          swallowClick.current = false;
          if (e.pointerType !== "mouse") return;
          holdTimer.current = window.setTimeout(() => {
            if (!carried.onHold) return;
            swallowClick.current = true;
            close();
            carried.onHold();
          }, 650);
        }}
        onPointerUp={() => window.clearTimeout(holdTimer.current)}
        onPointerCancel={() => window.clearTimeout(holdTimer.current)}
        onClick={() => {
          if (swallowClick.current) {
            swallowClick.current = false;
          } else if (open && pinned.current) {
            close();
          } else {
            pinned.current = true;
            hoverIn();
          }
        }}
      >
        {/* stands in until the living butterfly lands here, and wherever there is no 3D */}
        <span className="bmenu-fly" aria-hidden="true">
          <img src={wing} alt="" className="l" draggable={false} />
          <img src={wing} alt="" className="r" draggable={false} />
          <img src="/table/menu-body.webp" alt="" className="b" draggable={false} />
        </span>
        <span className="bmenu-tag">
          <i aria-hidden="true" />
          {open ? "close" : "menu"}
        </span>
      </button>

      <nav ref={panelRef} id="site-menu" className="bmenu-panel" aria-label="Main">
        <ul>
          {nav.map((item) => {
            const here = item.href === pathname;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="page"
                  aria-current={here ? "page" : undefined}
                  onClick={(e) => {
                    if (!here) return close();
                    e.preventDefault();
                    glideTo(0);
                  }}
                >
                  {item.label}
                </Link>
                {here && secs.length > 0 && (
                  <ul aria-label={`${item.label} sections`} className="secs">
                    {secs.map((label, i) => (
                      <li key={label + i}>
                        <button
                          type="button"
                          aria-current={i === active ? "location" : undefined}
                          onClick={() => {
                            const el = sectionEls()[i];
                            if (el) glideTo(el.getBoundingClientRect().top + window.scrollY - 24);
                          }}
                        >
                          {label}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
        <button type="button" className="theme" onClick={() => setTheme(!dark)}>
          <span aria-hidden="true">{dark ? "☀" : "☾"}</span> {dark ? "Switch to day" : "Switch to night"}
        </button>
        {theirs && (
          <button type="button" className="theme" onClick={() => { freeButterfly(); window.location.reload(); }}>
            <span>Let <i>{theirs}</i> go</span>
          </button>
        )}
      </nav>
    </div>
  );
}
