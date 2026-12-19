/**
 * swerveRev 3 (19 Dec 2026, the busy field): `--rev=3` builds (or checks) src/lib/duel/swerveDealV3.server.ts the same
 * way, on rev 3's field; without it the script builds rev 2's file exactly as before.
 *
 * Swerve's proved deal on swerveRev 2 (the comeback, 18 Dec 2026; docs/arcade-standard/swerve.md "swerveRev 2"): writes
 * src/lib/duel/swerveDealV2.server.ts, the seeds Easy, Normal, Hard and Expert deal. A candidate is kept for a level only
 * when the oracle (scripts/swerve2-oracle.ts: it flies the field's line, shoots each big rock, fires the Lance at each
 * column) scores exactly 200 through the server's grade of the dealt puzzle (gradeAnswer, checkpoints sent every 300
 * ticks as the phone sends them), never flagged.
 *
 *   bun scripts/swerve2-deal.ts [--check]           build (or check, byte for byte) the deal file
 *   bun scripts/swerve2-deal.ts --level=hard --out=<file.json>   one level's kept seeds (to build the levels side by side)
 *   bun scripts/swerve2-deal.ts --from=<dir>        build the file from <dir>/<level>.json files
 *
 * The candidates are 260 room seeds (tuning seeds 0–59 and fresh seeds 10000–10199, scripts/arcade-skill-bands/games.ts
 * roomSeed), the same for every level.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { SWERVE_REV_COMEBACK, SWERVE_REV_FIELD, SV_CHECKPOINT_INTERVAL, SV_LEVEL_NAMES, swerveGame2, svCheckpoint, type SvLevel } from "../src/lib/arcade/swerve2";
import { encodeSwerve2Run } from "../src/lib/duel/swerve2";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import type { PuzzleData } from "../src/lib/duel/types";
import { roomSeed } from "./arcade-skill-bands/games";
import { swerve2OracleRun } from "./swerve2-oracle";

const REV_ARG = Number(process.argv.find((a) => a.startsWith("--rev="))?.slice(6) ?? SWERVE_REV_COMEBACK);
/** The stamp this run builds (2 unless `--rev=3`). */
export const SWERVE2_DEAL_REV = import.meta.main && REV_ARG === SWERVE_REV_FIELD ? SWERVE_REV_FIELD : SWERVE_REV_COMEBACK;
export const SWERVE2_DEAL_FILE = "src/lib/duel/swerveDealV2.server.ts";
export const SWERVE3_DEAL_FILE = "src/lib/duel/swerveDealV3.server.ts";
export const SWERVE2_DEAL_LEVELS: readonly SvLevel[] = ["normal", "easy", "hard", "expert"];
export const SWERVE2_DEAL_CANDIDATES: readonly number[] = [...Array.from({ length: 60 }, (_, n) => roomSeed(n)), ...Array.from({ length: 200 }, (_, n) => roomSeed(10000 + n))];

/** The puzzle a level deals on a seed (the level stamped only off Normal, as generatePuzzle stamps it). */
export function swerve2DealtPuzzle(level: SvLevel, seed: number, rev: number = SWERVE_REV_COMEBACK): PuzzleData {
  return { type: "swerve", seed, swerveRev: rev, ...(level === "normal" ? {} : { level }) } as PuzzleData;
}

/** A run encoded as the phone sends it: the events, the end tick and a checkpoint every 300 ticks. */
export function swerve2EncodeAsPhone(seed: number, level: SvLevel, events: readonly ArcadeInputEvent[], rev: number = SWERVE_REV_COMEBACK): string {
  const game = swerveGame2(level, rev);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const checkpoints = [];
  while (!game.isOver(s) && s.tick < game.runTicks) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % SV_CHECKPOINT_INTERVAL === 0) checkpoints.push(svCheckpoint(s));
  }
  return encodeSwerve2Run({ seed, claimedScore: game.score(s), events: [...events], endTick: s.tick, checkpoints });
}

/** The oracle's run on a dealt puzzle and the server's grade of it. */
export function swerve2ProofRun(level: SvLevel, seed: number, rev: number = SWERVE_REV_COMEBACK): { score: number; flagged: boolean } {
  const { events } = swerve2OracleRun(seed, level, rev);
  const g = gradeAnswer(swerve2DealtPuzzle(level, seed, rev), swerve2EncodeAsPhone(seed, level, events, rev), 0);
  return { score: g.score, flagged: Boolean((g.extra as { flagged?: boolean } | undefined)?.flagged) };
}

