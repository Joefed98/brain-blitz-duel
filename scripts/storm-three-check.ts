/**
 * storm-three-check: The Storm on stormRev 3 (26 Dec 2026; docs/arcade-standard/storm.md "stormRev 3"): three storms of 30 s,
 * each led by its own family of threats, a shared return with full hits at 0:30 and 1:00, and gold in the strikes' way.
 *
 *  1. The plan: three storms that never overlap, an empty arena at each return, a different lead each in every order, ten gold
 *     cells a storm of which eight lie where a strike is about to land; the same for every player.
 *  2. The rules: struck out a spark moves, lasts and collects nothing; everyone out comes back on the same tick, at the start
 *     place, with full hits and cover; survivors' hits fill too; out of the last storm the round is over.
 *  3. The scoring: 90 + 90 + 20; a player who only hides is held to about 110; a phone left alone scores 0.
 *  4. The deal: 120 seeds a level, a sample proved at exactly 200 through the server's grade (every seed with --full).
 *  5. The server: a run with a storm lost replays unflagged, and stores what the places and the reveal read.
 *  6. The places: the score, then the longer time survived, then a draw; older revisions as they were.
 *  7. The older revisions' storms and runs are what they were (a digest recorded before this revision).
 *
 *   bun scripts/storm-three-check.ts [--full]
 */
import { createHash } from "node:crypto";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  stormCellsDealt, stormChecksum, stormGameFor, stormHitsLeft, stormIsOut, stormPlan3, stormStep, stormStrikesAt, STORM_BOLT, STORM_CLOSE, STORM_CORE_MAX_V3, STORM_COVER_TICKS, STORM_GHOST_OUT, STORM_H, STORM_INPUT_TARGET,
  STORM_LANES, STORM_ORB, STORM_RING, STORM_RUN_TICKS, STORM_START_X, STORM_START_Y, STORM_SWEEP, STORM_THREE, STORM_THREE_CALM, STORM_THREE_CELLS_A_STORM, STORM_THREE_TICKS, STORM_TOP, STORM_W, STORM_WALL, type StormState,
} from "../src/lib/arcade/storm";
import { drawStorm } from "../src/lib/arcade/storm.renderer";
import { standardSpecParts } from "../src/lib/duel/arcadeBandStd";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { placeFactFor } from "../src/lib/duel/placeFact.server";
import { placeAhead } from "../src/lib/duel/placeRule";
import { stormTieAt, survivalRank } from "../src/lib/duel/roundRank";
import { replayStormRun, stormDealOf, stormRunSummary } from "../src/lib/duel/storm";
import { generateStorm } from "../src/lib/duel/storm.server";
import { STORM_THREE_DEALS } from "../src/lib/duel/stormThreeDeal.server";
import { setDealPin, withDealOptions } from "../src/lib/duel/dealEra";
import { COURSE_GHOSTS } from "../src/lib/live/courseGhosts";
import { stormBotEvents } from "./storm-bots";
import { stormEncodeAndReplay, stormThreeRun } from "./storm-oracle";
import { STORM_THREE_DEAL_SIZE, STORM_THREE_LEVELS } from "./storm-three-deal";

console.error = () => {};
console.warn = () => {};
const FULL = process.env["CHECKS_FULL"] === "1" || process.argv.includes("--full");
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}
const REV = 3;
// stormRev 3 as rooms dealt it until the difficulty pass (2 Jan 2027, stormRev 4).
setDealPin("arcadePreDifficulty", true);
const storms = [0, 1, 2] as const;

