/**
 * Colour Flood's 10-wide banks (the Logic redesign, 14 Dec 2026; src/lib/duel/floodWide.ts): Normal, Hard and Expert
 * boards on the new stamp, floodWideRev 1. Candidate i of a level is one painting under seed FLOOD_WIDE_SEED[level] + i
 * (floodWideCandidate: par proved exact by the levels' A* search, the route replayed, no blind colour cycle within par +
 * 2); the bank is the first N distinct kept candidates by index, built over worker processes, so a rebuild is byte for
 * byte the same. Each bank is as long as the bank its boards stand in for (today's Normal 400, Hard 120, Expert 48),
 * so the deal layer maps today's board i to board i.
 *
 *   bun scripts/flood-wide-bank.ts            write src/lib/duel/floodWideBank.server.json
 *   bun scripts/flood-wide-bank.ts --check    rebuild and compare, writing nothing
 */
import { readFileSync, writeFileSync } from "node:fs";

import { floodWideCandidate } from "../src/lib/duel/floodWide.server";
import { withSeededRandom } from "../src/lib/duel/random";
import type { FloodWideLevel } from "../src/lib/duel/floodWide";
import type { FloodPuzzleData } from "../src/lib/duel/types";

export const FLOOD_WIDE_SEED: Record<FloodWideLevel, number> = { normal: 20261214, hard: 20261215, expert: 20261216 };
export const FLOOD_WIDE_BANK_SIZE: Record<FloodWideLevel, number> = { normal: 400, hard: 120, expert: 48 };
/** Candidates tried per board kept, at most (measured kept rates leave room). */
const CAP_PER_BOARD: Record<FloodWideLevel, number> = { normal: 9, hard: 3, expert: 2 };
const WORKERS = 3;
const OUT = new URL("../src/lib/duel/floodWideBank.server.json", import.meta.url);
const LEVELS: FloodWideLevel[] = ["normal", "hard", "expert"];

const partArg = process.argv.find((a) => a.startsWith("--part="));
if (partArg) {
  // Worker: candidates i ≡ k (mod n) of one level, until the coordinator's cap; one JSON line per kept board.
  const [level, k, n, cap] = partArg.slice("--part=".length).split("/") as [FloodWideLevel, string, string, string];
  for (let i = Number(k); i < Number(cap); i += Number(n)) {
    const puzzle = withSeededRandom(FLOOD_WIDE_SEED[level] + i, () => floodWideCandidate(level));
    if (puzzle) console.log(JSON.stringify({ i, puzzle }));
  }
  process.exit(0);
}

async function build(level: FloodWideLevel): Promise<FloodPuzzleData[]> {
  const size = FLOOD_WIDE_BANK_SIZE[level];
  const cap = size * CAP_PER_BOARD[level];
  const outputs = await Promise.all(
    Array.from({ length: WORKERS }, async (_, k) => {
      const child = Bun.spawn(["bun", import.meta.path, `--part=${level}/${k}/${WORKERS}/${cap}`], { stdout: "pipe", stderr: "inherit" });
      const text = await new Response(child.stdout).text();
      if ((await child.exited) !== 0) throw new Error(`worker ${k} failed`);
      return text;
    }),
  );
  const kept = outputs
    .flatMap((t) => t.split("\n").filter(Boolean))
    .map((line) => JSON.parse(line) as { i: number; puzzle: FloodPuzzleData })
    .sort((a, b) => a.i - b.i);
  const out: FloodPuzzleData[] = [];
  const seen = new Set<string>();
  for (const { puzzle } of kept) {
    const key = puzzle.grid.join(",");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(puzzle);
    if (out.length === size) break;
  }
  if (out.length < size) throw new Error(`${level}: only ${out.length} boards from ${cap} candidates`);
  const pars = new Map<number, number>();
  for (const p of out) pars.set(p.par, (pars.get(p.par) ?? 0) + 1);
  console.log(`${level}: ${out.length} boards (${kept.length} kept of ${cap}); par ${[...pars].sort((a, b) => a[0] - b[0]).map(([k, v]) => `${k}×${v}`).join(" ")}`);
  return out;
}

if (import.meta.main) {
  const only = process.argv.find((a) => a.startsWith("--level="))?.slice(8) as FloodWideLevel | undefined;
  const current = JSON.parse(readFileSync(OUT, "utf8")) as Record<FloodWideLevel, FloodPuzzleData[]>;
  const bank: Record<string, FloodPuzzleData[]> = {};
  for (const level of LEVELS) bank[level] = only && only !== level ? current[level] : await build(level);
  const text = JSON.stringify(bank);
  if (process.argv.includes("--check")) {
    const ok = readFileSync(OUT, "utf8") === text;
    console.log(ok ? "PASS: the bank rebuilds byte for byte" : "FAIL: the bank differs from a rebuild");
    process.exit(ok ? 0 : 1);
  }
  writeFileSync(OUT, text);
  console.log("wrote", OUT.pathname);
}
