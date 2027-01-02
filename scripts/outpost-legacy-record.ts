/**
 * Records outpost-valleys-check's legacy fixture (scripts/fixtures/outpost-legacy.json.gz): Outpost runs on the stamps
 * before outpostRev 3 (the forked valleys, 2 Jan 2027), outpostRev 2 and outpostRev 1, at every level as rooms dealt them,
 * and unstamped Normal rounds. Each run keeps the dealt puzzle, the answer the phone sends, the server's whole grade, its
 * reveal lines and the final checkpoint.
 *
 * Players: the proved styles of outpost-crossing-player (rev 2), the deal's own oracle (rev 1), and seeded random play.
 * Recorded once on unmodified claude/batch-dec30 (b59619f5a), before any outpostRev 3 code; never re-record over it (it
 * refuses to).
 *
 *   bun scripts/outpost-legacy-record.ts
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { decodeInputEvents, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  opCheckpoint, opCrossingDeal, opOracleEvents, outpostGameFor, OP_CHECKPOINT_INTERVAL, OP_INPUT, OUTPOST_REV, OUTPOST_REV_CROSSING, type OpCheckpoint, type OpState,
} from "../src/lib/arcade/outpost";
import { encodeOutpostRun } from "../src/lib/duel/outpost";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { setDealPin } from "../src/lib/duel/dealEra";
import type { PuzzleData } from "../src/lib/duel/types";
import type { Level } from "../src/lib/levels/levels";
import { seededEvents, stableExtraOf } from "./ladder-legacy-lib";
import { dealAt } from "./level-tune";
import { OP_STYLE, playCrossing } from "./outpost-crossing-player";

export const OUTPOST_LEGACY = new URL("./fixtures/outpost-legacy.json.gz", import.meta.url);
const RECORDED_ON = "unmodified claude/batch-dec30 b59619f5a, before outpostRev 3";
const LEVELS: readonly Level[] = ["easy", "normal", "hard", "expert"];

export interface OutpostLegacyRun {
  level: Level;
  kind: string;
  puzzle: PuzzleData;
  raw: string;
  score: number;
  isCorrect: boolean;
  extra: string;
  checkpoint: string;
}
type Dealt = { seed: number; outpostRev?: number; level?: string };
const levelOf = (p: Dealt) => (p.level ?? "normal") as Level;

/** The run string and the final checkpoint of these inputs on a dealt round, as the phone plays it. */
export function playOld(puzzle: PuzzleData, events: readonly ArcadeInputEvent[]): { raw: string; checkpoint: string } {
  const p = puzzle as unknown as Dealt;
  const game = outpostGameFor(levelOf(p), p.outpostRev);
  const at = new Map(events.map((e) => [e.t, e]));
  const checkpoints: OpCheckpoint[] = [];
  let s: OpState = game.init(p.seed);
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % OP_CHECKPOINT_INTERVAL === 0) checkpoints.push(opCheckpoint(s));
  }
  return { raw: encodeOutpostRun({ seed: p.seed, claimedScore: game.score(s), events: [...events], endTick: s.tick, checkpoints }), checkpoint: JSON.stringify(opCheckpoint(s)) };
}
const gradeOf = (puzzle: PuzzleData, raw: string) => {
  const g = gradeAnswer(puzzle, raw, 0);
  return { score: g.score, isCorrect: g.isCorrect, extra: stableExtraOf(g.extra) };
};
const random = (seed: number) => {
  let next = 20;
  return seededEvents(seed, 7200, (rand, t) => {
    if (t < next) return null;
    next = t + 24 + Math.floor(rand() * 130);
    const q = rand();
    return { k: OP_INPUT, a: q < 0.5 ? 1 : q < 0.72 ? 2 : q < 0.94 ? 3 : 4, b: Math.floor(rand() * 10), c: Math.floor(rand() * 3), d: 0 };
  });
};

