/**
 * Flightpath's proved deal on bullRev 10 (the comeback, 18 Dec 2026; docs/arcade-standard/bullseye.md "bullRev 10"): writes
 * src/lib/duel/flightDealV10.server.ts, the seeds Easy, Normal, Hard and Expert deal. A candidate is kept for a level only
 * when the oracle (scripts/flight10-oracle.ts: no release sooner than 0.25 s after its arrow is nocked, a full draw
 * on every arrow) scores exactly 200 through the server's grade of the dealt puzzle (gradeAnswer, checkpoints sent every 300
 * ticks as the phone sends them), never flagged.
 *
 *   bun scripts/flight10-deal.ts [--check]           build (or check, byte for byte) the deal file
 *   bun scripts/flight10-deal.ts --level=hard --out=<file.json>   one level's kept seeds (to build the levels side by side)
 *   bun scripts/flight10-deal.ts --from=<dir>        build the file from <dir>/<level>.json files
 *
 * The candidates are 260 room seeds (tuning seeds 0–59 and fresh seeds 10000–10199, scripts/arcade-skill-bands/games.ts
 * roomSeed), the same for every level.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { BULLSEYE_REV_COMEBACK, FP_CHECKPOINT_INTERVAL, FP_LEVEL_NAMES, flightGame, fpCheckpoint, type FpLevel } from "../src/lib/arcade/flight10";
import { encodeFlight10Run } from "../src/lib/duel/flight10";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { roomSeed } from "./arcade-skill-bands/games";
import { flight10OracleRun } from "./flight10-oracle";

export const FLIGHT10_DEAL_FILE = "src/lib/duel/flightDealV10.server.ts";
export const FLIGHT10_DEAL_LEVELS: readonly FpLevel[] = ["normal", "easy", "hard", "expert"];
export const FLIGHT10_DEAL_CANDIDATES: readonly number[] = [...Array.from({ length: 60 }, (_, n) => roomSeed(n)), ...Array.from({ length: 200 }, (_, n) => roomSeed(10000 + n))];

/** The puzzle a level deals on a seed (the level stamped only off Normal, as generatePuzzle stamps it). */
export function flight10DealtPuzzle(level: FpLevel, seed: number): PuzzleData {
  return { type: "bullseye", seed, winds: [], bullRev: BULLSEYE_REV_COMEBACK, ...(level === "normal" ? {} : { level }), timeLimitMs: 63_000 } as PuzzleData;
}

/** A run encoded as the phone sends it: the events, the end tick and a checkpoint every 300 ticks. */
export function flight10EncodeAsPhone(seed: number, level: FpLevel, events: readonly ArcadeInputEvent[]): string {
  const game = flightGame(level);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const checkpoints = [];
  while (!game.isOver(s) && s.tick < game.runTicks) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % FP_CHECKPOINT_INTERVAL === 0) checkpoints.push(fpCheckpoint(s));
  }
  return encodeFlight10Run({ seed, claimedScore: game.score(s), events: [...events], endTick: s.tick, checkpoints });
}

/** The oracle's run on a dealt puzzle and the server's grade of it. */
export function flight10ProofRun(level: FpLevel, seed: number): { score: number; flagged: boolean } {
  const { events } = flight10OracleRun(seed, level);
  const g = gradeAnswer(flight10DealtPuzzle(level, seed), flight10EncodeAsPhone(seed, level, events), 0);
  return { score: g.score, flagged: Boolean((g.extra as { flagged?: boolean } | undefined)?.flagged) };
}

function keep(level: FpLevel): number[] {
  const kept = FLIGHT10_DEAL_CANDIDATES.filter((seed) => {
    const r = flight10ProofRun(level, seed);
    return r.score === 200 && !r.flagged;
  });
  console.log(`${level}: ${kept.length}/${FLIGHT10_DEAL_CANDIDATES.length}`);
  return kept;
}

function text(kept: Record<string, number[]>): string {
  return `/**
 * Flightpath's proved deal on bullRev 10 (the comeback, 18 Dec 2026; built by \`bun scripts/flight10-deal.ts\`, do not edit): for
 * each level, the seeds on which the oracle (no release sooner than 0.25 s after its arrow is nocked, a full draw on
 * every arrow) scores exactly 200 through the server's grade of the dealt puzzle. Kept of the ${FLIGHT10_DEAL_CANDIDATES.length} candidates: ${FLIGHT10_DEAL_LEVELS.map((l) => `${l} ${kept[l]!.length}`).join(", ")}.
 */
export const FLIGHT_V10_DEAL: Readonly<Record<"normal" | "easy" | "hard" | "expert", readonly number[]>> = {
${FLIGHT10_DEAL_LEVELS.map((l) => `  ${l}: [${kept[l]!.join(",")}],`).join("\n")}
};

/** The seed a room deals at a level: one of the level's proved seeds, picked by the room's own seed. */
export function flightDealSeedV10(level: "normal" | "easy" | "hard" | "expert", roomSeed: number): number {
  const deal = FLIGHT_V10_DEAL[level];
  return deal[(roomSeed >>> 0) % deal.length]!;
}
`;
}

if (import.meta.main) {
  const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  const one = arg("level");
  if (one) {
    if (!FP_LEVEL_NAMES.includes(one as FpLevel)) throw new Error(`unknown level ${one}`);
    const out = arg("out")!;
    writeFileSync(out, JSON.stringify(keep(one as FpLevel)));
    process.exit(0);
  }
  const from = arg("from");
  const kept: Record<string, number[]> = {};
  for (const l of FLIGHT10_DEAL_LEVELS) kept[l] = from && existsSync(`${from}/${l}.json`) ? JSON.parse(readFileSync(`${from}/${l}.json`, "utf8")) : keep(l);
  const t = text(kept);
  if (process.argv.includes("--check")) {
    const same = readFileSync(FLIGHT10_DEAL_FILE, "utf8") === t;
    console.log(`${same ? "PASS" : "FAIL"} ${FLIGHT10_DEAL_FILE} ${same ? "matches" : "differs from"} a fresh build`);
    if (!same) process.exit(1);
  } else {
    writeFileSync(FLIGHT10_DEAL_FILE, t);
    console.log(`wrote ${FLIGHT10_DEAL_FILE}`);
  }
}
