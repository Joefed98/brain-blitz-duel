/**
 * grappler-race-legacy-record: runs of every Grappler stamp dealt before the forest race (unstamped, swingRev 2 to 23), recorded on
 * claude/batch-dec30 at b59619f5a before any of its code existed: the puzzle, the input log, the server's own score, verdict and
 * extra, and a hash of the replay's final state. grappler-race-legacy-check replays them on today's code (CLAUDE.md rule 2).
 *
 *   bun scripts/grappler-race-legacy-record.ts     writes the fixture (refuses to overwrite)
 *
 * It was run once, before the forest race. Never run it again over the fixture: today's code would record itself.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { swingCheckpoint, swingGameFor, SWING_CHECKPOINT_INTERVAL } from "../src/lib/arcade/swing";
import { swingRaceInit } from "../src/lib/arcade/swingRace";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { encodeSwingRun } from "../src/lib/duel/swing";
import { stateHash } from "./comebacks-legacy-hash";
import { stableFlipExtra } from "./flip-ladder-legacy-record";
import { serverReplay } from "./replay-server-table";
import { swingRacePlan } from "./swing-race-oracle";

const FILE = "scripts/fixtures/grappler-race-legacy.json.gz";
const LEVELS = ["normal", "easy", "hard", "expert"] as const;

function mulberry(seed: number): (n: number) => number {
  let a = seed >>> 0;
  return (n) => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) % Math.max(1, n);
  };
}
const read = (f: string): any => JSON.parse(gunzipSync(readFileSync(`scripts/fixtures/${f}.json.gz`)).toString());
const list = (e: any): ArcadeInputEvent[] => e.map((q: any) => (Array.isArray(q) ? { t: q[0], k: q[1], a: q[2], b: 0, c: 0, d: 0 } : q));
/** swing23's witness: six numbers an event, the tick as the gap since the last. */
function flat(log: number[]): ArcadeInputEvent[] {
  const out: ArcadeInputEvent[] = [];
  for (let i = 0, t = 0; i < log.length; i += 6) out.push({ t: (t += log[i]!), k: log[i + 1]!, a: log[i + 2]!, b: log[i + 3]!, c: log[i + 4]!, d: log[i + 5]! });
  return out;
}

if (import.meta.main) {
  if (existsSync(FILE)) throw new Error(`${FILE} exists: it was recorded before the forest race and is never rebuilt`);
  const error = console.error, warn = console.warn;
  console.error = console.warn = () => {};
  const runs: any[] = [];
  const keep = (puzzle: any, events: ArcadeInputEvent[], label: string) => {
    const game = swingGameFor(puzzle.swingRev, puzzle.level), at = new Map(events.map((e) => [e.t, e])), checkpoints: any[] = [];
    let s: any = game.init(puzzle.seed);
    while (!game.isOver(s) && s.tick < game.runTicks) {
      s = game.step(s, at.get(s.tick + 1) ?? null);
      if (s.tick % SWING_CHECKPOINT_INTERVAL === 0) checkpoints.push(swingCheckpoint(s));
    }
    const answer = encodeSwingRun({ seed: puzzle.seed, claimedScore: game.score(s), events, endTick: s.tick, checkpoints } as any);
    const g = gradeAnswer(puzzle, answer, 0) as any;
    runs.push({ label, puzzle, answer, score: g.score, correct: g.isCorrect, extra: stateHash(stableFlipExtra(g.extra)), hash: stateHash((serverReplay(puzzle, answer) as any).state) });
  };
  const stamped = (rev: number, level: string, seed: number) => ({ type: "swing", seed, ...(rev ? { swingRev: rev } : {}), ...(level === "normal" ? {} : { level }) });
  const w23 = read("swing23-deal-witness"), w18 = read("swing-big-deal-witness").witnesses;
  for (const rev of [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23])
    for (const level of rev >= 18 ? LEVELS : (["normal"] as const)) {
      const w = rev === 19 ? read(`swing-ladder-${level}-witness`).witnesses : rev === 18 ? (level === "normal" ? w18 : read(`swing-level-${level}-witness`).witnesses) : null;
      for (let n = 0; n < 6; n++) {
        const rand = mulberry(rev * 1000 + n * 37 + level.length), cut = (e: ArcadeInputEvent[]) => (n === 1 ? e.filter((_, i) => i % 11 !== 5) : e);
        if (n < 2 && rev === 23) keep(stamped(rev, level, w23[level][n * 7].seed), cut(flat(w23[level][n * 7].log)), `rev ${rev} ${level} flown`);
        else if (n < 2 && (rev === 21 || rev === 22)) {
          const seed = w23[level][n * 5].seed;
          keep(stamped(rev, level, seed), cut(swingRacePlan(swingRaceInit(seed, level, rev)).events as ArcadeInputEvent[]), `rev ${rev} ${level} flown`);
        } else if (n < 2 && w) keep(stamped(rev, level, w[n * 3].seed), cut(list(w[n * 3].events)), `rev ${rev} ${level} flown`);
        else {
          const seed = rev >= 21 ? w23[level][n * 9].seed : w ? w[n * 2].seed : 1 + rand(2 ** 31 - 2), game = swingGameFor(rev || undefined, level);
          const events: ArcadeInputEvent[] = [], ranges = game.inputRanges!;
          let on = 0;
          for (let t = 5 + rand(20); t < game.runTicks; t += 4 + rand(n < 4 ? 30 : 60)) {
            const r = ranges[rand(5) ? 0 : rand(ranges.length)]!;
            recordInput(events, { t, k: r.k, a: r === ranges[0] && r.a[1] === 1 ? (on ^= 1) : r.a[0] + rand(r.a[1] - r.a[0] + 1), b: r.b[0] + rand(r.b[1] - r.b[0] + 1), c: r.c[0] + rand(r.c[1] - r.c[0] + 1), d: 0 }, ranges);
          }
          keep(stamped(rev, level, seed), events, `rev ${rev} ${level} wild`);
        }
      }
    }
  console.error = error;
  console.warn = warn;
  writeFileSync(FILE, gzipSync(JSON.stringify({ recorded: "claude/batch-dec30 b59619f5a, 2 Jan 2027", runs })));
  const by = new Map<string, number[]>();
  for (const r of runs) by.set(r.label, [...(by.get(r.label) ?? []), r.score]);
  for (const [k, v] of by) console.log(k, v.join(","));
  console.log(`wrote ${runs.length} runs`);
}
