/**
 * Puck Rush puckRev 2 (22 Dec 2026, the agreed gameplay decisions; docs/gameplay/games/puckrush.md,
 * docs/arcade-standard/puckrush.md). Proves:
 *
 *  1. every dealt deal reaches 200: the oracle's proved shots, PR2_ORACLE_WAIT ticks after each serve is ready, score
 *     exactly 200 through the server's own replay at every level (seeds 0–39 and 10000–10039; CHECKS_FULL=1: 0–199 and
 *     10000–10199), inside the 60 s;
 *  2. the serves: Easy open; Normal has the pillar alone and the bar alone and never both; Hard and Expert both together;
 *     quotas 8 / 10 / 10 / 12;
 *  3. the keeper reacts after the release: it holds its spot until the shot leaves, then waits its delay;
 *  4. the score: goals 150, accuracy 30 × scored ÷ shots × goals ÷ quota, speed 20; nothing for beating the read;
 *  5. the ring: `openTick` is the tick a rebound became playable, and a rebound is shot while it still moves;
 *  6. the buzzer: a shot on its way is played out once and counts, no new shot is taken, the run stays 3600 ticks;
 *  7. the run ends at the quota; no input scores 0; tampered logs are flagged;
 *  8. no fixed shot scores from more than 80 % of the serves at any level;
 *  9. rooms deal puckRev 2 with its words; under the pin `puckrushPreAgreed` they deal puckRev 1 with its own.
 *
 *   bun scripts/puckrush-v2-check.ts   (CHECKS_FULL=1 for full depth)
 */
import {
  PR2_ORACLE_WAIT, PR2_TRIAL, PR_INPUT_SHOT, PR_LEVELS, PR_LEVEL_ORDER, PR_LIVE, PR_MID, PR_OUT_GOAL, PR_OUT_SAVE, PR_READY, PR_RUN_TICKS, PR_VMAX,
  prCanShoot, prCourseAt, prDeal, prDealOf, prInit, prShotAt, prStep, prTryShot, puckRushGameFor, puckRushScore, puckRushStdParts, type PrLevel, type PrState,
} from "../src/lib/arcade/puckrush";
import { decodePuckRushRun, encodePuckRushRun, replayPuckRushRun } from "../src/lib/duel/puckrush";
import { setDealPin } from "../src/lib/duel/dealEra";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { INTRO_SCORE } from "../src/lib/duel/introScore";
import { puckRushOracleRun } from "./puckrush-oracle";

setDealPin("puckrushPreStick", true);
const FULL = process.env["CHECKS_FULL"] === "1" || process.argv.includes("--full");
const failures: string[] = [];
let passes = 0;
const ok = (cond: boolean, label: string): void => void (cond ? passes++ : failures.push(label));
const parts = (s: PrState): Record<string, number> => Object.fromEntries((puckRushStdParts(s) ?? []).map((p) => [p.key, p.points]));
const lvArg = (level: PrLevel) => (level === "normal" ? undefined : level);
const n = FULL ? 200 : 40;
const seeds = [...Array.from({ length: n }, (_, i) => i), ...Array.from({ length: n }, (_, i) => 10000 + i)];

/* 1 and 3. Every deal at 200; the keeper never moves before the release. */
for (const level of PR_LEVEL_ORDER) {
  let worst = "", slow = 0, early = 0;
  for (const seed of seeds) {
    const { result, events } = puckRushOracleRun(seed, level, 2);
    if (result.score !== 200 || result.flagged || events.length !== PR2_TRIAL[level].target) worst ||= `seed ${seed}: ${result.score}`;
    slow = Math.max(slow, result.state.endTick);
  }
  for (const seed of seeds.slice(0, 6)) {
    const at = new Map(puckRushOracleRun(seed, level, 2).events.map((e) => [e.t, e]));
    let s = prInit(seed, level, 2);
    while (!s.ended) {
      s = prStep(s, at.get(s.tick + 1) ?? null);
      const lag = PR_LEVELS[level].delay - 2;
      if ((s.phase === PR_READY || (s.phase === PR_LIVE && s.tick - s.shotTick < lag)) && s.kx !== 0) early++;
    }
  }
  ok(!worst, `200: every ${level} deal (${seeds.length} seeds) scores exactly 200 through the server replay (${worst})`);
  ok(slow < PR_RUN_TICKS, `200: the slowest ${level} run ends inside 60 s (${(slow / 60).toFixed(1)} s)`);
  ok(early === 0, `keeper: at ${level} it holds its spot until the shot has left and its delay has passed (${early} ticks early)`);
}

