/**
 * pool-v8-check (22 Dec 2026, the agreed gameplay decisions; docs/gameplay/games/pool.md, docs/arcade-standard/pool.md
 * "poolRev 8"): Cue Ball poolRev 8.
 *
 *  1. Every dealt layout at every level (its own bank): the witness, a second's pause before every shot, scores exactly 200
 *     through the server's replay on both sets, with every part full and no foul, inside the 90 s.
 *  2. The deal: poolRev 8 from the level's bank at every level; poolPreAgreed deals poolRev 7 as before. The layouts
 *     tighten level by level.
 *  3. The score: your balls 140 (Easy 28 each of five, else 20 each of seven), the legal black 30, position 6 a pot up to
 *     30; fouls 5 / 10 / 10 / 15; nothing for pots in a row, zones or speed.
 *  4. Position: any clear, legal, direct next pot counts; a blocked ball or lane, a wrong ball or a cushion route does not.
 *     A deliberate cushion setup counts: a pot whose cue ball comes off a cushion to a clear next pot is a position.
 *  5. A scratch costs 5 s and earns no position; the black too soon ends the run with no black points.
 *  6. The buzzer: a shot already played rolls out once and counts; nothing new is played; the run stays 5400 ticks.
 *  7. The words: the help, the intro and the level lines say poolRev 8's rules, and poolRev 7's under the pin.
 */
import { readFileSync } from "node:fs";
import {
  poolBallRUnits, poolFoulPts, poolGameFor, poolLayout, poolNeedFor, poolNextPot, poolPreviewFor, poolSetFor, poolStdParts, poolStdSpecFor,
  POOL_AIM, POOL_BLACK, POOL_CUE, POOL_REV, POOL_ROLL, POOL_V8_TRIAL, POOL_V10_FOUL, type PoolBall, type PoolState,
} from "../src/lib/arcade/pool";
import { POOL_BANK_V8 } from "../src/lib/duel/poolBankV8.server";
import { POOL_BANK_V7 } from "../src/lib/duel/poolBankV7.server";
import { replayPoolRun } from "../src/lib/duel/pool";
import { setDealPin } from "../src/lib/duel/dealEra";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { INTRO_SCORE } from "../src/lib/duel/introScore";
import { gameLevelSettings } from "../src/lib/levels/gameLevels";
import { poolLevelLine } from "../src/puzzles/pool";
import { lvOf, playV8, POOL_V8_LEVELS, POOL_WITNESS_V8, type PoolLevelName } from "./pool-bank-v8";

setDealPin("poolPreCue", true);
let passes = 0;
let failures = 0;
const ok = (cond: boolean, label: string): void => {
  if (cond) passes++;
  else {
    failures++;
    console.log(`  FAIL: ${label}`);
  }
};
const fp = (v: number) => v * 256;
const witness = JSON.parse(readFileSync(POOL_WITNESS_V8, "utf8")) as Record<string, number[][]>;
const shotsOf = (level: PoolLevelName, seed: number) => (witness[`${level}:${seed}`] ?? []).map(([a, b, c, d]) => ({ a: a!, b: b!, c: c!, d: d! }));
const pts = (s: PoolState) => Object.fromEntries((poolStdParts(s) ?? []).map((p) => [p.key, p.points]));

