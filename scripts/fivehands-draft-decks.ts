/**
 * Builds Five Hands' fiveHandsRev 5 decks (22 Dec 2026; docs/gameplay/games/fivehands.md): writes
 * src/lib/duel/fiveHandsDraftDecks.server.ts and the proof lines scripts/fixtures/fivehands-draft-decks.json.
 *
 * A deck's difficulty is what careful players that see only the grid, the pair and the next pair make of it: the mean hand
 * points of five such runs (scripts/cards/fiveHandsDraftBots.ts). Easy keeps the decks where good hands come readily;
 * towards Expert the cards pull against each other, so the same play is worth less and 200 asks for sacrifices. Every
 * kept deck has a line that scores 200 (a search that sees the whole deck; fivehands-draft-check replays them all).
 *
 *   bun scripts/fivehands-draft-decks.ts            # rebuild (about half a minute, on three processes)
 *   bun scripts/fivehands-draft-decks.ts --check    # rebuild in memory and compare byte for byte
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fhDraftInit, FH_DRAFT_LEVELS, type FhDraftLevel } from "../src/lib/arcade/cards/fiveHandsDraft";
import { FH_DRAFT_PLAYERS, fhDraftPlay, fhDraftSolve, type FhDraftLine } from "./cards/fiveHandsDraftBots";

/** Trial values, for Joe's tuning: the decks a level keeps and the careful players' mean hand points each level deals. */
export const FH_DRAFT_DECKS_A_LEVEL = 200;
export const FH_DRAFT_BANDS: Readonly<Record<FhDraftLevel, readonly [number, number]>> = {
  easy: [193, 260],
  normal: [178, 190],
  hard: [166, 176],
  expert: [130, 163],
};

export interface FhDraftProof {
  seed: number;
  line: FhDraftLine;
}

export function fhDeckFeel(seed: number): number {
  const runs = [1, 2, 3, 4].map((k) => fhDraftPlay(seed, "normal", FH_DRAFT_PLAYERS.average, k).total);
  runs.push(fhDraftPlay(seed, "normal", FH_DRAFT_PLAYERS.good).total);
  return runs.reduce((a, b) => a + b, 0) / runs.length;
}

/** The candidate stream: seeds in the arcade range. */
const candidate = (i: number): number => ((Math.imul(i + 1, 0x9e3779b1) ^ 0x3c6ef372) >>> 0) % 0x7fff_ffff + 1;

const JOBS = 3;
const CANDIDATES = 1500;
if (import.meta.main) {
  const partArg = process.argv.find((a) => a.startsWith("--job="));
  if (partArg) {
    // One process's share: every JOBS-th candidate with its level and proof line.
    const job = Number(partArg.slice(6));
    const out: (FhDraftProof & { i: number; level: FhDraftLevel })[] = [];
    for (let i = job; i < CANDIDATES; i += JOBS) {
      const seed = candidate(i);
      const feel = fhDeckFeel(seed);
      const level = FH_DRAFT_LEVELS.find((l) => feel >= FH_DRAFT_BANDS[l][0] && feel <= FH_DRAFT_BANDS[l][1]);
      if (!level) continue;
      const line = fhDraftSolve(fhDraftInit(seed, level).deck, seed, 200, 120_000);
      if (line) out.push({ i, level, seed, line });
    }
    console.log(JSON.stringify(out));
    process.exit(0);
  }
  const shares = await Promise.all(
    Array.from({ length: JOBS }, async (_, job) => {
      const p = Bun.spawn(["bun", import.meta.path, `--job=${job}`], { stdout: "pipe", stderr: "inherit" });
      return JSON.parse(await new Response(p.stdout).text()) as (FhDraftProof & { i: number; level: FhDraftLevel })[];
    }),
  );
  const all = shares.flat().sort((a, b) => a.i - b.i);
  const kept = Object.fromEntries(FH_DRAFT_LEVELS.map((l) => [l, all.filter((d) => d.level === l).slice(0, FH_DRAFT_DECKS_A_LEVEL).map(({ seed, line }) => ({ seed, line }))])) as Record<FhDraftLevel, FhDraftProof[]>;
  for (const l of FH_DRAFT_LEVELS) if (kept[l].length < FH_DRAFT_DECKS_A_LEVEL) throw new Error(`${l}: only ${kept[l].length} decks from ${CANDIDATES} candidates`);
  const data = `/**
 * Five Hands' fiveHandsRev 5 decks: written by scripts/fivehands-draft-decks.ts, do not edit. Shuffle seeds by level, each
 * with a line that scores 200 (scripts/fixtures/fivehands-draft-decks.json, never shipped). Server-only.
 */
export const FH_DRAFT_DECKS: Readonly<Record<"easy" | "normal" | "hard" | "expert", readonly number[]>> = {
${FH_DRAFT_LEVELS.map((l) => `  ${l}: [${kept[l].map((d) => d.seed).join(", ")}],`).join("\n")}
};
`;
  const fixture = `${JSON.stringify(kept)}\n`;
  const root = join(import.meta.dir, "..");
  const dataPath = join(root, "src/lib/duel/fiveHandsDraftDecks.server.ts");
  const fixturePath = join(root, "scripts/fixtures/fivehands-draft-decks.json");
  if (process.argv.includes("--check")) {
    const same = readFileSync(dataPath, "utf8") === data && readFileSync(fixturePath, "utf8") === fixture;
    console.log(`${same ? "PASS" : "FAIL"} fiveHandsRev 5's decks rebuilt byte for byte`);
    process.exit(same ? 0 : 1);
  }
  writeFileSync(dataPath, data);
  writeFileSync(fixturePath, fixture);
  console.log(FH_DRAFT_LEVELS.map((l) => `${l} ${all.filter((d) => d.level === l).length} found, ${kept[l].length} kept`).join("; "));
}
