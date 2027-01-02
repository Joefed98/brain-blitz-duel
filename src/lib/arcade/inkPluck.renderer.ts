/**
 * Rainbow Bridge inkRev 22's play picture: the signed look (inkRainbow.renderer.ts: its sky, rails, pot, Captain, coin
 * and ink bar) with the pluck on it. Render only: it reads the run's state and never writes to it.
 *
 * A bridge is drawn where the coin meets it, within 2 px. The one time it leaves its line is while it is pulled or ringing
 * after: then the line itself stays, dotted, since that is where the coin still lands.
 */
import { reducedMotion } from "./art.renderer";
import type { CanvasSize } from "./engine";
import { hudInWorld, noteHud } from "./hudPlacement";
import { INK_RIBBON_COIN, INK_SKY_H, INK_WORLD_W, type InkLevel, type InkState } from "./inkBridge";
import { inkFlexName } from "./inkFlex";
import {
  INK_PLUCK, INK_PLUCK_LEVELS, PULL_ONE, U, inkPluckUsed, pluckAlong, pluckHoldAt, pluckLandings, pluckLine, pluckPotX, pluckSpoutCoin, pluckSpoutY, pluckThrowWay, pluckWay,
  type InkPluckState, type PluckBridge, type PluckHold, type PluckMade,
} from "./inkPluck";
import { LEAN_PER_PX, pluckReach } from "./inkPluckHand";
import { PLUCK_ASK, pluckWhy, type PluckWhy } from "./inkPluckSay";
import { bowLayout, drawBowCoin, drawCaptain, drawFlock, drawHud, drawIsland, drawPot, drawSpout, glint, glow, isleOf, landed, rail, remember, shade, sinkCoin, trace, type Isle } from "./inkRainbow.renderer";
import { JZ_FONT } from "./joulzArt.renderer";
import { seaDeviceScale } from "./seas.renderer";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";

type Ctx = CanvasRenderingContext2D;
type P = { x: number; y: number };
const TAU = Math.PI * 2;
const NAVY = "#17143A", RED = "#FF4D5E", MINT = "#7DFFB0", GOLD = "#FFE27A", CORD = "#FFC93C", WARM = "#FFB26B";
const R = INK_RIBBON_COIN;
const W = INK_WORLD_W;
/** px a whole pull bends the bridge, and the most a bridge gives under the coin (the 2 px rule). */
const BOW = 78;
const GIVE = 1.9;

const clamp = (v: number, lo = 0, hi = 1): number => Math.max(lo, Math.min(hi, v));
const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const px = (p: { x: number; y: number }): P => ({ x: p.x / U, y: p.y / U });
/** A bridge's direction and the way up off it. */
const dirOf = (br: PluckBridge) => ({ tx: br.tx / 16384, ty: br.ty / 16384, nx: br.ty / 16384, ny: -br.tx / 16384 });

/* ================================ A bent bridge ================================ */

interface Bow {
  /** How far along it is held, px, and how deep, px. */
  at: number;
  depth: number;
  held: boolean;
}
/** Two straight arms and a rounded middle: 0 at the ends, 1 where it is held. */
function sag(at: number, along: number, chord: number): number {
  const g = clamp(along < at ? along / at : (chord - along) / (chord - at));
  return 1.24 * g - 0.24 * g ** 6;
}
/** The line of a bridge bent by `bow`. */
function bent(br: PluckBridge, bow: Bow): P[] {
  const d = dirOf(br), chord = br.chord / U, a = px(br.pts[0]!);
  const n = Math.max(12, Math.ceil(br.len / U / 7));
  const out: P[] = [];
  let s = 0, before = 0;
  for (let i = 0; i <= n; i++) {
    const want = ((br.len / U) * i) / n;
    while (s < br.segs.length - 1 && want > before + br.segs[s]!.l / U) before += br.segs[s++]!.l / U;
    const g = br.segs[s]!, x = g.x / U + (g.tx / 16384) * (want - before), y = g.y / U + (g.ty / 16384) * (want - before);
    const f = sag(bow.at, clamp((x - a.x) * d.tx + (y - a.y) * d.ty, 0, chord), chord) * bow.depth;
    out.push({ x: x - d.nx * f, y: y - d.ny * f });
  }
  return out;
}
const heldAt = (br: PluckBridge, h: { x: number; y: number; lean: number }): number => pluckHoldAt(br, pluckAlong(br, h.x, h.y), h.lean) / U;

