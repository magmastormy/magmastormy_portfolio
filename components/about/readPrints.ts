import { readdirSync } from "node:fs";
import { join } from "node:path";

export type Print = { src: string; caption: string };

/**
 * Whatever is in public/photos, in file-name order. The name is the caption:
 * "01-Zifeng-Tower_Nanjing.jpg" goes first and reads "Zifeng Tower, Nanjing".
 */
export function readPrints(): Print[] {
  let files: string[] = [];
  try {
    files = readdirSync(join(process.cwd(), "public", "photos"));
  } catch {
    // no folder: the section stays hidden
  }
  return files
    .filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
    .map((f) => ({
      src: `/photos/${encodeURIComponent(f)}`,
      caption: f.replace(/\.[^.]+$/, "").replace(/^\d+[-_ ]*/, "").replace(/_+/g, ", ").replace(/-+/g, " ").trim(),
    }));
}
