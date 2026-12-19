/**
 * Ringer's proved deal on alleyRollRev 3 (the comeback, 18 Dec 2026; docs/arcade-standard/alleyroll.md "alleyRollRev 3"):
 * writes src/lib/duel/ringerDealV3.server.ts, the seeds Easy, Normal, Hard and Expert deal. A candidate is kept for a
 * level only when the oracle (scripts/ringer3-oracle.ts, no roll sooner than 0.25 s after its ball is ready) scores
 * exactly 200 through the server's grade of the dealt puzzle (gradeAnswer, checkpoints sent every 300 ticks as the
 * phone sends them), never flagged.
 *
 *   bun scripts/ringer3-deal.ts [--check]     build (or check, byte for byte) the deal file (~6 min)
 *
 * The candidates are 260 room seeds (tuning seeds 0–59 and fresh seeds 10000–10199, scripts/arcade-skill-bands/games.ts
 * roomSeed), the same for every level.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { AR_CHECKPOINT_INTERVAL, alleyRollGameFor, arCheckpoint } from "../src/lib/arcade/alleyroll";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { ALLEYROLL_REV_COMEBACK, type Ar3Level } from "../src/lib/arcade/ringer3";
import { encodeAlleyRollRun } from "../src/lib/duel/alleyroll";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { roomSeed } from "./arcade-skill-bands/games";
import { ringer3OracleEvents } from "./ringer3-oracle";

export const RINGER3_DEAL_FILE = "src/lib/duel/ringerDealV3.server.ts";
export const RINGER3_DEAL_LEVELS: readonly Ar3Level[] = ["normal", "easy", "hard", "expert"];
export const RINGER3_DEAL_CANDIDATES: readonly number[] = [...Array.from({ length: 60 }, (_, n) => roomSeed(n)), ...Array.from({ length: 200 }, (_, n) => roomSeed(10000 + n))];

/** The puzzle a level deals on a seed (the level stamped only off Normal, as generatePuzzle stamps it). */
export function ringer3DealtPuzzle(level: Ar3Level, seed: number): PuzzleData {
  return { type: "alleyroll", seed, alleyRollRev: ALLEYROLL_REV_COMEBACK, ...(level === "normal" ? {} : { level }) } as PuzzleData;
}

/** A run encoded as the phone sends it: the events, the end tick and a checkpoint every 300 ticks. */
export function ringer3EncodeAsPhone(seed: number, level: Ar3Level, events: readonly ArcadeInputEvent[]): string {
  const game = alleyRollGameFor(ALLEYROLL_REV_COMEBACK, level);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const checkpoints = [];
  while (!game.isOver(s) && s.tick < game.runTicks) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % AR_CHECKPOINT_INTERVAL === 0) checkpoints.push(arCheckpoint(s));
  }
  return encodeAlleyRollRun({ seed, claimedScore: game.score(s), events: [...events], endTick: s.tick, checkpoints });
}

/** The oracle's run on a dealt puzzle and the server's grade of it. */
export function ringer3ProofRun(level: Ar3Level, seed: number): { score: number; flagged: boolean } {
  const events = ringer3OracleEvents(seed, level);
  if (!events) return { score: 0, flagged: false };
  const g = gradeAnswer(ringer3DealtPuzzle(level, seed), ringer3EncodeAsPhone(seed, level, events), 0);
  return { score: g.score, flagged: Boolean((g.extra as { flagged?: boolean } | undefined)?.flagged) };
}

function build(): string {
  const kept: Record<string, number[]> = {};
  for (const level of RINGER3_DEAL_LEVELS) {
    kept[level] = RINGER3_DEAL_CANDIDATES.filter((seed) => {
      const r = ringer3ProofRun(level, seed);
      return r.score === 200 && !r.flagged;
    });
    console.log(`${level}: ${kept[level]!.length}/${RINGER3_DEAL_CANDIDATES.length}`);
  }
  return `/**
 * Ringer's proved deal on alleyRollRev 3 (the comeback, 18 Dec 2026; built by \`bun scripts/ringer3-deal.ts\`, do not edit):
 * for each level, the seeds on which the oracle (no roll sooner than 0.25 s after its ball is ready) scores exactly 200
 * through the server's grade of the dealt puzzle. Kept of the ${RINGER3_DEAL_CANDIDATES.length} candidates: ${RINGER3_DEAL_LEVELS.map((l) => `${l} ${kept[l]!.length}`).join(", ")}.
 */
export const RINGER_V3_DEAL: Readonly<Record<"normal" | "easy" | "hard" | "expert", readonly number[]>> = {
${RINGER3_DEAL_LEVELS.map((l) => `  ${l}: [${kept[l]!.join(",")}],`).join("\n")}
};

/** The seed a room deals at a level: one of the level's proved seeds, picked by the room's own seed. */
export function ringerDealSeedV3(level: "normal" | "easy" | "hard" | "expert", roomSeed: number): number {
  const deal = RINGER_V3_DEAL[level];
  return deal[(roomSeed >>> 0) % deal.length]!;
}
`;
}

if (import.meta.main) {
  const text = build();
  if (process.argv.includes("--check")) {
    const same = readFileSync(RINGER3_DEAL_FILE, "utf8") === text;
    console.log(`${same ? "PASS" : "FAIL"} ${RINGER3_DEAL_FILE} ${same ? "matches" : "differs from"} a fresh build`);
    if (!same) process.exit(1);
  } else {
    writeFileSync(RINGER3_DEAL_FILE, text);
    console.log(`wrote ${RINGER3_DEAL_FILE}`);
  }
}