/** How a bridge is bent now: in the hand, snapping back, or giving a hair under the coin's weight. */
function bowNow(p: InkPluckState, i: number, tick: number, win: number, still: boolean): Bow | null {
  const br = p.bridges[i]!, h = p.hold;
  if (h?.i === i) return { at: heldAt(br, h), depth: (BOW * h.pull) / PULL_ONE, held: true };
  const sent = letOf(p, i);
  if (sent) {
    const k = tick - sent.at;
    const left = clamp(1 - k / (win + INK_PLUCK.fadeEarly));
    // The snap: home in three ticks, a little past, and ringing out.
    if (k >= 0 && left > 0 && (!still || k < 3)) return { at: heldAt(br, sent.h), depth: ((BOW * sent.h.pull) / PULL_ONE) * (k < 3 ? 1 - 0.42 * k : -0.3 * left * Math.cos((k - 3) * 0.9)), held: false };
  }
  const c = p.coin;
  if (c.on === i && !still && !p.wait) {
    // The coin's weight: a hair of give under it, a touch more as it lands, and never past the 2 px it may leave its line.
    const age = tick - p.landAt, hard = clamp(p.into / U / 9);
    return { at: clamp(pluckAlong(br, c.x, c.y) / U, 4, br.chord / U - 4), depth: Math.min(GIVE, 0.9 + (age < 14 ? (1 - age / 14) * (0.4 + hard) * Math.cos(age * 0.55) : 0)), held: false };
  }
  return null;
}
/** The pull a bridge was last let go from, and when: on its way to a landing still to come, or thrown. */
function letOf(p: InkPluckState, i: number): { h: Pick<PluckHold, "x" | "y" | "pull" | "lean">; at: number } | null {
  if (p.let?.i === i) return { h: p.let, at: p.let.at };
  const m = p.made[p.made.length - 1];
  return m?.i === i ? { h: m, at: m.off < 0 ? m.tick + m.off : m.tick } : null;
}

const RAILS = new WeakMap<Ctx, { of: readonly PluckBridge[]; skip: number; w: number; h: number; art: HTMLCanvasElement }>();
/** Every bridge but the bent one, kept as a picture until one is drawn, taken away or bent. */
function firmRails(c: Ctx, bridges: readonly PluckBridge[], skip: number): void {
  if (bridges.length <= (skip >= 0 ? 1 : 0)) return;
  const paint = (q: Ctx): void => bridges.forEach((b, i) => i !== skip && rail(q, b.pts.map(px)));
  if (typeof document === "undefined") return paint(c);
  const scale = seaDeviceScale(c), w = Math.round((W + 24) * scale), h = Math.round((INK_SKY_H + 24) * scale);
  let had = RAILS.get(c);
  if (!had || had.of !== bridges || had.skip !== skip || had.w !== w || had.h !== h) {
    const art = had?.art ?? document.createElement("canvas");
    if (art.width !== w || art.height !== h) {
      art.width = w;
      art.height = h;
    }
    const q = art.getContext("2d");
    if (!q) return paint(c);
    q.setTransform(1, 0, 0, 1, 0, 0);
    q.clearRect(0, 0, w, h);
    q.setTransform(scale, 0, 0, scale, 12 * scale, 12 * scale);
    paint(q);
    had = { of: bridges, skip, w, h, art };
    RAILS.set(c, had);
  }
  c.drawImage(had.art, -12, -12, W + 24, INK_SKY_H + 24);
}

/* ================================ Marks and words ================================ */

function write(c: Ctx, text: string, x: number, y: number, size: number, hue: string, weight = 900): void {
  c.font = `${weight} ${size}px ${JZ_FONT}`;
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.lineJoin = "round";
  c.lineWidth = size * 0.3;
  c.strokeStyle = "rgba(23,20,58,.88)";
  const half = c.measureText(text).width / 2 + size * 0.2, at = clamp(x, half + 4, W - half - 4);
  c.strokeText(text, at, y);
  c.fillStyle = hue;
  c.fillText(text, at, y);
}
/** Strokes what is traced twice: a dark edge, then its colour. */
function edged(c: Ctx, w: number, hue: string, edge = 3.4, dark = 0.7): void {
  c.strokeStyle = `rgba(23,20,58,${dark})`;
  c.lineWidth = w + edge;
  c.stroke();
  c.strokeStyle = hue;
  c.lineWidth = w;
  c.stroke();
}
function ring(c: Ctx, p: P, r: number, w: number, hue: string, edge = 3): void {
  c.beginPath();
  c.arc(p.x, p.y, r, 0, TAU);
  edged(c, w, hue, edge);
}
/** A way ahead as beads the same distance apart. */
function beads(c: Ctx, path: readonly P[], hue: string, size = 3): void {
  const list: P[] = [];
  let gone = 6;
  for (let i = 1; i < path.length; i++) {
    gone += Math.hypot(path[i]!.x - path[i - 1]!.x, path[i]!.y - path[i - 1]!.y);
    if (gone < 13) continue;
    gone = 0;
    list.push(path[i]!);
  }
  for (const [fill, r] of [["rgba(23,20,58,.75)", size + 1.6], [hue, size]] as const) {
    c.fillStyle = fill;
    c.beginPath();
    for (const p of list) {
      c.moveTo(p.x + r, p.y);
      c.arc(p.x, p.y, r, 0, TAU);
    }
    c.fill();
  }
}
const wayPx = (path: readonly { x: number; y: number }[]): P[] => path.map(px);

