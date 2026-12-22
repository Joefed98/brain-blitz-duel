/**
 * action-gameplay-legacy-record: records runs of the nine Action games as main dealt them at 73e2e2bc, before the agreed
 * gameplay changes of 22 Dec 2026 (docs/gameplay/README.md, "Arcade · Action"): the dealt puzzle at every level, a run's
 * input log, the stored score and extra from the server's own grade, and a hash of the replay's final state.
 * action-gameplay-legacy-check replays them on today's code.
 *
 *   bun scripts/action-gameplay-legacy-record.ts <type> <out.json>    one game's runs (run them side by side)
 *   bun scripts/action-gameplay-legacy-record.ts --join <dir>         join <dir>/<type>.json into the fixture (refuses to overwrite)
 *
 * It was run once, on main. Never run it again over the fixture: today's code would record itself.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import "../src/lib/duel/wordfallDict.server";
import { encodeInputEvents, recordInput, type ArcadeInputEvent, type InputRange } from "../src/lib/arcade/engine";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { replayGameFor } from "../src/lib/replay/steppers";
import type { PuzzleType } from "../src/lib/duel/types";
import { stableFlipExtra } from "./flip-ladder-legacy-record";
import { stateHash } from "./comebacks-legacy-hash";
import { moonDeal, moonInput } from "../src/lib/arcade/ricochetNinja";
import { serverReplay } from "./replay-server-table";
import { GAME_BY_TYPE } from "./arcade-skill-bands/games";
import { Human } from "./arcade-skill-bands/human";
import { nightshiftBotEvents } from "./nightshift-bots";
import { vertigoOracleRun } from "./vertigo-oracle";

export const ACTION_LEGACY_TYPES = ["skyline", "flip", "ricochet", "orbit", "bastion", "swing", "nightshift", "vertigo", "swerve"] as const;
const FILE = "scripts/fixtures/action-gameplay-legacy.json.gz";

/** A small seeded generator for the random logs (script only). */
function mulberry(seed: number): (n: number) => number {
  let a = seed >>> 0;
  return (n) => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) % Math.max(1, n);
  };
}

if (process.argv[2] === "--join") {
  if (existsSync(FILE)) throw new Error(`${FILE} exists: it was recorded on main and is never rebuilt`);
  const runs = ACTION_LEGACY_TYPES.flatMap((t) => JSON.parse(readFileSync(`${process.argv[3]}/${t}.json`, "utf8")));
  writeFileSync(FILE, gzipSync(JSON.stringify({ recorded: "main 73e2e2bc, 22 Dec 2026", runs })));
  console.log(`wrote ${runs.length} runs`);
  process.exit(0);
}

const type = process.argv[2] as (typeof ACTION_LEGACY_TYPES)[number];
const error = console.error;
const out: unknown[] = [];
for (const [li, level] of (["normal", "easy", "hard", "expert"] as const).entries()) {
  for (let n = 0; n < 5; n++) {
    const puzzle = withSeededRandom(1000 * li + n + 17, () => generatePuzzle(type as PuzzleType, { unblockRow: null, ...(level === "normal" ? {} : { level }) } as never)) as any;
    const game = replayGameFor(puzzle) as any;
    const seed = puzzle.seed as number;
    const spec = GAME_BY_TYPE.get(type as never) as any;
    const kinds = n < 3 ? (["average", "great", "near"] as const)[n]! : "random";
    let events: ArcadeInputEvent[] = [];
    let taps: number[] = [];
    if (kinds !== "random" && type === "nightshift") events = nightshiftBotEvents(seed, level, kinds === "average" ? "average" : kinds === "great" ? "great" : "perfect", n);
    else if (kinds !== "random" && type === "vertigo") events = (vertigoOracleRun(seed, level) as any).events.filter((_: unknown, i: number) => kinds === "near" || i % (kinds === "great" ? 40 : 15) !== 7);
    else if (kinds !== "random" && type === "ricochet") {
      const lvl = (game.init(seed) as { lvl?: never }).lvl ?? null;
      const witness = moonDeal(seed, puzzle.ricoRev, lvl).witness.map(moonInput);
      events = witness.filter((e) => e.t < (kinds === "near" ? 3601 : kinds === "great" ? 2400 : 1200));
    } else if (kinds !== "random" && type === "flip") {
      // One move a gate, three ticks before it (action-redesign-check's proof); the weaker runs leave every fourth or third gate.
      let wall = 0;
      for (const [i, g] of (game.init(seed).corridor.gates as { at: number; open: number }[]).entries()) {
        if (kinds !== "near" && i % (kinds === "great" ? 4 : 3) === 2) continue;
        const delta = (g.open - wall + 4) % 4;
        if (delta) events.push({ t: g.at - 3 - 19 + 1, k: 0, a: delta === 2 ? 0 : delta === 1 ? 1 : -1, b: 0, c: 0, d: 0 });
        wall = g.open;
      }
    } else if (kinds !== "random" && spec) {
      const mod = await import(new URL(`./arcade-skill-bands/bots/${type}.ts`, import.meta.url).href);
      const rev = Object.entries(puzzle).find(([k]) => /Rev$/.test(k) && k !== "puzzleScoreRev")?.[1] as number;
      const r = mod.bot({ game, seed, rev, human: new Human(type, seed, kinds) });
      events = r.events ?? [];
      taps = r.taps ?? [];
    } else {
      const rand = mulberry(seed + n);
      const ranges = (game.inputRanges ?? []) as InputRange[];
      if (ranges.length === 0) for (let t = 20 + rand(30); t < game.runTicks; t += 20 + rand(60)) taps.push(t);
      else for (let t = 5; t < game.runTicks; t += 3 + rand(45)) {
        const r = ranges[rand(ranges.length)]!;
        const pick = (b: readonly [number, number]) => b[0] + rand(b[1] - b[0] + 1);
        recordInput(events, { t, k: r.k, a: pick(r.a), b: pick(r.b), c: pick(r.c), d: pick(r.d) }, ranges);
      }
    }
    const useTaps = taps.length > 0;
    const tapSet = new Set(taps);
    const at = new Map(events.map((e) => [e.t, e]));
    let s = game.init(seed);
    while (!game.isOver(s) && s.tick < game.runTicks) s = game.step(s, useTaps ? tapSet.has(s.tick + 1) : (at.get(s.tick + 1) ?? null));
    const claimed = game.score(s);
    const answer = spec
      ? spec.encode({ seed, claimedScore: claimed, events, inputs: taps, taps: [], endTick: s.tick, checkpoints: [] }, null, seed)
      : `${seed}|${claimed}|${encodeInputEvents(events)}|${s.tick}|`;
    console.error = () => {};
    const g = gradeAnswer(puzzle, answer, 0);
    let hash = "";
    try {
      hash = level === "normal" || !["skyline", "flip", "ricochet", "orbit", "bastion", "swing"].includes(type) ? stateHash(serverReplay(puzzle, answer).state) : stateHash(s);
    } catch (e) { hash = `error ${(e as Error).message}`; }
    console.error = error;
    out.push({ type, level, label: kinds, puzzle, answer, score: g.score, correct: g.isCorrect, extra: stateHash(stableFlipExtra(g.extra)), hash });
    console.log(`${type} ${level} ${kinds} claimed ${claimed} graded ${g.score} tick ${s.tick} ${hash.slice(0, 20)}`);
  }
}
writeFileSync(process.argv[3]!, JSON.stringify(out));
