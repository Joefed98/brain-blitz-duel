/**
 * Circuit Duel live's board: Circuit Duel's signed plates, tracks, terminals, live wire and spark (circuit2.renderer.ts,
 * circuit3.renderer.ts) with two players on it. This player is cyan from the bottom; the rival is orange from the top, a diamond
 * with their name. A tap turns the tile it lands on (`clTileAt` uses the same layout). Display only.
 */
import { CT_CROSS, CT_P_ONE } from "@/lib/arcade/circuitBase";
import { CYAN, frame, litTrack, nextTile, paintFloor, plate, RED, routePoints, spark, STEEL, STEEL_NEW, track, type Step } from "@/lib/arcade/circuit2.renderer";
import { goldArt } from "@/lib/arcade/circuit3.renderer";
import type { CtLayout } from "@/lib/arcade/circuit.renderer";
import type { CanvasSize } from "@/lib/arcade/engine";
import { clamp, clamp01, cutRect, dash, drawSprite, easeOut, glow, JZ_FONT, rgba, screenScale, shards, strokeLight, TAU, trace, type Ctx, type Point, type Rgb } from "@/lib/arcade/joulzArt.renderer";
import { stamp } from "@/lib/arcade/joulzKept.renderer";
import { CL_BROKEN, CL_CELLS, CL_COLS, CL_EDGE, CL_ROWS, clAhead, clHome, clLoop, clRoute, clWires, clX, clY, type CircuitLiveState, type ClStep } from "./game";
import { CIRCUIT_LIVE_TUNING as T } from "./tuning";

const ORANGE: Rgb = [255, 134, 87];
const SIDE = [
  { rgb: CYAN, line: "#35DAF6", core: "#FFFFFF", pale: "#9CF6FF", text: "#C8F8FF" },
  { rgb: ORANGE, line: "#FF8657", core: "#FFF1EA", pale: "#FFC7AE", text: "#FFC7AE" },
] as const;

/** What has just happened, as the table keeps it: `age` in ms. */
export type ClFresh =
  | { kind: "gold"; mine: boolean; age: number; i: number }
  | { kind: "loop"; mine: boolean; age: number; ring: readonly number[]; inside: readonly number[]; points: number }
  | { kind: "burn"; mine: boolean; age: number; i: number; trail: readonly ClStep[] }
  | { kind: "refused"; mine: boolean; age: number; i: number };
export interface CircuitLivePicture {
  s: CircuitLiveState;
  time: number;
  fresh: readonly ClFresh[];
  rival: string;
  words: boolean;
  away: boolean;
  waiting: boolean;
  over: boolean;
  still: boolean;
  low: boolean;
  hint: boolean;
  cursor: number;
}

export function circuitLiveLayout({ width: W, height: A }: CanvasSize): CtLayout {
  let cw = (W - 6) / CL_COLS;
  let ch = (A - 6) / CL_ROWS;
  if (cw > ch * 1.1) cw = ch * 1.1;
  if (ch > cw * 1.48) ch = cw * 1.48;
  const [bw, bh] = [CL_COLS * cw, CL_ROWS * ch];
  return { W, A, tall: A >= 700, hudH: 0, cw, ch, c: Math.min(cw, ch), bx: (W - bw) / 2, by: (A - bh) / 2, bw, bh, od: { x: 0, y: 0, w: 0, h: 0 } };
}
/** The tile under a finger, or -1. */
export function clTileAt(size: CanvasSize, x: number, y: number): number {
  const L = circuitLiveLayout(size);
  const c = Math.floor((x - L.bx) / L.cw);
  const r = Math.floor((y - L.by) / L.ch);
  return c < 0 || r < 0 || c >= CL_COLS || r >= CL_ROWS ? -1 : r * CL_COLS + c;
}
const mid = (L: CtLayout, i: number): Point => [L.bx + (clX(i) + 0.5) * L.cw, L.by + (clY(i) + 0.5) * L.ch];
const step = (e: ClStep): Step => ({ x: clX(e.i), y: clY(e.i), from: e.from, to: e.to });

