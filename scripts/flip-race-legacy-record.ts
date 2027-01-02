/**
 * flip-race-legacy-record: runs of every Roofbound stamp dealt before the lava sprint (unstamped, flipRev 2 to 18, at every
 * level), recorded on claude/batch-dec30 at 58b61cd2a before any race code existed: the puzzle, the input log, the server's own
 * score, verdict and extra, and a hash of the replay's final state. flip-race-legacy-check replays them (CLAUDE.md rule 2).
 *
 *   bun scripts/flip-race-legacy-record.ts     writes the fixture (refuses to overwrite)
 *
 * It was run once, before the race. Never run it again over the fixture: today's code would record itself.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { existsSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { encodeInputEvents, recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { flipGameFor } from "../src/lib/arcade/flip";
import { FLIP18_DEALS } from "../src/lib/duel/flipDeal18.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { bot } from "./arcade-skill-bands/bots/flip";
import { Human } from "./arcade-skill-bands/human";
import { stateHash } from "./comebacks-legacy-hash";
import { stableFlipExtra } from "./flip-ladder-legacy-record";
import { serverReplay } from "./replay-server-table";

const FILE = "scripts/fixtures/flip-race-legacy.json.gz";
const REVS = [undefined, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18] as const;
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

if (import.meta.main) {
  if (existsSync(FILE)) throw new Error(`${FILE} exists: it was recorded before the race and is never rebuilt`);
  const error = console.error, warn = console.warn;
  console.error = console.warn = () => {};
  const runs: any[] = [];
  let played = 0;
  for (const rev of REVS)
    for (const level of LEVELS) {
      if ((rev ?? 0) < 13 && level !== "normal") continue; // levels came with flipRev 13
      for (let n = 0; n < ((rev ?? 0) < 13 ? 8 : 6); n++) {
        const rand = mulberry((rev ?? 1) * 1000 + n * 37 + level.length);
        const list = FLIP18_DEALS[level];
        const seed = (rev ?? 0) >= 16 ? list[(n * 31) % list.length]! : 1 + rand(2 ** 31 - 2);
        const puzzle: any = { type: "flip", seed, ...(rev === undefined ? {} : { flipRev: rev }), ...(level === "normal" ? {} : { level }) };
        const game = flipGameFor(rev, level === "normal" ? null : level), ranges = game.inputRanges!;
        let events: ArcadeInputEvent[] = [], how = "wild";
        if (n < 3) {
          try {
            events = bot({ game: game as never, seed, rev: rev as never, human: new Human("flip", seed, (["elite", "good", "weak"] as const)[n]!), fixes: true }).events ?? [];
            how = "played"; played++;
          } catch { events = []; }
        }
        if (!events.length) {
          how = "wild";
          for (let t = 5; t < game.runTicks; t += 2 + rand(n < 5 ? 60 : 25)) {
            const r = ranges[rand(ranges.length)]!, pick = (b: readonly [number, number]) => b[0] + rand(b[1] - b[0] + 1);
            recordInput(events, { t, k: r.k, a: pick(r.a), b: pick(r.b), c: pick(r.c), d: pick(r.d) }, ranges);
          }
        }
        const at = new Map(events.map((e) => [e.t, e]));
        let s: any = game.init(seed);
        while (!game.isOver(s) && s.tick < game.runTicks) s = game.step(s, at.get(s.tick + 1) ?? null);
        const answer = `${seed}|${game.score(s)}|${encodeInputEvents(events)}|${s.tick}|`;
        const g = gradeAnswer(puzzle, answer, 0) as any;
        runs.push({ label: `rev ${rev ?? "none"} ${level} ${how}`, puzzle, answer, score: g.score, correct: g.isCorrect, extra: stateHash(stableFlipExtra(g.extra)), hash: stateHash((serverReplay(puzzle, answer) as any).state) });
      }
    }
  console.error = error;
  console.warn = warn;
  writeFileSync(FILE, gzipSync(JSON.stringify({ recorded: "claude/batch-dec30 58b61cd2a, 1 Jan 2027", runs })));
  console.log(`wrote ${runs.length} runs, ${played} played by bots`);
  for (const r of REVS) console.log(r ?? "none", runs.filter((x) => x.puzzle.flipRev === r).map((x) => x.score).join(" "));
}
