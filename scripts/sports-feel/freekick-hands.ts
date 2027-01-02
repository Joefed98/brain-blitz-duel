/**
 * Top Bins freekickRev 11: what hands of different skill score, and how drawing compares with the other ways to shoot that
 * were weighed (a measure, not a check). A hand means a shot and misses it by its own error, in world px on a 390-wide
 * screen (about 50 px a metre at the goal) and in time; everybody sees the same kicks, keeper and wall.
 *
 *   bun scripts/sports-feel/freekick-hands.ts [--runs=40] [--ways] [--set={"normal":{"speed":70}}]
 */
import {
  FK8_KICKS, FK8_LEVELS, FK8_OUT_GOAL, FK8_OUT_SAVED, FK8_OUT_WALL, FK9_CORNERS, FK9_CORNER_PTS, FK9_GOAL_PTS, FREEKICK_REV_10, FREEKICK_REV_11, FK11_LEVEL_SETTINGS,
  fk10Corner, fk10Finish, fk10Kick, fk11Kick, fk8Hoop, fk8KeeperStart, fk8Plan, type Fk8Kick, type Fk8Level,
} from "../../src/lib/arcade/freekickV8";
import { fk10Pack, type Fk10Fly } from "../../src/lib/arcade/freekickV10";
import { fk11Magnet } from "../../src/lib/arcade/freekickV11";

const RUNS = Number(process.argv.find((a) => a.startsWith("--runs="))?.slice(7) ?? 40);
let st = 1;
const rnd = (): number => ((st = (Math.imul(st, 1664525) + 1013904223) >>> 0) / 4294967296);
const gauss = (): number => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());

export interface Hand {
  name: string;
  /** The end's error (px), the briskness it draws with (0…1000), how it picks: 2 reads the keeper and the preview, 1 a corner, 0 anywhere. */
  px: number;
  brisk: number;
  wits: 0 | 1 | 2;
}
const HANDS: readonly Hand[] = [
  { name: "weak", px: 26, brisk: 200, wits: 0 },
  { name: "casual", px: 18, brisk: 350, wits: 1 },
  { name: "good", px: 10, brisk: 550, wits: 2 },
  { name: "brisk", px: 14, brisk: 1000, wits: 2 },
  { name: "steady", px: 5, brisk: 800, wits: 2 },
];
const SET = process.argv.find((a) => a.startsWith("--set="))?.slice(6);
if (SET) for (const [l, o] of Object.entries(JSON.parse(SET) as Record<Fk8Level, object>)) Object.assign(FK11_LEVEL_SETTINGS[l as Fk8Level], o);
const MM = 20; // a px at the goal line

type Shoot = (k: Fk8Kick, level: Fk8Level, k0: number, h: Hand) => Fk10Fly;

const line = (k: Fk8Kick, level: Fk8Level, k0: number, x: number, y: number, c: number, d: number): Fk10Fly => {
  const m = fk11Magnet([fk8Hoop(k, -1), fk8Hoop(k, 1)], x, y);
  return fk10Finish(fk11Kick(k, level, k.bx, k.bz, { a: Math.round(m.x / 10), b: Math.max(0, Math.round(m.y / 10)), c, d }, k0).fly, k, level, FREEKICK_REV_11);
};

/** Where a hand means to put it: anywhere; a corner; or the corner (straight or bent) that its eyes tell it beats the keeper. */
function pick(k: Fk8Kick, level: Fk8Level, k0: number, h: Hand): { x: number; y: number; c: number } {
  if (h.wits === 0) return { x: (rnd() * 2 - 1) * 2900, y: 500 + rnd() * 1500, c: 0 };
  const at = (side: number) => fk8Hoop(k, side);
  if (h.wits === 1) return { ...at(rnd() < 0.5 ? 1 : -1), c: 0 };
  let best = { ...at(k0 > 0 ? -1 : 1), c: 0 };
  let far = -Infinity;
  for (const side of [-1, 1]) for (const c of [0, 110 * side]) {
    const o = at(side);
    const f = line(k, level, 9e4, o.x, o.y, c, h.brisk);
    if (f.out !== FK8_OUT_GOAL) continue;
    // Quick, and away from where he stands.
    const v = Math.abs(o.x - k0) - f.outT * 60 + gauss() * 350;
    if (v > far) {
      far = v;
      best = { ...o, c };
    }
  }
  return best;
}

