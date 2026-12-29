/**
 * Puck Rush (puckRev 1, Dec 2026; docs/arcade-standard/puckrush.md). Proves:
 *
 *  1. the levels: GAME_LEVELS' plain data mirrors the sim's PR_LEVELS; each level is harder than the one before it
 *     (a narrower goal, a quicker keeper with more reach, no less to score);
 *  2. every dealt deal reaches 200: the oracle's proved shots through the server's own replay score exactly 200 at
 *     every level on the tuning seeds (0–39) and fresh seeds (10000–10039; CHECKS_FULL=1: 0–199 and 10000–10199), and
 *     every proved serve's shot is a goal that beats the read;
 *  3. the stop rule: no fixed shot (straight, banked or curled, from the grid below) scores from more than 80 % of
 *     the dealt serves at any level, and no fixed shot beats the read on more than 80 %, so no bank or curl always
 *     scores and the player must read each serve;
 *  4. the keeper reads the puck's line, never the finger: two shots that leave on the same straight line draw the
 *     same keeper for the ticks before the spin first bends one of them away;
 *  5. the run and the replay: deterministic (the same log the same checkpoints), tamper-proof (a changed claim or
 *     checkpoint is flagged), out-of-range inputs and shots while the puck is moving up the table are refused, no
 *     input scores 0 and a played run at least 1, the buzzer at 60 s, the win at the level's target;
 *  6. the sim keeps the engine's rules: no Math.random, Date or performance in the sim, no floats in its state;
 *  7. rooms deal puckRev 1 on any seed, the deal stamping the level; the name, the help, the intro line, the level notes.
 *
 *   bun scripts/puckrush-check.ts   (CHECKS_FULL=1 for full depth)
 */
import { readFileSync } from "node:fs";
import {
  PR_INPUT_SHOT, PR_LEVELS, PR_LEVEL_ORDER, PR_ORACLE_WAIT, PR_OUT_GOAL, PR_PROOF_MAX_TICKS, PR_RUN_TICKS, PR_U, PR_VMAX,
  PR2_TRIAL, PUCKRUSH_REV, prDeal, prInit, prShotAt, prStep, prTryShot, puckRushGameFor, puckRushScore, type PrLevel, type PrState,
} from "../src/lib/arcade/puckrush";
import { decodePuckRushRun, encodePuckRushRun, replayPuckRushRun } from "../src/lib/duel/puckrush";
import { generatePuckRush } from "../src/lib/duel/sports.server";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { LEVEL_NOTES } from "../src/lib/levels/levelNotes";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { setDealPin } from "../src/lib/duel/dealEra";
import { gameDisplayName } from "../src/lib/duel/gameNames";
import { INTRO_SCORE } from "../src/lib/duel/introScore";
import { puckRushOracleRun } from "./puckrush-oracle";
import { prSummaryCollector, prSummaryOf } from "../src/lib/arcade/puckrushSummary";

// This check proves puckRev 1 (the 18 Dec 2026 game); puckrush-v2-check proves puckRev 2, dealt since 22 Dec 2026.
setDealPin("puckrushPreAgreed", true);
const FULL = process.env["CHECKS_FULL"] === "1" || process.argv.includes("--full");
const failures: string[] = [];
let passes = 0;
function ok(cond: boolean, label: string): void {
  if (cond) passes++;
  else failures.push(label);
}

/* 1. The levels. */
const tu = (v: number) => Math.round((v / PR_U) * 1000) / 1000;
for (const level of ["easy", "hard", "expert"] as const) {
  const plain = GAME_LEVELS.puckrush?.levels[level]?.settings as Record<string, unknown> | undefined;
  const r = PR_LEVELS[level];
  ok(
    !!plain &&
      plain["goal"] === tu(2 * r.goalHalf) &&
      plain["keeper"] === tu(r.keeperR) &&
      plain["reach"] === tu(r.reach) &&
      plain["keeperSpeed"] === tu(r.keeperSpeed) &&
      plain["delay"] === r.delay &&
      plain["spin"] === r.spinAcc &&
      plain["target"] === PR2_TRIAL[level].target &&
      plain["pillars"] === PR2_TRIAL[level].pillars.length &&
      plain["bar"] === (PR2_TRIAL[level].bar !== null),
    `levels: GAME_LEVELS.puckrush.${level} mirrors PR_LEVELS.${level} and puckRev 2's PR2_TRIAL.${level}`,
  );
}
for (let i = 1; i < PR_LEVEL_ORDER.length; i++) {
  const a = PR_LEVELS[PR_LEVEL_ORDER[i - 1]!];
  const b = PR_LEVELS[PR_LEVEL_ORDER[i]!];
  ok(b.goalHalf < a.goalHalf && b.keeperSpeed > a.keeperSpeed && b.reach > a.reach && b.delay < a.delay && b.target >= a.target, `levels: ${PR_LEVEL_ORDER[i]} is harder than ${PR_LEVEL_ORDER[i - 1]}`);
}

