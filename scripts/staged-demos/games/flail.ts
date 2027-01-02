import { ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { ARMOUR, flailClampTarget } from "../../../src/lib/arcade/flail";
import { BALL_CHAIN, FLAIL_CUT, FLAIL_THROW_LEVELS, FLAIL_THROW_MIN, FLAIL_THROW_START, flailAim, flailThrowGameFor, type FlailThrowEvent, type FlailThrowState } from "../../../src/lib/arcade/flailThrow";
import { FLAIL_DRAG_GAIN } from "../../../src/puzzles/flail";
import { pilot, rndOf, THROW_PLAYERS } from "../../flail-throw-bots";
import type { Play, Pt } from "../lib";

/** The thumb goes down here, and carries the ship no faster than this (world px a tick). */
const DOWN = 130;
const PACE = 9;
/** Where the thumb rests for a ship at its start: well under it, and it moves less than the ship does, so it never covers it. */
const THUMB = { x: 195, y: 640 };
const FP = 256;

export interface FlailDemoPlan {
  /** What the thumb does by the tick it lands on: [target x, y, down]. */
  thumb: Map<number, [number, number, 0 | 1]>;
  states: FlailThrowState[];
  seen: FlailThrowEvent[];
}

/** Two turns of the pilot's own circle, so the swing is seen to build before it looks for a throw. */
const WARM = 93;
/**
 * One of the skill table's pilots (flail-throw-bots.ts) at a thumb's pace, in no hurry to call the ball home; after its second big
 * cut it throws once too slowly, on purpose, and flies clear while that one comes home.
 */
function play(seed: number, salt: number, armour = 0): FlailDemoPlan | null {
  const game = flailThrowGameFor("normal");
  let s = game.init(seed);
  const soft = 16 + (salt % 4) * 4;
  const states: FlailThrowState[] = [];
  const seen: FlailThrowEvent[] = [];
  const thumb: FlailDemoPlan["thumb"] = new Map();
  let mind = pilot({ ...THROW_PLAYERS.sharp, spots: 0, off: 0.5, wait: [30, 46] }, rndOf(salt));
  let down = false;
  let [x, y] = [FLAIL_THROW_START.x as number, FLAIL_THROW_START.y as number];
  let lazy = 0;
  let spin = 0;
  let slow = 0;
  let caught = 0;
  /** When the armour was broken and the ball was back. */
  let broke = 0;
  let clear = { x, y };
  let mid = { x, y };
  while (!s.ended && s.tick < 1300 && (!caught || s.tick < (armour ? (broke ? broke + 100 : 1300) : caught + 40))) {
    let input: ArcadeInputEvent | null = null;
    const t = s.tick + 1;
    if (t >= DOWN) {
      if (!lazy && !caught && s.cuts >= 2 && s.mode === BALL_CHAIN && s.enemies.length > 2) [lazy, spin, mid] = [t, Math.atan2(s.by - s.sy, s.bx - s.sx), { x, y }];
      // And then the next wave's armour, at full speed.
      if (caught && armour && t === caught + 1) [mind, lazy, slow] = [pilot({ ...THROW_PLAYERS.sharp, off: 0.5, want: 0.8 }, rndOf(armour)), 0, 0];
      const round = (t - DOWN) * 0.135;
      let want = t < DOWN + WARM ? { down: true, x: FLAIL_THROW_START.x + Math.cos(round) * 42, y: FLAIL_THROW_START.y + Math.sin(round) * 42 } : lazy ? { down: true, x, y } : mind(s);
      if (slow) {
        // Thrown too slowly: a look at what it did, then a touch, and away from everybody until it is back.
        if (t === slow + 66) {
          const room = (px: number, py: number) => Math.min(...s.enemies.map((e) => Math.hypot(e.x / FP - px, e.y / FP - py)), 400) - Math.hypot(px - x, py - y) * 0.2;
          for (let a = 0; a < 48; a++) {
            const q = flailClampTarget(Math.round(x + Math.cos(a) * (50 + a * 4)), Math.round(y + Math.sin(a) * (50 + a * 4)));
            if (q.y <= 600 && room(q.x, q.y) > room(clear.x, clear.y)) clear = q;
          }
        }
        want = t < slow + 66 ? { down: false, x: 0, y: 0 } : { down: true, x: clear.x, y: clear.y };
        if (!caught && t > slow + 66 && s.mode === BALL_CHAIN) caught = t;
      } else if (lazy) {
        // A lazy swing: a small slow circle, and a thumb that lifts too soon with a ship on the line.
        spin += 0.065 * s.spin;
        want = { down: true, x: mid.x + Math.cos(spin) * soft, y: mid.y + Math.sin(spin) * soft };
        if (t > lazy + 30 && s.speed >= FLAIL_THROW_MIN + 100 && s.speed < 1850 && flailAim(s).worth >= 1) {
          want = { down: false, x: 0, y: 0 };
          slow = t;
          clear = { x, y };
        }
      }
      if (want.down && !down) {
        // A touch carries on from where the ship is.
        [x, y] = [s.tx, s.ty];
        down = true;
        input = { t, k: ARCADE_INPUT_DRAG, a: x, b: y, c: 1, d: 0 };
      } else if (want.down) {
        const far = Math.hypot(want.x - x, want.y - y);
        const k = far > PACE ? PACE / far : 1;
        const to = flailClampTarget(Math.round(x + (want.x - x) * k), Math.round(Math.min(600, y + (want.y - y) * k)));
        if (to.x !== x || to.y !== y) {
          [x, y] = [to.x, to.y];
          input = { t, k: ARCADE_INPUT_DRAG, a: x, b: y, c: 1, d: 0 };
        }
      } else if (down) {
        down = false;
        input = { t, k: ARCADE_INPUT_DRAG, a: x, b: y, c: 0, d: 0 };
      }
    }
    if (input) thumb.set(t, [input.a, input.b, input.c as 0 | 1]);
    s = game.step(s, input);
    states.push(s);
    for (const e of s.events) if (e.t === s.tick) seen.push(e);
    if (caught && !broke && s.mode === BALL_CHAIN && seen.at(-1)?.k === "catch" && seen.some((e) => e.k === "kill" && e.n === ARMOUR && e.t > caught)) broke = s.tick;
  }
  return caught && (broke || !armour) ? { thumb, states, seen } : null;
}

const last = (p: FlailDemoPlan, k: string, before: number) => p.seen.filter((e) => e.k === k && e.t < before).at(-1)?.t ?? 0;
const next = (p: FlailDemoPlan, k: string, from: number) => p.seen.find((e) => e.k === k && e.t >= from)?.t ?? Infinity;
/** The moments the clips are cut round: the first two big cuts, each from its throw to its catch, and the slow throw. */
export const momentsOf = (p: FlailDemoPlan) => {
  const [one, two] = p.seen.filter((e) => e.k === "cut").map((e) => e.t);
  const first = { thrown: last(p, "throw", one ?? 0), call: last(p, "call", one ?? 0), caught: next(p, "catch", one ?? 0) };
  const second = { thrown: last(p, "throw", two ?? 0), call: last(p, "call", two ?? 0), caught: next(p, "catch", two ?? 0) };
  // The one throw that stopped with the thumb still up: the slow one, its power 1.
  const slow = p.seen.find((e) => e.k === "throw" && e.n === 1 && e.t > second.caught)?.t ?? Infinity;
  const armour = p.seen.find((e) => e.k === "kill" && e.n === ARMOUR)?.t ?? Infinity;
  return { first, second, slow, armour, hit: last(p, "throw", armour), done: next(p, "catch", armour), touch: next(p, "call", slow), back: next(p, "catch", slow) };
};

/** A round that shows it all: two big cuts, the first out and home, no shield lost, then a slow throw that stops at its one ship. */
const shows = (p: FlailDemoPlan): boolean => {
  const m = momentsOf(p);
  const halves = [m.first, m.second].map((c) => p.states.find((q) => q.tick === c.caught - 1));
  if (!halves.every((q) => q && q.hot === 1 && q.cut >= FLAIL_CUT) || halves[0]!.outCut < 2 || halves[0]!.cut - halves[0]!.outCut < 2) return false;
  if (m.first.call < m.first.thrown || m.second.call < m.second.thrown || m.back === Infinity || p.states.at(-1)!.shields < FLAIL_THROW_LEVELS.normal.shields) return false;
  const wrecks = p.seen.filter((e) => e.k === "kill" && e.t > m.slow - 20 && e.t < m.touch);
  return wrecks.length === 1 && wrecks[0]!.t >= m.slow + 5;
};
/** The pilots found for the example dealt today; another example is searched for anew. */
const KEPT = { salt: 187, armour: 2 };
export function flailDemoPlan(seed: number): FlailDemoPlan & { salt: number; armour: number } {
  const whole = (salt: number, armour: number) => {
    const p = play(seed, salt, armour);
    return p && p.states.at(-1)!.shields === FLAIL_THROW_LEVELS.normal.shields ? { ...p, salt, armour } : null;
  };
  const kept = KEPT.salt ? whole(KEPT.salt, KEPT.armour) : null;
  if (kept) return kept;
  const found: { salt: number; at: number }[] = [];
  for (let salt = 1; salt <= 1500; salt++) {
    const p = play(seed, salt);
    if (p && shows(p)) found.push({ salt, at: momentsOf(p).slow });
  }
  for (const { salt } of found.sort((a, b) => a.at - b.at))
    for (let armour = 1; armour <= 60; armour++) {
      const p = whole(salt, armour);
      if (p) return p;
    }
  throw new Error("flail: no round of the example shows it all");
}

/** The pilot's round, played by a real thumb: down and round, up, down again. */
export default (async (d) => {
  const plan = flailDemoPlan(d.puzzle.seed as number);
  const m = momentsOf(plan);
  d.log(m);
  // A world px is a page px at this width, up and down as well as across.
  const rest = await d.world(THUMB.x, THUMB.y);
  const spot = (x: number, y: number): Pt => [rest[0] + (x - FLAIL_THROW_START.x) / FLAIL_DRAG_GAIN, rest[1] + (y - FLAIL_THROW_START.y) / FLAIL_DRAG_GAIN];
  let held = false;
  let done = 0;
  const to = async (tick: number) => {
    for (let now = await d.tick(); now < tick; now = await d.tick()) {
      if (now + 1 > done) {
        done = now + 1;
        const h = plan.thumb.get(done);
        if (h) {
          if (h[2] && !held) await d.press(spot(h[0], h[1]));
          else if (h[2]) await d.move(spot(h[0], h[1]));
          else await d.release();
          held = h[2] === 1;
        }
      }
      await d.page.clock.runFor(8);
    }
  };
  const same = async () => {
    const real = await d.state<FlailThrowState>();
    const meant = plan.states.find((q) => q.tick === real.tick);
    if (!meant || meant.bx !== real.bx || meant.by !== real.by || meant.cut !== real.cut || meant.shields !== real.shields) throw new Error(`flail: the round went another way than planned at tick ${real.tick}`);
  };
  await to(DOWN - 64);
  await d.clip("Hold, and circle to swing", () => to(m.first.thrown - 6));
  await d.clip("Let go to throw it", () => to(m.first.call - 4));
  await d.clip("Touch, and it cuts its way home", () => to(m.first.caught + 30));
  await same();
  await d.clip("Five in one throw is a big cut", () => to(m.second.caught + 12));
  await same();
  await d.clip("A slow throw stops at one ship", () => to(m.touch - 6));
  await d.clip("Fly clear until it is back", () => to(m.back + 24));
  await same();
  await d.clip("Full speed goes through armour", () => to(m.done + 96));
  await same();
  if (held) await d.release();
}) satisfies Play;