/* ================================ Before the drop ================================ */

interface Plan {
  of: readonly PluckBridge[];
  draft: PluckBridge | null;
  key: number;
  path: P[];
  end: string;
  full: P[] | null;
}
const PLANS = new WeakMap<Ctx, Plan>();
/** How the coin will go if it is dropped now, and the hardest straight throw the last bridge it reaches has. */
function planOf(c: Ctx, state: InkState, p: InkPluckState, lvl: InkLevel): Plan {
  const rules = INK_PLUCK_LEVELS[inkFlexName(state.flex)], all = (state.tries ?? 0) >= INK_PLUCK.nudge;
  const moves = lvl.slideAmp > 0 || lvl.blocks.some((b) => b.sway);
  const key = state.level * 4 + Math.min(3, state.tries ?? 0) + (moves ? (state.tick >> 2) * 64 : 0);
  const had = PLANS.get(c);
  if (had && had.of === p.bridges && had.draft === p.draft && had.key === key) return had;
  const bridges = p.draft ? [...p.bridges, p.draft] : p.bridges;
  const way = pluckWay(pluckSpoutCoin(lvl), lvl, bridges, state.tick + INK_PLUCK.rattle, 600);
  const lands = pluckLandings(pluckSpoutCoin(lvl), lvl, bridges, state.tick, INK_PLUCK.rattle);
  let path = way.path, end: string = way.end ?? "more";
  if (rules.see < 60 && !all) {
    const cut = (lands[0] ? lands[0].at - state.tick - INK_PLUCK.rattle : 0) + rules.see + 30;
    if (path.length > cut) {
      path = path.slice(0, cut);
      end = "more";
    }
  }
  const last = lands[lands.length - 1];
  let full: P[] | null = null;
  if (last && lvl.ask !== "ramp") {
    const w = pluckThrowWay(lvl, bridges, last.i, last.x, last.y, PULL_ONE, 0, 1024, last.at, Math.min(all ? 400 : rules.see, 130)).path;
    const low = w.findIndex((q, i) => i > 0 && q.y > w[i - 1]!.y && q.y > Math.max((lvl.bucketY + 20) * U, last.y));
    full = wayPx(low > 0 ? w.slice(0, low) : w);
  }
  const plan: Plan = { of: p.bridges, draft: p.draft, key, path: wayPx(path), end, full };
  PLANS.set(c, plan);
  return plan;
}
function drawPlan(c: Ctx, state: InkState, p: InkPluckState, lvl: InkLevel): void {
  c.save();
  c.lineCap = "round";
  if ((state.tries ?? 0) >= INK_PLUCK.nudge) {
    // After two misses: one way that works, to draw over.
    c.setLineDash([9, 9]);
    for (const l of lvl.ref) {
      const br = pluckLine(l[0]!, l[1]!, l[2]!, l[3]!);
      if (!br) continue;
      trace(c, br.pts.map(px));
      edged(c, 4, "rgba(255,255,255,.85)", 3, 0.4);
    }
    c.setLineDash([]);
  }
  if (!p.bridges.length && !p.draft) {
    c.restore();
    return;
  }
  const plan = planOf(c, state, p, lvl), good = plan.end === "pot";
  if (plan.full && plan.full.length > 3) {
    c.setLineDash([1, 8]);
    trace(c, plan.full);
    edged(c, 3, "rgba(255,255,255,.95)", 2.4, 0.45);
    c.setLineDash([]);
    const top = plan.full.reduce((a, b) => (b.y < a.y ? b : a));
    write(c, "Full pull", top.x, Math.max(56, top.y - 9), 12, "#FFFFFF", 700);
  }
  if (plan.path.length > 2) beads(c, plan.path, good ? MINT : GOLD);
  const end = plan.path[plan.path.length - 1];
  if (end && (good || plan.end === "bird")) ring(c, end, R, 3, good ? MINT : RED);
  c.restore();
}

