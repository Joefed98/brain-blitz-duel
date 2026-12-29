/**
 * Night Shift's people from straight above (shiftRev 2, the December 2026 looks build; display only): the guards, and the
 * cached sprites everyone is drawn from. Each figure is drawn once for a facing and a step at the canvas's own scale, lit
 * from the same side whichever way it faces, with its flat shadow beside it; a frame then only copies pictures.
 */
import { actionCanvas } from "./actionArt";

type Ctx = CanvasRenderingContext2D;
type Pt = readonly [number, number] | readonly [number, number, number];
export interface Tone {
  base: string;
  shade: string;
  light: string;
}
const INK = "#06070C";
const SHOE: Tone = { base: "#1D212B", shade: "#0F1218", light: "#3A4354" };
const BLUE: Tone = { base: "#3C66C8", shade: "#26448F", light: "#84ACFF" };
const NAVY: Tone = { base: "#20336F", shade: "#142248", light: "#4C6AC0" };
const SKIN: Tone = { base: "#E3A878", shade: "#B67A4E", light: "#FFD2A8" };
const BRASS: Tone = { base: "#FFB92B", shade: "#D27F10", light: "#FFE48A" };

const poly = (p: readonly Pt[]): Path2D => {
  const out = new Path2D();
  p.forEach(([x, y], i) => (i ? out.lineTo(x, y) : out.moveTo(x, y)));
  out.closePath();
  return out;
};
/** A closed curve through points. */
const curve = (p: readonly Pt[]): Path2D => {
  const n = p.length;
  const out = new Path2D();
  out.moveTo(p[0]![0], p[0]![1]);
  for (let i = 0; i < n; i++) {
    const a = p[(i - 1 + n) % n]!;
    const b = p[i]!;
    const c = p[(i + 1) % n]!;
    const d = p[(i + 2) % n]!;
    out.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
  out.closePath();
  return out;
};
interface Cel {
  L: readonly [number, number];
  ink: number;
  ds: number;
  dl: number;
}
/** One flat shape: its tone, a crescent of shade away from the light and a crescent of light towards it, in an ink line. */
function cel(g: Ctx, p: Path2D, c: Tone, { L, ink, ds, dl }: Cel): void {
  if (ink) {
    g.lineWidth = ink * 2;
    g.lineJoin = "round";
    g.strokeStyle = INK;
    g.stroke(p);
  }
  g.fillStyle = c.base;
  g.fill(p);
  const crescent = (x: number, y: number, col: string) => {
    g.save();
    g.clip(p);
    const q = new Path2D();
    q.rect(-400, -400, 800, 800);
    q.addPath(p, new DOMMatrix([1, 0, 0, 1, x, y]));
    g.fillStyle = col;
    g.fill(q, "evenodd");
    g.restore();
  };
  if (ds) crescent(L[0] * ds, L[1] * ds, c.shade);
  if (dl) crescent(-L[0] * dl, -L[1] * dl, c.light);
}
function line(g: Ctx, p: readonly Pt[], w: number, c: string): void {
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.lineWidth = w;
  g.strokeStyle = c;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.stroke();
}
function tube(g: Ctx, a: Pt, b: Pt, r0: number, r1: number, c: Tone, o: Cel): void {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const e = [(b[0] - a[0]) / d, (b[1] - a[1]) / d] as const;
  const n = [-e[1], e[0]] as const;
  const at = (q: Pt, r: number): Pt => [q[0] + n[0] * r, q[1] + n[1] * r];
  cel(g, curve([at(a, r0), at(b, r1), [b[0] + e[0] * r1, b[1] + e[1] * r1], at(b, -r1), at(a, -r0), [a[0] - e[0] * r0, a[1] - e[1] * r0]]), c, o);
}
function boot(g: Ctx, x: number, y: number, L: Cel["L"]): void {
  cel(g, curve([[x - 5, y + 8], [x - 5.4, y - 2], [x - 3.6, y - 10], [x + 3.6, y - 10], [x + 5.4, y - 2], [x + 5, y + 8]]), SHOE, { L, ink: 1.7, ds: 2.4, dl: 1.2 });
  line(g, [[x - 3, y - 5], [x + 3, y - 5]], 0.9, "#7787A2");
}

/** A guard at 0, 0 looking up the screen, his shoulders about 46 across. `step`: which foot leads (1, −1), or 0 as they pass. */
function guard(g: Ctx, L: Cel["L"], step: number, torch: boolean): void {
  const o = (ink = 1.8, ds = 3, dl = 1.4): Cel => ({ L, ink, ds, dl });
  if (step) {
    boot(g, -8 * step, -19, L);
    boot(g, 8 * step, 21, L);
    tube(g, [-8 * step, -2], [-8 * step, -12], 8, 7, NAVY, o());
    tube(g, [8 * step, 2], [8 * step, 14], 8, 6.8, NAVY, o());
  } else {
    boot(g, -8, -10, L);
    boot(g, 8, -10, L);
  }
  // His free arm swings with the step.
  const s = step || 0.6;
  tube(g, [-19, 0], [-24, 11 * s], 6.8, 5.6, BLUE, o());
  tube(g, [-24, 10 * s], [-21, 19 * (step || 0.4)], 5.8, 4.6, BLUE, o());
  const h = step || 0.4;
  cel(g, curve([[-25, 18 * h], [-24, 25 * (step || 0.5)], [-18, 25 * (step || 0.5)], [-17, 18 * h]]), SKIN, o(1.5, 1.6));
  if (torch) {
    cel(g, poly([[6.6, -34], [13.4, -34], [12.8, -22], [7.2, -22]]), { base: "#8FA0C4", shade: "#5A6A90", light: "#E4ECFF" }, o(1.6, 2, 1.2));
    cel(g, poly([[4.6, -42], [15.4, -42], [13.6, -33], [6.4, -33]]), { base: "#B9C6E4", shade: "#7484AC", light: "#FFFFFF" }, o(1.6, 2, 1.2));
    g.fillStyle = "#FFF6CC";
    g.fillRect(5.6, -43, 8.8, 2.6);
  }
  tube(g, [19, -1], [21, -14], 6.8, 5.8, BLUE, o());
  tube(g, [21, -13], [12, -24], 5.8, 4.6, BLUE, o());
  cel(g, curve([[6.6, -29], [8, -21.4], [14.6, -21.6], [14.4, -29.6]]), SKIN, o(1.5, 1.6));
  cel(g, curve([[-22, -4], [-13, -9.4], [0, -10.4], [13, -9.4], [22, -4], [23, 4], [13, 10], [0, 11], [-13, 10], [-23, 4]]), BLUE, o(2, 4.4, 1.8));
  for (const q of [-1, 1]) {
    cel(g, poly([[q * 13, -6], [q * 21, -3.4], [q * 21, 2.4], [q * 13, 4]]), NAVY, o(1.1, 1.4, 1));
    line(g, [[q * 15.4, -4], [q * 15.4, 2.4]], 1.3, BRASS.base);
  }
  cel(g, poly([[-16, 5], [-8, 6], [-8, 12], [-16, 11]]), { base: "#262C3C", shade: "#141824", light: "#6B7898" }, o(1.3, 1.4, 1));
  line(g, [[-15, 5], [-18, -2]], 1.6, INK);
  // The peak shows which way he looks.
  cel(g, curve([[-10, -8], [-7, -15.6], [0, -18.4], [7, -15.6], [10, -8], [0, -5]]), { base: "#152144", shade: "#0B1228", light: "#5B7CD0" }, o(1.7, 2, 1.6));
  const cap = new Path2D();
  cap.ellipse(0, 0, 12, 12.4, 0, 0, Math.PI * 2);
  cel(g, cap, { base: "#2A4699", shade: "#182A62", light: "#7FA2F4" }, o(2, 5, 2));
  const top = new Path2D();
  top.ellipse(0, 1.4, 7.6, 7.8, 0, 0, Math.PI * 2);
  cel(g, top, { base: "#3557B4", shade: "#26428E", light: "#8DB0FF" }, { L, ink: 0, ds: 2.4, dl: 1.4 });
  g.beginPath();
  g.arc(0, 0, 10, -Math.PI * 0.72, -Math.PI * 0.28);
  g.lineWidth = 2.4;
  g.strokeStyle = "#F2C04A";
  g.stroke();
  cel(g, poly([[0, -12.6], [-2.8, -10.4], [-2, -7.2], [0, -6], [2, -7.2], [2.8, -10.4]]), BRASS, o(1, 1, 0.8));
}

/** A sack of gold at 0, 0, `r` its size: three bars showing at its mouth, or tied shut. */
export function ns2SackShape(g: Ctx, r: number, L: readonly [number, number], bars: boolean): void {
  cel(g, curve([[-r * 0.98, r * 0.1], [-r * 0.72, -r * 0.68], [0, -r * 0.92], [r * 0.74, -r * 0.66], [r, r * 0.14], [r * 0.66, r * 0.82], [0, r], [-r * 0.68, r * 0.8]]), { base: "#C08A4C", shade: "#8A5A2A", light: "#E9BE80" }, { L, ink: 1.8, ds: r * 0.34, dl: r * 0.14 });
  for (const a of [0.3, 1.2, 2.1, 3, 4.2, 5.2]) line(g, [[Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42], [Math.cos(a + 0.12) * r * 0.8, Math.sin(a + 0.12) * r * 0.8]], 1.1, "#7A4C20");
  const h = curve([[-r * 0.42, 0], [0, -r * 0.4], [r * 0.42, 0], [0, r * 0.4]]);
  g.lineWidth = 2.6;
  g.strokeStyle = "#5C3614";
  g.stroke(h);
  g.fillStyle = "#3A2210";
  g.fill(h);
  if (!bars) return line(g, [[-r * 0.4, -r * 0.05], [r * 0.4, r * 0.05]], 2, "#E2B05C");
  for (const [a, b, t] of [[-0.26, 0.12, -0.5], [0.24, 0.1, 0.45], [0, -0.16, 0.1]] as const) {
    g.save();
    g.translate(a * r, b * r);
    g.rotate(t);
    const w = r * 0.52;
    const k = r * 0.27;
    g.fillStyle = INK;
    g.fillRect(-w / 2 - 1, -k / 2 - 1, w + 2, k + 2);
    g.fillStyle = "#F0A91E";
    g.fillRect(-w / 2, -k / 2, w, k);
    g.fillStyle = "#FFE68C";
    g.fillRect(-w / 2, -k / 2, w, k * 0.42);
    g.restore();
  }
}

/* ---- the sprites ---- */

/** Half a sprite's side, in design px. */
export const NS2_SPRITE_R = 92;
interface Sprite {
  body: HTMLCanvasElement;
  shadow: HTMLCanvasElement;
}
/** By scale, two at the most: the desktop layout runs the how-to-play demo beside the game. */
const cast = new Map<number, Map<string, Sprite | null>>();

/**
 * The picture `key`, made once at `scale` canvas px a design px: `paint` draws the figure at 0, 0, already turned; with
 * `edge` a thin line of that colour runs all round it. Null where there is no document (a check in Bun).
 */
export function ns2Sprite(key: string, scale: number, paint: (g: Ctx) => void, edge?: string): Sprite | null {
  let sprites = cast.get(scale);
  if (!sprites) {
    if (cast.size >= 2) cast.delete(cast.keys().next().value!);
    cast.set(scale, (sprites = new Map()));
  }
  const known = sprites.get(key);
  if (known !== undefined) return known;
  const side = NS2_SPRITE_R * 2 * scale;
  const body = actionCanvas(side, side);
  const shadow = actionCanvas(side, side);
  if (!body || !shadow || typeof Path2D === "undefined" || typeof DOMMatrix === "undefined") {
    sprites.set(key, null);
    return null;
  }
  const figure = edge ? actionCanvas(side, side)! : body;
  figure.ctx.setTransform(scale, 0, 0, scale, side / 2, side / 2);
  paint(figure.ctx);
  shadow.ctx.drawImage(figure.canvas, 0, 0);
  shadow.ctx.globalCompositeOperation = "source-in";
  shadow.ctx.fillStyle = "#030614";
  shadow.ctx.fillRect(0, 0, side, side);
  if (edge) {
    const line = actionCanvas(side, side)!;
    // Only what is solid takes the line: a glow round his visor would swell it.
    const solid = actionCanvas(side, side)!;
    const d = figure.ctx.getImageData(0, 0, figure.canvas.width, figure.canvas.height);
    for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i]! > 215 ? 255 : 0;
    solid.ctx.putImageData(d, 0, 0);
    for (let i = 0; i < 20; i++) line.ctx.drawImage(solid.canvas, Math.cos((i / 20) * Math.PI * 2) * 1.3 * scale, Math.sin((i / 20) * Math.PI * 2) * 1.3 * scale);
    line.ctx.globalCompositeOperation = "source-in";
    line.ctx.fillStyle = edge;
    line.ctx.fillRect(0, 0, side, side);
    body.ctx.shadowColor = edge;
    body.ctx.shadowBlur = 6 * scale;
    body.ctx.drawImage(line.canvas, 0, 0);
    body.ctx.shadowBlur = 0;
    body.ctx.shadowColor = "transparent";
    body.ctx.drawImage(line.canvas, 0, 0);
    body.ctx.drawImage(figure.canvas, 0, 0);
  }
  const out = { body: body.canvas, shadow: shadow.canvas };
  sprites.set(key, out);
  return out;
}