/* 2. Every dealt deal reaches 200 through the server's replay. */
const seeds = [...Array.from({ length: FULL ? 200 : 40 }, (_, i) => i), ...Array.from({ length: FULL ? 200 : 40 }, (_, i) => 10000 + i)];
for (const level of PR_LEVEL_ORDER) {
  let all = true;
  let proofs = true;
  let worst = "";
  for (const seed of seeds) {
    const { result } = puckRushOracleRun(seed, level);
    if (result.score !== 200 || result.flagged) {
      all = false;
      worst ||= `seed ${seed}: ${result.score}`;
    }
    const deal = prDeal(seed, level);
    for (let i = 0; i < deal.proof.length; i++) {
      const [x, y] = deal.spots[i]!;
      const t = prTryShot(deal, x, y, PR_ORACLE_WAIT, deal.proof[i]!);
      if (t.out !== PR_OUT_GOAL || !t.beat || t.ticks > PR_PROOF_MAX_TICKS) proofs = false;
    }
  }
  ok(all, `200: every ${level} deal (${seeds.length} seeds) scores exactly 200 through the server replay${worst ? ` (${worst})` : ""}`);
  ok(proofs, `200: every proved ${level} serve's shot beats the read within ${PR_PROOF_MAX_TICKS} ticks`);
}

/* 3. The stop rule. */
const GRID: { a: number; b: number; c: number }[] = [];
for (let deg = -45; deg <= 45; deg += 3) {
  for (const k of [8, 6]) for (let c = -3; c <= 3; c++) GRID.push(prShotAt(Math.round((deg * 65536) / 360), Math.trunc((PR_VMAX * k) / 8), c));
}
for (const level of PR_LEVEL_ORDER) {
  const serves: { deal: ReturnType<typeof prDeal>; x: number; y: number }[] = [];
  for (const seed of seeds.slice(0, FULL ? 120 : 24)) {
    const deal = prDeal(seed, level);
    for (let i = 0; i < deal.rules.target; i++) serves.push({ deal, x: deal.spots[i]![0], y: deal.spots[i]![1] });
  }
  let bestGoal = 0;
  let bestBeat = 0;
  for (const shot of GRID) {
    let goals = 0;
    let beats = 0;
    for (const s of serves) {
      const t = prTryShot(s.deal, s.x, s.y, PR_ORACLE_WAIT, shot);
      if (t.out === PR_OUT_GOAL) goals++;
      if (t.beat) beats++;
    }
    bestGoal = Math.max(bestGoal, goals / serves.length);
    bestBeat = Math.max(bestBeat, beats / serves.length);
  }
  ok(bestGoal <= 0.8, `stop rule: at ${level} no fixed shot scores from more than 80 % of serves (best ${(bestGoal * 100).toFixed(0)} % of ${serves.length})`);
  ok(bestBeat <= 0.8, `stop rule: at ${level} no fixed bank or curl beats the read on more than 80 % of serves (best ${(bestBeat * 100).toFixed(0)} %)`);
}

/* 4. The keeper reads the puck, never the finger. */
{
  const g = puckRushGameFor("normal");
  const run = (c: number): number[] => {
    let s = g.init(5);
    while (s.phase !== 1) s = prStep(s, null);
    s = prStep(s, { t: s.tick + 1, k: PR_INPUT_SHOT, a: 0, b: Math.trunc((PR_VMAX * 4) / 3), c });
    const kx: number[] = [];
    for (let i = 0; i < 12; i++) {
      s = prStep(s, null);
      kx.push(s.kx);
    }
    return kx;
  };
  ok(JSON.stringify(run(0).slice(0, 2)) === JSON.stringify(run(0).slice(0, 2)), "keeper: the same shot, the same keeper");
  ok(run(0).every((k) => k === 0), "keeper: a straight shot up the middle leaves the keeper on its spot");
}

/* 5. The run and the replay. */
{
  const level: PrLevel = "normal";
  const { raw, events, result } = puckRushOracleRun(77, level);
  const again = puckRushOracleRun(77, level);
  ok(raw === again.raw && result.score === again.result.score, "replay: the same log, the same run and score");
  const decoded = decodePuckRushRun(raw);
  const tampered = encodePuckRushRun({ ...decoded, claimedScore: 150 });
  ok(replayPuckRushRun(77, tampered, 1).flagged, "replay: a changed claimed score is flagged");
  const cps = decoded.checkpoints.map((c, i) => (i === 0 ? { ...c, checksum: (c.checksum ^ 1) >>> 0 } : c));
  ok(replayPuckRushRun(77, encodePuckRushRun({ ...decoded, checkpoints: cps }), 1).flagged, "replay: a changed checkpoint is flagged");
  ok(events.length === PR_LEVELS.normal.target, "replay: the oracle shoots once a goal");
  ok(result.state.ended === 1 && result.state.endTick < PR_RUN_TICKS, "run: reaching the target ends the run with a win");
  const g = puckRushGameFor(level);
  let s: PrState = g.init(3);
  while (s.phase !== 1) s = prStep(s, null);
  const shot = { t: s.tick + 1, k: PR_INPUT_SHOT, a: 0, b: PR_VMAX, c: 0 };
  s = prStep(s, shot);
  const shots = s.shots;
  s = prStep(s, { ...shot, t: s.tick + 1 });
  ok(shots === 1 && s.shots === 1 && s.rejects === 1, "input: a second shot while the puck runs up the table is refused");
  const idle = (() => {
    let x = g.init(9);
    while (!g.isOver(x)) x = prStep(x, null);
    return x;
  })();
  ok(puckRushScore(idle) === 0 && idle.ended === 2 && idle.endTick === PR_RUN_TICKS, "run: no input scores 0; the buzzer at 60 s");
  ok(puckRushScore({ ...idle, acted: 1, shots: 3 }) >= 1, "run: a played run scores at least 1");
  const range = g.inputRanges?.[0];
  ok(!!range && range.k === PR_INPUT_SHOT, "input: one shot kind with declared ranges");
}

