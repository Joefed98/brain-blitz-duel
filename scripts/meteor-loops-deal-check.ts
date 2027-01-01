/**
 * meteor-loops-deal-check (22 Dec 2026, docs/gameplay/games/snake.md, docs/arcade-standard/snake.md "snakeRev 18"): every
 * seed Meteor can deal has a stored run at a person's pace that the server replays to exactly 200.
 *  1. the deal: LOOPS_DEAL_SIZE seeds a level, all different, the file rebuilt byte for byte from the stored runs.
 *  2. every stored run, through the server's own grade of the puzzle a room deals: 200, unflagged, all three parts full
 *     (140 + 40 + 20) inside 60 s, the presses at least 0.15 s apart and the first at least 0.25 s in.
 *  3. the tail grows back: every capture closes on a bright tail built since the last reset.
 *  4. rooms dealt (snakePreRush: before snakeRev 19) the level's list and nothing else, the same for the same room seed.
 */
import { readFileSync } from "node:fs";
import { SNAKE_RUN_TICKS } from "../src/lib/arcade/snake";
import { isSnakeLoops, snakeLoopBright, snakeLoopsFor, snakeLoopsParts, SNAKE_REV_LOOPS } from "../src/lib/arcade/snakeLoops";
import { LOOP_BRIGHT } from "../src/lib/arcade/snakeLoopsTuning";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { SNAKE18_DEALS } from "../src/lib/duel/snakeDealV18.server";
import { LEVELS } from "../src/lib/levels/levels";
import { HUMAN_LIMITS } from "./meteor-loops-bot";
import { LOOPS_DEAL_FILE, LOOPS_DEAL_SIZE, loopsDealSource, readLoopsWitnesses } from "./meteor-loops-deal";
import { proveLoops } from "./meteor-loops-oracle";

let failed = 0;
let passed = 0;
const ok = (cond: boolean, label: string) => {
  if (cond) passed += 1;
  else { failed += 1; console.log(`FAIL ${label}`); }
};
const mid = (list: number[]) => [...list].sort((a, b) => a - b)[list.length >> 1]!;
const started = performance.now();

const data = readLoopsWitnesses();
ok(readFileSync(LOOPS_DEAL_FILE, "utf8") === loopsDealSource(data), `${LOOPS_DEAL_FILE} rebuilds byte for byte from the stored runs`);

for (const level of LEVELS) {
  const seeds = SNAKE18_DEALS[level];
  const runs = data.witnesses.filter((w) => w.level === level);
  ok(seeds.length === LOOPS_DEAL_SIZE && new Set(seeds).size === seeds.length, `${level}: ${LOOPS_DEAL_SIZE} different seeds (${seeds.length})`);
  ok(runs.map((w) => w.seed).join() === seeds.join(), `${level}: a stored run for every dealt seed`);

  const notFull: number[] = [], rushed: number[] = [], late: number[] = [], thin: number[] = [];
  const times: number[] = [], captures: number[] = [], rebuilt: number[] = [], pressGaps: number[] = [];
  const game = snakeLoopsFor(level);
  for (const w of runs) {
    const graded = proveLoops(level, w.seed, w.events);
    const at = new Map(w.events.map((e) => [e.t, e]));
    let s = game.init(w.seed);
    while (!game.isOver(s)) {
      const before = s;
      s = game.step(s, at.get(s.tick + 1) ?? null);
      if (isSnakeLoops(s) && isSnakeLoops(before) && s.lp.captures > before.lp.captures) {
        const bright = snakeLoopBright(before);
        rebuilt.push(bright);
        if (bright < 1 || bright > LOOP_BRIGHT) thin.push(w.seed);
      }
    }
    const parts = snakeLoopsParts(s) ?? [];
    if (graded.score !== 200 || graded.flagged || parts.length !== 3 || parts.some((p) => p.points !== p.max) || parts.map((p) => p.max).join() !== "140,40,20") notFull.push(w.seed);
    if (s.tick > SNAKE_RUN_TICKS) late.push(w.seed);
    const gaps = w.events.slice(1).map((e, i) => e.t - w.events[i]!.t);
    pressGaps.push(...gaps);
    if ((w.events[0]?.t ?? 0) < HUMAN_LIMITS.react || gaps.some((g) => g < HUMAN_LIMITS.gap)) rushed.push(w.seed);
    times.push(s.tick / 60);
    if (isSnakeLoops(s)) captures.push(s.lp.captures);
  }
  ok(notFull.length === 0, `${level}: every dealt seed's run scores 140 + 40 + 20 = 200 through the server, unflagged (not: ${notFull.slice(0, 5).join(", ")})`);
  ok(late.length === 0, `${level}: every run is inside the 60 seconds (not: ${late.slice(0, 5).join(", ")})`);
  ok(rushed.length === 0, `${level}: no press sooner than 0.25 s in or 0.15 s after the last (not: ${rushed.slice(0, 5).join(", ")})`);
  ok(thin.length === 0, `${level}: every capture closes on a bright tail grown since the last reset (not: ${thin.slice(0, 5).join(", ")})`);
  console.log(`${level}: ${runs.length} deals, ${data.dropped[level]} left out; 200 at ${Math.min(...times).toFixed(1)} to ${Math.max(...times).toFixed(1)} s, half by ${mid(times).toFixed(1)} s; ${Math.min(...captures)} to ${Math.max(...captures)} captures a run (middle ${mid(captures)}), bright tail at a capture ${Math.min(...rebuilt)} to ${Math.max(...rebuilt)} squares (middle ${mid(rebuilt)}); closest presses ${Math.min(...pressGaps)} ticks`);

  const dealt = new Set<number>();
  let same = true;
  for (let n = 0; n < 600; n++) {
    const deal = () => withSeededRandom(7100 + n, () => withDealOptions({ pins: ["snakePreRush"] }, () => generatePuzzle("snake", level === "normal" ? undefined : ({ level } as never)))) as unknown as { seed: number; snakeRev: number; level?: string };
    const p = deal();
    dealt.add(p.seed);
    if (n < 40 && JSON.stringify(deal()) !== JSON.stringify(p)) same = false;
    if (p.snakeRev !== SNAKE_REV_LOOPS || (level !== "normal" && p.level !== level)) same = false;
  }
  ok(same, `${level}: rooms deal snakeRev ${SNAKE_REV_LOOPS} at the level asked, the same deal for the same room seed`);
  ok([...dealt].every((seed) => seeds.includes(seed)) && dealt.size > LOOPS_DEAL_SIZE * 0.9, `${level}: 600 rooms deal only proved seeds, and nearly all of them (${dealt.size})`);
}

console.log(`${failed ? "FAIL" : "PASS"} meteor-loops-deal-check: ${passed} passed, ${failed} failed (${((performance.now() - started) / 1000).toFixed(1)} s)`);
process.exit(failed ? 1 : 0);