/* 2. The serves. */
{
  const seen = (level: PrLevel) => Array.from({ length: PR2_TRIAL[level].target }, (_, i) => prCourseAt(level, i));
  ok(seen("easy").every((c) => c === "open"), "serves: Easy has no obstacle");
  ok(seen("normal").includes("pillar") && seen("normal").includes("bar") && !seen("normal").includes("both"), "serves: Normal teaches the pillar and the bar apart");
  ok(seen("hard").every((c) => c === "both") && seen("expert").every((c) => c === "both"), "serves: Hard and Expert combine them");
  ok(PR_LEVEL_ORDER.map((l) => PR2_TRIAL[l].target).join("/") === "8/10/10/12", "serves: quotas 8 / 10 / 10 / 12");
  let right = true;
  for (let serve = 0; serve < 24; serve++) {
    const rules = prDealOf({ ...prInit(5, "normal", 2), serve }).rules;
    const c = prCourseAt("normal", serve);
    right &&= rules.pillars.length === (c === "pillar" ? 1 : 0) && (rules.bar !== null) === (c === "bar");
  }
  ok(right, "serves: the sim plays exactly the serve's own obstacles");
  ok(prDealOf(prInit(5, "expert", 2)).rules.pillars.length === 2 && prDealOf(prInit(5, "hard", 2)).rules.bar !== null, "serves: Expert has two pillars, Hard the bar");
}

/* 4. The score. */
{
  const run = (goals: number, shots: number, over: Partial<PrState> = {}): PrState => ({ ...prInit(1, "normal", 2), acted: 1, ended: 2, endTick: 3600, goals, shots, ...over });
  ok(parts(run(10, 10)).core === 150 && parts(run(1, 1)).core === 15, "score: 15 a goal at Normal, 150 at the quota");
  ok(parts(run(10, 10)).accuracy === 30 && parts(run(1, 1)).accuracy === 3 && parts(run(10, 20)).accuracy === 15 && parts(run(5, 10)).accuracy === 7, "score: accuracy is weighted by progress");
  ok(parts(run(10, 10, { ended: 1, endTick: 1800 })).speed === 20 && parts(run(10, 10, { ended: 1, endTick: 3599 })).speed === 0, "score: speed 20 by 3 s a goal, down to none at the buzzer");
  ok(puckRushScore(run(6, 9, { beats: 6 })) === puckRushScore(run(6, 9)), "score: nothing for beating the read");
  ok(puckRushScore(run(10, 10, { ended: 1, endTick: 1500 })) === 200, "score: a perfect run is 200, never more");
}

/* 5. The ring on a rebound, and a moving rebound shot. */
{
  let opened = 0, wrong = 0, moving = 0, scored = 0;
  for (let seed = 1; seed <= 12; seed++) {
    let s = prInit(seed, "normal", 2);
    while (!s.ended) {
      const was = prCanShoot(s);
      const rebound = s.phase === PR_LIVE && was;
      const shoot = s.phase === PR_READY ? s.tick - s.phaseTick > 12 : rebound;
      const prev = s;
      s = prStep(s, shoot ? { t: s.tick + 1, k: PR_INPUT_SHOT, ...prShotAt(0, PR_VMAX, 0) } : null);
      if (rebound && s.shots > prev.shots && prev.vy < 0) moving++;
      if (rebound && s.goals > prev.goals) scored++;
      if (prCanShoot(s) && !prCanShoot(prev)) {
        opened++;
        if (s.openTick !== s.tick || (s.phase === PR_LIVE && !(s.y < PR_MID && s.vy <= 0))) wrong++;
      } else if (s.openTick !== prev.openTick) wrong++;
    }
  }
  ok(opened > 20 && wrong === 0, `ring: openTick is set on exactly the tick the puck becomes playable (${opened} times, ${wrong} wrong)`);
  ok(moving > 5, `ring: a rebound is shot while it still moves (${moving} times)`);
  void scored;
}

/* 6. The buzzer. */
{
  let tried = 0, counted = 0, late = 0, longer = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const deal = prDeal(seed, "normal", 2);
    const g = puckRushGameFor("normal", 2);
    const [x, y] = deal.spots[0]!;
    const course = prDealOf(g.init(seed));
    const t = prTryShot(course, x, y, PR2_ORACLE_WAIT, deal.proof[0]!);
    if (t.out !== PR_OUT_GOAL) continue;
    // Move the ready serve so its proved shot leaves ten ticks before the buzzer.
    let s = g.init(seed);
    while (s.phase !== PR_READY) s = prStep(s, null);
    const at = PR_RUN_TICKS - 10;
    s = { ...s, tick: at - 1, phaseTick: at - PR2_ORACLE_WAIT, readyTick: at - PR2_ORACLE_WAIT };
    s = prStep(s, { t: at, k: PR_INPUT_SHOT, ...deal.proof[0]! });
    const events: number[] = [];
    while (!s.ended) {
      s = prStep(s, null);
      events.push(s.tick);
    }
    tried++;
    if (s.goals === 1 && s.log[0]!.out === PR_OUT_GOAL) counted++;
    if (s.endTick !== PR_RUN_TICKS || s.tick !== PR_RUN_TICKS) longer++;
    const after = prStep(s, { t: s.tick + 1, k: PR_INPUT_SHOT, a: 0, b: PR_VMAX, c: 0 });
    if (after.shots !== s.shots) late++;
  }
  ok(tried >= 8 && counted === tried, `buzzer: a shot on its way at the buzzer is played out and counts (${counted} of ${tried})`);
  ok(longer === 0 && late === 0, "buzzer: the run still ends on tick 3600 and takes nothing after it");
}