/* 1. The plan. */
{
  const orders = new Set<string>();
  const kinds = [[STORM_LANES, STORM_BOLT], [STORM_CLOSE, STORM_RING], [STORM_WALL, STORM_SWEEP]] as const;
  let strikes = 0;
  let dealt = 0;
  let led = 0;
  let of = 0;
  let forks = 0;
  for (const level of STORM_THREE_LEVELS) {
    for (let seed = 1; seed <= (FULL ? 60 : 15); seed++) {
      const plan = stormPlan3(seed * 7919, level);
      const t = `plan: ${level} ${seed}`;
      orders.add(plan.leads.join(""));
      ok(new Set(plan.leads).size === 3, `${t}: each storm has its own lead`);
      ok(plan.cells.length === stormCellsDealt(REV) && plan.cells.length < 31, `${t}: 30 gold cells`);
      for (const n of storms) {
        const from = n * STORM_THREE_TICKS;
        const over = from + STORM_THREE_TICKS - STORM_THREE_CALM;
        const mine = plan.threats.filter((th) => th.t0 > from && th.t0 <= from + STORM_THREE_TICKS);
        ok(mine.length >= 10 && mine.every((th) => th.end <= over), `${t}: storm ${n + 1}'s threats are over before the return`);
        const lead = kinds[plan.leads[n]!]!;
        const rest = mine.filter((th) => th.k !== STORM_ORB);
        led += rest.filter((th) => (lead as readonly number[]).includes(th.k)).length;
        of += rest.length;
        const cells = plan.cells.slice(n * STORM_THREE_CELLS_A_STORM, (n + 1) * STORM_THREE_CELLS_A_STORM);
        ok(cells.every((c) => c.t0 > from && c.end < from + STORM_THREE_TICKS && c.end - c.t0 >= STORM_THREE[level].goldLife - 1), `${t}: storm ${n + 1}'s gold comes and goes in it, each cell for long enough`);
        ok(cells.every((c) => c.x > 0 && c.x < STORM_W * 256 && c.y > STORM_TOP * 256 && c.y < STORM_H * 256), `${t}: storm ${n + 1}'s gold lies in the arena`);
        for (const c of cells.slice(2)) {
          dealt++;
          if (mine.some((th) => th.t0 === c.t0 && stormStrikesAt(th, c.x, c.y) === c.end + 1)) strikes++;
        }
        // Somewhere in the storm, gold in two places at one moment.
        if (cells.some((a) => cells.some((b) => a.t0 === b.t0 && Math.hypot(a.x - b.x, a.y - b.y) > 150 * 256))) forks++;
      }
    }
  }
  const total = STORM_THREE_LEVELS.length * (FULL ? 60 : 15) * 3;
  ok(orders.size === 6, `plan: all six orders of the three leads are dealt (${orders.size})`);
  ok(strikes / dealt > 0.85, `plan: the fierce gold lies where a strike lands next, and burns as it does (${strikes} of ${dealt})`);
  ok(led / of > 0.55, `plan: most of a storm's big threats are its lead's (${led} of ${of})`);
  ok(forks / total > 0.95, `plan: a storm has gold in two places at once (${forks} of ${total})`);
  ok(JSON.stringify(stormPlan3(4242, "hard")) === JSON.stringify(stormPlan3(4242, "hard")), "plan: the same seed is the same storm");
  const L = STORM_THREE_LEVELS.map((l) => STORM_THREE[l]);
  ok(L.every((l) => l.power.every(([a, b], i) => b > a && (i === 0 || (a > l.power[i - 1]![0] && b > l.power[i - 1]![1])))), "levels: each storm builds, and starts and ends fiercer than the one before");
  ok(L.map((l) => l.hits).join() === "3,2,2,1", "levels: 3, 2, 2 and 1 hits a storm");
  const how = JSON.stringify(PUZZLE_INSTRUCTIONS.storm);
  ok(how.includes("Two hits") && how.includes("three on Easy, one on Expert"), "levels: the help says the same hits");
}

