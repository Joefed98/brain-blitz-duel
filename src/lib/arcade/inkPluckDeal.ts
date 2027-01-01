/**
 * Rainbow Bridge inkRev 22's deal (inkPluck.ts): six drops from a seed, whole numbers only.
 *
 * Every drop is built back to front: a bridge and a pull a thumb could make are picked first, the sim's own coin is thrown
 * off them, and the pot is put where it comes down. So each drop has an answer by construction, its ink target is that
 * answer's ink with room to spare, and the phone and the server build the same drop in a few milliseconds. Rooms deal only
 * seeds whose run was proved at 200 through the server replay (src/lib/duel/inkPluckDeal.server.ts, scripts/ink-pluck-deal.ts).
 */
import { clampInt, rngStep, rngValue } from "./engine";
import { icos, isin, TRIG_ONE } from "./trig";
import { INK_PLUCK, INK_PLUCK_LEVELS, pluckLandings, pluckLine, pluckSpoutCoin, pluckThrowWay, pluckWay, U, type InkPluckRules, type PluckBridge } from "./inkPluck";
import type { InkFlexLevel } from "./inkFlex";
import type { InkBlock, InkLevel } from "./inkBridge";

const W = 390;
const H = 730;
export const PLUCK_ASKS = ["ramp", "gap", "above", "moving", "bird", "two"] as const;
export type PluckAsk = (typeof PLUCK_ASKS)[number];

/** Whole numbers from a seed. */
function dice(seed: number): (from: number, to: number) => number {
  let at = seed | 0;
  return (from, to) => {
    at = rngStep(at);
    return from + (rngValue(at) % (to - from + 1));
  };
}
type Dice = ReturnType<typeof dice>;
const deg = (d: number) => Math.trunc((d * 65536) / 360);
/** A straight line in whole px, `len` long through (x, y) with `back` of it behind, falling `d` degrees to the right. */
function lineAt(x: number, y: number, len: number, back: number, d: number): number[] {
  const c = icos(deg(d));
  const s = isin(deg(d));
  const at = (k: number, v: number) => Math.round((k * v) / TRIG_ONE);
  return [x - at(back, c), y - at(back, s), x + at(len - back, c), y + at(len - back, s)];
}
const bridge = (l: readonly number[]) => pluckLine(l[0]!, l[1]!, l[2]!, l[3]!);
const inside = (l: readonly number[]) => l.every((v, i) => (i % 2 ? v >= INK_PLUCK.ceiling + 4 && v <= INK_PLUCK.floor - 6 : v >= 8 && v <= W - 8));
const px = (u: number) => Math.round(u / U);
const ink = (lines: readonly (readonly number[])[]) => lines.reduce((n, l) => n + Math.ceil(bridge(l)!.len / U), 0);

function level(ask: PluckAsk, r: InkPluckRules, spoutX: number, spoutY: number, potW: number): InkLevel {
  return { worldH: H, ask, spoutX, spoutY, bucketX: W / 2, bucketY: 2 * H, potW, ballR: INK_PLUCK.coin, slideAmp: 0, slidePeriod: r.slidePeriod, slidePhase: 0, blocks: [], ref: [], refT0: 0, ink: 0, inkPar: 0 };
}
const bird = (x: number, y: number, amp: number, phase: number): InkBlock => ({ x0: x - 26, x1: x + 26, y: y - 16, h: 32 * 256, ...(amp ? { sway: { amp, phase } } : {}) });

/** Sets the ink once the answer is known. */
function priced(l: InkLevel, lines: number[][], r: InkPluckRules, pull?: number, least = 0): InkLevel {
  const par = Math.max(least, Math.round((ink(lines) * r.parPct) / 100));
  return { ...l, ref: lines, ...(pull === undefined ? {} : { refPull: pull }), inkPar: par, ink: Math.max(l.ask === "ramp" ? 230 : 150, Math.round((par * r.inkPct) / 100)) };
}

/** Where a throw comes down through a height, or null: its place across, px, and the tick. */
function fallsAt(path: readonly { x: number; y: number }[], y: number): { x: number; n: number } | null {
  for (let i = 2; i < path.length; i++) if (path[i - 1]!.y < y * U && path[i]!.y >= y * U && path[i]!.y > path[i - 1]!.y) return { x: px(path[i]!.x), n: i };
  return null;
}
/** Does the answer still pot with a thumb's error in the pull and the lean? */
function kind(l: InkLevel, bridges: readonly PluckBridge[], i: number, x: number, y: number, pull: number, tick: number): boolean {
  const pots = (p: number, lean: number) => pluckThrowWay(l, bridges, i, x, y, p, lean, 1024, tick, 320).end === "pot";
  const slip = Math.max(20, Math.trunc((pull * 4) / 100));
  return pots(pull, 0) && pots(pull - slip, 0) && pots(pull + slip, 0) && pots(pull, 23) && pots(pull, -23);
}