const draw: Shoot = (k, level, k0, h) => {
  const w = pick(k, level, k0, h);
  // A brisker line is a rougher one in any hand.
  const e = h.px * MM * (0.75 + h.brisk / 2000);
  return line(k, level, k0, w.x + gauss() * e, w.y + gauss() * e, Math.round(w.c + gauss() * h.px * 1.2), Math.max(0, Math.min(1000, h.brisk + gauss() * 150)));
};
/** freekickRev 10's flick: the best of a spread of flicks for the spot meant, then the hand's error on its way, start and speed. */
const flick: Shoot = (k, level, k0, h) => {
  const w = pick(k, level, k0, h);
  let best = { a: 0, b: 4000, low: 40 };
  let near = Infinity;
  for (let a = -2600; a <= 2600; a += 200) for (const low of [100, 80, 60, 40, 20, 0]) for (const b of [2400, 3400, 4700]) {
    const f = fk10Finish(fk10Kick(k, level, k.bx, k.bz, { a, b, c: fk10Pack(low, 0), d: 0 }, 9e4).fly, k, level);
    const e = f.out === FK8_OUT_WALL ? 9e6 : Math.hypot(f.cx - w.x, f.cy - w.y);
    if (e < near) {
      near = e;
      best = { a, b, low };
    }
  }
  // A flick is about 170 px long: its end's error turns it, its start's lifts or drops it, and a quick finger varies by a fifth.
  const turn = (Math.atan2(gauss() * h.px, 170) * 65536) / (2 * Math.PI);
  return fk10Finish(fk10Kick(k, level, k.bx, k.bz, { a: Math.round(best.a + turn), b: Math.round(best.b * (1 + gauss() * (0.06 + h.px / 130))), c: fk10Pack(best.low + (gauss() * h.px * 60) / 34, (gauss() * h.px * 25) / 34), d: Math.round(gauss() * h.px * 4) }, k0).fly, k, level);
};
/** Aim and time: a sight sweeps across, then up; each tap is out by the hand's timing (a px of error is a tenth of a tick of 9 px). */
const timed: Shoot = (k, level, k0, h) => {
  const w = pick(k, level, k0, h);
  const late = () => gauss() * (1.2 + h.px / 9) * 7 * MM;
  return line(k, level, k0, w.x + late(), w.y + late() * 0.6, w.c, h.brisk);
};
/** A slingshot: pulled back from the ball 110 px at the most, so the pull's error is three times as large at the goal. */
const sling: Shoot = (k, level, k0, h) => {
  const w = pick(k, level, k0, h);
  return line(k, level, k0, w.x + gauss() * h.px * MM * 2.6, w.y + gauss() * h.px * MM * 2.6, w.c, h.brisk);
};

export function measure(shoot: Shoot, rev: number, level: Fk8Level, h: Hand): { score: number; goals: number; corners: number; saved: number; wall: number } {
  st = 7;
  const t = { score: 0, goals: 0, corners: 0, saved: 0, wall: 0 };
  for (let run = 1; run <= RUNS; run++) {
    const sides: number[] = [];
    let goals = 0;
    let corners = 0;
    for (const k of fk8Plan(run * 104_729, level, rev).kicks) {
      const f = shoot(k, level, fk8KeeperStart(level, sides, rev), h);
      if (f.out === FK8_OUT_GOAL) {
        goals++;
        corners += fk10Corner(k, f) ? 1 : 0;
      }
      if (f.out === FK8_OUT_SAVED) t.saved++;
      if (f.out === FK8_OUT_WALL) t.wall++;
      if (f.out === FK8_OUT_GOAL || f.out === FK8_OUT_SAVED) sides.push(f.cx >= 0 ? 1 : -1);
    }
    t.goals += goals;
    t.corners += corners;
    t.score += goals * FK9_GOAL_PTS + Math.min(FK9_CORNERS, corners) * FK9_CORNER_PTS;
  }
  return { score: t.score / RUNS, goals: t.goals / RUNS, corners: t.corners / RUNS, saved: t.saved / RUNS, wall: t.wall / RUNS };
}

if (import.meta.main) {
  const ways: [string, Shoot, number][] = process.argv.includes("--ways") ? [["draw", draw, FREEKICK_REV_11], ["flick", flick, FREEKICK_REV_10], ["timed", timed, FREEKICK_REV_11], ["sling", sling, FREEKICK_REV_11]] : [["draw", draw, FREEKICK_REV_11]];
  for (const [name, shoot, rev] of ways)
    for (const level of FK8_LEVELS)
      console.log(name.padEnd(6), level.padEnd(7), HANDS.map((h) => { const m = measure(shoot, rev, level, h); return `${h.name} ${m.score.toFixed(0)} (${m.goals.toFixed(1)} of ${FK8_KICKS}, ${m.corners.toFixed(1)} corners, ${m.saved.toFixed(1)} saved, ${m.wall.toFixed(1)} wall)`; }).join("  "));
}
