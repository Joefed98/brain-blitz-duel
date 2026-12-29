/**
 * Records sports-six-legacy-check's runs (22 Dec 2026, the agreed gameplay decisions for six Sports games: Home Run,
 * Crazy Golf, Cue Ball, Puck Rush, Apex, Slipstream). Run on main (73e2e2bc2) BEFORE their new stamps: every stored
 * puzzle-and-answer pair for the six found in scripts/fixtures and the bundled demos, plus fresh deals at every level on
 * the stamps main dealt then, each played untouched, by seeded wild inputs and by the game's own oracle, with the grade
 * main gave it. The check regrades every case.
 *
 *   bun scripts/sports-six-legacy-record.ts [out=scripts/fixtures/sports-six-dec-2026-legacy.json.gz]
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { inputAt, recordInput, type ArcadeGame, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { homerunCheckpoint, homerunGameFor } from "../src/lib/arcade/homerun";
import { encodeHomerunRun } from "../src/lib/duel/homerun";
import { minigolfCheckpoint } from "../src/lib/arcade/minigolf";
import { encodeMinigolfRun, minigolfGameForPuzzle } from "../src/lib/duel/minigolf";
import { poolCheckpoint, poolGameForPuzzle, POOL_AIM, type PoolState } from "../src/lib/arcade/pool";
import { encodePoolRun } from "../src/lib/duel/pool";
import { prCheckpoint, puckRushGameFor, PR_CHECKPOINT_INTERVAL } from "../src/lib/arcade/puckrush";
import { encodePuckRushRun } from "../src/lib/duel/puckrush";
import { racingCheckpoint, racingGameFor, RACING_CHECKPOINT_INTERVAL } from "../src/lib/arcade/racing";
import { encodeRacingRun } from "../src/lib/duel/racing";
import { slipstreamCheckpoint, slipstreamGameFor, SS_CHECKPOINT_INTERVAL } from "../src/lib/arcade/slipstream";
import { encodeSlipstreamRun } from "../src/lib/duel/slipstream";
import { SPORTS_CHECKPOINT_INTERVAL } from "../src/lib/arcade/sportsKit";
import { hashText } from "./puzzle-fairness/kit";

export const SPORTS_SIX = ["homerun", "minigolf", "pool", "puckrush", "racing", "slipstream"] as const satisfies readonly PuzzleType[];

export interface SportsSixCase {
  type: PuzzleType;
  source: string;
  puzzle: PuzzleData;
  answer: string;
  ms: number;
  score: number;
  isCorrect: boolean;
  parts: unknown;
}
export const partsOf = (extra: unknown): unknown =>
  extra && typeof extra === "object" ? Object.fromEntries(Object.entries(extra).filter(([k]) => /^part|^parts$|flagged|ended|desync/.test(k))) : null;

const WANT = new Set<string>(SPORTS_SIX);
function walk(node: unknown, found: { puzzle: PuzzleData; answer: string; ms: number }[], depth = 0): void {
  if (!node || typeof node !== "object" || depth > 12) return;
  if (Array.isArray(node)) {
    for (const x of node) walk(x, found, depth + 1);
    return;
  }
  const o = node as Record<string, unknown>;
  const p = o["puzzle"] as { type?: unknown } | undefined;
  if (p && typeof p === "object" && typeof p.type === "string" && WANT.has(p.type) && typeof o["answer"] === "string") {
    const ms = typeof o["ms"] === "number" ? (o["ms"] as number) : typeof o["msRemaining"] === "number" ? (o["msRemaining"] as number) : 0;
    found.push({ puzzle: p as PuzzleData, answer: o["answer"] as string, ms });
  }
  for (const v of Object.values(o)) walk(v, found, depth + 1);
}

/* eslint-disable @typescript-eslint/no-explicit-any */
type Kit = { game: ArcadeGame<any, ArcadeInputEvent | null>; checkpoint: (s: any) => any; interval: number; encode: (r: any) => string };
function kitOf(p: any): Kit {
  switch (p.type) {
    case "homerun":
      return { game: homerunGameFor(p.homerunRev, p.level), checkpoint: homerunCheckpoint, interval: 60, encode: encodeHomerunRun };
    case "minigolf":
      return { game: minigolfGameForPuzzle(p), checkpoint: minigolfCheckpoint, interval: SPORTS_CHECKPOINT_INTERVAL, encode: encodeMinigolfRun };
    case "pool":
      return { game: poolGameForPuzzle(p), checkpoint: poolCheckpoint, interval: SPORTS_CHECKPOINT_INTERVAL, encode: encodePoolRun };
    case "puckrush":
      return { game: puckRushGameFor(p.level), checkpoint: prCheckpoint, interval: PR_CHECKPOINT_INTERVAL, encode: encodePuckRushRun };
    case "racing":
      return { game: racingGameFor(p.racingRev, p.racingLevel), checkpoint: racingCheckpoint, interval: RACING_CHECKPOINT_INTERVAL, encode: encodeRacingRun };
    default:
      return { game: slipstreamGameFor(p.level, p.slipstreamRev), checkpoint: slipstreamCheckpoint, interval: SS_CHECKPOINT_INTERVAL, encode: encodeSlipstreamRun };
  }
}
function rng(seed: number): (n: number) => number {
  let a = seed >>> 0;
  return (n: number) => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) % n;
  };
}
/** Plays a puzzle with `next` choosing each tick's event, and encodes it as the phone does. */
function play(puzzle: any, next: (s: any, t: number) => ArcadeInputEvent | null): string {
  const k = kitOf(puzzle);
  let s = k.game.init(puzzle.seed);
  const events: ArcadeInputEvent[] = [];
  const checkpoints = [];
  while (!k.game.isOver(s) && s.tick < k.game.runTicks + 600) {
    const t = s.tick + 1;
    const e = next(s, t);
    if (e) recordInput(events, e, k.game.inputRanges!);
    s = k.game.step(s, inputAt(events, t));
    if (s.tick % k.interval === 0) checkpoints.push(k.checkpoint(s));
  }
  return k.encode({ seed: puzzle.seed, claimedScore: k.game.score(s), events, endTick: s.tick, checkpoints });
}
/** Seeded inputs inside the game's ranges, every 10–90 ticks. */
function wild(puzzle: any, seed: number): string {
  const r = rng(seed);
  const ranges = kitOf(puzzle).game.inputRanges!;
  let at = 60 + r(60);
  return play(puzzle, (s, t) => {
    if (t < at) return null;
    if (puzzle.type === "pool" && (s as PoolState).phase !== POOL_AIM) return null;
    at = t + 10 + r(80);
    const g = ranges[r(ranges.length)]!;
    const pick = (b: readonly [number, number]) => b[0] + r(b[1] - b[0] + 1);
    return { t, k: g.k, a: pick(g.a), b: pick(g.b), c: pick(g.c), d: pick(g.d) };
  });
}
async function oracle(puzzle: any): Promise<ArcadeInputEvent[] | string | null> {
  const level = puzzle.level ?? "normal";
  switch (puzzle.type) {
    case "homerun":
      return (await import("./homerun-v7-oracle")).oracleRunV7(puzzle.seed, level);
    case "puckrush":
      return (await import("./puckrush-oracle")).puckRushOracleRun(puzzle.seed, level).raw;
    case "racing":
      return (await import("./racing-oracle")).oracleRun(puzzle.seed, puzzle.racingRev, puzzle.racingLevel);
    case "slipstream":
      return (await import("./slipstream-oracle")).slipstreamOracleEvents(puzzle.seed, level).events;
    case "pool": {
      const { goodShots } = await import("./pool-oracle");
      let wait = -1;
      return play(puzzle, (s, t) => {
        if (s.phase !== POOL_AIM) return null;
        if (wait < 0) wait = t + 60;
        if (t < wait) return null;
        wait = -1;
        const g = goodShots(s.balls, { limit: 4, want: 2, rev: puzzle.poolRev, blackAt: level === "easy" ? 2 : 0 });
        return g.length ? { t, k: 1, ...(g[0]!.shot as any) } : null;
      });
    }
    default:
      return null;
  }
}