/* 2. The rules. */
const game = stormGameFor("normal", REV);
const target = (t: number, a: number, b: number): ArcadeInputEvent => ({ t, k: STORM_INPUT_TARGET, a, b, c: 0, d: 0 });
{
  /** Normal's round with every threat gone but a bolt on the spark at each of these ticks. */
  const only = (ticks: readonly number[]): StormState => {
    const s = game.init(5);
    const threats = ticks.map((go) => ({ k: STORM_BOLT as typeof STORM_BOLT, t0: go - 40, go, end: go + 6, x: STORM_START_X * 256, y: 0, w: 80, vx: 0, vy: 0 }));
    return { ...s, plan: { ...s.plan, threats, span: 60 }, tf: threats.map(() => 0), acted: 1 };
  };
  const run = (s: StormState, to: number, input?: (t: number) => ArcadeInputEvent | null): StormState => {
    let n = s;
    while (!n.ended && n.tick < to) n = stormStep(n, input?.(n.tick + 1) ?? null);
    return n;
  };
  const a = run(only([300, 500]), 501);
  ok(a.hits === 2 && stormIsOut(a) && a.ended === 0 && stormHitsLeft(a) === 0, "rules: the second hit in a storm puts Normal's spark out of it, and the round goes on");
  const moved = run(a, 700, (t) => target(t, 40, 200));
  ok(moved.px === a.px && moved.py === a.py && moved.cells === a.cells && moved.lived![0] === a.lived![0], "rules: out, it moves, collects and lasts nothing");
  const b = run(only([900, 1200]), 1201);
  ok(stormIsOut(b), "rules: another is struck out later");
  for (const [who, s] of [["the first", moved], ["the second", b]] as const) {
    const before = run(s, STORM_THREE_TICKS - 1);
    const back = run(before, STORM_THREE_TICKS);
    ok(stormIsOut(before) && !stormIsOut(back), `rules: ${who} comes back on the storm's last tick exactly`);
    ok(back.px === STORM_START_X * 256 && back.py === STORM_START_Y * 256 && back.cover === STORM_COVER_TICKS && stormHitsLeft(back) === STORM_THREE.normal.hits, `rules: ${who} stands at the start place, covered, with full hits`);
    ok(back.hits === 2, `rules: ${who}'s hits still count against the untouched points`);
    ok(run(back, STORM_THREE_TICKS + 60, (t) => target(t, 100, 300)).px !== back.px, `rules: ${who} moves again`);
  }
  const hurt = run(only([300]), STORM_THREE_TICKS);
  ok(hurt.hits === 1 && stormHitsLeft(hurt) === STORM_THREE.normal.hits, "rules: a survivor's hits are full again at the return");
  const last = run(only([3 * STORM_THREE_TICKS - 900, 3 * STORM_THREE_TICKS - 700]), STORM_RUN_TICKS);
  ok(last.ended === 2 && last.tick === 3 * STORM_THREE_TICKS - 700, "rules: out of the third storm the round is over");
  const whole = run(only([]), STORM_RUN_TICKS);
  ok(whole.ended === 1 && whole.tick === STORM_RUN_TICKS && whole.lived!.join() === "1800,1800,1800", "rules: lasting all three ends it at 90 s");
  ok(whole.lived!.reduce((x, y) => x + y, 0) === STORM_RUN_TICKS && moved.lived!.join() === "500,0,0", "rules: each storm keeps its own time lasted");
  // The others' phones: out while it is out, back with its place.
  const read = COURSE_GHOSTS["storm"]!.read;
  ok(read(moved, {} as never)!.gx === STORM_GHOST_OUT && read(run(b, STORM_THREE_TICKS), {} as never)!.gx === STORM_START_X * 256, "rivals: a spark out of a storm bursts on the others' screens, and comes back on them at the return");
  // The stage draws every moment of it.
  const grad = { addColorStop: () => {} };
  const texts: string[] = [];
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (t, k) => (k in t ? t[k as string] : k === "fillText" ? (text: string) => void texts.push(text) : k === "getTransform" ? () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) : k === "measureText" ? () => ({ width: 10 }) : () => grad),
    set: (t, k, v) => ((t[k as string] = v), true),
  }) as unknown as CanvasRenderingContext2D;
  let drawn = "";
  try {
    for (const s of [moved, run(moved, STORM_THREE_TICKS), run(moved, STORM_THREE_TICKS + 20)]) {
      texts.length = 0;
      drawStorm(ctx, s, { width: 390, height: 780 });
      drawn += `[${texts.join("|")}]`;
    }
  } catch (e) {
    drawn = String(e);
  }
  ok(drawn === "[19][Storm 2 of 3][Storm 2 of 3]", `look: the wait counts down at the start place, and the return names the new storm (${drawn})`);
}