/** A drop answered by one pluck. */
function plucked(ask: PluckAsk, d: Dice, r: InkPluckRules, potW: number): InkLevel | null {
  const edge = Math.trunc((potW * 2) / 3) + 6;
  const spoutY = ask === "above" ? d(236, 258) : ask === "moving" ? d(138, 160) : ask === "gap" ? d(110, 132) : d(100, 118);
  const spoutX = ask === "above" ? d(74, 104) : d(70, 92);
  // High enough that a coin that only rolls and falls comes up short: each is for the pluck to reach.
  const potY = spoutY + (ask === "gap" ? d(26, 48) : ask === "above" ? -d(6, 24) : ask === "moving" ? d(4, 24) : d(54, 76));
  const line = lineAt(spoutX, spoutY + d(140, 236), 0, 0, 0);
  const len = ask === "above" ? d(108, 150) : ask === "bird" ? d(96, 132) : d(84, 126);
  const at = lineAt(spoutX, line[1]!, len, Math.trunc(len / 2), d(8, 26));
  const br = inside(at) ? bridge(at) : null;
  if (!br) return null;
  const far = level(ask, r, spoutX, spoutY, potW);
  const on = pluckLandings(pluckSpoutCoin(far), far, [br], 0, 0)[0];
  if (!on) return null;
  const pull = Math.trunc((br.most * d(82, 94)) / 100);
  const way = pluckThrowWay(far, [br], 0, on.x, on.y, pull, 0, 1024, on.at, 320);
  const down = fallsAt(way.path, potY);
  if (!down) return null;
  const amp = ask === "moving" ? r.slide : 0;
  if (down.x < (ask === "moving" ? 240 : 268) || down.x > W - edge - amp) return null;
  const still: InkLevel = { ...far, bucketX: down.x, bucketY: potY };
  if (ask === "bird") {
    // In the way of a throw that is too flat, clear of this one.
    const mid = Math.trunc((spoutX + down.x) / 2) + d(-4, 14);
    const top = potY - d(8, 22);
    const phase = d(0, 65535);
    still.blocks = [bird(mid, top, r.sway, phase), bird(mid + d(-10, 10), top + 42, r.sway, phase + d(0, 20000))];
    for (let k = 0; k < (r.sway ? 6 : 1); k++) {
      const t = Math.trunc((r.slidePeriod * k) / 6);
      if (pluckThrowWay(still, [br], 0, on.x, on.y, pull, 0, 1024, t, 320).end !== "pot") return null;
    }
  }
  if (!kind(still, [br], 0, on.x, on.y, pull, on.at)) return null;
  return priced(amp ? { ...still, slideAmp: amp, slidePhase: d(0, 65535) } : still, [at], r, pull);
}

/** The first drop: a wide pot that almost any slope towards it rolls into, at every level. */
function ramp(d: Dice, r: InkPluckRules, potW: number): InkLevel | null {
  const spoutX = d(92, 128);
  const l: InkLevel = { ...level("ramp", r, spoutX, 84, potW), bucketX: spoutX + d(136, 160), bucketY: d(322, 350) };
  const y = 84 + d(84, 120);
  const slope = d(18, 30);
  for (let len = 52; len <= 130; len += 4) {
    const at = lineAt(spoutX, y, len, 20, slope);
    const br = inside(at) ? bridge(at) : null;
    if (!br) return null;
    if (pluckWay(pluckSpoutCoin(l), l, [br], 0, 500).end !== "pot") continue;
    // A little past the shortest, so a shaky hand still gets there.
    const sure = lineAt(spoutX, y, len + 6, 20, slope);
    return priced(l, [sure], r, undefined, 76);
  }
  return null;
}

/** px the last drop's first bridge may be drawn off at either end. */
const TWO_SLIP = 11;
/** The last drop: a flock the coin must roll under, off one bridge, to be plucked up into the pot by a second. The pot is above the
 * flock's foot, so nothing thrown or rolled from the spout's side gets there on its own. */