if (import.meta.main) {
  const out = process.argv[2] ?? "scripts/fixtures/sports-six-dec-2026-legacy.json.gz";
  const cases: SportsSixCase[] = [];
  const seen = new Set<string>();
  const add = (source: string, puzzle: PuzzleData, answer: string, ms: number) => {
    const key = String(hashText(JSON.stringify(puzzle) + "|" + answer + "|" + ms));
    if (seen.has(key)) return;
    seen.add(key);
    const g = gradeAnswer(puzzle, answer, ms);
    cases.push({ type: puzzle.type, source, puzzle, answer, ms, score: g.score, isCorrect: g.isCorrect, parts: partsOf(g.extra) });
  };
  const files: string[] = [];
  const list = (dir: string) => {
    for (const ent of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (ent.isDirectory()) list(`${dir}/${ent.name}`);
      else if (/\.json(\.gz)?$/.test(ent.name) && !ent.name.startsWith("sports-six-")) files.push(`${dir}/${ent.name}`);
    }
  };
  list("scripts/fixtures");
  list("src/lib/duel/bundledDemos");
  for (const path of files) {
    let data: unknown;
    try {
      const raw = readFileSync(path);
      data = JSON.parse(path.endsWith(".gz") ? gunzipSync(raw).toString("utf8") : raw.toString("utf8"));
    } catch {
      continue;
    }
    const found: { puzzle: PuzzleData; answer: string; ms: number }[] = [];
    walk(data, found);
    // Per file: at most 12 of each game and stamp (the replays are slow; every stamp is still covered).
    const per = new Map<string, number>();
    for (const f of found) {
      const p = f.puzzle as any;
      const key = `${p.type}:${p.homerunRev ?? p.golfRev ?? p.poolRev ?? p.puckRev ?? p.racingRev ?? p.slipstreamRev ?? 0}:${p.level ?? ""}`;
      const n = per.get(key) ?? 0;
      if (n >= 12) continue;
      per.set(key, n + 1);
      add(path, f.puzzle, f.answer, f.ms);
    }
  }
  for (const type of SPORTS_SIX) {
    for (const level of ["easy", "normal", "hard", "expert"] as const) {
      for (let s = 0; s < 4; s++) {
        const seed = 22100 + s * 41 + level.length;
        const puzzle = withSeededRandom(seed, () => generatePuzzle(type, { bankSeed: seed, level }));
        if (s === 0) add(`deal:${level}`, puzzle, "", 0);
        add(`wild:${level}`, puzzle, wild(puzzle, seed * 7), 0);
        if (s < 2) {
          const o = await oracle(puzzle);
          if (o) {
            const at = typeof o === "string" ? null : new Map(o.map((e) => [e.t, e]));
            add(`oracle:${level}`, puzzle, typeof o === "string" ? o : play(puzzle, (_s, t) => at!.get(t) ?? null), 0);
          }
        }
      }
    }
    const mine = cases.filter((c) => c.type === type);
    const stamps = new Map<string, number>();
    for (const c of mine) {
      const p = c.puzzle as any;
      const k = String(p.homerunRev ?? p.golfRev ?? p.poolRev ?? p.puckRev ?? p.racingRev ?? p.slipstreamRev ?? "-");
      stamps.set(k, (stamps.get(k) ?? 0) + 1);
    }
    console.log(type, mine.length, "cases; stamps", JSON.stringify(Object.fromEntries(stamps)), "scores over 0:", mine.filter((c) => c.score > 0).length, "200s:", mine.filter((c) => c.score === 200).length);
  }
  writeFileSync(out, gzipSync(JSON.stringify(cases)));
  console.log(`${cases.length} cases → ${out}`);
}
