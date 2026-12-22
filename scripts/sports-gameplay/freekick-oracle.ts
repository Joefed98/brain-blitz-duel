/**
 * Top Bins freekickRev 9's oracle: ten goals out of ten, at least four into a top corner. Every drawn line on a grid
 * goes through the sim's own decision (fk8Resolve); a goal kind is kept only where the lines a little either side of it
 * score too, so the run is one a hand can draw. The keeper reads the last two sides only, so a walk over (last two sides,
 * corners so far) finds the run.
 */
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import {
  FK8_AIM, FK8_INPUT_MODE, FK8_INPUT_SHOT, FK8_KICKS, FK8_OUT_GOAL, FK8_SQUARE, FK9_CORNERS, FREEKICK_REV_9,
  fk8Init, fk8IsOver, fk8Plan, fk8Resolve, fk8Settings, fk8Shot, fk8Step, type Fk8Kick, type Fk8Level, type Fk8State,
} from "../../src/lib/arcade/freekickV8";

export interface Fk9Line {
  mode: 0 | 1;
  a: number;
  b: number;
  c: number;
}
interface Option {
  side: number;
  corner: boolean;
  line: Fk9Line;
}

const DRIVES = [0, -20, 20];
const CURLS = [-60, 60, -110, 110, -160, 160, -220, 220];
/** The lines beside a line that must score as well (cm across, up, bend). */
const NEAR: readonly (readonly [number, number, number])[] = [[-6, 0, 0], [6, 0, 0], [0, -4, 0], [0, 4, 0], [0, 0, -8], [0, 0, 8]];

function options(k: Fk8Kick, level: Fk8Level, sides: readonly number[]): Option[] {
  const best = new Map<string, Option>();
  const judge = (mode: 0 | 1, a: number, b: number, c: number) => {
    const shot = fk8Shot(k, level, mode ? k.px : k.bx, mode ? k.pz : k.bz, a, b, c, 1000, mode === 1, FREEKICK_REV_9);
    const r = fk8Resolve(k, level, shot, sides, FREEKICK_REV_9);
    return r.out === FK8_OUT_GOAL ? { side: shot.cx >= 0 ? 1 : -1, corner: r.hoop } : null;
  };
  for (const mode of [0, 1] as const) {
    const tryLine = (a: number, b: number, c: number) => {
      const r = judge(mode, a, b, c);
      if (!r) return;
      const key = `${r.side}:${r.corner}`;
      if (best.has(key)) return;
      for (const [da, db, dc] of NEAR) {
        const n = judge(mode, a + da, b + db, c + dc);
        if (!n || n.side !== r.side || (r.corner && !n.corner)) return;
      }
      best.set(key, { ...r, line: { mode, a, b, c } });
    };
    for (let a = -345; a <= 345; a += 10) {
      for (const c of CURLS) for (let b = 130; b <= 225; b += 8) tryLine(a, b, c);
      for (const c of DRIVES) for (let b = 15; b <= 60; b += 9) tryLine(a, b, c);
    }
    if (best.size === 4) break;
  }
  return [...best.values()];
}

/** A line for each kick that makes 200, or null when this deal has none. */
export function fk9Plan(seed: number, level: Fk8Level): Fk9Line[] | null {
  const kicks = fk8Plan(seed, level, FREEKICK_REV_9).kicks;
  const seen = new Map<string, Fk9Line[] | null>();
  const opts = new Map<string, Option[]>();
  const go = (i: number, sides: readonly number[], corners: number): Fk9Line[] | null => {
    if (i === FK8_KICKS) return corners >= FK9_CORNERS ? [] : null;
    if (corners + (FK8_KICKS - i) < FK9_CORNERS) return null;
    const at = `${i}:${sides.join()}`;
    const key = `${at}:${corners}`;
    if (seen.has(key)) return seen.get(key)!;
    let list = opts.get(at);
    if (!list) {
      list = options(kicks[i]!, level, sides).sort((x, y) => Number(y.corner) - Number(x.corner));
      opts.set(at, list);
    }
    let found: Fk9Line[] | null = null;
    for (const o of list) {
      const rest = go(i + 1, [...sides, o.side].slice(-2), Math.min(FK9_CORNERS, corners + (o.corner ? 1 : 0)));
      if (rest) {
        found = [o.line, ...rest];
        break;
      }
    }
    seen.set(key, found);
    return found;
  };
  return go(0, [], 0);
}

/** Plays a line a kick through the sim: the pass a beat after the kick opens, the strike on the runner's meeting tick. */
export function fk9Play(seed: number, level: Fk8Level, lines: readonly (Fk9Line | null)[], wait = 0): { events: ArcadeInputEvent[]; state: Fk8State } {
  const events: ArcadeInputEvent[] = [];
  const at = new Map<number, ArcadeInputEvent>();
  const put = (e: ArcadeInputEvent) => (events.push(e), at.set(e.t, e));
  let s = fk8Init(seed, level, FREEKICK_REV_9);
  let planned = -1;
  while (!fk8IsOver(s)) {
    if (s.phase === FK8_AIM && planned !== s.k) {
      planned = s.k;
      const line = lines[s.k];
      const t0 = s.tick + 1 + wait;
      if (line) {
        if (line.mode === 1) put({ t: t0, k: FK8_INPUT_MODE, a: 1, b: 0, c: 0, d: 0 });
        put({ t: line.mode === 1 ? t0 + FK8_SQUARE + fk8Settings(level, FREEKICK_REV_9).ring : t0, k: FK8_INPUT_SHOT, a: line.a, b: line.b, c: line.c, d: 1000 });
      }
    }
    s = fk8Step(s, at.get(s.tick + 1) ?? null);
  }
  return { events, state: s };
}
