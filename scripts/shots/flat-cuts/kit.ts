/** The page side of scripts/shots/flat-cuts.ts: one figure at a time off a WebGL canvas, cut to its edges, packed. */
export interface Cut {
  name: string;
  image: HTMLCanvasElement;
  /** Its anchor in the cut, and sheet px to a metre there. */
  ax: number;
  ay: number;
  ppm: number;
}

/** What a canvas holds, cut to its edges, `scale` times its size; (ax, ay) is the anchor on the canvas. */
export function cutOut(name: string, gl: HTMLCanvasElement, ax: number, ay: number, ppm: number, scale = 1, keep?: { x0: number; y0: number; x1: number; y1: number }): Cut {
  const c = document.createElement("canvas");
  c.width = gl.width;
  c.height = gl.height;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(gl, 0, 0);
  let { x0, y0, x1, y1 } = keep ?? { x0: c.width, y0: c.height, x1: 0, y1: 0 };
  if (!keep) {
    const d = g.getImageData(0, 0, c.width, c.height).data;
    for (let y = 0; y < c.height; y++)
      for (let x = 0; x < c.width; x++)
        if (d[(y * c.width + x) * 4 + 3]! > 6) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
    if (x1 <= x0) throw new Error(`${name}: nothing drawn`);
    if (x0 === 0 || y0 === 0 || x1 === c.width - 1 || y1 === c.height - 1) console.log(`${name}: touches the canvas's edge`);
  }
  const image = document.createElement("canvas");
  image.width = Math.ceil((x1 - x0 + 1) * scale);
  image.height = Math.ceil((y1 - y0 + 1) * scale);
  const q = image.getContext("2d")!;
  q.imageSmoothingQuality = "high";
  q.drawImage(c, x0, y0, x1 - x0 + 1, y1 - y0 + 1, 0, 0, image.width, image.height);
  return { name, image, ax: (ax - x0) * scale, ay: (ay - y0) * scale, ppm: ppm * scale };
}

/** Packs the cuts in rows, tallest first, and leaves the sheet for the tool. */
export function pack(cuts: Cut[], width: number, quality: number, extra: Record<string, { note: string; value: Record<string, number[]> }> = {}): void {
  const at: Record<string, number[]> = {};
  // One of the cast: the Captain's own sheet stands, so each cut is laid by its anchor where his lies. The figure and its
  // scale must be his to a pixel; only how far the faint glow round him reaches may differ, and what lies outside is cut off.
  const his = (window as unknown as { __HIS?: Record<string, readonly number[]> | null }).__HIS;
  if (his) {
    const sheet = document.createElement("canvas");
    sheet.width = Math.max(...Object.values(his).map((c) => c[0]! + c[2]!));
    sheet.height = Math.max(...Object.values(his).map((c) => c[1]! + c[3]!));
    const g = sheet.getContext("2d")!;
    for (const c of cuts) {
      const [px, py, w, h, ax, ay, ppm] = his[c.name] as [number, number, number, number, number, number, number];
      const dx = ax - c.ax, dy = ay - c.ay, over = [dx, dy, c.image.width + dx - w, c.image.height + dy - h];
      if (Math.abs(ppm - c.ppm) > 0.1 || Math.abs(dx - Math.round(dx)) > 0.11 || Math.abs(dy - Math.round(dy)) > 0.11 || over.some((v) => Math.abs(v) > 6)) throw new Error(`${c.name}: not where the Captain's is (${over.map((v) => v.toFixed(1)).join(", ")} px)`);
      g.save();
      g.beginPath();
      g.rect(px, py, w, h);
      g.clip();
      g.drawImage(c.image, px + Math.round(dx), py + Math.round(dy));
      g.restore();
    }
    (window as unknown as { __sheet: unknown }).__sheet = { webp: sheet.toDataURL("image/webp", quality), cuts: Object.fromEntries(cuts.map((c) => [c.name, his[c.name]!])), w: sheet.width, h: sheet.height, extra };
    return;
  }
  let x = 0, y = 0, row = 0;
  const order = [...cuts].sort((a, b) => b.image.height - a.image.height);
  const put = order.map((c) => {
    if (x + c.image.width > width) (x = 0), (y += row + 2), (row = 0);
    const p = { c, x, y };
    x += c.image.width + 2;
    row = Math.max(row, c.image.height);
    return p;
  });
  const sheet = document.createElement("canvas");
  sheet.width = width;
  sheet.height = y + row;
  const g = sheet.getContext("2d")!;
  for (const p of put) {
    g.drawImage(p.c.image, p.x, p.y);
    at[p.c.name] = [p.x, p.y, p.c.image.width, p.c.image.height, ...[p.c.ax, p.c.ay, p.c.ppm].map((v) => Math.round(v * 10) / 10)];
  }
  (window as unknown as { __sheet: unknown }).__sheet = { webp: sheet.toDataURL("image/webp", quality), cuts: Object.fromEntries(cuts.map((c) => [c.name, at[c.name]!])), w: sheet.width, h: sheet.height, extra };
}
