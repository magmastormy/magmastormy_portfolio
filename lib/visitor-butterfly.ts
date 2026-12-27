/**
 * The butterfly a visitor drew. It is kept in their own browser and nowhere
 * else, and takes the place of the usual one on the reading pages.
 */
const KEY = "mgm:butterfly";
type Saved = { name: string; fore: string; hind: string };

export function visitorButterfly(): Saved | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return s?.fore && s?.hind ? s : null;
  } catch {
    return null;
  }
}

/** Returns false if the browser wouldn't keep it (private mode, storage full). */
export function keepButterfly(name: string, fore: HTMLCanvasElement, hind: HTMLCanvasElement): boolean {
  const small = (c: HTMLCanvasElement) => {
    const o = document.createElement("canvas");
    o.width = 480;
    o.height = 960;
    const x = o.getContext("2d")!;
    x.imageSmoothingQuality = "high";
    x.drawImage(c, 0, 0, 480, 960);
    return o.toDataURL("image/webp", 0.9);
  };
  try {
    localStorage.setItem(KEY, JSON.stringify({ name, fore: small(fore), hind: small(hind) }));
    return true;
  } catch {
    return false;
  }
}

export function freeButterfly() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}

export async function wingsOf(s: Saved, w: number, h: number) {
  const load = async (src: string) => {
    const i = new Image();
    i.src = src;
    await i.decode();
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const x = c.getContext("2d")!;
    x.imageSmoothingQuality = "high";
    x.drawImage(i, 0, 0, w, h);
    return c;
  };
  const [fore, hind] = await Promise.all([load(s.fore), load(s.hind)]);
  return { fore, hind };
}
