/**
 * Tenfall's agreed gameplay changes (22 Dec 2026, tenRev 9; docs/gameplay/games/tendrop.md).
 *
 *  1. tenRev 8 (the era pinned) deals and grades exactly as main did (fixtures/tendrop-rev8-legacy.json).
 *  2. Every level's deal is 200 through gradeAnswer, played by the route a person can see (the board and the next three
 *     tiles, 1.5 s to read a target, 0.6 s between taps), 5 s inside the full-speed time.
 *  3. One schedule: tiles arrive on the same tick, lane and value, and fall alike, whatever the player does.
 *  4. Points: speed to 0 at the buzzer, efficiency from the par to twice it; overshoots and clears count, refused tiles
 *     and empty taps are free; no gold, no carry, no reset cost; unfinished is 130 by the share of targets.
 *  5. The preview is what falls; a new target starts from 0 and hit ones stay hit.
 *  6. The levels, the help and the results text.
 *
 *   bun scripts/tendrop-agreed-check.ts
 */
import { createHash } from "node:crypto";
import legacy from "./fixtures/tendrop-rev8-legacy.json";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { pinSpeedPreAgreed } from "../src/lib/duel/speedGameplay";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { encodeTenDropRun, tenStagesOf } from "../src/lib/duel/tenDrop";
import { proveTenfall, TENFALL_PACE_PROVED_SEED, tenfallAgreedStages } from "../src/lib/duel/tenDropDeal.server";
import { tdRoute, TD_ROUTE } from "../src/lib/duel/tenDropRoute";
import { TENFALL_PACE_FULL_BY_S, TENFALL_ROUTE_SPARE_S } from "../src/lib/levels/speedLevels";
import {
  tdApply, tdIncoming, tdKind, tdStreamScore, tenDropCheckpoint, tenDropGame, tenDropInit,
  TD_CHECKPOINT_INTERVAL, TD_DIV2, TD_DIV3, TD_INPUT_CLEAR, TD_INPUT_TAP_TILE, TD_MUL2, TD_RUN_TICKS, TD_TILE_ID_MAX, type TenDropState,
} from "../src/lib/arcade/tenDrop";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import type { TenDropPuzzleData } from "../src/lib/duel/types";
import { tdLanding } from "../src/puzzles/tenDrop";

type Lv = "easy" | "normal" | "hard" | "expert";
let passed = 0;
let failed = 0;
const ok = (cond: boolean, label: string) => {
  if (cond) passed++;
  else if (++failed <= 30) console.log(`  FAIL ${label}`);
};
const digest = (v: unknown) => createHash("sha256").update(JSON.stringify(v, (k, x) => (k === "replayMs" ? undefined : x))).digest("hex").slice(0, 16);
const deal = (seed: number, level: Lv) => withSeededRandom(seed, () => generatePuzzle("tendrop", { bankSeed: seed, ...(level === "normal" ? {} : { level }) } as never)) as unknown as TenDropPuzzleData;
type Act = { tile: number } | { clear: true } | { empty: true };
type Pick = (s: TenDropState) => Act | null;