function two(d: Dice, r: InkPluckRules, potW: number): InkLevel | null {
  const spoutX = d(58, 72);
  const wall = d(144, 152);
  const foot = d(326, 344);
  const potY = d(258, 284);
  const l = level("two", r, spoutX, 84, potW);
  // From its foot to the top of the screen, no two birds a coin apart.
  for (let n = 0; n < 6; n++) l.blocks.push(bird(wall + (n % 2 ? 6 : -6), foot - Math.trunc(((foot - 46) * n) / 5), 0, 0));
  const one = lineAt(spoutX, foot + d(14, 64), d(60, 96), 24, d(14, 30));
  const first = inside(one) ? bridge(one) : null;
  if (!first) return null;
  const roll = pluckWay(pluckSpoutCoin(l), l, [first], 0, 420);
  if (roll.end === "bird" || roll.end === "rest") return null;
  const y2 = d(one[3]! + 50, one[3]! + 116);
  if (y2 > 600) return null;
  const on = fallsAt(roll.path, y2 - INK_PLUCK.reach);
  if (!on || on.x < wall + 4) return null;
  const len = d(120, 190);
  const second = lineAt(on.x, y2, len, Math.trunc(len / 2), d(-2, 16));
  const br = inside(second) ? bridge(second) : null;
  if (!br) return null;
  const all = [first, br];
  const lands = pluckLandings(pluckSpoutCoin(l), l, all, 0, 0);
  if (lands[0]?.i !== 0 || lands[1]?.i !== 1) return null;
  // A first bridge drawn a finger's width off still rolls under the flock and on to the second.
  for (const [a, b] of [[-TWO_SLIP, 0], [TWO_SLIP, 0], [0, -TWO_SLIP], [0, TWO_SLIP], [-TWO_SLIP, -TWO_SLIP], [TWO_SLIP, TWO_SLIP]] as const) {
    const off = bridge([one[0]!, one[1]! + a, one[2]!, one[3]! + b]);
    if (!off || pluckLandings(pluckSpoutCoin(l), l, [off, br], 0, 0)[1]?.i !== 1) return null;
  }
  const pull = Math.trunc((br.most * d(76, 92)) / 100);
  const way = pluckThrowWay(l, all, 1, lands[1].x, lands[1].y, pull, 0, 1024, lands[1].at, 320);
  const down = fallsAt(way.path, potY);
  // Clear of the flock, with room for the Captain on its outer side.
  if (!down || down.x < 258 || down.x > W - Math.trunc(((potW + 8) * 2) / 3) - 24) return null;
  const put: InkLevel = { ...l, bucketX: down.x, bucketY: potY };
  return kind(put, all, 1, lands[1].x, lands[1].y, pull, lands[1].at) ? priced(put, [one, second], r, pull) : null;
}

/** The drop seen in a mirror. */
function mirror(l: InkLevel): InkLevel {
  const flip = (p: number) => (p + 32768) & 65535;
  return {
    ...l,
    spoutX: W - l.spoutX,
    bucketX: W - l.bucketX,
    slidePhase: flip(l.slidePhase),
    blocks: l.blocks.map((b) => ({ ...b, x0: W - b.x1, x1: W - b.x0, ...(b.sway ? { sway: { ...b.sway, phase: flip(b.sway.phase) } } : {}) })),
    ref: l.ref.map((s) => s.map((v, i) => (i % 2 ? v : W - v))),
  };
}

/** One drop of a deal. */
export function inkPluckDrop(seed: number, name: InkFlexLevel, n: number): InkLevel {
  const r = INK_PLUCK_LEVELS[name];
  const ask = PLUCK_ASKS[clampInt(n, 0, PLUCK_ASKS.length - 1)]!;
  const potW = r.potW[n]!;
  const d = dice(Math.imul(seed ^ 0x52b1, 0x9e3779b1) ^ Math.imul(n + 1, 0x85ebca6b) ^ Math.imul(name.length * 31 + name.charCodeAt(0), 0xc2b2ae35));
  for (;;) {
    const l = ask === "ramp" ? ramp(d, r, potW) : ask === "two" ? two(d, r, potW) : plucked(ask, d, r, potW);
    if (l) return d(0, 1) ? mirror(l) : l;
  }
}

const courses = new Map<string, InkLevel[]>();
/** The six drops of a seed at a level. The same list object for the same deal: nothing writes to it. */
export function inkPluckCourse(seed: number, name: InkFlexLevel): InkLevel[] {
  const key = `${name}:${seed | 0}`;
  let list = courses.get(key);
  if (!list) {
    list = PLUCK_ASKS.map((_, n) => inkPluckDrop(seed | 0, name, n));
    if (courses.size > 32) courses.clear();
    courses.set(key, list);
  }
  return list;
}