/* ================================ In the hand ================================ */

/** While a bridge is held: last go's pull, the throw this one would make, and the place and the moment of the landing. */
function drawHold(c: Ctx, state: InkState, p: InkPluckState, lvl: InkLevel, h: PluckHold, last: PluckMade | null): void {
  const rules = INK_PLUCK_LEVELS[inkFlexName(state.flex)], see = (state.tries ?? 0) >= INK_PLUCK.nudge ? 400 : rules.see;
  const br = p.bridges[h.i]!, spot = px(h), late = !!p.bag && p.bag.at <= state.tick - 40 && p.lands === 0;
  const left = h.at - state.tick, on = Math.abs(left) <= rules.win;
  if (last && last.i === h.i) {
    c.save();
    c.setLineDash([5, 6]);
    trace(c, bent(br, { at: heldAt(br, last), depth: (BOW * last.pull) / PULL_ONE, held: true }));
    c.strokeStyle = "rgba(255,77,94,.85)";
    c.lineWidth = 2.6;
    c.stroke();
    c.restore();
  }
  if (h.pull >= INK_PLUCK.touch) {
    const from = Math.max(h.at, state.tick);
    const w = pluckThrowWay(lvl, p.bridges, h.i, h.x, h.y, h.pull, h.lean, 1024, from, see), good = w.end === "pot";
    beads(c, wayPx(w.path), good ? MINT : GOLD, 3.2);
    if (good || w.end === "bird") ring(c, px(w.path[w.path.length - 1]!), R, 3, good ? MINT : RED);
    if (lvl.slideAmp && see > 60) {
      // A pot that moves: its rim, faint, where it will be when this throw comes down.
      const all = (see > 200 ? w : pluckThrowWay(lvl, p.bridges, h.i, h.x, h.y, h.pull, h.lean, 1024, from, 200)).path;
      const down = all.findIndex((q, i) => i > 4 && q.y > all[i - 1]!.y && q.y >= (lvl.bucketY - 4) * U);
      c.save();
      c.setLineDash([5, 5]);
      c.beginPath();
      c.ellipse(pluckPotX(lvl, from + (down > 0 ? down : 50)) / U, lvl.bucketY, lvl.potW! / 2 + 4, 8, 0, 0, TAU);
      c.lineWidth = 3;
      c.strokeStyle = "#FFFFFF";
      c.stroke();
      c.restore();
    }
  }
  if (late) return;
  if (!p.bag) {
    c.save();
    c.setLineDash([5, 5]);
    c.beginPath();
    c.arc(spot.x, spot.y, R, 0, TAU);
    c.lineWidth = 2.4;
    c.strokeStyle = "rgba(255,255,255,.95)";
    c.stroke();
    c.restore();
  }
  if (left > -12 && left < 45) {
    // A ring that closes on the landing: let go when they meet.
    c.save();
    c.globalAlpha = clamp((45 - left) / 14) * (left < 0 ? 1 + left / 12 : 1);
    ring(c, spot, R + Math.max(0, left) * 1.5, on ? 5 : 3.4, on ? MINT : "#FFFFFF");
    c.restore();
  }
}
/** The cord from the bridge to the thumb, and the dial round the thumb: how much of the pull this bridge has is used. */
function drawCord(c: Ctx, p: InkPluckState, h: PluckHold, bow: Bow, foot: number): void {
  const br = p.bridges[h.i]!, d = dirOf(br), a = px(br.pts[0]!), full = h.pull >= br.most - 4;
  const from = { x: a.x + d.tx * bow.at - d.nx * bow.depth, y: a.y + d.ty * bow.at - d.ny * bow.depth + 5 };
  const t = p.thumb!, x0 = t.x / U, y0 = t.y / U;
  const at = { x: clamp(x0 + t.lean / LEAN_PER_PX, 4, W - 4), y: y0 + (t.pull / PULL_ONE) * pluckReach(y0, foot) };
  const hue = full ? "#FFFFFF" : CORD, dx = at.x - from.x, dy = at.y - from.y, l = Math.hypot(dx, dy) || 1;
  c.save();
  c.lineCap = "round";
  if (l > 40) {
    trace(c, [from, { x: at.x - (dx / l) * 34, y: at.y - (dy / l) * 34 }]);
    edged(c, 2.6, hue, 3.4, 0.6);
  }
  for (const [r, fill] of [[6, NAVY], [3.6, hue]] as const) {
    c.beginPath();
    c.arc(from.x, from.y, r, 0, TAU);
    c.fillStyle = fill;
    c.fill();
  }
  c.beginPath();
  c.arc(at.x, at.y, 34, 0, TAU);
  c.lineWidth = 9;
  c.strokeStyle = "rgba(23,20,58,.5)";
  c.stroke();
  c.lineCap = "butt";
  c.beginPath();
  c.arc(at.x, at.y, 34, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(h.pull / br.most, 0.001, 1));
  c.lineWidth = 5.5;
  c.strokeStyle = hue;
  c.stroke();
  c.restore();
  if (full) write(c, "That’s all it has", from.x, from.y + 26, 13, "#FFFFFF", 700);
}

