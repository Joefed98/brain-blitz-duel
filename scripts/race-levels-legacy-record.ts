/**
 * race-levels-legacy-record: the races of 31 Dec 2026 whose levels were made real on 2 Jan 2027 (Hover hoverRev 17, Vertigo
 * vertigoRev 4, Downhill downhillRev 5, Swerve swerveRev 7), recorded before any of it was written: proved runs, the three
 * computer players and wild thumbs on dealt courses at every level, each with the puzzle, the input log and a hash of everything
 * the server's grade returns.
 * race-levels-legacy-check grades them again on today's code (CLAUDE.md rule 2).
 *
 *   bun scripts/race-levels-legacy-record.ts <type>     writes the game's fixture (refuses to overwrite)
 *
 * It was run once a game, on the tree before its new stamp. Never run it again over a fixture: today's code would record itself.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { existsSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import type { PuzzleType } from "../src/lib/duel/types";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { logOf } from "./arcade-difficulty/bands";
import { gradeHash, type LegacyRun } from "./arcade-difficulty/legacy";
import { dealAt, STRENGTHS } from "./arcade-difficulty/lib";
import { playerFor } from "./arcade-difficulty/players";

function mulberry(seed: number): (n: number) => number {
  let a = seed >>> 0;
  return (n) => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) % Math.max(1, n);
  };
}
/** Any thumbs at all: held, let go, hopped and spun without looking. */
const WILD: Record<string, (r: (n: number) => number, t: number) => ArcadeInputEvent> = {
  hover: (r, t) => ({ t, k: 10, a: r(4), b: 0, c: 0, d: 0 }),
  vertigo: (r, t) => ({ t, k: 1, a: (r(5) - 2) * 50, b: r(6) ? 0 : 1, c: r(8) ? 0 : 1 + r(4), d: 0 }),
  downhill: (r, t) => (r(4) ? { t, k: 7, a: r(129) - 64, b: 0, c: 0, d: 0 } : { t, k: 10, a: 1 + r(3), b: 0, c: 0, d: 0 }),
  swerve: (r, t) => ({ t, k: 1, a: r(65) - 32, b: r(65) - 32, c: r(6) ? r(4) ? 1 : 0 : r(64), d: 0 }),
};
/** The proved logs of the deal as it was. */
const PROVED: Record<string, (level: Level) => Promise<{ puzzle: any; raw: string }[]>> = {
  hover: async (level) => {
    const { hoverSkimProofRun, hoverSkimProofs } = await import("./hoverSkim-proof");
    const like = dealAt("hover", level, 0) as any;
    return hoverSkimProofs()[level].map((p) => ({ puzzle: { ...like, seed: p.seed, raceBest: p.best }, raw: hoverSkimProofRun(level, p).raw }));
  },
  vertigo: async (level) => {
    const { gunzipSync } = await import("node:zlib");
    const { readFileSync } = await import("node:fs");
    const { VERTIGO_V4_DEAL } = await import("../src/lib/duel/vertigoDealV4.server");
    const logs = JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/vertigo-roll-proof.json.gz", import.meta.url))).toString())[level] as string[];
    const like = dealAt("vertigo", level, 0) as any;
    return logs.map((raw, i) => ({ puzzle: { ...like, seed: VERTIGO_V4_DEAL[level][i]! }, raw }));
  },
  downhill: async (level) => {
    const { bestEvents } = await import("./downhill-race/proof");
    const { DOWNHILL5_DEAL } = await import("../src/lib/duel/downhillDealV5.server");
    const like = dealAt("downhill", level, 0) as any;
    return DOWNHILL5_DEAL[level].map(([seed, ...parAt]) => {
      const puzzle = { ...like, seed, parAt };
      return { puzzle, raw: logOf(puzzle, { events: (bestEvents as any)(level, seed, 5)! }).raw };
    });
  },
  swerve: async (level) => {
    const { raceAnswer, unpackRun } = await import("./swerve-race/log");
    const { proofs } = await import("./swerve-race/proofs");
    const like = dealAt("swerve", level, 0) as any;
    return proofs(level, 7).map((p) => ({ puzzle: { ...like, seed: p.seed, best: p.best }, raw: raceAnswer(p.seed, level, p.best, unpackRun(p.run), 7) }));
  },
};

if (import.meta.main) {
  const type = process.argv[2] as PuzzleType;
  const file = new URL(`./fixtures/race-levels-legacy-${type}.json.gz`, import.meta.url).pathname;
  if (existsSync(file)) throw new Error(`${file} exists: it was recorded before the game's new stamp and is never rebuilt`);
  const runs: LegacyRun[] = [];
  const keep = (level: Level, puzzle: any, raw: string) => runs.push({ type, level, puzzle, raw, ...gradeHash(puzzle, raw) });
  const player = await playerFor(type);
  for (const level of LEVELS) {
    const proved = await PROVED[type]!(level);
    for (let n = 0; n < 6; n++) {
      const p = proved[Math.floor((n * proved.length) / 6)]!;
      keep(level, p.puzzle, p.raw);
    }
    for (const [w, who] of STRENGTHS.entries())
      for (let n = 0; n < 3; n++) {
        const puzzle = dealAt(type, level, 31 + w * 17 + n * 5);
        keep(level, puzzle, player(puzzle, who, level).raw);
      }
    for (let n = 0; n < 5; n++) {
      const puzzle = dealAt(type, level, 7 + n * 19);
      const r = mulberry(6_000 + n * 41 + level.length);
      const events: ArcadeInputEvent[] = [];
      for (let t = 170 + r(30); t < 5_500; t += 2 + r(n < 3 ? 24 : 80)) events.push(WILD[type]!(r, t));
      keep(level, puzzle, logOf(puzzle, { events }).raw);
    }
  }
  writeFileSync(file, gzipSync(JSON.stringify(runs), { level: 9 }));
  console.log(`${runs.length} ${type} rounds, scores ${runs.map((r) => r.score).join(" ")}`);
}
