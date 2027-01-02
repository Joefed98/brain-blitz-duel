/**
 * Curl Champ curlRev 9's guide, drawn (30 Dec 2026): the frost, the way, the ghost stone and the rings on the ice in 2D, and
 * for both views the plain line at the top, the push's rail and the marker over the red to knock away. Reads the guide
 * (curlingGuide.ts); observes the sim and never writes to it. World px (390 × 720).
 */
import { reducedMotion } from "./art.renderer";
import { CURL_AIM, CU, IN_HOUSE, SHEET_HALF_W, STONE_R, curlCall, type CurlingState } from "./curling";
import { PUSH9, push9At, type CurlGuide, type CurlTone, type Curl9Aids } from "./curlingGuide";
import { curlProject, type CurlView } from "./curling.renderer";

const TAU = Math.PI * 2;
// design-lint-ignore-start: game art (the guide on the ice)
export const GUIDE = { gold: "#ffc21a", good: "#17c964", warn: "#ff7a1a", red: "#ff2338", ink: "#0b1a3c", white: "#ffffff" } as const;
// design-lint-ignore-end
/** The ring's colour for what the guide says of it. */
export const ringColour = (tone: CurlTone): string => (tone === "good" ? GUIDE.good : tone === "warn" ? GUIDE.warn : GUIDE.white);
/** The ghost ring's radius and the stop ring's (cm). */
export const GHOST_R = 21;
export const STOP_R = STONE_R + 1;

/** The frost's flecks: one set, the same on every band (across −1…1, along 0…1, size). */
export const FLECKS: readonly (readonly [number, number, number])[] = (() => {
  let h = 90210;
  const next = () => ((h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) + 0x9e3779b9) >>> 0) / 4294967296;
  return Array.from({ length: 150 }, () => [next() * 2 - 1, next(), 0.5 + next()] as const);
})();

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, v: CurlView): void {
  const near = v.camY! - 70;
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const a = (TAU * i) / 40;
    const p = curlProject(x + Math.cos(a) * r, Math.min(near, y + Math.sin(a) * r), v);
    if (i) ctx.lineTo(p.sx, p.sy);
    else ctx.moveTo(p.sx, p.sy);
  }
}
/** A ring on the ice with a dark edge either side, so it reads on ice, blue and red alike. */
function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, wide: number, colour: string, v: CurlView): void {
  const k = curlProject(x, y, v).k;
  for (const [w, c] of [[wide + 3.2, GUIDE.ink], [wide, colour]] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = Math.max(1.5, w * k);
    circle(ctx, x, y, r, v);
    ctx.stroke();
  }
}

/** The bands of frost on your stone's way. */
export function paintFrost(ctx: CanvasRenderingContext2D, s: CurlingState, k: number, v: CurlView): void {
  const near = v.camY! - 75;
  for (const [a, b] of s.frost?.[k] ?? []) {
    const y0 = Math.min(near, a);
    if (y0 <= b) continue;
    const at = (x: number, y: number) => curlProject(x, y, v);
    const X = SHEET_HALF_W - 6;
    const p = [at(-X, y0), at(X, y0), at(X, b), at(-X, b)];
    ctx.beginPath();
    p.forEach((q, i) => (i ? ctx.lineTo(q.sx, q.sy) : ctx.moveTo(q.sx, q.sy)));
    ctx.closePath();
    ctx.fillStyle = "rgba(255,255,255,0.66)";
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = "rgba(38,104,190,0.75)";
    for (const y of [y0, b]) {
      ctx.beginPath();
      ctx.moveTo(at(-X, y).sx, at(-X, y).sy);
      ctx.lineTo(at(X, y).sx, at(X, y).sy);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(64,128,206,0.55)";
    for (const [fx, fy, size] of FLECKS) {
      const y = a + (b - a) * fy;
      if (y >= near) continue;
      const q = at(fx * X, y);
      const r = Math.min(5, size * 2.6 * q.k);
      ctx.fillRect(q.sx - r, q.sy - r * 0.35, r * 2, r * 0.7);
    }
  }
}

/** What lies on the ice under the stones: the way, the ghost's ring and the ring where the stone would stop. */
export function paintGuideIce(ctx: CanvasRenderingContext2D, s: CurlingState, g: CurlGuide, way: readonly { x: number; y: number }[] | null, v: CurlView, now: number): void {
  if (way && way.length > 1) {
    let gone = 0;
    let due = 12;
    for (let i = 1; i < way.length; i++) {
      gone += Math.hypot(way[i]!.x - way[i - 1]!.x, way[i]!.y - way[i - 1]!.y);
      if (gone < due) continue;
      due = gone + 30;
      const p = curlProject(way[i]!.x, way[i]!.y, v);
      const flat = curlProject(way[i]!.x, way[i]!.y + 5, v).sy - curlProject(way[i]!.x, way[i]!.y - 5, v).sy;
      const q = flat / 10 / p.k;
      for (const [r, c] of [[6.4, GUIDE.ink], [4.4, GUIDE.gold]] as const) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.ellipse(p.sx, p.sy, r * p.k, Math.max(1, r * p.k * q), 0, 0, TAU);
        ctx.fill();
      }
    }
  }
  if (g.lit >= 0 && s.live[g.lit]) {
    const beat = reducedMotion() ? 0 : Math.sin(now / 190) * 2;
    ring(ctx, s.x[g.lit]! / CU, s.y[g.lit]! / CU, STONE_R + 8 + beat, 6, GUIDE.red, v);
  }
  ring(ctx, g.ghost.x, g.ghost.y, GHOST_R, 5, GUIDE.gold, v);
  if (g.look && (g.push || s.phase !== CURL_AIM) && g.look.live) ring(ctx, g.look.x, g.look.y, STOP_R, 7, ringColour(g.tone), v);
}

