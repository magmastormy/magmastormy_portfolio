"use client";

import { useEffect } from "react";
import { animate } from "animejs";
import { contact, site } from "@/app/content";
import { dropIntoWater } from "@/components/water/Ripples";

/**
 * Small things for the curious (recruiters especially):
 *  - the browser console greets you, and `hire()` copies my email
 *  - typing "hire" anywhere glides to Contact, copies the email and drops a stone in the water
 *  - (in the butterfly) press and hold it, and it follows your cursor
 *  - (in the footer) the pool
 */
export function EasterEggs() {
  useEffect(() => {
    /* ---- 1. the console ---- */
    const copy = async () => {
      try {
        await navigator.clipboard.writeText(contact.email);
        return true;
      } catch {
        return false;
      }
    };
    const w = window as unknown as { hire?: () => string; __greeted?: boolean };
    w.hire = () => {
      void copy();
      return `${contact.email} copied. Talk soon! ${site.person}`;
    };
    if (!w.__greeted) {
      w.__greeted = true;
      console.log(
        "%cʚɞ  magmastormy%c\n\nHello, curious one. You opened the console, so I like you already.\n\n" +
          `${site.person}\nAI master’s student (NJUPT) · CS graduate · founder, Maridali Studio\n` +
          `${contact.email}\n${contact.links.map((l) => l.href).join("\n")}\n\n` +
          "Type  hire()  to copy my email.\nPsst: type “hire” on the page.",
        "font: 600 14px/1.6 Georgia, serif; letter-spacing: .08em; color: #171717;",
        "font: 12px/1.6 ui-sans-serif, system-ui; color: #525252;",
      );
    }

    /* ---- 2. type "hire" anywhere ---- */
    let typed = "";
    const onKey = async (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (e.key.length !== 1 || e.metaKey || e.ctrlKey || e.altKey) return;
      typed = (typed + e.key.toLowerCase()).slice(-4);
      if (typed !== "hire") return;
      typed = "";

      const target = document.getElementById("contact");
      const email = document.querySelector<HTMLElement>("#contact a[href^='mailto:']");
      const note = document.querySelector<HTMLElement>("[data-hire-note]");
      if (!target) {
        // on the home page: copy it, and let the table open its letter
        await copy();
        window.dispatchEvent(new Event("hire"));
        return;
      }
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      const ok = await copy();
      // once it has arrived, a stone drops right on the email
      window.setTimeout(() => {
        if (email) {
          const r = email.getBoundingClientRect();
          dropIntoWater({ x: r.left + r.width / 2, y: r.top + r.height / 2, r: 18, s: 1.4 });
        }
        if (note) {
          note.textContent = ok ? "Email copied. Talk soon!" : `Write to me at ${contact.email}. Talk soon!`;
          animate(note, {
            opacity: [{ to: 1, duration: 500 }, { to: 1, duration: 2600 }, { to: 0, duration: 900 }],
            y: [8, 0],
            ease: "outQuad",
          });
        }
      }, 900);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      delete w.hire;
    };
  }, []);

  return null;
}
