/**
 * Stampede at stampedeRev 2 (30 Dec 2026, docs/arcade-standard/stampede.md "Rev 2"): the squad eases into a split it nearly has.
 *
 *  1. Revision 1 is untouched: logs graded by the tree before the change (fixtures/stampede-rev1.json) replay to the same end.
 *  2. Rooms deal revision 2 on the same proved seeds; an unknown stamp is refused.
 *  3. The ease: never more than ST_EASE px from where the thumb put the squad, only in the last ST_EASE_TICKS before a row of gates,
 *     never on a stretch nobody steered, never to a worse split than standing still, whole numbers only; and it goes back after.
 *  4. Every one of the 120 dealt seeds a level is 200 through the server at revision 2. A better player still scores more, and a thumb
 *     that ignores the limits is still well short.
 *
 *   bun scripts/stampede-polish-check.ts
 */
import { readFileSync } from "node:fs";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { ST_EASE, ST_EASE_TICKS, ST_EDGE, ST_GATE, ST_STEER, ST_TURN, STAMPEDE_REV, STAMPEDE_REV_DEALT, stEase, stInit, stOut, stRoad, stSplit, stStep, type StState } from "../src/lib/arcade/stampede";
import { STAMPEDE_LEVELS } from "../src/lib/arcade/stampedeLevels";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { replayStampedeRun } from "../src/lib/duel/stampede";
import { STAMPEDE_DEAL, generateStampede } from "../src/lib/duel/stampedeDeal.server";
import type { PuzzleData, StampedePuzzleData } from "../src/lib/duel/types";
import type { Level } from "../src/lib/levels/levels";
import { stampedeDealOf } from "../src/puzzles/stampede";
import { stampedeBest, stampedeLog, stampedePlay, type StPlayer } from "./stampede-players";

let failures = 0;
const ok = (cond: boolean, label: string): void => {
  if (cond) return;
  if (++failures <= 20) console.log(`FAIL ${label}`);
};
const pass = (label: string, before: number): void => void (failures === before && console.log(`PASS ${label}`));
const LEVELS: readonly Level[] = ["easy", "normal", "hard", "expert"];
const puzzleOf = (seed: number, level: Level, stampedeRev: number) => ({ type: "stampede", seed, stampedeRev, ...(level === "normal" ? {} : { level }) }) as unknown as PuzzleData;
const P = 256;

/* 1. */
let from = failures;
const runs = JSON.parse(readFileSync(new URL("./fixtures/stampede-rev1.json", import.meta.url), "utf8")) as { level: Level; seed: number; who: string; log: string; score: number; won: boolean; got: number[] }[];
for (const r of runs) {
  const g = gradeAnswer(puzzleOf(r.seed, r.level, STAMPEDE_REV), r.log, 0);
  const { state: s, desyncTick } = replayStampedeRun(r.seed, r.log, r.level);
  ok(g.score === r.score && g.isCorrect === r.won && desyncTick === null && [s.ended, s.endTick, s.n, s.walls, s.pay, s.men, s.clean, s.x].join() === r.got.join(), `rev 1 ${r.level} seed ${r.seed} ${r.who}: ${g.score}, was ${r.score}`);
}
ok(runs.length === 24, "the fixture holds 24 runs");
pass(`rev 1: ${runs.length} logs replay to the end and the score they had before the change`, from);

/* 2. */
from = failures;
for (const level of LEVELS) {
  const p = generatePuzzle("stampede", { bankSeed: 9, ...(level === "normal" ? {} : { level }) } as never) as unknown as StampedePuzzleData;
  ok(p.stampedeRev === STAMPEDE_REV_DEALT && STAMPEDE_DEAL[level].includes(p.seed), `${level}: rooms deal stampedeRev ${STAMPEDE_REV_DEALT} (${p.stampedeRev}) on a proved seed`);
  ok(generateStampede(5, level, STAMPEDE_REV_DEALT).seed === generateStampede(5, level).seed, `${level}: the seed revision 1 dealt`);
}
ok(stampedeDealOf(puzzleOf(1, "normal", 3)) === null && stampedeDealOf(puzzleOf(1, "normal", 1)) !== null && stampedeDealOf(puzzleOf(1, "normal", 2)) !== null, "a stamp nobody dealt is refused");
pass("rooms deal rev 2 on rev 1's proved seeds", from);