/* ------------------------------------ the HUD ------------------------------------ */

const FONT = (px: number, weight = 800) => `${weight} ${px}px Archivo, system-ui, sans-serif`;
/** The line's card, right of the hanging screen. */
export const CARD = { x: 112, y: 14, w: 266, h: 54 } as const;
/** The push's rail, up the right edge: a px of push is a px of rail. */
export const RAIL = { x: 352, y: 300, w: 20, h: PUSH9.most } as const;

/** Text at the largest size that fits (never under 10 px, never cut). */
function fit(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, room: number, px: number, weight: number): void {
  let size = px;
  ctx.font = FONT(size, weight);
  while (size > 10 && ctx.measureText(text).width > room) ctx.font = FONT(--size, weight);
  ctx.fillText(text, x, y);
}

function card(ctx: CanvasRenderingContext2D, g: CurlGuide): void {
  if (!g.say) return;
  const { x, y: y0, w } = CARD;
  // curlRev 10's brief has a small line over the other two.
  const over = g.top ? 17 : 0;
  const h = CARD.h + over;
  const edge = g.tone === "good" ? GUIDE.good : g.tone === "warn" ? GUIDE.warn : g.tone === "red" ? GUIDE.red : g.tone === "gold" ? GUIDE.gold : "rgba(255,255,255,0.4)";
  ctx.fillStyle = "rgba(6,12,32,0.86)";
  ctx.beginPath();
  ctx.roundRect(x, y0, w, h, 12);
  ctx.fill();
  ctx.fillStyle = edge;
  ctx.beginPath();
  ctx.roundRect(x, y0, 6, h, [12, 0, 0, 12]);
  ctx.fill();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  if (g.top) {
    ctx.fillStyle = GUIDE.gold;
    fit(ctx, g.top, x + 17, y0 + 15, w - 28, 12, 700);
  }
  const y = y0 + over;
  ctx.fillStyle = GUIDE.white;
  fit(ctx, g.say, x + 17, y + (g.sub ? 19 : CARD.h / 2), w - 28, 19, 800);
  if (g.sub) {
    ctx.fillStyle = "rgba(224,234,252,0.92)";
    fit(ctx, g.sub, x + 17, y + 39, w - 28, 13, 600);
  }
}

let band: { key: string; lo: number; hi: number } | null = null;
/** The pushes that stop in the house, for the line the ghost is on (worked out when the call moves). */
function houseBand(g: CurlGuide): { lo: number; hi: number } {
  const key = `${g.ghost.x}:${g.call.weight}`;
  if (band?.key !== key) {
    const at = (y: number) => push9At(curlCall(0, g.ghost.x, y, 0).weight, g.call.weight);
    band = { key, lo: at(IN_HOUSE), hi: at(-IN_HOUSE) };
  }
  return band;
}