function word(c: Ctx, L: CtLayout, text: string, x: number, y: number, px: number, colour: string, a = 1): void {
  if (a <= 0.01) return;
  c.save();
  c.globalAlpha *= clamp01(a);
  c.font = `800 ${px}px ${JZ_FONT}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  const half = c.measureText(text).width / 2 + 5;
  const cx = clamp(x, half, Math.max(half, L.W - half));
  const cy = clamp(y, px * 0.7, L.A - px * 0.7);
  c.strokeStyle = "rgba(3,5,10,0.94)";
  c.lineWidth = Math.max(4, px * 0.26);
  c.strokeText(text, cx, cy);
  c.fillStyle = colour;
  c.fillText(text, cx, cy);
  c.restore();
}
/** Live wire in a side's colour: circuit2.renderer.ts `wireArt`, told whose it is. */
function wire(c: Ctx, pts: readonly Point[], seat: 0 | 1, low: boolean, a = 1): void {
  if (pts.length < 2) return;
  const { rgb } = SIDE[seat];
  c.save();
  c.globalAlpha *= a;
  c.lineCap = "butt";
  c.lineJoin = "round";
  trace(c, pts);
  const steps = low ? 3 : 7;
  for (let i = steps; i > 0; i--) {
    const k = i / steps;
    c.strokeStyle = rgba(rgb, (0.17 * 11) / steps / 1.6 * (1.25 - k));
    c.lineWidth = 9 + 26 * k ** 1.5;
    c.stroke();
  }
  for (const [w, col] of seat === 0 ? ([[9.6, "#10C4EA"], [7.6, "#35DAF6"], [5.8, "#96F1FF"], [3.6, "#FFFFFF"]] as const) : ([[9.6, "#C9481D"], [7.6, "#FF7A45"], [5.8, "#FFB795"], [3.2, "#FFF1EA"]] as const)) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke();
  }
  c.restore();
}
/** A tile washed in a side's colour: a loop about to close (dashes), or just closed (solid, fading). */
function wash(c: Ctx, L: CtLayout, i: number, seat: 0 | 1, a: number, ready: boolean): void {
  const { rgb, pale } = SIDE[seat];
  const [x, y] = [L.bx + clX(i) * L.cw, L.by + clY(i) * L.ch];
  c.save();
  cutRect(c, x + 2.4, y + 2.4, L.cw - 4.8, L.ch - 4.8, 5);
  c.fillStyle = rgba(rgb, (ready ? 0.24 : 0.62) * a);
  c.fill();
  c.strokeStyle = pale;
  c.globalAlpha *= a;
  c.lineWidth = 1.6;
  if (ready) dash(c, [6, 5]);
  c.stroke();
  c.restore();
}
function diamond(c: Ctx, x: number, y: number, r: number, away: boolean): void {
  glow(c, x, y, r * 5, ORANGE, away ? 0.3 : 1);
  c.beginPath();
  c.moveTo(x, y - r);
  c.lineTo(x + r, y);
  c.lineTo(x, y + r);
  c.lineTo(x - r, y);
  c.closePath();
  c.fillStyle = away ? "#8B8F9B" : "#FFF1EA";
  c.fill();
  c.lineWidth = 2.6;
  c.strokeStyle = away ? "#5D6270" : "#FF7A45";
  c.stroke();
}

function tiles(c: Ctx, L: CtLayout, p: CircuitLivePicture, live: readonly number[], unit: number): void {
  const { s } = p;
  const size = `${L.cw.toFixed(2)}x${L.ch.toFixed(2)}`;
  for (let i = 0; i < CL_CELLS; i++) {
    if (live[i]) continue;
    const [x, y] = mid(L, i);
    const laid = s.laid[i]! >= 0 ? s.tick - s.laid[i]! : 999;
    const grow = laid < 14 && !p.still ? easeOut(laid / 14) : 1;
    if (s.gold[i]) {
      const k = grow;
      const m = 10;
      c.save();
      c.translate(x, y);
      c.scale(k, k);
      c.translate(-x, -y);
      stamp(c, `circuitlive-gold:${size}`, x - L.cw / 2 - m, y - L.ch / 2 - m, L.cw + 2 * m, L.ch + 2 * m, (g) => {
        g.translate(L.cw / 2 + m, L.ch / 2 + m);
        goldArt(g, L);
      }, unit);
      c.restore();
      continue;
    }
    const since = s.turned[i]! >= 0 ? s.tick - s.turned[i]! : 99;
    const rot = since < 7 && !p.over && !p.still ? (-Math.PI / 2) * (1 - since / 7) ** 2 : 0;
    // Whose hand turned it: that is how a trap shows.
    if (since < 40 && s.hand[i]) {
      const a = 1 - since / 40;
      for (const seat of [0, 1] as const) if (s.hand[i]! & (seat + 1)) frame(c, L, clX(i), clY(i), SIDE[seat].rgb, SIDE[seat].pale, 1.8, a, 7, false);
    }
    c.save();
    c.globalAlpha *= grow;
    if (rot) {
      c.beginPath();
      c.rect(x - L.cw / 2, y - L.ch / 2, L.cw, L.ch);
      c.clip();
      c.translate(x, y);
      track(c, L, s.grid[i]!, STEEL, rot, "none");
    } else {
      const fresh = s.gen[i]! > 0;
      stamp(c, `circuitlive-track:${s.grid[i]}:${fresh}:${size}`, x - L.cw / 2, y - L.ch / 2, L.cw, L.ch, (g) => {
        g.translate(L.cw / 2, L.ch / 2);
        track(g, L, s.grid[i]!, fresh ? STEEL_NEW : STEEL, 0, "none");
      }, unit);
    }
    c.restore();
  }
}
/** The way joined up ahead of a side's spark, the loop it would close, and where it breaks. */
function ahead(c: Ctx, L: CtLayout, p: CircuitLivePicture, seat: 0 | 1, live: readonly number[], unit: number): void {
  const { s } = p;
  const route = clRoute(s, seat, 9, live as number[]);
  const { rgb, line, text } = SIDE[seat];
  const own = s.s[seat].trail;
  if (route.home >= 0) {
    const from = own.findIndex((e) => e.i === route.home);
    const again = route.steps.findIndex((e) => e.i === route.home);
    const ring = from >= 0 ? [...own.slice(from), ...route.steps] : route.steps.slice(again);
    const loop = clLoop(T, s, seat, ring.map((e) => e.i), s.s[1 - seat]!.trail.at(-1)?.i ?? -1, live as number[]);
    if (loop.worth) {
      for (const i of loop.inside) wash(c, L, i, seat, 1, true);
      const at = loop.inside.map((i) => mid(L, i));
      if (p.words) word(c, L, `+${loop.worth}`, at.reduce((n, q) => n + q[0], 0) / at.length, at.reduce((n, q) => n + q[1], 0) / at.length, 20, text);
    }
  }
  route.steps.forEach((e, k) => {
    const q = step(e);
    if (k === 0 && seat === 0) nextTile(c, L, q.x, q.y, true, unit);
    if (s.gold[e.i]) return;
    litTrack(c, L, q.x, q.y, s.grid[e.i] === CT_CROSS ? q.from | q.to : s.grid[e.i]!, rgb, line, (seat === 0 ? 1 : 0.75) * (1 - k * 0.07));
  });
  const next = clAhead(s, seat).i;
  // Theirs is locked: a frame in their colour, with cut corners.
  if (seat === 1 && next >= 0 && !live[next]) frame(c, L, clX(next), clY(next), ORANGE, "#FFC7AE", 2, 0.9, 7, true);
  if (seat === 0 && route.stop && route.steps.length < 4) {
    const { stop } = route;
    const i = stop.why === CL_EDGE ? stop.at : stop.i;
    frame(c, L, clX(i), clY(i), RED, "#FFC2CE", 2.4, route.steps.length < 2 ? 1 : 0.7, 9, false);
    if (stop.why === CL_BROKEN && !route.steps.length) nextTile(c, L, clX(i), clY(i), true, unit);
  }
}

export function drawCircuitLive(c: Ctx, p: CircuitLivePicture, size: CanvasSize): void {
  const L = circuitLiveLayout(size);
  const { s } = p;
  const unit = Math.max(1, screenScale(c));
  const live = clWires(s);
  c.save();
  drawSprite(c, `circuitlive-board:${size.width}x${size.height}`, 0, 0, size.width, size.height, (g) => {
    paintFloor(g, L.W, L.A);
    g.fillStyle = "#020306";
    g.fillRect(L.bx - 3, L.by - 3, L.bw + 6, L.bh + 6);
    for (let i = 0; i < CL_CELLS; i++) plate(g, L.bx + clX(i) * L.cw, L.by + clY(i) * L.ch, L.cw, L.ch);
    // Each end in its player's light.
    for (const [seat, y] of [[1, L.by], [0, L.by + L.bh]] as const) {
      const reach = L.ch * 0.9 * (seat ? 1 : -1);
      const light = g.createLinearGradient(0, y, 0, y + reach);
      light.addColorStop(0, rgba(SIDE[seat].rgb, 0.34));
      light.addColorStop(1, rgba(SIDE[seat].rgb, 0));
      g.fillStyle = light;
      g.fillRect(0, Math.min(y, y + reach), L.W, Math.abs(reach));
    }
  });
  tiles(c, L, p, live, unit);
  if (!p.over) for (const seat of [1, 0] as const) if (!p.waiting) ahead(c, L, p, seat, live, unit);

  for (const f of p.fresh) {
    if (f.kind !== "loop" || f.age > 900) continue;
    const a = 1 - easeOut(f.age / 900);
    for (const i of [...f.ring, ...f.inside]) wash(c, L, i, f.mine ? 0 : 1, f.inside.includes(i) ? a : a * 0.6, false);
  }
  for (const f of p.fresh) {
    if (f.kind !== "burn" || f.age > 600) continue;
    const a = 1 - f.age / 600;
    wire(c, routePoints(L, f.trail.map(step)), f.mine ? 0 : 1, true, a * 0.5);
    const [x, y] = mid(L, f.i);
    glow(c, x, y, L.c * 1.4, RED, a);
    shards(c, x, y, p.low ? 8 : 18, L.c, f.age / 600, f.i, ["#FF6B86", "#FFFFFF"], 0.8);
  }
  for (const seat of [1, 0] as const) {
    const q = s.s[seat];
    const { rgb } = SIDE[seat];
    let at: Point;
    if (q.trail.length) {
      const pts = routePoints(L, q.trail.map(step), q.p / CT_P_ONE);
      wire(c, pts, seat, p.low);
      at = pts[pts.length - 1]!;
    } else {
      // At home: a ring that closes as the wait runs out.
      const i = clHome(seat);
      const [x] = mid(L, i);
      at = [x, seat === 0 ? L.by + L.bh - 9 : L.by + 9];
      const left = clamp01((q.go - p.time) / T.burnt);
      c.beginPath();
      c.arc(at[0], at[1], 13, -TAU / 4, -TAU / 4 + TAU * (1 - left));
      strokeLight(c, rgb, SIDE[seat].pale, 2.4, 1, 4);
    }
    if (seat === 0) spark(c, at[0], at[1], clamp(L.c * 0.085, 4, 6), rgb, "#BDF7FF", p.still ? 0 : Math.floor(p.time / 3), "circuitlive-me", unit);
    else {
      diamond(c, at[0], at[1], 7.6, p.away || p.waiting);
      if (p.rival) word(c, L, p.rival, at[0], at[1] < L.by + 34 ? at[1] + 22 : at[1] - 20, 12, p.away ? "#B9BECB" : "#FFC0A6");
    }
  }
  for (const f of p.fresh) {
    const a = clamp01((1200 - f.age) / 350);
    if (f.kind === "refused") {
      if (f.age < 260) frame(c, L, clX(f.i), clY(f.i), [150, 168, 190], "#DCE6F2", 2, 1 - f.age / 260, 5, true);
    } else if (f.kind !== "burn" && p.words && (f.kind === "gold" || f.points > 0)) {
      const on = f.kind === "gold" ? [f.i] : f.inside;
      const pts = on.map((i) => mid(L, i));
      const [x, y] = [0, 1].map((k) => pts.reduce((n, q) => n + q[k]!, 0) / pts.length) as [number, number];
      if (f.kind === "gold") glow(c, x, y, L.c, [255, 200, 84], a * 0.8);
      word(c, L, `+${f.kind === "gold" ? T.gold : f.points}`, x, y - (p.still ? 0 : f.age * 0.016), f.kind === "gold" ? 24 : 34, SIDE[f.mine ? 0 : 1].text, a);
    }
  }
  if (p.cursor >= 0) frame(c, L, clX(p.cursor), clY(p.cursor), [255, 255, 255], "#FFFFFF", 2, 1, 4, false);
  if (p.hint) word(c, L, "Tap a tile to turn it", L.W / 2, L.by + L.bh * 0.72, 22, "#FFFFFF");
  c.restore();
}