/* 1. Every layout at 200; 4's cushion setups counted on the way. */
let cushionSetups = 0;
{
  let slow = 0;
  for (const level of POOL_V8_LEVELS) {
    let full = 0, total = 0;
    for (const seed of POOL_BANK_V8[level]) {
      for (const set of [0, 1]) {
        total++;
        const own = playV8(seed, shotsOf(level, seed), level, set);
        const dealt = poolSetFor(seed, 8) === set;
        const res = dealt ? replayPoolRun(seed, own.raw, 8, lvOf(level) ?? undefined) : { score: own.score, flagged: false, state: own.state };
        if (res.score === 200 && !res.flagged && res.state.fouls === 0 && res.state.scratches === 0 && (poolStdParts(res.state) ?? []).every((p) => p.points === p.max)) full++;
        else console.log(`    ${level} seed ${seed} set ${set}: ${res.score}`);
        slow = Math.max(slow, res.state.tick);
      }
    }
    ok(full === total && total >= 80, `${level}: every bank layout on both sets scores exactly 200 through the server replay (${full} of ${total})`);
  }
  ok(slow < 5400, `the slowest proof ends in ${(slow / 60).toFixed(1)} s of 90`);
  const puzzle = { ...(generatePuzzle("pool", {}) as unknown as Record<string, unknown>), seed: POOL_BANK_V8.normal[0]! } as unknown as Parameters<typeof gradeAnswer>[0];
  ok(gradeAnswer(puzzle, playV8(POOL_BANK_V8.normal[0]!, shotsOf("normal", POOL_BANK_V8.normal[0]!), "normal").raw, 0).score === 200, "the grader stores 200 for a witness");
}

/* 2. The deal. */
{
  for (const level of POOL_V8_LEVELS) {
    const bank = new Set(POOL_BANK_V8[level]);
    let good = 0;
    for (let i = 0; i < 40; i++) {
      const p = generatePuzzle("pool", level === "normal" ? {} : { level }) as { seed: number; poolRev?: number; level?: string };
      if (p.poolRev === 8 && bank.has(p.seed) && (p.level ?? "normal") === level) good++;
    }
    ok(good === 40, `${level}: rooms deal poolRev 8 from its bank (${good} of 40)`);
  }
  const was = setDealPin("poolPreAgreed", true);
  const p = generatePuzzle("pool", {}) as { seed: number; poolRev?: number };
  setDealPin("poolPreAgreed", was);
  ok(p.poolRev === 7 && POOL_BANK_V7.includes(p.seed) && POOL_REV === 10, "pinned, rooms deal poolRev 7 from its own bank");
  const spread = POOL_V8_LEVELS.map((level) => {
    let least = Infinity, low = 0;
    for (const seed of POOL_BANK_V8[level]) {
      const balls = poolLayout(seed, POOL_V8_TRIAL[level]).balls;
      for (const a of balls) {
        if (a.id !== POOL_CUE) low = Math.max(low, a.y);
        for (const b of balls) if (a !== b) least = Math.min(least, Math.hypot(a.x - b.x, a.y - b.y));
      }
    }
    return { least: least / 256, low: low / 256 };
  });
  ok(spread.every((s, i) => s.least >= POOL_V8_TRIAL[POOL_V8_LEVELS[i]!].gap - 0.01 && s.least > (2 * poolBallRUnits(8)) / 256), "every ball lies at least the level's gap from the next, never touching");
  ok(spread[0]!.least > spread[1]!.least && spread[1]!.least > spread[2]!.least && spread[2]!.least > spread[3]!.least && spread[1]!.low > spread[2]!.low && spread[2]!.low > spread[3]!.low, `the layouts tighten by level (gaps ${spread.map((s) => s.least.toFixed(1)).join(" / ")}, depth ${spread.map((s) => s.low.toFixed(0)).join(" / ")})`);
}