/* ================================ After a miss ================================ */

function drawMiss(c: Ctx, lvl: InkLevel, trail: readonly number[], why: PluckWhy, marks: boolean): void {
  c.save();
  c.fillStyle = "rgba(255,77,94,.78)";
  c.beginPath();
  for (let i = 0; i < trail.length; i += 6) {
    c.moveTo(trail[i]! + 2.4, trail[i + 1]!);
    c.arc(trail[i]!, trail[i + 1]!, 2.4, 0, TAU);
  }
  c.fill();
  if (marks) {
    c.lineCap = "round";
    const line = (...pts: P[]): void => {
      trace(c, pts);
      edged(c, 3.4, RED, 3.4, 0.8);
    };
    const x = clamp(why.at.x, 12, W - 12), y = why.at.y;
    if (why.kind === "gap") {
      // From the pot's edge to where the coin passed its rim.
      const edge = why.pot + Math.sign(why.at.x - why.pot) * (lvl.potW! / 2 + 4), h = lvl.bucketY - 12;
      line({ x: edge, y: h }, { x, y: h });
      line({ x: edge, y: h - 7 }, { x: edge, y: h + 7 });
      line({ x, y: h - 7 }, { x, y: h + 7 });
    } else if (why.kind === "low") {
      line({ x: x - 14, y: lvl.bucketY }, { x: x + 14, y: lvl.bucketY });
      line({ x, y: lvl.bucketY }, { x, y });
      line({ x: x - 7, y }, { x: x + 7, y });
    } else {
      line({ x: x - 8, y: y - 8 }, { x: x + 8, y: y + 8 });
      line({ x: x + 8, y: y - 8 }, { x: x - 8, y: y + 8 });
    }
  }
  c.restore();
}
/** A plate with up to three lines, its middle at (x, y): a drop's name, or why the last one missed and when it was let go. */
function plate(c: Ctx, head: string, say: string, y: number, a: number, off: number | null, win: number): void {
  if (a <= 0.01) return;
  c.save();
  c.globalAlpha *= a;
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.font = `500 13px ${JZ_FONT}`;
  const rows: string[] = [];
  for (const word of say.split(" ")) {
    const last = rows[rows.length - 1];
    if (last !== undefined && c.measureText(`${last} ${word}`).width <= 300) rows[rows.length - 1] = `${last} ${word}`;
    else rows.push(word);
  }
  c.font = `800 18px ${JZ_FONT}`;
  const head1 = c.measureText(head).width;
  c.font = `500 13px ${JZ_FONT}`;
  const w = Math.max(off === null ? 0 : 236, head1, ...rows.map((r) => c.measureText(r).width)) + 34, h = 32 + rows.length * 17 + (off === null ? 0 : 36);
  const x = W / 2, top = y - h / 2;
  c.fillStyle = "rgba(23,20,58,.84)";
  c.beginPath();
  c.roundRect(x - w / 2, top, w, h, 14);
  c.fill();
  c.fillStyle = "#FFFFFF";
  c.font = `800 18px ${JZ_FONT}`;
  c.fillText(head, x, top + 23);
  c.fillStyle = "#CCD3EE";
  c.font = `500 13px ${JZ_FONT}`;
  rows.forEach((r, i) => c.fillText(r, x, top + 41 + i * 17));
  if (off !== null) {
    // Half a second each side of the landing; the green is where the whole pull reaches the coin.
    const at = (k: number) => x + clamp(k / 30, -1, 1) * 104, by = top + h - 14;
    c.fillStyle = "#3A4680";
    c.beginPath();
    c.roundRect(x - 106, by - 4, 212, 8, 4);
    c.fill();
    c.fillStyle = "#2FBF71";
    c.fillRect(at(-win), by - 4, at(win + 1) - at(-win), 8);
    c.fillStyle = "#FFFFFF";
    c.beginPath();
    c.roundRect(at(off) - 2.5, by - 9, 5, 18, 2.5);
    c.fill();
    c.font = `600 11px ${JZ_FONT}`;
    c.fillStyle = "#AEB8DE";
    for (const [t, k] of [["Early", -26], ["It landed", 0.5], ["Late", 27]] as const) c.fillText(t, at(k), by - 11);
  }
  c.restore();
}