/* 3. */
from = failures;
let eased = 0;
let gained = 0;
let gates = 0;
for (const level of LEVELS)
  for (const [i, seed] of STAMPEDE_DEAL[level].slice(0, 20).entries())
    for (const who of ["good", "beginner", "random"] as const) {
      const at = new Map(stampedePlay(seed, level, who, i + 1, STAMPEDE_REV_DEALT).events.map((e) => [e.t, e]));
      const rows = stRoad(seed, level).rows;
      let s = stInit(seed, level, STAMPEDE_REV_DEALT);
      while (!s.ended) {
        const p: StState = s;
        s = stStep(p, at.get(p.tick + 1) ?? null);
        // Where revision 1 would have stood on this tick.
        const still = p.x + Math.max(-ST_STEER * P, Math.min(ST_STEER * P, s.tx - p.x));
        const off = Math.abs(s.x - still);
        if (off) {
          eased++;
          const row = rows[p.ri]!;
          ok(off <= ST_EASE * P && Math.abs(s.x - p.x) <= (ST_STEER + ST_EASE) * P && Math.abs(s.x - s.tx) <= ST_EASE * P && Math.abs(s.x) <= ST_EDGE * P && Number.isInteger(s.x), `${level} seed ${seed} tick ${s.tick}: within ${ST_EASE} px of the thumb and on the road`);
          ok(row.t === ST_GATE && row.z - p.z <= ST_EASE_TICKS * STAMPEDE_LEVELS[level].speed && !p.climb, `${level} seed ${seed} tick ${s.tick}: only in the last strides before a row of gates`);
        }
        if (s.passed > p.passed && s.gate!.led) {
          gates++;
          // The gate that was met, met again by a squad standing where the thumb put it.
          const without = stStep({ ...p, rev: STAMPEDE_REV, x: Math.abs(p.x - s.tx) <= ST_STEER * P ? s.tx : p.x }, at.get(p.tick + 1) ?? null).gate!;
          ok(without.row === s.gate!.row && s.gate!.out >= without.out, `${level} seed ${seed} ${who}: easing never makes a gate worse (${s.gate!.out} against ${without.out})`);
          if (s.gate!.out > without.out) gained++;
        }
      }
    }
ok(eased > 0 && gained > 20, `the ease is felt: ${gained} of ${gates} steered gates came out better`);
// By hand: a squad of 24 at a limit of 12, three px out. And one that nobody steered.
{
  const seed = STAMPEDE_DEAL.normal[0]!;
  const rows = stRoad(seed, "normal").rows;
  const ri = rows.findIndex((r) => r.t === ST_GATE);
  const row = { ...rows[ri]!, gates: [{ k: "x" as const, v: 3, cap: 12 }, { k: "+" as const, v: 6 }], cuts: [0], amp: 0 };
  for (let x = -20 * P; x <= 20 * P; x += 37) {
    const to = stEase(24, x, 0, row.gates, [0]);
    ok(Math.abs(to - x) <= ST_EASE * P && stOut(row.gates, stSplit(24, to, 0, [0])) >= stOut(row.gates, stSplit(24, x, 0, [0])), `24 men at ${x}: eased to ${to}, never worse`);
  }
  const idle = { ...stInit(seed, "normal", STAMPEDE_REV_DEALT), acted: 1, n: 24, held: 1, turn: ST_TURN - 1, ri, z: rows[ri]!.z - 5 * 832 };
  let a: StState = idle;
  for (let k = 0; k < 4; k++) a = stStep(a, null);
  ok(a.x === idle.x, "nothing eases on a stretch nobody steered");
}
pass(`the ease: ${gained} of ${gates} steered gates better for it, none worse, never over ${ST_EASE} px`, from);

/* 4. */
const median = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1]!;
for (const level of LEVELS) {
  from = failures;
  let full = 0;
  for (const seed of STAMPEDE_DEAL[level]) {
    const g = gradeAnswer(puzzleOf(seed, level, STAMPEDE_REV_DEALT), stampedeBest(seed, level, STAMPEDE_REV_DEALT).raw, 0);
    const clean = g.score === 200 && g.isCorrect === true && !(g.extra as { flagged?: boolean }).flagged;
    if (clean) full++;
    ok(clean, `${level} seed ${seed}: 200 through the server at rev ${STAMPEDE_REV_DEALT} (${g.score})`);
  }
  const med = (who: StPlayer) =>
    median(STAMPEDE_DEAL[level].slice(0, 24).map((seed, i) => {
      const events: ArcadeInputEvent[] = stampedePlay(seed, level, who, i + 1, STAMPEDE_REV_DEALT).events;
      return gradeAnswer(puzzleOf(seed, level, STAMPEDE_REV_DEALT), stampedeLog(seed, level, events, STAMPEDE_REV_DEALT).raw, 0).score;
    }));
  const [random, beginner, good, great, sendone, wiggle] = [med("random"), med("beginner"), med("good"), med("great"), med("sendone"), med("wiggle")];
  ok(random < 40 && random < beginner && beginner < good && good < great && great >= 185, `${level}: a better player scores more (${random}, ${beginner}, ${good}, ${great})`);
  ok(sendone <= 160 && sendone < great - 35 && wiggle < 60, `${level}: ignoring the limits, or twitching, is well short (${sendone}, ${wiggle})`);
  pass(`${level}: ${full} of ${STAMPEDE_DEAL[level].length} dealt seeds 200 through the server at rev 2; random ${random}, beginner ${beginner}, good ${good}, great ${great}, limits ignored ${sendone}, twitching ${wiggle}`, from);
}

console.log(failures ? `stampede-polish-check: ${failures} FAILED` : "stampede-polish-check: all passed");
process.exit(failures ? 1 : 0);
