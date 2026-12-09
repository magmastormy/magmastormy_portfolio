/**
 * Day / Night. The theme is a class on <html> ("dark"), set before first
 * paint by THEME_SCRIPT (no flash). Visitors follow their system setting until
 * they choose; their choice is remembered in this browser only.
 */

const KEY = "mgm:theme";

/** Runs inline in <head>, before anything paints. Keep it tiny and dependency-free. */
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${KEY}");var d=t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches;if(d)document.documentElement.classList.add("dark")}catch(e){}`;

export const isDark = () => typeof document !== "undefined" && document.documentElement.classList.contains("dark");

export function setTheme(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
  try {
    localStorage.setItem(KEY, dark ? "dark" : "light");
  } catch {
    // storage off: it still switches for this visit
  }
}

/** Follow the system setting while the visitor hasn't chosen. Returns a cleanup. */
export function followSystem() {
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const onChange = () => {
    let chosen: string | null = null;
    try {
      chosen = localStorage.getItem(KEY);
    } catch {}
    if (!chosen) document.documentElement.classList.toggle("dark", mq.matches);
  };
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/** Call `fn(dark)` now and whenever the theme changes. Returns a cleanup. */
export function onTheme(fn: (dark: boolean) => void) {
  fn(isDark());
  const mo = new MutationObserver(() => fn(isDark()));
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => mo.disconnect();
}
