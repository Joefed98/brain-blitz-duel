/**
 * Where a puzzle demo's content really is (lane B, PR 2 follow-up, 29 Nov 2026; display only). A saved puzzle demo plays the
 * game's own Stage in a fixed layout (log.w × log.h) whose column leaves empty bands (a black strip above Box Six's board,
 * gaps round Nucleus and Flash). The intro frames the demo by its content instead: `paintedBounds` finds the union of what is
 * painted inside the stage, in the stage's own layout pixels, so the frame can be sized to that box and the stage shifted
 * and scaled to fill it exactly. Pure DOM measurement; nothing it reads or writes reaches the puzzle.
 */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The smallest box holding all of `boxes` (null for none). */
export function unionBox(boxes: readonly Box[]): Box | null {
  if (!boxes.length) return null;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const b of boxes) {
    x0 = Math.min(x0, b.x);
    y0 = Math.min(y0, b.y);
    x1 = Math.max(x1, b.x + b.w);
    y1 = Math.max(y1, b.y + b.h);
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/**
 * Whether a bounds result is believable: not under `minShare` of the stage (a measuring mistake: use the whole stage), and
 * if it is nearly the whole stage the full box is kept (no crop to explain).
 */
export function usableBounds(b: Box | null, stage: { w: number; h: number }, minShare = 0.3, fullShare = 0.97): Box | null {
  if (!b || b.w <= 0 || b.h <= 0) return null;
  const share = (b.w * b.h) / (stage.w * stage.h);
  if (share < minShare) return null;
  if (b.w >= stage.w * fullShare && b.h >= stage.h * fullShare) return null;
  return b;
}

const alpha = (colour: string): number => {
  if (colour === "transparent") return 0;
  const m = colour.match(/rgba?\(([^)]+)\)/);
  if (!m) return 1;
  const parts = m[1]!.split(/[,/\s]+/).filter(Boolean);
  return parts.length >= 4 ? Number(parts[3]) : 1;
};

const hasOwnText = (el: Element): boolean => {
  for (const n of el.childNodes) if (n.nodeType === 3 && (n.textContent ?? "").trim()) return true;
  return false;
};

/** Painted content in the stage (text, canvases, svgs, images, inputs, boxes with a fill or a border), in the stage's own layout px. */
export function paintedBounds(stage: HTMLElement, margin = 1): Box | null {
  const sr = stage.getBoundingClientRect();
  const lw = stage.offsetWidth;
  const lh = stage.offsetHeight;
  if (!sr.width || !sr.height || !lw || !lh) return null;
  const kx = sr.width / lw;
  const ky = sr.height / lh;
  const boxes: Box[] = [];
  const walk = (el: Element) => {
    for (const child of el.children) {
      const cs = getComputedStyle(child);
      // Not `visibility`: the intro keeps the whole demo slot hidden until it is ready, and that is inherited by everything in it.
      if (cs.display === "none" || Number(cs.opacity) === 0) continue;
      const r = child.getBoundingClientRect();
      const box: Box = { x: (r.left - sr.left) / kx, y: (r.top - sr.top) / ky, w: r.width / kx, h: r.height / ky };
      const media = child instanceof HTMLCanvasElement || child instanceof SVGSVGElement || child instanceof HTMLImageElement || child instanceof HTMLInputElement;
      let paints = media || hasOwnText(child);
      if (!paints) {
        const fill = cs.backgroundImage !== "none" || alpha(cs.backgroundColor) > 0.04;
        const border = ["Top", "Right", "Bottom", "Left"].some((s) => parseFloat(cs.getPropertyValue(`border-${s.toLowerCase()}-width`)) > 0 && cs.getPropertyValue(`border-${s.toLowerCase()}-style`) !== "none" && alpha(cs.getPropertyValue(`border-${s.toLowerCase()}-color`)) > 0.04);
        // A full-bleed fill is the column's own background, not content.
        const bleed = box.w >= lw * 0.99 && box.h >= lh * 0.99;
        paints = (fill || border) && !bleed;
      }
      // Mostly clipped away by the stage (a control row the layout pushes below its bottom): not content to frame.
      const vx = Math.max(0, Math.min(lw, box.x + box.w) - Math.max(0, box.x));
      const vy = Math.max(0, Math.min(lh, box.y + box.h) - Math.max(0, box.y));
      const visible = box.w > 0 && box.h > 0 ? (vx * vy) / (box.w * box.h) : 0;
      if (paints && visible >= 0.6) boxes.push({ x: Math.max(0, box.x), y: Math.max(0, box.y), w: vx, h: vy });
      if (!(child instanceof SVGSVGElement)) walk(child);
    }
  };
  walk(stage);
  const u = unionBox(boxes);
  if (!u) return null;
  const x = Math.max(0, u.x - margin);
  const y = Math.max(0, u.y - margin);
  return { x, y, w: Math.min(lw, u.x + u.w + margin) - x, h: Math.min(lh, u.y + u.h + margin) - y };
}