/* 3. The scoring. */
{
  const s = { ...game.init(5), acted: 1, tick: STORM_RUN_TICKS, ended: 1, endTick: STORM_RUN_TICKS, lived: [1800, 1800, 1800] };
  ok(game.score({ ...s, cells: 30 }) === 200, "score: three storms lasted untouched with every gold cell is 200");
  ok(game.score(s) === STORM_CORE_MAX_V3 + 20 && game.score({ ...s, hits: 3 }) === 90, "score: lasting all three is 90, and 20 more untouched");
  ok(game.score({ ...s, hits: 2, lived: [900, 1800, 1800] }) === 75 && game.score({ ...s, hits: 2, lived: [900, 1800, 1800], cells: 10 }) === 105, "score: half a storm lost costs 15, and a gold cell is 3");
  ok(game.score({ ...s, closes: 40 }) === game.score(s), "score: a dodge earns nothing");
  ok(replayStormRun(5, "", "normal", undefined, REV).score === 0, "score: an empty answer scores 0");
  const hide: number[] = [];
  const play: number[] = [];
  for (const seed of FULL ? [1, 2, 3, 4, 5, 6, 7, 8] : [1, 2, 3]) {
    const deal = STORM_THREE_DEALS.easy[seed]!;
    hide.push(game.score(stormBotEvents(deal, "easy", "great", undefined, { cells: false }, REV).state));
    play.push(game.score(stormBotEvents(deal, "easy", "great", undefined, {}, REV).state));
  }
  const mid = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1]!;
  ok(Math.max(...hide) <= 130 && mid(hide) <= 116, `score: a great player who only hides stays about 110 on Easy (${hide.join()})`);
  ok(mid(play) >= mid(hide) + 30, `score: the same player going for the gold is well above it (${play.join()})`);
}

/* 4. The deal. */
{
  const all = new Set<number>();
  for (const level of STORM_THREE_LEVELS) {
    const list = STORM_THREE_DEALS[level];
    ok(list.length === STORM_THREE_DEAL_SIZE && new Set(list).size === list.length, `deal: ${level} holds ${STORM_THREE_DEAL_SIZE} distinct seeds`);
    for (const seed of list) all.add(seed);
    const sample = FULL ? [...list] : level === "normal" || level === "expert" ? [list[Math.floor(list.length / 2)]!] : [];
    for (const seed of sample) {
      const { raw, result } = stormThreeRun(seed, level);
      const puzzle = { type: "storm", seed, stormRev: REV, ...(level === "normal" ? {} : { level }) } as unknown as Parameters<typeof gradeAnswer>[0];
      const g = gradeAnswer(puzzle, raw, 0);
      ok(!result.flagged && g.score === 200 && g.isCorrect === true, `deal: ${level} seed ${seed} is 200 through the server's grade (got ${g.score})`);
    }
  }
  ok(all.size === STORM_THREE_LEVELS.length * STORM_THREE_DEAL_SIZE, "deal: no seed in two levels' lists");
  const n = generateStorm(12345);
  const h = generateStorm(12345, "hard");
  ok(n.stormRev === REV && !("level" in n) && STORM_THREE_DEALS.normal.includes(n.seed), "deal: Normal stores no level and a seed from its list");
  ok(h.stormRev === REV && h.level === "hard" && STORM_THREE_DEALS.hard.includes(h.seed), "deal: Hard stores its level and a seed from its list");
  ok(stormDealOf(n) === n && stormDealOf(h) === h && stormDealOf({ ...n, stormRev: 5 } as never) === null, "deal: a stormRev 3 round reads as The Storm's, an unknown one does not");
  const two = withDealOptions({ pins: ["stormPreThree"] }, () => generateStorm(12345));
  const one = withDealOptions({ pins: ["joulzPreDec22"] }, () => generateStorm(12345));
  ok(two.stormRev === 2 && one.stormRev === 1 && one.seed === two.seed, "deal: the pins deal stormRev 2 and 1 as before");
}

