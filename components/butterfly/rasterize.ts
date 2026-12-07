/**
 * Render an SVG string onto a canvas at an exact pixel size. The canvas is
 * uploaded once as a GPU texture, so the filter-heavy vector art is never
 * re-rendered while the butterfly animates.
 */
export async function paint(svg: string, w: number, h: number): Promise<HTMLCanvasElement> {
  const svgUrl = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = svgUrl;
    await img.decode();

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D canvas unavailable");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, w, h);
    return canvas;
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}