/** Plays a deal: `pick` sees the state before each tick, as the phone does. */
function play(p: TenDropPuzzleData, pick: Pick, each?: (s: TenDropState) => void) {
  let s = tenDropInit(p.seed, p.tenRev, tenStagesOf(p) as never);
  const events: ArcadeInputEvent[] = [];
  const checkpoints: ReturnType<typeof tenDropCheckpoint>[] = [];
  while (!tenDropGame.isOver(s)) {
    const act = pick(s);
    let input: ArcadeInputEvent | null = null;
    if (act) {
      const tile = "tile" in act ? s.tiles.find((t) => t.id === act.tile) : undefined;
      input = "clear" in act
        ? { t: s.tick + 1, k: TD_INPUT_CLEAR, a: 0, b: 0, c: 0, d: 0 }
        : { t: s.tick + 1, k: TD_INPUT_TAP_TILE, a: tile?.col ?? 0, b: tile?.id ?? TD_TILE_ID_MAX, c: 0, d: 0 };
      events.push(input);
    }
    s = tenDropGame.step(s, input);
    each?.(s);
    if (s.tick % TD_CHECKPOINT_INTERVAL === 0) checkpoints.push(tenDropCheckpoint(s));
  }
  const answer = encodeTenDropRun({ seed: p.seed, claimedScore: tenDropGame.score(s), events, endTick: s.tick, checkpoints });
  return { s, events, g: gradeAnswer(p as never, answer, 0, undefined, 0) };
}
/** The route's taps, `late` ticks after its own, with extra acts at their ticks. */
function follow(p: TenDropPuzzleData, late = 0, extra: Map<number, Act> = new Map()): Pick {
  const s0 = tenDropInit(p.seed, p.tenRev, tenStagesOf(p) as never);
  const at = new Map(tdRoute(s0.plan, tenStagesOf(p) as never)!.taps.flat().map((t) => [t.tick + late, t.tile]));
  return (s) => {
    const t = s.tick + 1;
    return at.has(t) ? { tile: at.get(t)! } : (extra.get(t) ?? null);
  };
}

/* 1. The older stamp, on the recorder's own bot (scripts/fixtures note). */
pinSpeedPreAgreed(true);
for (const [level, seed, dealt, graded] of legacy.rows as [Lv, number, string, string][]) {
  const p = deal(seed, level);
  ok(digest(p) === dealt, `${level} ${seed}: tenRev 8 deals as before`);
  const runs = Array.from({ length: 6 }, (_, run) => play(p, (s) => {
    if ((s.tick + 1) % (24 + run * 9)) return null;
    const target = s.plan.targets[s.stage]!;
    const good = s.tiles.filter((x) => { const r = tdApply(x.tile, s.total); return run === 5 || (r !== null && r <= target && r > s.total); });
    const tile = good.sort((a, b) => (tdApply(b.tile, s.total) ?? 0) - (tdApply(a.tile, s.total) ?? 0))[0];
    return tile ? { tile: tile.id } : null;
  }).g);
  ok(digest(runs) === graded, `${level} ${seed}: tenRev 8 grades as before`);
}
pinSpeedPreAgreed(false);