/** Copies a sprite to x, y with its shadow on the floor beside it. */
export function ns2Put(g: Ctx, s: Sprite | null, x: number, y: number, o: { alpha?: number; scale?: number; shadow?: number; turn?: number } = {}): void {
  if (!s) return;
  const r = NS2_SPRITE_R * (o.scale ?? 1);
  const was = g.globalAlpha;
  const put = (img: HTMLCanvasElement, dx: number, dy: number) => {
    if (!o.turn) return void g.drawImage(img, x + dx - r, y + dy - r, r * 2, r * 2);
    g.save();
    g.translate(x + dx, y + dy);
    g.rotate(o.turn);
    g.drawImage(img, -r, -r, r * 2, r * 2);
    g.restore();
  };
  g.globalAlpha = was * (o.alpha ?? 1) * (o.shadow ?? 0.55);
  put(s.shadow, 7, 6);
  g.globalAlpha = was * (o.alpha ?? 1);
  put(s.body, 0, 0);
  g.globalAlpha = was;
}

/** The light falls from the upper left of the picture, whichever way a figure is turned. */
export const ns2Light = (rot: number): [number, number] => {
  const a = Math.atan2(-0.83, -0.55) - rot;
  return [Math.cos(a), Math.sin(a)];
};
export const NS2_GUARD_K = 0.92;
export function ns2Guard(rot: number, step: number, torch: boolean, scale: number): Sprite | null {
  return ns2Sprite(`guard:${rot.toFixed(2)}:${step}:${torch}`, scale, (g) => {
    g.rotate(rot);
    g.scale(NS2_GUARD_K, NS2_GUARD_K);
    guard(g, ns2Light(rot), step, torch);
  });
}
export function ns2Sack(scale: number): Sprite | null {
  return ns2Sprite("sack", scale, (g) => ns2SackShape(g, 24, ns2Light(0), true));
}