/* 3. The score and the levels. */
{
  const at = (level: PoolLevelName, over: Partial<PoolState>): PoolState => ({ ...poolGameFor(8, 0, lvOf(level)).init(POOL_BANK_V8[level][0]!), acted: 1, over: 1, ...over });
  ok(pts(at("easy", { spotsDown: 1 })).core === 28 && pts(at("easy", { spotsDown: 5 })).core === 140 && pts(at("normal", { spotsDown: 1 })).core === 20 && pts(at("expert", { spotsDown: 6 })).core === 120, "your balls: 28 each of five at Easy, 20 each of seven elsewhere");
  ok(pts(at("normal", { black: 1 })).black === 30 && pts(at("normal", { black: 2 })).black === 0, "the legal black pays 30, the black too soon nothing");
  ok([1, 4, 5, 7].map((n) => pts(at("normal", { positions: n })).position).join() === "6,24,30,30", "position: 6 a pot, up to 30");
  ok(POOL_V8_LEVELS.map((l) => poolFoulPts({ level: lvOf(l) ?? undefined, rev: 8 } as never)).join("/") === "5/10/10/15" && POOL_V8_LEVELS.map((l) => poolNeedFor(8, l)).join("/") === "5/7/7/7", "fouls 5 / 10 / 10 / 15; five needed at Easy, seven elsewhere");
  ok(POOL_V8_LEVELS.map((l) => poolPreviewFor(8, l)).join("/") === "long/normal/short/ghost", "the aim line shortens by level");
  ok((["easy", "hard", "expert"] as const).every((l) => { const g = gameLevelSettings<{ foul: number; preview: string }>("pool", l); return g?.foul === POOL_V10_FOUL[l] && g.preview === POOL_V8_TRIAL[l].preview; }), "gameLevels.ts mirrors the trial values");
  const g = poolGameFor(8, 0);
  ok(g.score(at("normal", { spotsDown: 3, streak: 3, streakBest: 3, follows: 2, finishAt: 100 })) === 60, "nothing for pots in a row or speed");
  ok(poolStdSpecFor(8).parts.reduce((a, p) => a + p.max, 0) === 200, "the parts sum to 200");
}

/* 4. Position. */
const ball = (id: number, x: number, y: number): PoolBall => ({ id, x: fp(x), y: fp(y), vx: 0, vy: 0, down: 0 });
{
  const cue = ball(POOL_CUE, 195, 400);
  const mine = ball(1, 110, 150);
  const R = poolBallRUnits(8);
  ok(poolNextPot([cue, mine], 7, R)?.ball === 1, "position: an open ball of yours is a next pot");
  ok(poolNextPot([cue, ball(9, 110, 150)], 7, R) === null, "position: the other set's ball is not");
  ok(poolNextPot([cue, mine, ball(POOL_BLACK, 280, 300)], 7, R) !== null && poolNextPot([cue, ball(POOL_BLACK, 110, 150), ...[1, 2, 3].map((i) => ball(i, 188 + i * 3, 380))], 7, R)?.ball !== POOL_BLACK, "position: the black is not while yours are needed");
  ok(poolNextPot([cue, ball(POOL_BLACK, 110, 150)], 7, R)?.ball === POOL_BLACK, "position: the black is once yours are down");
  // A wall of the other set between the cue ball and yours: no direct way, so a cushion would be needed.
  const wall = Array.from({ length: 20 }, (_, i) => ball(9, 40 + i * 17, 300));
  ok(poolNextPot([cue, mine, ...wall], 7, R) === null, "position: a ball reached only off a cushion is not");
  const ring = Array.from({ length: 12 }, (_, i) => ball(9, 110 + 19 * Math.cos((i / 12) * Math.PI * 2), 150 + 19 * Math.sin((i / 12) * Math.PI * 2)));
  ok(poolNextPot([cue, mine, ...ring], 7, R) === null, "position: a ball with no clear way to a pocket is not");

  // Deliberate cushion setups in real play: the witnesses' pots whose cue ball met a cushion after its ball and left a next pot.
  for (const level of POOL_V8_LEVELS) for (const seed of POOL_BANK_V8[level].slice(0, 20)) {
    const g = poolGameFor(8, undefined, lvOf(level));
    const shots = shotsOf(level, seed);
    let s = g.init(seed), next = 0, touched = false;
    while (!g.isOver(s)) {
      const shoot = s.phase === POOL_AIM && next < shots.length;
      const prev = s;
      s = g.step(s, shoot ? { t: s.tick + 1, k: 1, ...shots[next++]! } : null);
      if (shoot) touched = false;
      if (s.phase === POOL_ROLL && s.firstHit >= 0) {
        const c = s.balls.find((b) => b.id === POOL_CUE)!;
        const was = prev.balls.find((b) => b.id === POOL_CUE)!;
        const edge = c.x < fp(32) + R + fp(4) || c.x > fp(358) - R - fp(4) || c.y < fp(60) + R || c.y > fp(640);
        if (edge && ((was.vx > 0) !== (c.vx > 0) || (was.vy > 0) !== (c.vy > 0))) touched = true;
      }
      if ((s.positions ?? 0) > (prev.positions ?? 0) && touched) cushionSetups++;
    }
  }
  ok(cushionSetups >= 20, `position: a pot that comes off a cushion to a clear next pot counts (${cushionSetups} in 80 proofs)`);
}

