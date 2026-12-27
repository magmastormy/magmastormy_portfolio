import { together, visitorButterfly, wingsOf } from "@/lib/visitor-butterfly";

/** If the visitor drew a butterfly, it is the one that lives on the desk: dresses every picture of it. */
export async function dressDesk(host: HTMLElement) {
  const theirs = visitorButterfly();
  if (!theirs) return;
  const put = (where: string, src: string) => host.querySelectorAll<HTMLImageElement>(where).forEach((i) => { i.src = src; });
  put("#splash .l, #splash .r, #bf .wl, #bf .wr", theirs.small);
  const label = host.querySelector("#t-draw");
  if (label) label.textContent = "draw another wing";
  try {
    const { fore, hind } = await wingsOf(theirs, 560, 1120), wing = together(fore, hind, 560, 1120);
    const shade = document.createElement("canvas"), x = shade.getContext("2d")!;
    shade.width = shade.height = 500; // the picture it replaces: a 400 px butterfly in 476 px of soft edge
    x.filter = "blur(9px)";
    for (const side of [1, -1]) { x.save(); if (side < 0) { x.translate(500, 0); x.scale(-1, 1); } x.drawImage(wing, 40, 40, 210, 420); x.restore(); }
    x.filter = "none"; x.globalCompositeOperation = "source-in"; x.fillStyle = "#1d130b"; x.fillRect(0, 0, 500, 500);
    put(".wl, .wr", wing.toDataURL("image/webp", 0.92)); // the one under the magnifying glass too
    put(".bf-sh", shade.toDataURL("image/webp", 0.8));
  } catch {
    // no WebGL 2: the small picture stays
  }
}