/* 7. The end, no input, tampering, the grader. */
{
  const o = puckRushOracleRun(77, "normal", 2);
  ok(o.result.state.ended === 1 && o.result.state.goals === 10, "end: the run ends at the quota");
  const g = puckRushGameFor("normal", 2);
  let s = g.init(9);
  while (!g.isOver(s)) s = prStep(s, null);
  ok(puckRushScore(s) === 0 && s.ended === 2 && s.tick === PR_RUN_TICKS, "end: no input scores 0 at the buzzer");
  ok(puckRushScore({ ...s, acted: 1, shots: 3 }) === 1, "end: a played run with no goal scores 1");
  const d = decodePuckRushRun(o.raw);
  ok(replayPuckRushRun(77, encodePuckRushRun({ ...d, claimedScore: 150 }), 2).flagged, "replay: a changed claim is flagged");
  const saved = (() => {
    let x = prInit(3, "expert", 2);
    while (!x.ended) x = prStep(x, prCanShoot(x) ? { t: x.tick + 1, k: PR_INPUT_SHOT, ...prShotAt(0, PR_VMAX, 0) } : null);
    return x;
  })();
  ok(saved.log.some((r) => r.out === PR_OUT_SAVE) && puckRushScore(saved) < 200, "run: straight shots on Expert are saved");
  for (const level of PR_LEVEL_ORDER) {
    const puzzle = { ...(generatePuzzle("puckrush", lvArg(level) ? { level } : {}) as unknown as Record<string, unknown>), seed: 77 } as unknown as Parameters<typeof gradeAnswer>[0];
    ok(gradeAnswer(puzzle, puckRushOracleRun(77, level, 2).raw, 0).score === 200, `grade: the grader stores 200 for a perfect ${level} run`);
  }
}

/* 8. The stop rule. */
for (const level of PR_LEVEL_ORDER) {
  const serves = seeds.slice(0, FULL ? 60 : 12).flatMap((seed) => {
    const deal = prDeal(seed, level, 2);
    return Array.from({ length: deal.rules.target }, (_, serve) => ({ deal: prDealOf({ ...prInit(seed, level, 2), serve }), spot: deal.spots[serve]! }));
  });
  let best = 0;
  for (let deg = -45; deg <= 45; deg += 3) for (const k of [8, 6]) for (let c = -3; c <= 3; c++) {
    const shot = prShotAt(Math.round((deg * 65536) / 360), Math.trunc((PR_VMAX * k) / 8), c);
    best = Math.max(best, serves.filter((v) => prTryShot(v.deal, v.spot[0], v.spot[1], PR2_ORACLE_WAIT, shot).out === PR_OUT_GOAL).length / serves.length);
  }
  ok(best <= 0.8, `stop rule: at ${level} no fixed shot scores from more than 80 % of serves (best ${(best * 100).toFixed(0)} % of ${serves.length})`);
}

/* 9. Rooms and words. */
{
  const dealt = generatePuzzle("puckrush", {}) as { puckRev?: number };
  const help = JSON.stringify(PUZZLE_INSTRUCTIONS.puckrush);
  const intro = INTRO_SCORE.puckrush ?? "";
  ok(dealt.puckRev === 2, "deal: rooms deal puckRev 2");
  ok(!/read beaten|scores extra/i.test(help) && /ring/i.test(help) && /still counts/i.test(help) && !/read/i.test(intro), "words: the help and the intro line say what puckRev 2 pays");
  const was = setDealPin("puckrushPreAgreed", true);
  ok((generatePuzzle("puckrush", {}) as { puckRev?: number }).puckRev === 1 && /Read beaten/.test(JSON.stringify(PUZZLE_INSTRUCTIONS.puckrush)) && /read/i.test(INTRO_SCORE.puckrush ?? ""), "deal: under the pin, puckRev 1 with its own words");
  setDealPin("puckrushPreAgreed", was);
}

if (failures.length) {
  console.log(failures.map((f) => `  - ${f}`).join("\n"));
  console.log(`FAIL puckrush-v2-check: ${failures.length} of ${passes + failures.length} checks failed`);
  process.exit(1);
}
console.log(`PASS puckrush-v2-check: ${passes} checks — every deal at every level reaches 200 through the server replay (${seeds.length} seeds a level${FULL ? ", full depth" : ""})`);
