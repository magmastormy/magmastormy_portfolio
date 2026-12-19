/**
 * The curved binding of the "about me" sketchbook.
 *
 * It is drawn through the real position of every `[data-b]` block in the book,
 * so the spiral follows the text at any size: a coil of little rings along a
 * soft curve, with the page behind it a shade darker on the binding side, and a
 * line of handwriting running down beside it.
 */

const NS = "http://www.w3.org/2000/svg";
type Pt = { x: number; y: number };

/** open Catmull-Rom through the points, as a cubic Bézier path */
function curve(pts: Pt[]) {
  let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], e = pts[Math.min(pts.length - 1, i + 2)];
    d += `C${(b.x + (c.x - a.x) / 6).toFixed(1)} ${(b.y + (c.y - a.y) / 6).toFixed(1)} ${(c.x - (e.x - b.x) / 6).toFixed(1)} ${(c.y - (e.y - b.y) / 6).toFixed(1)} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`;
  }
  return d;
}

const el = (name: string, attrs: Record<string, string | number>) => {
  const n = document.createElementNS(NS, name);
  for (const k in attrs) n.setAttribute(k, String(attrs[k]));
  return n;
};

/** Draws the binder now and again whenever the book changes size. Returns a function that stops it. */
export function mountBinder(book: HTMLElement): () => void {
  const svg = book.querySelector<SVGSVGElement>(".cb-svg");
  if (!svg) return () => {};
  const along = svg.dataset.along ?? "";

  const draw = () => {
    svg.replaceChildren();
    if (innerWidth <= 560) return; // on a phone the book is a plain page
    const W = book.clientWidth, H = book.clientHeight;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

    // offsetLeft/Top ignore the book's opening animation, so this is the final layout
    const els = Array.from(book.querySelectorAll<HTMLElement>("[data-b]"));
    const blocks = els.map((b) => ({
      x: b.offsetLeft - 46,
      y: b.offsetTop + (Number(b.dataset.a) || 16),
    }));
    if (blocks.length < 2) return;
    const first = blocks[0];
    // the last block is tall, so the binding runs down its whole left side before it leaves the page
    const tail = els[els.length - 1];
    const lx = blocks[blocks.length - 1].x, ly = tail.offsetTop + tail.offsetHeight;
    const pts: Pt[] = [{ x: first.x - 18, y: -8 }, ...blocks, { x: lx + 2, y: ly - 4 }, { x: lx + 70, y: Math.min(H, ly + 22) + 10 }];
    const d = curve(pts);

    // the page on the binding side is a shade darker, and the spine casts a soft shadow
    const defs = el("defs", {});
    defs.innerHTML = `<filter id="cb-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter>`;
    svg.append(defs);
    svg.append(el("path", { class: "cb-left", d: `${d}L0 ${H + 10}L0 -10Z` }));
    svg.append(el("path", { class: "cb-shade", d, filter: "url(#cb-soft)" }));

    const spine = el("path", { class: "cb-spine", d, pathLength: 1 }) as SVGPathElement;
    svg.append(spine);
    const total = spine.getTotalLength();

    // handwriting beside the binding, set a little to its left
    const left = curve(pts.map((p) => ({ x: p.x - 28, y: p.y })));
    defs.append(el("path", { id: "cb-tp", d: left }));
    if (along) {
      const t = el("text", { class: "cb-along hand" });
      const tp = el("textPath", { href: "#cb-tp", startOffset: "5%" });
      tp.textContent = along;
      t.append(tp);
      svg.append(t);
    }

    // the coil: one small ring every 12px, tilted a touch, unspooling from the top
    let i = 0;
    for (let s = 6; s < total - 4; s += 12.5, i++) {
      const p = spine.getPointAtLength(s), q = spine.getPointAtLength(s + 1);
      const tx = q.x - p.x, ty = q.y - p.y, tl = Math.hypot(tx, ty) || 1;
      const t = { x: tx / tl, y: ty / tl }, n = { x: -t.y, y: t.x };
      const a = 0.34; // lean of each ring
      const dir = { x: n.x * Math.cos(a) + t.x * Math.sin(a), y: n.y * Math.cos(a) + t.y * Math.sin(a) };
      const bar = (cls: string, off: number) =>
        el("path", {
          class: cls,
          style: `--i:${i}`,
          d: `M${(p.x - dir.x * 8 + t.x * off).toFixed(1)} ${(p.y - dir.y * 8 + t.y * off).toFixed(1)}L${(p.x + dir.x * 8 + t.x * off).toFixed(1)} ${(p.y + dir.y * 8 + t.y * off).toFixed(1)}`,
        });
      svg.append(bar("cb-ring", 0), bar("cb-hi", 2));
    }
  };

  draw();
  const ro = new ResizeObserver(draw);
  ro.observe(book);
  document.fonts?.ready.then(draw);
  return () => ro.disconnect();
}
