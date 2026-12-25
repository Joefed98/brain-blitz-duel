/**
 * Pull! clayRev 14's rounds, played the same way by the recorder (clayshoot-rev14-record.ts, run once on the commit before
 * clayRev 15) and by clayshoot-body-check.ts: the deal, and six players' runs through the server's grade.
 */
import { createHash } from "node:crypto";

import { clayBarrelOf, clayCheckpoint, clayGameFor, clayWorldH, CLAY_BIRD_FLYING, CLAY_CHECKPOINT_INTERVAL, CLAY_FLYING, CLAY_INPUT_RELOAD, CLAY_INPUT_SHOT, CLAY_REV_AGREED, type ClayState } from "../src/lib/arcade/clayShoot";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { clayRoute } from "../src/lib/duel/clayDeal.server";
import { setDealPin } from "../src/lib/duel/dealEra";
import { encodeClayRun } from "../src/lib/duel/clayShoot";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { withSeededRandom } from "../src/lib/duel/random";
import type { ClayShootPuzzleData } from "../src/lib/duel/types";

export const CLAY_LEVELS = ["easy", "normal", "hard", "expert"] as const;
export type ClayLevelName = (typeof CLAY_LEVELS)[number];

export const digest = (v: unknown) => createHash("sha256").update(JSON.stringify(v, (k, x) => (k === "replayMs" ? undefined : x))).digest("hex").slice(0, 16);
export const deal = (seed: number, level: ClayLevelName) =>
  withSeededRandom(seed, () => generatePuzzle("clayshoot", { bankSeed: seed, ...(level === "normal" ? {} : { level }) } as never)) as unknown as ClayShootPuzzleData;
/** The same room's deal on clayRev 14 (clayRev 15 is dealt since 24 Dec 2026). */
export function deal14(seed: number, level: ClayLevelName): ClayShootPuzzleData {
  const was = setDealPin("clayPreBody", true);
  try {
    return deal(seed, level);
  } finally {
    setDealPin("clayPreBody", was);
  }
}

/** Plays a deal through the server's grade: `pick` gives the input for the next tick, or null. */
export function play(p: ClayShootPuzzleData, pick: (s: ClayState) => ArcadeInputEvent | null) {
  const game = clayGameFor(p.clayRev, p.pullLevel);
  let s = game.init(p.seed);
  const events: ArcadeInputEvent[] = [];
  const checkpoints: ReturnType<typeof clayCheckpoint>[] = [];
  while (!game.isOver(s)) {
    const input = pick(s);
    if (input) events.push(input);
    s = game.step(s, input);
    if (s.tick % CLAY_CHECKPOINT_INTERVAL === 0) checkpoints.push(clayCheckpoint(s));
  }
  const raw = encodeClayRun({ seed: p.seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints }, p.clayRev);
  return { s, raw, g: gradeAnswer(p as never, raw, 0, undefined, 0) };
}
export const follow = (inputs: readonly ArcadeInputEvent[]) => {
  const at = new Map(inputs.map((e) => [e.t, e]));
  return (s: ClayState) => at.get(s.tick + 1) ?? null;
};

/** Six careless players: `run` sets how often one shoots, how far off, and whether at the birds. */
function bot(run: number) {
  return (s: ClayState): ArcadeInputEvent | null => {
    const t = s.tick + 1, gun = clayBarrelOf(s);
    if (gun && gun.sh === 0 && gun.rl < 0 && run !== 4) return { t, k: CLAY_INPUT_RELOAD, a: 0, b: 0, c: 0, d: 0 };
    if (t % (9 + run * 5)) return null;
    const i = s.status.indexOf(CLAY_FLYING), b = run % 3 === 2 ? (s.birdStatus ?? []).indexOf(CLAY_BIRD_FLYING) : -1;
    const x = b >= 0 ? s.birdX![b]! / 256 + run : i >= 0 ? s.x[i]! / 256 + run * 7 : 180, y = b >= 0 ? s.birdY![b]! / 256 : i >= 0 ? s.y[i]! / 256 + run : 200;
    return { t, k: CLAY_INPUT_SHOT, a: Math.max(0, Math.min(360, Math.round(x))), b: Math.max(0, Math.min(clayWorldH(s), Math.round(y))), c: 0, d: 0 };
  };
}

/** One clayRev 14 round: [level, seed, its deal, its six careless runs and both proof runs as played, sent and graded]. */
export function legacyRow(level: ClayLevelName, seed: number): [ClayLevelName, number, string, string] {
  const p = deal14(seed, level), lv = p.pullLevel ?? null;
  const runs = [...Array.from({ length: 6 }, (_, run) => play(p, bot(run))), play(p, follow(clayRoute(p.seed, lv, false, false, 0, CLAY_REV_AGREED).inputs)), play(p, follow(clayRoute(p.seed, lv, true, false, 0, CLAY_REV_AGREED).inputs))];
  return [level, seed, digest(p), digest(runs)];
}
