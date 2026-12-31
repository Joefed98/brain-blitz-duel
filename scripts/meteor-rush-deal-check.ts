/**
 * meteor-rush-deal-check (31 Dec 2026, docs/arcade-standard/snake.md "snakeRev 19"): every seed Meteor can deal has a
 * stored run at a person's pace that the server replays to exactly 200.
 *  1. the deal: RUSH_DEAL_SIZE seeds a level, all different, the file rebuilt byte for byte from the stored runs.
 *  2. every stored run, through the server's own grade of the puzzle a room deals: 200, unflagged, both parts full
 *     (150 + 50) inside 60 s, the presses at least 0.15 s apart and the first at least 0.25 s in.
 *     No run opens on a rock in the face: a comet nobody steers has RUSH_CLEAR_START clear ticks.
 *  3. rooms deal the level's list and nothing else, the same for the same room seed.
 *  4. three computer players on 24 of the dealt boards a level land well apart, and none sits at the top
 *     (scripts/meteor-rush-players.ts prints the full table).
 */
import { readFileSync } from "node:fs";
import { SNAKE_REV_RUSH, meteorRushFor, meteorRushParts, isMeteorRush } from "../src/lib/arcade/meteorRush";
import { SNAKE_RUN_TICKS } from "../src/lib/arcade/snake";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { SNAKE19_DEALS } from "../src/lib/duel/snakeDealV19.server";
import { LEVELS } from "../src/lib/levels/levels";
import { meanOf, PLAYERS } from "./meteor-rush-bot";
import { RUSH_CLEAR_START, RUSH_DEAL_FILE, RUSH_DEAL_SIZE, readRushWitnesses, rushDealSource, rushHandsOff } from "./meteor-rush-deal";
import { proveRush, RUSH_LIMITS } from "./meteor-rush-oracle";
import { playersOn } from "./meteor-rush-players";

let failed = 0;
let passed = 0;
const ok = (cond: boolean, label: string) => {
  if (cond) passed += 1;
  else { failed += 1; console.log(`FAIL ${label}`); }
};
const mid = (list: number[]) => [...list].sort((a, b) => a - b)[list.length >> 1]!;
const started = performance.now();

const data = readRushWitnesses();
ok(readFileSync(RUSH_DEAL_FILE, "utf8") === rushDealSource(data), `${RUSH_DEAL_FILE} rebuilds byte for byte from the stored runs`);
ok(RUSH_LIMITS.react >= 15 && RUSH_LIMITS.gap >= 9, "the proofs are held to 0.25 s to see a thing and 0.15 s between presses");

for (const level of LEVELS) {
  const seeds = SNAKE19_DEALS[level];
  const runs = data.witnesses.filter((w) => w.level === level);
  ok(seeds.length === RUSH_DEAL_SIZE && new Set(seeds).size === seeds.length, `${level}: ${RUSH_DEAL_SIZE} different seeds (${seeds.length})`);
  ok(runs.map((w) => w.seed).join() === seeds.join(), `${level}: a stored run for every dealt seed`);

  const blocked = seeds.filter((seed) => rushHandsOff(level, seed, RUSH_CLEAR_START) < RUSH_CLEAR_START);
  ok(blocked.length === 0, `${level}: a comet nobody steers has ${RUSH_CLEAR_START / 60} s before it hits anything (not: ${blocked.slice(0, 5).join(", ")})`);

  const notFull: number[] = [], rushed: number[] = [], late: number[] = [], times: number[] = [], skims: number[] = [], pressGaps: number[] = [];
  const game = meteorRushFor(level);
  for (const w of runs) {
    const graded = proveRush(level, w.seed, w.events);
    const byTick = new Map(w.events.map((e) => [e.t, e]));
    let s = game.init(w.seed);
    while (!game.isOver(s)) s = game.step(s, byTick.get(s.tick + 1) ?? null);
    const parts = meteorRushParts(s) ?? [];
    if (graded.score !== 200 || graded.flagged || parts.map((p) => p.points).join() !== "150,50" || parts.map((p) => p.max).join() !== "150,50") notFull.push(w.seed);
    if (s.tick > SNAKE_RUN_TICKS) late.push(w.seed);
    const gaps = w.events.slice(1).map((e, i) => e.t - w.events[i]!.t);
    pressGaps.push(...gaps);
    if ((w.events[0]?.t ?? 0) < RUSH_LIMITS.react || gaps.some((g) => g < RUSH_LIMITS.gap)) rushed.push(w.seed);
    times.push(s.tick / 60);
    if (isMeteorRush(s)) skims.push(s.ru.skims);
  }
  ok(notFull.length === 0, `${level}: every dealt seed's run scores 150 + 50 = 200 through the server, unflagged (not: ${notFull.slice(0, 5).join(", ")})`);
  ok(late.length === 0, `${level}: every run is inside the 60 seconds (not: ${late.slice(0, 5).join(", ")})`);
  ok(rushed.length === 0, `${level}: no press sooner than 0.25 s in or 0.15 s after the last (not: ${rushed.slice(0, 5).join(", ")})`);
  console.log(`${level}: ${runs.length} deals, ${data.dropped[level]} left out; 200 at ${Math.min(...times).toFixed(1)} to ${Math.max(...times).toFixed(1)} s, half by ${mid(times).toFixed(1)} s; ${Math.min(...skims)} to ${Math.max(...skims)} skims a run (middle ${mid(skims)}); closest presses ${Math.min(...pressGaps)} ticks`);

  const dealt = new Set<number>();
  let same = true;
  for (let n = 0; n < 600; n++) {
    const deal = () => withSeededRandom(7100 + n, () => generatePuzzle("snake", level === "normal" ? undefined : ({ level } as never))) as unknown as { seed: number; snakeRev: number; level?: string };
    const p = deal();
    dealt.add(p.seed);
    if (n < 40 && JSON.stringify(deal()) !== JSON.stringify(p)) same = false;
    if (p.snakeRev !== SNAKE_REV_RUSH || (level !== "normal" && p.level !== level)) same = false;
  }
  ok(same, `${level}: rooms deal snakeRev ${SNAKE_REV_RUSH} at the level asked, the same deal for the same room seed`);
  ok([...dealt].every((seed) => seeds.includes(seed)) && dealt.size > RUSH_DEAL_SIZE * 0.85, `${level}: 600 rooms deal only proved seeds, and nearly all of them (${dealt.size})`);

  const scores = playersOn(level, 24);
  const [weak, steady, strong] = scores.map(meanOf) as [number, number, number];
  ok(steady >= weak + 25 && strong >= steady + 35, `${level}: the three players land well apart (${PLAYERS.map((p, i) => `${p.name} ${Math.round(meanOf(scores[i]!))}`).join(", ")})`);
  ok(scores[1]!.every((n) => n < 200), `${level}: the steady player never reaches the top (best ${Math.max(...scores[1]!)})`);
}

console.log(`${failed ? "FAIL" : "PASS"} meteor-rush-deal-check: ${passed} passed, ${failed} failed (${((performance.now() - started) / 1000).toFixed(1)} s)`);
process.exit(failed ? 1 : 0);