/* ================================ The play screen ================================ */

interface Seen {
  level: number;
  /** When the level came up, and the bridges the last drop ran on (they may be taken away after a miss). */
  since: number;
  ran: readonly PluckBridge[];
  missed: InkPluckState["missed"];
  why: PluckWhy | null;
  /** The last pluck that missed on this level, and the bridge it was on. */
  last: (PluckMade & { br: PluckBridge }) | null;
  clean: number;
  counted: readonly PluckMade[] | null;
  tick: number;
}
const SEEN = new WeakMap<Ctx, Seen>();
function seenOf(c: Ctx, state: InkState, p: InkPluckState, lvl: InkLevel): Seen {
  let s = SEEN.get(c);
  if (!s || state.tick < s.tick || state.level !== s.level) {
    s = { level: state.level, since: state.tick, ran: p.bridges, missed: null, why: null, last: null, clean: s && state.tick >= s.tick ? s.clean : 0, counted: null, tick: state.tick };
    SEEN.set(c, s);
  }
  s.tick = state.tick;
  if (state.dropping) s.ran = p.bridges;
  if (p.made.length && p.made !== s.counted) {
    s.counted = p.made;
    if (p.made[p.made.length - 1]!.share >= 1020) s.clean++;
  }
  if (p.missed !== s.missed) {
    s.missed = p.missed;
    if (p.missed) {
      s.why = pluckWhy(p.missed, lvl, s.ran);
      const m = p.missed.made[p.missed.made.length - 1];
      s.last = m && s.ran[m.i] ? { ...m, br: s.ran[m.i]! } : null;
    }
  }
  return s;
}

/** The coin as it is seen: rattling in the spout, sunk into a held bridge, thrown off it, or riding the give of a firm one. */
function coinSpot(p: InkPluckState, tick: number, bow: (i: number) => Bow | null, still: boolean): P {
  const q = px(p.coin);
  if (p.wait > 0) return { x: q.x + (still ? 0 : Math.sin(p.wait * 1.3) * 1.6), y: q.y };
  const on = p.bag?.i ?? p.coin.on;
  if (on >= 0) {
    const br = p.bridges[on], b = bow(on);
    if (!br || !b) return q;
    const d = dirOf(br), since = p.bag ? tick - p.bag.at : 7;
    const f = sag(b.at, pluckAlong(br, p.coin.x, p.coin.y) / U, br.chord / U) * b.depth * smooth(0, 7, since >= 40 && since < 47 ? since - 40 : since);
    return { x: q.x - d.nx * f, y: q.y - d.ny * f };
  }
  const m = p.made[p.made.length - 1], k = m ? tick - m.tick : 9;
  if (m && k >= 0 && k < 4 && m.share >= 62 && p.bridges[m.i]) {
    // The first ticks of a throw leave from where the bridge had it.
    const d = dirOf(p.bridges[m.i]!), f = ((BOW * m.pull) / PULL_ONE) * (1 - k / 4) * (m.off >= 0 ? 0.5 : 0);
    return { x: q.x - d.nx * f, y: q.y - d.ny * f };
  }
  return q;
}

