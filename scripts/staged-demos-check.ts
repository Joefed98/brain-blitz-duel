/**
 * staged-demos-check (24 Dec 2026): the staged intro demos (scripts/fixtures/staged-demos/, recorded by
 * staged-demos-record.ts, saved by staged-demos-save.ts; the plan: docs/build-dec-2026/intro-guide/). For each one:
 *
 *  1. It is on the stamps rooms deal today and on the very intro example the server deals (its digest), at Normal, and the
 *     intro's own rule (introDemoFor) plays it, read back as the database gives it (keys in another order).
 *  2. It lasts 14 to 24 s over two or more clips; every caption is 34 characters or fewer, with no "…".
 *  3. Every touch falls inside its clip and the play region, and downs and ups pair within a run of straight-on clips.
 *  4. An arcade game's clips replay through the real sim: each clip's run is still going at the clip's first tick, and the
 *     clip starts after the one it goes straight on from.
 *  5. Its size is within what the save takes.
 *
 *   bun scripts/staged-demos-check.ts [game ...]
 */
import { readFileSync } from "node:fs";

import { isStagedDemo, STAGED_CAPTION_MAX, STAGED_MAX_MS, STAGED_MIN_MS, stagedDemoPlays, stagedMs } from "../src/lib/demo/staged";
import { usesArcadeClock } from "../src/lib/duel/catalogue";
import { dealtSignature } from "../src/lib/duel/dealSignature";
import { introDemoFor } from "../src/lib/duel/introDemo.functions";
import { INTRO_EXAMPLE_ID, PUZZLE_DEMO_MAX_CHARS } from "../src/lib/duel/puzzleDemo";
import { splitPuzzle } from "../src/lib/duel/secrets";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { makeStepper } from "../src/lib/replay/steppers";
import { digestOf, fixturePath, stagedExample, type StagedFixture } from "./staged-demos/lib";
import { stagedGames } from "./staged-demos-save";

let passes = 0;
const failures: string[] = [];
const ok = (yes: boolean, what: string) => {
  if (yes) passes++;
  else failures.push(what);
};
const reversed = (v: unknown): unknown =>
  Array.isArray(v) ? v.map(reversed) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).reverse().map(([k, x]) => [k, reversed(x)])) : v;

const named = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const games = named.length ? named : stagedGames();
ok(games.length > 0, "there are staged demos");
for (const game of games) {
  const f = JSON.parse(readFileSync(fixturePath(game), "utf8")) as StagedFixture;
  const { log } = f;
  const at = (i: number) => `${game} clip ${i + 1} "${log.clips[i]!.caption}"`;
  ok(f.game === game && isStagedDemo(log), `${game}: a staged demo`);
  ok(f.stamps === dealtSignature(game) && stagedDemoPlays(game, f.puzzle), `${game}: recorded on ${f.stamps}, rooms deal ${dealtSignature(game)}`);
  const example = digestOf(splitPuzzle(stagedExample(game as PuzzleType)).pub);
  ok(f.digest === digestOf(f.puzzle) && f.digest === example, `${game}: recorded on ${f.digest}, today's intro example is ${example}`);
  const row = reversed({ game_type: game, seed: 0, puzzle: f.puzzle, input_log: log, start_tick: 0, length_ticks: Math.round(stagedMs(log)), example_id: INTRO_EXAMPLE_ID });
  ok(introDemoFor({ type: game }, row as never) !== null, `${game}: the intro's own rule refuses it`);
  const ms = stagedMs(log);
  ok(ms >= STAGED_MIN_MS && ms <= STAGED_MAX_MS, `${game}: lasts ${(ms / 1000).toFixed(1)} s, not ${STAGED_MIN_MS / 1000} to ${STAGED_MAX_MS / 1000}`);
  ok(log.clips.length >= 2, `${game}: one clip only`);
  ok(JSON.stringify(log).length <= PUZZLE_DEMO_MAX_CHARS, `${game}: ${JSON.stringify(log).length} characters, the save takes ${PUZZLE_DEMO_MAX_CHARS}`);
  let held = false;
  log.clips.forEach((clip, i) => {
    ok(clip.caption.length > 0 && clip.caption.length <= STAGED_CAPTION_MAX && !clip.caption.includes("…"), `${at(i)}: ${clip.caption.length} characters`);
    if (!clip.on) held = false;
    let last = 0;
    let first = true;
    for (const [kind, t, x, y] of clip.touches) {
      ok(t >= last - 1 && t <= clip.ms + 1 && x >= -0.02 && x <= 1.02 && y >= -0.1 && y <= 1.1, `${at(i)}: a touch at ${t} ms, ${x}, ${y}`);
      // An arcade clip may open with the finger already down: its first move or lift is that finger's.
      if (kind === 0) ok(!held, `${at(i)}: a second press at ${t} ms with the finger down`);
      else ok(held || first, `${at(i)}: a move or lift at ${t} ms with no finger down`);
      held = kind !== 2;
      last = t;
      first = false;
    }
    // The other thumb of a game held with both (Hover): its own list, by the same rules.
    let other = false;
    let before = 0;
    for (const [n, [kind, t, x, y]] of (clip.second ?? []).entries()) {
      ok(t >= before - 1 && t <= clip.ms + 1 && x >= -0.02 && x <= 1.02 && y >= -0.1 && y <= 1.1, `${at(i)}: the other thumb's touch at ${t} ms, ${x}, ${y}`);
      ok(kind === 0 ? !other : other || n === 0, `${at(i)}: the other thumb's presses and lifts pair (${t} ms)`);
      other = kind !== 2;
      before = t;
    }
  });
  ok(usesArcadeClock(game as PuzzleType) === Boolean(log.runs), `${game}: the wrong kind of demo for it`);
  for (const [r, run] of (log.runs ?? []).entries()) {
    const clips = log.clips.map((clip, i) => ({ clip, i })).filter(({ clip }) => (clip.run ?? 0) === r).sort((a, b) => (a.clip.from ?? 0) - (b.clip.from ?? 0));
    if (!clips.length) continue;
    const stepper = makeStepper(f.puzzle as PuzzleData, run);
    ok(stepper !== null, `${game}: run ${r + 1} has no replay`);
    if (!stepper) continue;
    let state = stepper.init();
    let tick = 0;
    for (const { clip, i } of clips) {
      while (tick < (clip.from ?? 0) && !stepper.isOver(state)) state = stepper.step(state, ++tick);
      ok(tick === (clip.from ?? 0) && !stepper.isOver(state), `${at(i)}: its run is over before it starts (tick ${tick})`);
    }
  }
}
for (const f of failures) console.log(`FAIL ${f}`);
console.log(`staged-demos-check: ${games.length} demos, ${passes} passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