const TARGETS: Record<Lv, number> = { easy: 8, normal: 10, hard: 10, expert: 8 };
const RANGE: Record<Lv, [number, number]> = { easy: [1, 80], normal: [19, 140], hard: [28, 145], expert: [40, 222] };
const SEEDS = process.env["CHECKS_FULL"] === "1" ? 200 : 30;
for (const level of ["easy", "normal", "hard", "expert"] as Lv[]) {
  const fullBy = TENFALL_PACE_FULL_BY_S[level] * 60;
  let full = 0;
  const ends: number[] = [];
  const pars: number[] = [];
  for (let i = 0; i < SEEDS; i++) {
    const seed = 63_000 + i * 7919;
    const p = deal(seed, level);
    const name = `${level} ${seed}`;
    const stages = tenStagesOf(p)!;
    const start = tenDropInit(p.seed, p.tenRev, stages as never);
    const targets = start.plan.targets;
    ok(p.tenRev === 9 && targets.length === TARGETS[level] && targets.every((t) => t >= RANGE[level][0] && t <= RANGE[level][1]), `${name}: tenRev 9, ${TARGETS[level]} targets in range (${targets.join()})`);
    const kinds = new Set(start.plan.stream!.map(tdKind));
    ok(level === "easy" ? !kinds.has(TD_MUL2) && !kinds.has(TD_DIV2) && !kinds.has(TD_DIV3) : kinds.has(TD_MUL2) && kinds.has(TD_DIV2) && kinds.has(TD_DIV3) === (level === "expert"), `${name}: the level's operators`);

    // The route: what it uses was on show, at a person's pace, with time in hand.
    const route = tdRoute(start.plan, stages as never)!;
    const flat = route.taps.flat();
    ok(route.taps.every((t, k) => t.length === stages[k]!.parTiles), `${name}: the stored par is the route's`);
    ok(flat.every((t, k) => k === 0 || t.tick - flat[k - 1]!.tick >= TD_ROUTE.gap) && route.taps.every((t, k) => t[0]!.tick - (k ? route.taps[k - 1]!.at(-1)!.tick : 0) >= TD_ROUTE.think), `${name}: the route leaves a person's gaps`);
    ok(route.endTick <= fullBy - TENFALL_ROUTE_SPARE_S * 60 && route.longestWait <= TD_ROUTE.maxWait + 60, `${name}: the route ends in time without a long wait`);
    ends.push(route.endTick / 60);
    pars.push(flat.length);

    const base: string[] = [];
    const idle = play(p, () => null, (s) => base.push(s.tiles.map((t) => `${t.id}:${t.col}:${t.y}:${t.tile}`).join()));
    ok(idle.g.score === 0 && idle.s.tick === TD_RUN_TICKS, `${name}: an untouched run is 0`);
    let same = true;
    let previewed = true;
    let coming: number[] = tdIncoming(start);
    let banked = 0;
    const best = play(p, follow(p), (s) => {
      if (base[s.tick - 1]) {
        const all = new Set(base[s.tick - 1]!.split(","));
        if (!s.tiles.every((t) => all.has(`${t.id}:${t.col}:${t.y}:${t.tile}`))) same = false;
      }
      const now = tdIncoming(s);
      if (now.join() !== coming.join() && now.slice(0, 2).join() !== coming.slice(1).join()) previewed = false;
      const newest = s.tiles.at(-1);
      if (s.queueIndex > 0 && newest && newest.id === s.queueIndex - 1 && newest.tile !== s.plan.stream![s.queueIndex - 1]) previewed = false;
      coming = now;
      if (s.cleared > banked) {
        banked = s.cleared;
        if (s.cleared < targets.length && s.total !== 0) same = false;
      }
    });
    ok(same, `${name}: the same tiles fall for a player who is hitting targets as for one who isn't, and each target starts from 0`);
    ok(previewed, `${name}: the next three shown are the next three to fall`);
    if (best.g.score === 200 && best.g.isCorrect) full++;
    else ok(false, `${name}: the route scores ${best.g.score}`);
    ok(best.s.tick === best.s.clearTick + 30, `${name}: the run ends once the last target is hit`);
    ok((best.g.extra as { flagged: boolean }).flagged === false, `${name}: the server replay agrees with the phone`);

    // Free: refused tiles and empty taps. Counted: a clear (and what it threw away).
    const par = flat.length;
    const last = flat.at(-1)!.tick;
    const points = (actions: number, clearTick = last) => tdStreamScore({ cleared: targets.length, clearTick, actions, lv: stages as never });
    ok(points(par).score === 200 && points(par - 3).score === 200 && points(par + 1).score < 200 && points(2 * par).efficiency === 0 && points(3 * par).score === 180, `${name}: efficiency runs from par to twice par`);
    ok(points(par, fullBy).score === 200 && points(par, fullBy + 1).score < 200 && points(par, TD_RUN_TICKS).speed === 0 && points(par, Math.round((fullBy + TD_RUN_TICKS) / 2)).speed === 15, `${name}: speed is full to ${fullBy / 60} s, then falls evenly`);
    const quiet = [...Array(20).keys()].map((k) => k + 3).filter((t) => t < flat[0]!.tick);
    const empties = play(p, follow(p, 0, new Map(quiet.map((t) => [t, { empty: true } as Act]))));
    ok(empties.g.score === 200, `${name}: empty taps are free`);
    const second = route.taps[0]![0]!;
    if (route.taps[0]!.length > 1) {
      const cleared = play(p, (s) => (s.tick + 1 === second.tick ? { tile: second.tile } : s.tick + 1 === second.tick + 5 || s.tick + 1 === second.tick + 9 ? { clear: true } : null));
      ok(cleared.s.total === 0 && cleared.s.actions === 2 && cleared.s.clears === 1 && cleared.g.score === 0, `${name}: Clear empties the total once and counts once; the running total is worth nothing`);
    }
    // Unfinished: the share of the targets, early or late, whatever the total.
    const some = Math.floor(targets.length / 2);
    const stop = route.taps[some]![0]!.tick;
    const f = follow(p);
    const part = play(p, (s) => (s.tick + 1 <= stop ? f(s) : null));
    ok(part.g.score === Math.floor((130 * some) / targets.length) && !part.g.isCorrect, `${name}: ${some} targets are ${part.g.score}`);
    // Mashing: any tile that shows, as fast as a finger goes.
    const mash = play(p, (s) => (s.tick % 9 === 0 && s.tiles.length ? { tile: s.tiles.at(-1)!.id } : null));
    ok(mash.g.score < 130 && (mash.s.resets > 5 || level === "expert"), `${name}: mashing scores ${mash.g.score}`);
    // Overshoot and refusal, as the rules say, on the first tick each can happen.
    let checked = false;
    play(p, (s) => {
      const target = s.plan.targets[s.stage]!;
      const over = s.tiles.find((t) => (tdApply(t.tile, s.total) ?? 0) > target);
      if (over && !checked) {
        checked = true;
        const next = tenDropGame.step(s, { t: s.tick + 1, k: TD_INPUT_TAP_TILE, a: over.col, b: over.id, c: 0, d: 0 });
        ok(next.total === 0 && next.actions === s.actions! + 1 && next.cleared === s.cleared && /over, back to 0$/.test(tdLanding(over.tile, s.total, target)), `${name}: an overshoot is one action, back to 0, hit targets safe`);
      }
      const no = s.tiles.find((t) => t.y < 500 * 256 && tdApply(t.tile, s.total) === null);
      if (no) {
        const next = tenDropGame.step(s, { t: s.tick + 1, k: TD_INPUT_TAP_TILE, a: no.col, b: no.id, c: 0, d: 0 });
        if (next.total !== s.total || next.actions !== s.actions || !next.tiles.some((t) => t.id === no.id) || !/won’t go$/.test(tdLanding(no.tile, s.total, target))) ok(false, `${name}: a tile that won't go is spent`);
      }
      const add = s.tiles.find((t) => { const r = tdApply(t.tile, s.total); return r !== null && r <= target && r !== s.total && s.tick % 40 === 0; });
      return add ? { tile: add.id } : null;
    });
  }
  ok(full === SEEDS, `${level}: every deal reaches 200`);
  ok(proveTenfall(TENFALL_PACE_PROVED_SEED[level], tenfallAgreedStages(level)) !== null, `${level}: the last-resort seed is proved`);
  const mid = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1]!;
  console.log(`  ${level}: ${full} of ${SEEDS} deals reach 200 (route ${mid(ends).toFixed(0)} s in the middle, ${Math.max(...ends).toFixed(0)} s at the longest, full speed by ${fullBy / 60} s; par ${mid(pars)} tiles)`);
}

ok(tdLanding((TD_MUL2 << 4) | 0, 25, 50) === "25 × 2 = 50: target" && tdLanding(3, 24, 50) === "24 + 3 = 27", "the landing preview reads as the page's example");
const help = JSON.stringify(PUZZLE_INSTRUCTIONS.tendrop);
ok(!/gold/i.test(help) && !/reset/i.test(help) && /Clear/.test(help) && /next three tiles/.test(help), "the help drops gold tiles and names the preview and Clear");
console.log(`${failed ? "FAIL" : "PASS"}: tendrop-agreed-check ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