function keep(level: SvLevel): number[] {
  const kept = SWERVE2_DEAL_CANDIDATES.filter((seed) => {
    const r = swerve2ProofRun(level, seed, SWERVE2_DEAL_REV);
    return r.score === 200 && !r.flagged;
  });
  console.log(`${level}: ${kept.length}/${SWERVE2_DEAL_CANDIDATES.length}`);
  return kept;
}

function text(kept: Record<string, number[]>): string {
  if (SWERVE2_DEAL_REV === SWERVE_REV_FIELD) return text3(kept);
  return `/**
 * Swerve's proved deal on swerveRev 2 (the comeback, 18 Dec 2026; built by \`bun scripts/swerve2-deal.ts\`, do not edit): for
 * each level, the seeds on which the oracle (it flies the field's line, shoots each big rock and fires the Lance at each
 * column) scores exactly 200 through the server's grade of the dealt puzzle. Kept of the ${SWERVE2_DEAL_CANDIDATES.length} candidates: ${SWERVE2_DEAL_LEVELS.map((l) => `${l} ${kept[l]!.length}`).join(", ")}.
 */
export const SWERVE_V2_DEAL: Readonly<Record<"normal" | "easy" | "hard" | "expert", readonly number[]>> = {
${SWERVE2_DEAL_LEVELS.map((l) => `  ${l}: [${kept[l]!.join(",")}],`).join("\n")}
};

/** The seed a room deals at a level: one of the level's proved seeds, picked by the room's own seed. */
export function swerveDealSeedV2(level: "normal" | "easy" | "hard" | "expert", roomSeed: number): number {
  const deal = SWERVE_V2_DEAL[level];
  return deal[(roomSeed >>> 0) % deal.length]!;
}
`;
}

function text3(kept: Record<string, number[]>): string {
  return `/**
 * Swerve's proved deal on swerveRev 3 (the busy field, 19 Dec 2026; built by \`bun scripts/swerve2-deal.ts --rev=3\`, do not
 * edit): for each level, the seeds on which the oracle (it flies the field's line, shoots each big rock and fires the
 * Lance at each column) scores exactly 200 through the server's grade of the dealt puzzle. Kept of the ${SWERVE2_DEAL_CANDIDATES.length} candidates: ${SWERVE2_DEAL_LEVELS.map((l) => `${l} ${kept[l]!.length}`).join(", ")}.
 */
export const SWERVE_V3_DEAL: Readonly<Record<"normal" | "easy" | "hard" | "expert", readonly number[]>> = {
${SWERVE2_DEAL_LEVELS.map((l) => `  ${l}: [${kept[l]!.join(",")}],`).join("\n")}
};

/** The seed a room deals at a level: one of the level's proved seeds, picked by the room's own seed. */
export function swerveDealSeedV3(level: "normal" | "easy" | "hard" | "expert", roomSeed: number): number {
  const deal = SWERVE_V3_DEAL[level];
  return deal[(roomSeed >>> 0) % deal.length]!;
}
`;
}

if (import.meta.main) {
  const FILE = SWERVE2_DEAL_REV === SWERVE_REV_FIELD ? SWERVE3_DEAL_FILE : SWERVE2_DEAL_FILE;
  const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
  const one = arg("level");
  if (one) {
    if (!SV_LEVEL_NAMES.includes(one as SvLevel)) throw new Error(`unknown level ${one}`);
    const out = arg("out")!;
    writeFileSync(out, JSON.stringify(keep(one as SvLevel)));
    process.exit(0);
  }
  const from = arg("from");
  const kept: Record<string, number[]> = {};
  for (const l of SWERVE2_DEAL_LEVELS) kept[l] = from && existsSync(`${from}/${l}.json`) ? JSON.parse(readFileSync(`${from}/${l}.json`, "utf8")) : keep(l);
  const t = text(kept);
  if (process.argv.includes("--check")) {
    const same = existsSync(FILE) && readFileSync(FILE, "utf8") === t;
    console.log(`${same ? "PASS" : "FAIL"} ${FILE} ${same ? "matches" : "differs from"} a fresh build`);
    if (!same) process.exit(1);
  } else {
    writeFileSync(FILE, t);
    console.log(`wrote ${FILE}`);
  }
}
