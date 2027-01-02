/**
 * Top Bins freekickRev 11's oracle: ten goals out of ten with lines a person can draw, at least four into a top corner.
 * Every line on a grid flies through the sim's own flight; one is kept only where lines the level's `room` either side of
 * its end, bow and pace do the same. The keeper reads the last two sides only, so a walk over (last two sides, corners so
 * far) finds the run. (freekickRev 10's: scripts/sports-controls/freekick-oracle.ts.)
 */
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import {
  FK11_LEVEL_SETTINGS, FK8_AIM, FK8_INPUT_LINE, FK8_INPUT_MODE, FK8_KICKS, FK8_OUT_GOAL, FK8_SQUARE, FK9_CORNERS, FREEKICK_REV_11,
  fk10Corner, fk10Finish, fk11Kick, fk8Hoop, fk8Init, fk8IsOver, fk8KeeperStart, fk8Plan, fk8Step, type Fk8Kick, type Fk8Level, type Fk8State,
} from "../../src/lib/arcade/freekickV8";
import type { Fk11Line } from "../../src/lib/arcade/freekickV11";

export interface Fk11Drawn extends Fk11Line {
  mode: 0 | 1;
}
interface Option {
  side: number;
  corner: boolean;
  drawn: Fk11Drawn;
}

/** The margin either side of every line used: cm at the goal (5 cm is about 2.5 px on a phone) and permille of briskness. */
export const FK11_ROOM: Readonly<Record<Fk8Level, { end: number; brisk: number }>> = {
  easy: { end: 14, brisk: 150 },
  normal: { end: 12, brisk: 120 },
  hard: { end: 9, brisk: 80 },
  expert: { end: 7, brisk: 60 },
};

/** A line's kick against a keeper starting at `k0`: 2 a top corner, 1 a goal, 0 neither; and the side it went. */
export function fk11Try(k: Fk8Kick, level: Fk8Level, f: Fk11Drawn, k0: number): { got: 0 | 1 | 2; side: number } {
  const fly = fk10Finish(fk11Kick(k, level, f.mode ? k.px : k.bx, f.mode ? k.pz : k.bz, f, k0).fly, k, level, FREEKICK_REV_11);
  return { got: fly.out !== FK8_OUT_GOAL || fly.frame ? 0 : fk10Corner(k, fly) ? 2 : 1, side: fly.cx >= 0 ? 1 : -1 };
}

const BRISK = [600, 800, 940];
const BOWS = [0, 70, -70, 130, -130, 190, -190];

/** Every kind of goal (side, corner or not) a steady hand can score from here, keeper starting at `k0`. */
function options(k: Fk8Kick, level: Fk8Level, k0: number): Option[] {
  const room = FK11_ROOM[level];
  const best = new Map<string, Option>();
  for (const side of [k0 > 0 ? -1 : 1, k0 > 0 ? 1 : -1]) for (const corner of [true, false]) {
    const h = fk8Hoop(k, side);
    const ends = corner ? [[h.x, h.y], [h.x + side * 60, h.y]] : [[side * 3300, 1100], [side * 3300, 300], [h.x, h.y]];
    look: for (const mode of [0, 1] as const) for (const [x, y] of ends) for (const d of BRISK) for (const c of BOWS) {
      const f: Fk11Drawn = { mode, a: Math.round(x! / 10), b: Math.round(y! / 10), c, d };
      const holds = (n: Fk11Drawn) => {
        const t = fk11Try(k, level, n, k0);
        return t.side === side && t.got >= (corner ? 2 : 1);
      };
      if (!holds(f)) continue;
      const near = [{ ...f, a: f.a - room.end }, { ...f, a: f.a + room.end }, { ...f, b: f.b - room.end }, { ...f, b: f.b + room.end }, { ...f, d: f.d - room.brisk }, { ...f, d: Math.min(1000, f.d + room.brisk) }, { ...f, c: f.c - 12 }, { ...f, c: f.c + 12 }];
      if (!near.every(holds)) continue;
      best.set(`${side}:${corner}`, { side, corner, drawn: f });
      break look;
    }
    if (corner && best.has(`${side}:true`)) break;
  }
  return [...best.values()];
}

/** A line for each kick that makes 200, or null when this deal has none. */
export function fk11Plan(seed: number, level: Fk8Level): Fk11Drawn[] | null {
  const kicks = fk8Plan(seed, level, FREEKICK_REV_11).kicks;
  const seen = new Map<string, Fk11Drawn[] | null>();
  const opts = new Map<string, Option[]>();
  const go = (i: number, sides: readonly number[], corners: number): Fk11Drawn[] | null => {
    if (i === FK8_KICKS) return corners >= FK9_CORNERS ? [] : null;
    if (corners + (FK8_KICKS - i) < FK9_CORNERS) return null;
    const key = `${i}:${sides.join()}:${corners}`;
    if (seen.has(key)) return seen.get(key)!;
    const k0 = fk8KeeperStart(level, sides, FREEKICK_REV_11);
    const at = `${i}:${k0}`;
    let list = opts.get(at);
    if (!list) opts.set(at, (list = options(kicks[i]!, level, k0).sort((x, y) => Number(y.corner) - Number(x.corner))));
    let found: Fk11Drawn[] | null = null;
    for (const o of list) {
      const rest = go(i + 1, [...sides, o.side].slice(-2), Math.min(FK9_CORNERS, corners + (o.corner ? 1 : 0)));
      if (rest) {
        found = [o.drawn, ...rest];
        break;
      }
    }
    seen.set(key, found);
    return found;
  };
  return go(0, [], 0);
}

/** Plays a line a kick through the sim: the pass a beat after the kick opens, its strike on the runner's meeting tick. */
export function fk11Play(seed: number, level: Fk8Level, lines: readonly (Fk11Drawn | null)[], wait = 0): { events: ArcadeInputEvent[]; state: Fk8State } {
  const events: ArcadeInputEvent[] = [];
  const at = new Map<number, ArcadeInputEvent>();
  const put = (e: ArcadeInputEvent) => (events.push(e), at.set(e.t, e));
  let s = fk8Init(seed, level, FREEKICK_REV_11);
  let planned = -1;
  while (!fk8IsOver(s)) {
    if (s.phase === FK8_AIM && planned !== s.k) {
      planned = s.k;
      const f = lines[s.k];
      const t0 = s.tick + 1 + wait;
      if (f) {
        if (f.mode === 1) put({ t: t0, k: FK8_INPUT_MODE, a: 1, b: 0, c: 0, d: 0 });
        put({ t: f.mode === 1 ? t0 + FK8_SQUARE + FK11_LEVEL_SETTINGS[level].ring : t0 + 20, k: FK8_INPUT_LINE, a: f.a, b: f.b, c: f.c, d: f.d });
      }
    }
    s = fk8Step(s, at.get(s.tick + 1) ?? null);
  }
  return { events, state: s };
}
