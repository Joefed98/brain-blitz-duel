/**
 * Gold Rush's oracle (goldrushRev 1; docs/arcade-standard/goldrush.md "Fairness"): a played run on a seed that takes
 * every gem of all three depths, loses no life and climbs out of the third depth by the ladder, built only from inputs
 * a phone could send (one event a tick: press a direction on a tick the digger is free, release it the next).
 *
 * It walks each depth's dealt route (goldrushCave's `path`, which holds every gem and never undermines a rock), then
 * the chamber to the hatch (or, on the last depth, the ladder). Before each move it looks ahead in the real sim: when
 * going now would meet a beetle within the look-ahead, it waits the fewest ticks that make the way clear. No tool is
 * ever used. The run is then replayed through the server's own replay (replayGoldrushRun) and its score read there.
 */
import type { Level } from "../src/lib/levels/levels";
import {
  goldrushGameFor, GR_DOWN, GR_DX, GR_DY, GR_LEFT, GR_RELEASE, GR_RIGHT, GR_UP, GR_INPUT, type GoldrushState,
} from "../src/lib/arcade/goldrush";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { encodeGoldrushRun, replayGoldrushRun, type GoldrushResult } from "../src/lib/duel/goldrush";
import { goldrushCheckpoint, GR_CHECKPOINT_INTERVAL, GR_RUN_TICKS } from "../src/lib/arcade/goldrush";

/** The cells the digger walks on a depth: the route, then the chamber to the hatch or the ladder. */
function targetsFor(s: GoldrushState): number[] {
  const { cave } = s;
  const W = cave.cols;
  const out = cave.path.slice(1);
  const inChamber = out[out.length - 1]!;
  const goal = cave.hatch >= 0 ? cave.hatch : cave.ladder;
  let c = inChamber;
  while (c !== goal) {
    c += goal > c ? 1 : -1;
    out.push(c);
  }
  void W;
  return out;
}

function dirTo(s: GoldrushState, c: number): number {
  const W = s.cave.cols;
  const dx = (c % W) - (s.at % W);
  const dy = Math.floor(c / W) - Math.floor(s.at / W);
  for (const d of [GR_UP, GR_RIGHT, GR_DOWN, GR_LEFT]) if (GR_DX[d] === dx && GR_DY[d] === dy) return d;
  return 0;
}

const ev = (t: number, a: number): ArcadeInputEvent => ({ t, k: GR_INPUT, a, b: 0, c: 0, d: 0 });

/** Greedily follow `targets` from index `i` for `ticks` ticks after `wait` idle ticks: true when no harm comes. */
function safe(game: ReturnType<typeof goldrushGameFor>, start: GoldrushState, targets: readonly number[], i: number, wait: number, ticks: number): boolean {
  let s = start;
  const depth = s.depth;
  const touches = s.touches;
  let idx = i;
  let release = false;
  for (let n = 0; n < wait + ticks; n++) {
    let input: ArcadeInputEvent | null = null;
    if (release) {
      input = ev(s.tick + 1, GR_RELEASE);
      release = false;
    } else if (n >= wait && s.busy <= s.tick + 1 && idx < targets.length && s.busy <= s.tick) {
      const d = dirTo(s, targets[idx]!);
      if (d) {
        input = ev(s.tick + 1, d);
        release = true;
        idx += 1;
      }
    }
    s = game.step(s, input);
    if (s.touches !== touches || s.ended === 2) return false;
    if (s.ended === 1 || s.depth !== depth) return true;
  }
  return true;
}

export interface GoldrushOracle {
  events: ArcadeInputEvent[];
  raw: string;
  result: GoldrushResult;
  /** Ticks the planner waited for beetles. */
  waited: number;
}

/** The oracle's run on `seed` at `level`, replayed through the server's replay. */
export function goldrushOracleRun(seed: number, level: Level = "normal"): GoldrushOracle {
  const game = goldrushGameFor(level);
  let s = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  const checkpoints = [];
  let targets = targetsFor(s);
  let idx = 0;
  let depth = s.depth;
  let release = false;
  let waited = 0;
  let hold = 0;
  const LOOK = 48;
  while (!s.ended && s.tick < GR_RUN_TICKS) {
    if (s.depth !== depth) {
      depth = s.depth;
      targets = targetsFor(s);
      idx = 0;
    }
    let input: ArcadeInputEvent | null = null;
    if (release) {
      input = ev(s.tick + 1, GR_RELEASE);
      release = false;
    } else if (hold > 0) {
      hold -= 1;
      waited += 1;
    } else if (s.busy <= s.tick && idx < targets.length) {
      // Wait the fewest ticks that make the next stretch safe (0 most of the time).
      let wait = 0;
      while (wait < 240 && !safe(game, s, targets, idx, wait, LOOK)) wait += 1;
      if (wait > 0) {
        hold = wait - 1;
        waited += 1;
      } else {
        const d = dirTo(s, targets[idx]!);
        input = ev(s.tick + 1, d);
        release = true;
        idx += 1;
      }
    }
    if (input) events.push(input);
    s = game.step(s, input);
    if (s.tick % GR_CHECKPOINT_INTERVAL === 0) checkpoints.push(goldrushCheckpoint(s));
  }
  const raw = encodeGoldrushRun({ seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints });
  const result = replayGoldrushRun(seed, raw, level);
  return { events, raw, result, waited };
}