function rail(ctx: CanvasRenderingContext2D, g: CurlGuide, aids: Curl9Aids): void {
  const { x, y, w, h } = RAIL;
  const row = (px: number) => y + h - Math.max(0, Math.min(h, px));
  const px = g.push?.px ?? 0;
  ctx.fillStyle = "rgba(6,12,32,0.9)";
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x - 4, y - 4, w + 8, h + 8, w / 2 + 4);
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, w / 2);
  ctx.clip();
  if (aids.zone) {
    const z = houseBand(g);
    ctx.fillStyle = "rgba(110,190,255,0.5)";
    ctx.fillRect(x, row(z.hi), w, row(z.lo) - row(z.hi));
  }
  const ok = g.push?.weight != null;
  ctx.fillStyle = !ok ? "rgba(255,255,255,0.45)" : g.tone === "good" ? GUIDE.good : g.tone === "warn" ? GUIDE.warn : GUIDE.gold;
  ctx.fillRect(x, row(px), w, y + h - row(px));
  ctx.restore();
  // The mark: the push the aim asks for, always the same reach.
  const m = row(PUSH9.call);
  ctx.fillStyle = GUIDE.white;
  ctx.beginPath();
  ctx.roundRect(x - 9, m - 2.5, w + 18, 5, 2.5);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 11, m);
  ctx.lineTo(x - 22, m - 8);
  ctx.lineTo(x - 22, m + 8);
  ctx.closePath();
  ctx.fill();
}

/** curlRev 10: the place for this stone, a green ring on the ice with its name over it, until the gold stone is on it. */
function place(ctx: CanvasRenderingContext2D, g: CurlGuide, v: CurlView, now: number): void {
  if (!g.spot || g.push) return;
  const near = Math.abs(g.ghost.x - g.spot.x) <= 10 && Math.abs(g.ghost.y - g.spot.y) <= 14;
  const beat = reducedMotion() ? 0 : Math.sin(now / 190) * 3;
  ring(ctx, g.spot.x, g.spot.y, GHOST_R + 9 + (near ? 0 : beat), 7, GUIDE.good, v);
  if (near) return;
  const p = curlProject(g.spot.x + GHOST_R + 16, g.spot.y, v);
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = FONT(13);
  const w = ctx.measureText("Here").width + 14;
  ctx.fillStyle = "rgba(6,12,32,0.86)";
  ctx.beginPath();
  ctx.roundRect(p.sx, p.sy - 11, w, 22, 8);
  ctx.fill();
  ctx.fillStyle = GUIDE.white;
  ctx.fillText("Here", p.sx + 7, p.sy + 0.5);
}

/** The marker over what is aimed at: gold over the ghost stone, red over the red to knock away. */
function pointer(ctx: CanvasRenderingContext2D, s: CurlingState, g: CurlGuide, v: CurlView, now: number): void {
  const red = g.strike && g.lit >= 0 && !!s.live[g.lit];
  if (!red && !g.look) return;
  const p = red ? curlProject(s.x[g.lit]! / CU, s.y[g.lit]! / CU, v) : curlProject(g.ghost.x, g.ghost.y, v);
  const y = p.sy - 26 * p.k - 9 - (reducedMotion() ? 0 : Math.abs(Math.sin(now / 260)) * 5);
  for (const [grow, c] of [[3, red ? GUIDE.white : GUIDE.ink], [0, red ? GUIDE.red : GUIDE.gold]] as const) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(p.sx, y + 9 + grow * 1.5);
    ctx.lineTo(p.sx - 10 - grow, y - 7 - grow);
    ctx.lineTo(p.sx + 10 + grow, y - 7 - grow);
    ctx.closePath();
    ctx.fill();
  }
}

/** The line, the rail and the marker, over the 2D or the 3D world. */
export function drawCurlGuideHud(ctx: CanvasRenderingContext2D, s: CurlingState, g: CurlGuide, aids: Curl9Aids, v: CurlView, now: number): void {
  if (s.over) return;
  ctx.save();
  if (s.phase === CURL_AIM) place(ctx, g, v, now);
  if (s.phase === CURL_AIM) pointer(ctx, s, g, v, now);
  if (g.push) rail(ctx, g, aids);
  card(ctx, g);
  ctx.restore();
}
