import { readdirSync } from "node:fs";
import { join } from "node:path";

export type Print = { src: string; caption: string } | null;

const SLOTS = 10;

/**
 * Whatever is in public/photos, in file-name order. "01-durban-harbour.jpg"
 * goes first and is captioned "durban harbour". While developing, slots that
 * are still empty come back as null and show as skeletons; visitors never see those.
 */
export function readPrints(): Print[] {
  let files: string[] = [];
  try {
    files = readdirSync(join(process.cwd(), "public", "photos"));
  } catch {
    // no folder yet
  }
  const prints: Print[] = files
    .filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
    .slice(0, SLOTS)
    .map((f) => ({
      src: `/photos/${encodeURIComponent(f)}`,
      caption: f.replace(/\.[^.]+$/, "").replace(/^\d+[-_ ]*/, "").replace(/[-_]+/g, " ").trim(),
    }));
  if (process.env.NODE_ENV === "development") while (prints.length < SLOTS) prints.push(null);
  return prints;
}