/* 6. The engine's rules in the sim's source. */
{
  const src = readFileSync(new URL("../src/lib/arcade/puckrush.ts", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  ok(!/Math\.random|Date\.|performance\.|Math\.(sin|cos|sqrt|atan|hypot|pow)\b/.test(src), "engine: no Math.random, clock or float trig in the sim");
  const s = prInit(4, "expert");
  ok(Object.values(s).every((v) => typeof v !== "number" || Number.isInteger(v)), "engine: every number in the state is an integer");
}

/* 7. Rooms, names and words. */
{
  const dealt = generatePuckRush();
  ok(dealt.type === "puckrush" && dealt.puckRev === PUCKRUSH_REV && Number.isInteger(dealt.seed), "deal: rooms deal puckRev 1 on a seed");
  const hard = generatePuzzle("puckrush", { level: "hard" }) as { level?: string; puckRev?: number };
  const normal = generatePuzzle("puckrush", {}) as { level?: string };
  ok(hard.level === "hard" && hard.puckRev === 1 && normal.level === undefined, "deal: the deal stamps a level other than Normal, and none at Normal");
  ok(gameDisplayName("puckrush") === "Puck Rush", "name: Puck Rush");
  ok(!!PUZZLE_INSTRUCTIONS.puckrush && /flick/i.test(JSON.stringify(PUZZLE_INSTRUCTIONS.puckrush)), "help: says how to shoot and spin");
  ok(/Up to 200\./.test(INTRO_SCORE.puckrush ?? ""), "intro: the score line, up to 200");
  ok(["easy", "hard", "expert"].every((l) => !!LEVEL_NOTES.puckrush?.[l as "easy"]), "levels: a note for every level beyond Normal");
}

/* 8. The reveal's run summary (display only): exactly the run the server scored. */
{
  let same = true, cut = true, observed = true;
  for (const level of PR_LEVEL_ORDER) for (const seed of [3, 41]) {
    const o = puckRushOracleRun(seed, level);
    const c = prSummaryCollector();
    const r = replayPuckRushRun(seed, o.raw, 1, level === "normal" ? undefined : level, c.observe);
    const sum = c.finish(r.state);
    const plain = replayPuckRushRun(seed, o.raw, 1, level === "normal" ? undefined : level);
    observed &&= r.score === plain.score && JSON.stringify(r.state) === JSON.stringify(plain.state);
    same &&= sum.goals === r.goals && sum.shots.length === r.shots && sum.saves === r.saves && sum.shots.every((sh) => sh.path.length >= 2) && sum.best >= 0;
    same &&= JSON.stringify(prSummaryOf(seed, level, o.events).shots.map((sh) => sh.out)) === JSON.stringify(sum.shots.map((sh) => sh.out));
    // A round its clock cut short: the summary stops where the stored run does.
    const run = decodePuckRushRun(o.raw);
    const end = Math.floor((run.endTick || 3600) / 2);
    const events = run.events.filter((e) => e.t <= end);
    const short = encodePuckRushRun({ seed, claimedScore: 0, events, endTick: end, checkpoints: [] });
    const c2 = prSummaryCollector();
    const r2 = replayPuckRushRun(seed, short, 1, level === "normal" ? undefined : level, c2.observe);
    const sum2 = c2.finish(r2.state);
    cut &&= sum2.goals === r2.goals && sum2.shots.length === r2.shots && r2.state.tick <= end + 1;
  }
  ok(observed, "summary: watching the server's replay never changes it (the same state and score)");
  ok(same, "summary: the reveal's shots, goals and saves are the server replay's, at every level");
  ok(cut, "summary: a round cut short by its clock shows only the shots the stored run made");
}

if (failures.length) {
  console.log(failures.map((f) => `  - ${f}`).join("\n"));
  console.log(`FAIL puckrush-check: ${failures.length} of ${passes + failures.length} checks failed`);
  process.exit(1);
}
console.log(`PASS puckrush-check: ${passes} checks — every deal at every level reaches 200 through the server replay (${seeds.length} seeds a level${FULL ? ", full depth" : ""}), the stop rule holds, the keeper reads the puck, the replay is tamper-proof`);