/** Replays every stored run: each must grade, reveal and checkpoint exactly as it was recorded. */
export function replayOutpostLegacy(): { runs: number; revs: string[]; problems: string[] } {
  const f = JSON.parse(gunzipSync(readFileSync(OUTPOST_LEGACY)).toString()) as { runs: OutpostLegacyRun[] };
  const problems: string[] = [];
  const revs = new Map<string, number>();
  f.runs.forEach((r, i) => {
    const p = r.puzzle as unknown as Dealt;
    const tag = `outpostRev ${p.outpostRev ?? "none"}`;
    revs.set(tag, (revs.get(tag) ?? 0) + 1);
    const g = gradeOf(r.puzzle, r.raw);
    const cp = playOld(r.puzzle, decodeInputEvents((r.raw.split("~")[0] ?? "").split("|")[2] ?? "")).checkpoint;
    if (g.score !== r.score) problems.push(`run ${i} (${tag} ${r.level} ${r.kind}): scored ${r.score}, now ${g.score}`);
    else if (g.isCorrect !== r.isCorrect || g.extra !== r.extra) problems.push(`run ${i} (${tag} ${r.level} ${r.kind}): the grade's details differ`);
    else if (cp !== r.checkpoint) problems.push(`run ${i} (${tag} ${r.level} ${r.kind}): the final state differs`);
  });
  return { runs: f.runs.length, revs: [...revs].map(([k, n]) => `${k}: ${n}`), problems };
}

if (import.meta.main) {
  if (existsSync(OUTPOST_LEGACY)) throw new Error(`${OUTPOST_LEGACY.pathname} exists: it is recorded once, on the code before outpostRev 3`);
  const runs: OutpostLegacyRun[] = [];
  const add = (kind: string, puzzle: PuzzleData, events: readonly ArcadeInputEvent[]) => {
    const { raw, checkpoint } = playOld(puzzle, events);
    runs.push({ level: levelOf(puzzle as unknown as Dealt), kind, puzzle, raw, ...gradeOf(puzzle, raw), checkpoint });
  };
  for (const level of LEVELS)
    for (let n = 0; n < 6; n++) {
      const puzzle = dealAt("outpost", level, 9_000 + n);
      const p = puzzle as unknown as Dealt;
      if (p.outpostRev !== OUTPOST_REV_CROSSING || levelOf(p) !== level) throw new Error(`${level}: expected outpostRev 2 at ${level}`);
      const deal = opCrossingDeal(p.seed, level);
      add("strip reader", puzzle, playCrossing(deal, p.seed, level, OP_STYLE).events);
      add("never upgrades", puzzle, playCrossing(deal, p.seed, level, { ...OP_STYLE, paths: "none" }).events);
      add("fixed towers", puzzle, playCrossing(deal, p.seed, level, { ...OP_STYLE, towers: "bbbb", paths: [0, 0, 0], specials: "now", nerve: 0 }).events);
      add("random", puzzle, random(p.seed + n));
    }
  setDealPin("outpostPreCrossing", true);
  for (const level of LEVELS)
    for (let n = 0; n < 4; n++) {
      const puzzle = dealAt("outpost", level, 9_100 + n);
      const p = puzzle as unknown as Dealt;
      if (p.outpostRev !== OUTPOST_REV) throw new Error(`${level}: expected outpostRev 1`);
      add("oracle", puzzle, opOracleEvents(p.seed, level));
      add("random", puzzle, random(p.seed + n));
    }
  setDealPin("outpostPreCrossing", false);
  for (let n = 0; n < 2; n++) {
    const puzzle = { type: "outpost", seed: 1_000_003 * (n + 1) } as unknown as PuzzleData;
    add("oracle", puzzle, opOracleEvents(1_000_003 * (n + 1), "normal"));
    add("random", puzzle, random(n + 77));
  }
  writeFileSync(OUTPOST_LEGACY, gzipSync(JSON.stringify({ game: "outpost", recordedOn: RECORDED_ON, runs }), { level: 9 }));
  const r = replayOutpostLegacy();
  console.log(`wrote ${runs.length} runs (${r.revs.join(", ")}); replayed again: ${r.problems.length} problems; scores ${runs.map((q) => q.score).join(" ")}`);
}