/** The play screen (the caller's canvas is clear; the sky is behind it). */
export function drawPluckPlay(c: Ctx, state: InkState, size: CanvasSize): void {
  const p = state.pluck, lvl = state.list[Math.min(state.level, state.list.length - 1)];
  if (!p || !lvl) return;
  const at = bowLayout(size), m = remember(c, state), seen = seenOf(c, state, p, lvl);
  const still = reducedMotion(), lite = arcadeReducedEffects(), tick = state.tick, foot = size.height / at.k;
  const rules = INK_PLUCK_LEVELS[inkFlexName(state.flex)];
  const age = tick - state.flashTick, potted = p.cheer > 0 || (state.ended === 1 && state.flashKind === 1 && age < 42);
  const idle = !state.dropping && !p.cheer && !state.ended;
  const bow = (i: number): Bow | null => bowNow(p, i, tick, rules.win, still);
  c.save();
  c.translate(at.x, 0);
  c.scale(at.k, at.k);
  const isle = isleOf(lvl, potted ? state.flashTick : tick);
  drawIsland(c, isle, size.height, at.k);
  const ducking = state.flashKind === 2 && age >= 0 && age < 45 && !state.ended;
  shade(c, isle.cx, isle.foot - 6, 22, 4.5, 0.34);
  drawCaptain(c, potted ? "cheer" : ducking ? "crouch" : "wait", isle.cx, isle.foot - 4 - (potted && !still ? Math.abs(Math.sin(age / 8)) * 14 : 0), isle.side);
  drawPot(c, isle);
  drawSpout(c, lvl.spoutX, pluckSpoutY(lvl));
  if (p.missed && seen.why) drawMiss(c, lvl, p.missed.trail, seen.why, idle && !p.draft);

  // The bridges: firm ones from their picture, the one in the hand (or under the coin) live.
  let live = -1;
  for (let i = 0; i < p.bridges.length && live < 0; i++) if (Math.abs(bow(i)?.depth ?? 0) > 0.3) live = i;
  firmRails(c, p.bridges, live);
  if (live >= 0) {
    const br = p.bridges[live]!, b = bow(live)!;
    if (b.held) {
      // Its firm line stays, faint: the coin still lands there.
      c.save();
      c.setLineDash([3, 7]);
      c.lineCap = "round";
      trace(c, br.pts.map(px));
      c.strokeStyle = "rgba(255,255,255,.75)";
      c.lineWidth = 2.4;
      c.stroke();
      c.restore();
    }
    rail(c, bent(br, b));
  }
  if (p.draft) {
    c.save();
    c.globalAlpha = 0.86;
    rail(c, p.draft.pts.map(px));
    c.restore();
  }
  // The finger's own end of the line.
  const n = p.raw.length;
  if (n) glint(c, p.raw[n - 2]! / U, p.raw[n - 1]! / U, 7);
  drawFlock(c, lvl, tick, still ? null : m.passes);
  if (idle) drawPlan(c, state, p, lvl);
  const last = seen.last && p.bridges[seen.last.i] === seen.last.br ? seen.last : null;
  if (p.hold) drawHold(c, state, p, lvl, p.hold, last);

  // The coin.
  const spot = coinSpot(p, tick, bow, still), turn = still ? 0 : m.turn;
  if (potted) coinHome(c, isle, px(p.coin), age, turn);
  else if (!state.ended) {
    if (state.dropping && !still && !lite) m.path.slice(-13, -1).forEach((q, i) => glow(c, q.x, q.y, 7 + i * 0.8, GOLD, 0.05 + 0.022 * i));
    drawBowCoin(c, spot.x, spot.y, R, turn);
    landing(c, p, tick, still || lite);
  }
  if (p.hold && p.thumb) drawCord(c, p, p.hold, bow(p.hold.i)!, foot);

  // A missed coin falls away.
  if (state.flashKind === 2 && age >= 0 && age < 50 && p.missed) {
    const q = px(p.missed.coin);
    if (still) drawBowCoin(c, q.x, Math.min(q.y, INK_SKY_H - 20), R, 0, 1 - age / 50);
    else if (q.y < foot - 60) {
      const bird = p.missed.how !== "gone", x = q.x + (bird ? 0 : (p.missed.coin.vx / U) * age), y = q.y + (bird ? 0 : (Math.max(0, p.missed.coin.vy) / U) * age) + 0.14 * age * age;
      drawBowCoin(c, clamp(x, R, W - R), y, R, age * 0.1, 1 - smooth(18, 45, age));
    } else sinkCoin(c, clamp(q.x, 20, W - 20), age / 50, R, foot - 24);
  }
  words(c, state, p, lvl, seen, rules.win, foot, still, idle);
  c.restore();
  const levels = state.levels;
  if (hudInWorld()) {
    drawHud(c, state, size.width, levels, state.ended ? -1 : state.level);
    const dry = tick - p.dryAt;
    if (idle && dry >= 0 && dry < 24 && dry % 8 < 5) {
      // The ink ran out under the finger.
      c.strokeStyle = RED;
      c.lineWidth = 3;
      c.beginPath();
      c.roundRect(13, 7, size.width - 26, 16, 8);
      c.stroke();
    }
  } else {
    noteHud({ label: "Level", value: `${Math.min(state.level + 1, state.list.length)} / ${state.list.length}`, main: true });
    noteHud({ label: "Ink", value: `${inkPluckUsed(state)} · target ${lvl.inkPar}` });
  }
}

