/**
 * Swish's proved deal on binRev 10 (the comeback, 18 Dec 2026; docs/arcade-standard/bintoss.md "binRev 10"): writes
 * src/lib/duel/swishDealV10.server.ts, the seeds Easy, Normal, Hard and Expert deal. A candidate is kept for a level only
 * when the oracle (scripts/swish10-oracle.ts: no throw sooner than 0.25 s after its ball is in hand, a call on every
 * throw) scores exactly 200 through the server's grade of the dealt puzzle (gradeAnswer, checkpoints sent every 300
 * ticks as the phone sends them), never flagged.
 *
 *   bun scripts/swish10-deal.ts [--check]           build (or check, byte for byte) the deal file (~40 min)
 *   bun scripts/swish10-deal.ts --level=hard --out=<file.json>   one level's kept seeds (to build the levels side by side)
 *   bun scripts/swish10-deal.ts --from=<dir>        build the file from <dir>/<level>.json files
 *
 * The candidates are 260 room seeds (tuning seeds 0–59 and fresh seeds 10000–10199, scripts/arcade-skill-bands/games.ts
 * roomSeed), the same for every level.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { BINTOSS_CHECKPOINT_INTERVAL, binTossCheckpoint, binTossGameFor } from "../src/lib/arcade/binToss";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { BINTOSS_REV_COMEBACK, SW_LEVEL_NAMES, type SwLevel } from "../src/lib/arcade/swish10";
import { encodeBinTossRun } from "../src/lib/duel/binToss";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { roomSeed } from "./arcade-skill-bands/games";
import { swOracleRun } from "./swish10-oracle";

export const SWISH10_DEAL_FILE = "src/lib/duel/swishDealV10.server.ts";
export const SWISH10_DEAL_LEVELS: readonly SwLevel[] = ["normal", "easy", "hard", "expert"];
export const SWISH10_DEAL_CANDIDATES: readonly number[] = [...Array.from({ length: 60 }, (_, n) => roomSeed(n)), ...Array.from({ length: 200 }, (_, n) => roomSeed(10000 + n))];

/** The puzzle a level deals on a seed (the level stamped only off Normal, as generatePuzzle stamps it). */
export function swish10DealtPuzzle(level: SwLevel, seed: number): PuzzleData {
  return { type: "bintoss", seed, binRev: BINTOSS_REV_COMEBACK, ...(level === "normal" ? {} : { level }) } as PuzzleData;
}

/** A run encoded as the phone sends it: the events, the end tick and a checkpoint every 300 ticks. */
export function swish10EncodeAsPhone(seed: number, level: SwLevel, events: readonly ArcadeInputEvent[]): string {
  const game = binTossGameFor(BINTOSS_REV_COMEBACK, level);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const checkpoints = [];
  while (!game.isOver(s) && s.tick < game.runTicks) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % BINTOSS_CHECKPOINT_INTERVAL === 0) checkpoints.push(binTossCheckpoint(s));
  }
  return encodeBinTossRun({ seed, claimedScore: game.score(s), events: [...events], endTick: s.tick, checkpoints });
}

/** The oracle's run on a dealt puzzle and the server's grade of it. */
export function swish10ProofRun(level: SwLevel, seed: number): { score: number; flagged: boolean } {
  const { events } = swOracleRun(seed, level);
  const g = gradeAnswer(swish10DealtPuzzle(level, seed), swish10EncodeAsPhone(seed, level, events), 0);
  return { score: g.score, flagged: Boolean((g.extra as { flagged?: boolean } | undefined)?.flagged) };
}

function keep(level: SwLevel): number[] {
  const kept = SWISH10_DEAL_CANDIDATES.filter((seed) => {
    const r = swish10ProofRun(level, seed);
    return r.score === 200 && !r.flagged;
  });
  console.log(`${level}: ${kept.length}/${SWISH10_DEAL_CANDIDATES.length}`);
  return kept;
}

function text(kept: Record<string, number[]>): string {
  return `/**
 * Swish's proved deal on binRev 10 (the comeback, 18 Dec 2026; built by \`bun scripts/swish10-deal.ts\`, do not edit): for
 * each level, the seeds on which the oracle (no throw sooner than 0.25 s after its ball is in hand, a call on every
 * throw) scores exactly 200 through the server's grade of the dealt puzzle. Kept of the ${SWISH10_DEAL_CANDIDATES.length} candidates: ${SWISH10_DEAL_LEVELS.map((l) => `${l} ${kept[l]!.length}`).join(", ")}.
 */
export const SWISH_V10_DEAL: Readonly<Record<"normal" | "easy" | "hard" | "expert", readonly number[]>> = {
${SWISH10_DEAL_LEVELS.map((l) => `  ${l}: [${kept[l]!.join(",")}],`).join("\n")}
};

/** The seed a room deals at a level: one of the level's proved seeds, picked by the room's own seed. */
export function swishDealSeedV10(level: "normal" | "easy" | "hard" | "expert", roomSeed: number): number {
  const deal = SWISH_V10_DEAL[level];
  return deal[(roomSeed >>> 0) % deal.length]!;
}
`;
}

if (import.meta.main) {
  const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  const one = arg("level");
  if (one) {
    if (!SW_LEVEL_NAMES.includes(one as SwLevel)) throw new Error(`unknown level ${one}`);
    const out = arg("out")!;
    writeFileSync(out, JSON.stringify(keep(one as SwLevel)));
    process.exit(0);
  }
  const from = arg("from");
  const kept: Record<string, number[]> = {};
  for (const l of SWISH10_DEAL_LEVELS) kept[l] = from && existsSync(`${from}/${l}.json`) ? JSON.parse(readFileSync(`${from}/${l}.json`, "utf8")) : keep(l);
  const t = text(kept);
  if (process.argv.includes("--check")) {
    const same = readFileSync(SWISH10_DEAL_FILE, "utf8") === t;
    console.log(`${same ? "PASS" : "FAIL"} ${SWISH10_DEAL_FILE} ${same ? "matches" : "differs from"} a fresh build`);
    if (!same) process.exit(1);
  } else {
    writeFileSync(SWISH10_DEAL_FILE, t);
    console.log(`wrote ${SWISH10_DEAL_FILE}`);
  }
}
