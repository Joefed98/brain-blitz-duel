/**
 * Rainbow Bridge's runs on every stamp dealt before inkRev 22 (tool code), for ink-pluck-legacy-record (run once, on the code
 * before inkRev 22) and ink-pluck-check (run on this code). A run is the phone's stored string, the server's score and flag,
 * and a digest of the state it ends in (action-feel-legacy-lib.ts).
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { withDealOptions, type DealPin } from "../src/lib/duel/dealEra";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { replayGameFor } from "../src/lib/replay/steppers";
import type { ActionLevel } from "./action-gameplay-lib";
import { digest, LEGACY_LEVELS, legacyPuzzle, legacyRun, type LegacyRun } from "./action-feel-legacy-lib";
import { anchorWitnessEvents, seedOf } from "./ink-anchor-courses";

/** Every stamp a stored round can carry (0: a round with none). */
export const INK_OLD_REVS: readonly number[] = Array.from({ length: 22 }, (_, n) => n).filter((n) => n !== 1);
/** The older eras that deal Rainbow Bridge its own way. */
export const INK_OLD_PINS = ["inkPreClover", "inkPreBig", "inkPreHills", "inkPreD6", "d6PreLevels", "strategyPreRedesign", "strategyPreVisual", "inkPreFlex", "arcadePreB", "actionPreFeel"] as const satisfies readonly DealPin[];

const rand = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** Legal inputs at random: every kind the stamp takes, each value from its range. */
function fidget(rev: number, level: ActionLevel, seed: number): ArcadeInputEvent[] {
  const game = replayGameFor(legacyPuzzle("inkbridge", rev, seed, level))!, r = rand(seed * 31 + rev);
  const ranges = game.inputRanges as unknown as { k: number; a: [number, number]; b: [number, number]; c: [number, number]; d: [number, number] }[];
  const pick = (v: readonly [number, number] | undefined) => (v ? v[0] + Math.floor(r() * (v[1] - v[0] + 1)) : 0);
  const out: ArcadeInputEvent[] = [];
  for (let t = 8 + Math.floor(r() * 20); t < Math.min(game.runTicks, 2400); t += 3 + Math.floor(r() * 24)) {
    const g = ranges[Math.floor(r() * ranges.length)]!;
    out.push({ t, k: g.k, a: pick(g.a), b: pick(g.b), c: pick(g.c), d: pick(g.d) });
  }
  return out;
}

export function inkOldRuns(rev: number): LegacyRun[] {
  const runs: LegacyRun[] = [];
  for (const level of LEGACY_LEVELS)
    for (const n of rev >= 20 ? [0, 1, 2] : rev >= 15 && rev < 19 ? [0] : [0, 1]) {
      const seed = rev >= 20 ? seedOf(4 + n * 19) : 70_003 + n * 11;
      runs.push(legacyRun("inkbridge", rev, level, seed, "fidget", fidget(rev, level, seed)));
      // inkRev 20 and 21 share their courses: the proved lines, and the same hand a little late.
      if (rev < 20) continue;
      const plan = anchorWitnessEvents(level, 4 + n * 19);
      runs.push(legacyRun("inkbridge", rev, level, seed, "plan", plan));
      let last = 0;
      runs.push(legacyRun("inkbridge", rev, level, seed, "late", plan.map((e, i) => ({ ...e, t: (last = Math.max(last + 1, e.t + (i % 7 === 6 ? 5 : 0))) }))));
    }
  return runs;
}

/**
 * What each older era deals, twelve rounds a level: `live` is what rooms dealt before inkRev 22 (now under inkPrePluck).
 * (`noRunZero` is left out: generatePuzzle marks every round of an unpinned deal with it, whatever the game, and no pinned one.)
 */
export function inkOldDeals(live: readonly DealPin[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const pins of [live, ...INK_OLD_PINS.map((p) => [p])] as (readonly DealPin[])[])
    for (const level of LEGACY_LEVELS)
      out[`${pins === live ? "live" : pins[0]} ${level}`] = digest(
        Array.from({ length: 12 }, (_, n) => withSeededRandom(9100 + n, () => withDealOptions({ pins: [...pins] }, () => ({ ...generatePuzzle("inkbridge", (level === "normal" ? undefined : { level }) as never), noRunZero: undefined })))),
      );
  return out;
}
export interface InkOld { runs: LegacyRun[]; deals: Record<string, string> }