/** A landing: sparks from under the coin, more the harder it came down. */
function landing(c: Ctx, p: InkPluckState, tick: number, plain: boolean): void {
  const age = tick - p.landAt, hard = clamp(p.into / U / 9, 0.25, 1);
  if (plain || age < 0 || age >= 14 || !p.trail.length) return;
  const i = (p.trail.length >> 1) - 1 - age, x = p.trail[2 * i], y = p.trail[2 * i + 1];
  if (x === undefined || y === undefined) return;
  const fade = 1 - age / 14;
  for (const side of [-1, 1]) glint(c, x + side * (7 + age * 1.5 * hard), y + R - 2 - age * fade * 2.4, 6 * fade * hard + 1, fade * 0.9);
}
/** Into the mouth: the coin sinks behind the pot's lip, and the gold hops. */
function coinHome(c: Ctx, isle: Isle, from: P, age: number, turn: number): void {
  const j = Math.min(age, 20);
  c.save();
  c.beginPath();
  c.rect(0, -60, W, isle.lip + 66);
  c.clip();
  drawBowCoin(c, from.x + (isle.x - from.x) * smooth(0, 10, j), Math.max(from.y, isle.lip - 10) + j * 2.6, R, turn);
  c.restore();
  if (age < 42) landed(c, isle, age);
}

function words(c: Ctx, state: InkState, p: InkPluckState, lvl: InkLevel, seen: Seen, win: number, foot: number, still: boolean, idle: boolean): void {
  const tick = state.tick, up = (t: number) => (still ? 0 : 16 * smooth(0, 30, t));
  // How the last pluck was let go, under the bridge: the coin flies clear of it.
  const made = (state.dropping || p.cheer > 0 ? p.made : p.missed?.made) ?? [], m = made[made.length - 1];
  const t = m ? tick - m.tick : 99;
  if (m && t >= 0 && t < 60 && m.share >= 62) {
    const perfect = INK_PLUCK_LEVELS[inkFlexName(state.flex)].perfect, clean = m.share >= 1020, top = m.off >= -perfect && m.off <= perfect + 1;
    c.save();
    c.globalAlpha = 1 - smooth(38, 60, t);
    write(c, clean ? (top ? "Perfect" : "Good") : `${m.off < 0 ? "Early" : "Late"}, ${Math.round((m.share * 100) / 1024)}%`, m.x / U, Math.min(foot - 24, m.y / U + 64 + up(t) / 2), 21, clean ? MINT : WARM);
    if (!still && clean && t < 12) {
      // The snap: a ring that bursts off the bridge where it threw.
      c.globalAlpha = 1 - t / 12;
      ring(c, { x: m.x / U, y: m.y / U + R }, 10 + t * 4.2, 3.4 - t * 0.2, top ? "#FFFFFF" : MINT, 0);
    }
    c.restore();
  }
  const age = tick - state.flashTick;
  if (p.cheer > 0 && state.lastInk !== undefined && state.lastInk <= lvl.inkPar!) write(c, "On target", pluckPotX(lvl, state.flashTick) / U, lvl.bucketY - 46 - up(age), 21, GOLD);
  if (idle) {
    if (p.missed && seen.why) plate(c, seen.why.head, seen.why.say, foot - 122, smooth(12, 24, tick - p.missed.tick) * (p.raw.length ? 0 : 1), p.missed.made.length ? seen.why.off : null, win);
    else if (!p.bridges.length && !p.raw.length) {
      // A drop's name, until the first line.
      const ask = PLUCK_ASK[lvl.ask ?? ""], since = tick - seen.since;
      if (ask) plate(c, `${state.level + 1} of ${state.list.length}: ${ask.name}`, ask.tip, foot - 122, (still ? 1 : smooth(2, 12, since)) * (1 - smooth(170, 190, since)), null, win);
    }
  }
  // Until a few plucks have worked: what to do with the thumb.
  if (state.dropping && state.level > 0 && seen.clean < 2 && !p.hold && !p.let && !p.lands && lvl.ask !== "two") write(c, "Pull down anywhere", W / 2, foot - 74, 19, "#FFFFFF");
}