/* 5. Scratch, the black too soon. 6. The buzzer. */
{
  const level: PoolLevelName = "normal";
  const g = poolGameFor(8, 0);
  const play = (balls: PoolBall[], shot: { a: number; b: number; c: number }, over: Partial<PoolState> = {}) => {
    let s: PoolState = { ...g.init(POOL_BANK_V8[level][0]!), balls, ...over };
    s = g.step(s, { t: s.tick + 1, k: 1, ...shot, d: 20100 });
    while (s.phase === POOL_ROLL) s = g.step(s, null);
    return s;
  };
  // The cue ball straight into the top-left pocket behind its ball's line: a scratch.
  const toward = (x: number, y: number, tx: number, ty: number, c: number) => {
    const l = Math.hypot(tx - x, ty - y);
    return { a: Math.round(((tx - x) / l) * 4096), b: Math.round(((ty - y) / l) * 4096), c };
  };
  const base = g.init(POOL_BANK_V8.normal[0]!);
  const scratch = play([ball(POOL_CUE, 100, 200), ball(1, 300, 500), ball(POOL_BLACK, 200, 560)], toward(100, 200, 34, 62, 500));
  ok(scratch.scratches === 1 && scratch.lost - base.lost === 300 && (scratch.positions ?? 0) === 0, `a scratch costs 5 s and earns no position (${scratch.scratches}, ${scratch.lost})`);
  const early = play([ball(POOL_CUE, 100, 200), ball(POOL_BLACK, 70, 137), ball(1, 300, 500)], toward(100, 200, 70, 137, 400));
  ok(early.black === 2 && early.over === 1 && pts(early).black === 0, "the black too soon ends the run with no black points");

  let counted = 0, tried = 0, late = 0;
  for (const seed of POOL_BANK_V8.normal.slice(0, 20)) {
    const shot = shotsOf("normal", seed)[0]!;
    const game = poolGameFor(8);
    let s = { ...game.init(seed), tick: 5390 };
    const plain = game.step({ ...s, tick: 100 }, { t: 101, k: 1, ...shot });
    let p = plain;
    while (p.phase === POOL_ROLL) p = game.step(p, null);
    s = game.step(s, { t: 5391, k: 1, ...shot });
    while (!s.over) s = game.step(s, null);
    tried++;
    if (s.spotsDown === p.spotsDown && s.spotsDown > 0 && (s.positions ?? 0) === (p.positions ?? 0) && s.tick === 5400) counted++;
    const after = game.step(s, { t: 5401, k: 1, ...shot });
    if (after.shots !== s.shots) late++;
  }
  ok(counted === tried, `the buzzer: a shot already played rolls out and counts exactly as it would have (${counted} of ${tried})`);
  ok(late === 0, "the buzzer: nothing new is played after it");
}

/* 7. The words. */
{
  const text = () => `${JSON.stringify(PUZZLE_INSTRUCTIONS.pool)} ${INTRO_SCORE.pool ?? ""}`;
  ok(/next pot/i.test(text()) && !/zone|ring on the cloth|in a row|speed/i.test(text()) && /still counts|counts\. Everything/i.test(text()), "the help and intro say poolRev 8's rules (no zones, runs or speed)");
  const was = setDealPin("poolPreAgreed", true);
  ok(/Position zones/.test(text()) && /in a row/i.test(text()), "pinned, the words are poolRev 7's");
  setDealPin("poolPreAgreed", was);
  ok(POOL_V8_LEVELS.every((l) => { const line = poolLevelLine(l, 8) ?? ""; return line.includes(String(POOL_V8_TRIAL[l].foul)) && line.length <= 90; }), "each level's intro line names its foul cost");
}

console.log(`pool-v8-check: ${passes} passed, ${failures} failed`);
if (failures) {
  console.log("FAIL");
  process.exit(1);
}