/* 5. The server. */
let lost: ReturnType<typeof gradeAnswer> | null = null;
{
  for (const [level, skill] of [["normal", "average"], ["expert", "good"], ["easy", "great"]] as const) {
    const seed = STORM_THREE_DEALS[level][3]!;
    const bot = stormBotEvents(seed, level, skill, undefined, {}, REV);
    const { raw, result } = stormEncodeAndReplay(seed, bot.events, level, REV);
    ok(!result.flagged && result.score === stormGameFor(level, REV).score(bot.state) && stormChecksum(result.state) === stormChecksum(bot.state), `replay: ${level}'s ${skill} run replays to its own state and score (${result.score})`);
    ok(replayStormRun(seed, raw, level, undefined, 2).flagged, `replay: ${level}'s run read on stormRev 2 is flagged`);
    const sum = stormRunSummary(seed, raw, level, REV);
    ok(sum.score === result.score && sum.hitMarks.length === result.hits && sum.cellsDealt === 30 && sum.storms === bot.state.lived!.filter((x) => x >= STORM_THREE_TICKS).length, `reveal: ${level}'s run picture marks the run's own hits, gold and storms`);
    const g = gradeAnswer({ type: "storm", seed, stormRev: REV, ...(level === "normal" ? {} : { level }) } as never, raw, 0);
    const x = g.extra as Record<string, unknown>;
    ok(g.score === result.score && x["stormRev"] === REV && x["survived"] === result.survived && x["storms"] === result.storms, `grade: ${level}'s run stores its score, its time and its storms lasted`);
    if (level === "normal") lost = g;
  }
}

/* 6. The places. */
{
  const row = (score: number, survived: number, stormRev = REV) => ({ score, extra: { stormRev, survived } });
  ok(survivalRank(row(100, 5400) as never) === undefined && survivalRank(row(100, 5400, 2) as never) !== undefined, "places: survival no longer comes first from stormRev 3; it still does on stormRev 2");
  ok(stormTieAt(row(100, 5400) as never) === 0 && stormTieAt(row(100, 5000) as never) === 400 && stormTieAt(row(100, 5000, 2) as never) === undefined, "places: what splits level scores is the time not survived");
  const fact = (score: number, survived: number) => ({ score, place: placeFactFor({ type: "storm", seed: 1, stormRev: REV } as never, "", { ...lost!, score, extra: { ...lost!.extra, stormRev: REV, survived } } as never) });
  ok(placeAhead(fact(150, 3000), fact(140, 5400)) > 0, "places: 150 with 50 s beats 140 with 90 s");
  ok(placeAhead(fact(140, 5400), fact(140, 3000)) > 0, "places: on the same score the longer survival is ahead");
  ok(placeAhead(fact(140, 5000), fact(140, 5000)) === 0, "places: level on both is a draw");
}

/* 7. The older revisions. */
{
  const parts = (stormRev: number) => standardSpecParts({ type: "storm", stormRev }).map((p) => `${p.label} ${p.max}`).join();
  ok(parts(2) === "Survived 140,Gold cells 40,Untouched 20" && parts(3) === "Survived 90,Gold cells 90,Untouched 20" && parts(1) === "", "older: a stored stormRev 2 round's box keeps its own parts");
  const h = createHash("sha256");
  for (const level of ["easy", "normal", "hard", "expert"] as const)
    for (const rev of [1, 2] as const)
      for (const seed of [11, 77, 90210]) {
        const g = stormGameFor(level, rev);
        let s = g.init(seed);
        h.update(JSON.stringify(s.plan));
        while (!g.isOver(s)) {
          const t = s.tick + 1;
          s = g.step(s, t % 23 === 1 ? target(t, 40 + ((t * 37 + seed) % 310), 120 + ((t * 53 + seed) % 600)) : null);
          if (t % 60 === 0) h.update(String(stormChecksum(s)));
        }
        h.update(`${level} ${rev} ${seed} ${s.tick} ${s.hits} ${s.cells} ${g.score(s)}`);
      }
  const got = h.digest("hex").slice(0, 16);
  ok(got === "0c0be524e50c8a3d", `older: stormRev 1 and 2 deal, step and score as they did before stormRev 3 (${got})`);
}

console.log(failures.length ? `FAIL storm-three: ${failures.length} of ${checks} checks failed\n  ${failures.join("\n  ")}` : `PASS storm-three: ${checks} checks`);
process.exit(failures.length ? 1 : 0);
