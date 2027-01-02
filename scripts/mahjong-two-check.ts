/**
 * Mahjong Solitaire mahjongRev 7, 24 pairs round two bridges in 75 s (26 Dec 2026, docs/arcade-standard/mahjong.md).
 *
 *  1. Every dealt deal (200 a level) reaches exactly 200: its clearing order at a tap every 0.9 s through the server's
 *     gradeSubmission, unflagged, inside the level's full-Speed time; its faces, stack and bridges as the level says.
 *  2. The choice: both bridges start down, each lifts with its own keystone pair alone, and either can go first. Lifting
 *     either first can clear the board inside the clock, one is clearly quicker, and the quicker one shows on the board.
 *     The levels are a ladder: less forgiving, deeper keystones, from Easy to Expert.
 *  3. Undo and Reset: free, unlimited, the clock running; a pair undone and taken again counts once.
 *  4. No Shuffle, no Overcharge, no keystone points; hints on Easy alone; the score is pairs 144 and speed 56.
 *  5. The table: tiles as big as mahjongRev 6's Normal at least, inside it and clear of the buttons at 375 × 667 and
 *     390 × 844; a tap under a bridge shows its keystones and what is on them.
 *  6. The deal, the help, the summary and the challenges.
 *
 *   bun scripts/mahjong-two-check.ts [--full]   (2 reads the lines of every deal with --full, else of 25 a level)
 */
import { stdSpecMax } from "../src/lib/arcade/arcadeStandard";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  MAHJONG_BRIDGE_RULES, mahjongBridgeBuild, mahjongBridgeDown, mahjongBridgeGame, mahjongBridgeSpec, MAHJONG_BUTTON_HINT, MAHJONG_BUTTON_RESET, MAHJONG_BUTTON_SHUFFLE, MAHJONG_BUTTON_UNDO, mahjongCheckpoint,
  MAHJONG_CHECKPOINT_INTERVAL, mahjongFree, mahjongHintPair, MAHJONG_INPUT_BUTTON, MAHJONG_INPUT_TAP, mahjongLayoutFor, mahjongParts, MAHJONG_REV_BRIDGES, MAHJONG_REV_TWO, mahjongStdParts, mahjongTwoBuild, mahjongTwoDig, MAHJONG_TWO_RULES, MAHJONG_TWO_STACKS,
  type MahjongBridgeLevel,
} from "../src/lib/arcade/mahjong";
import { mahjongPath } from "../src/lib/arcade/mahjong.renderer";
import { signedView, SIGNED_W } from "../src/lib/arcade/cards/signedDeck.renderer";
import { mahjongSignedButtons, mahjongSignedRect, mahjongSignedTable } from "../src/lib/arcade/cards/mahjongSigned.renderer";
import { setDealPin, withDealOptions } from "../src/lib/duel/dealEra";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeSubmission } from "../src/lib/duel/grade";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { encodeMahjongRun } from "../src/lib/duel/mahjong";
import { MAHJONG_TWO_DEALS } from "../src/lib/duel/mahjongTwoDeals.server";
import { challengesFor, evaluateChallenge, goalMet } from "../src/lib/duel/practiceChallenges";
import type { PuzzleData } from "../src/lib/duel/types";
import { MAHJONG_TWO_GAP } from "./arcade-b/mahjong";
import { mahjongTwoRead } from "./cards/mahjongTwoLines";
import { MOST_A_STACK, TWO_AIM } from "./mahjong-two-deals";

const FULL = process.argv.includes("--full") || process.env["CHECKS_FULL"] === "1";
const LEVELS: MahjongBridgeLevel[] = ["easy", "normal", "hard", "expert"];
let failed = 0;
let assertions = 0;
const ok = (cond: boolean, label: string) => {
  assertions++;
  if (cond) return;
  failed++;
  console.log(`FAIL ${label}`);
};
type Act = readonly [kind: number, a: number];
const pairOf = ([a, b]: readonly [number, number]): Act[] => [[MAHJONG_INPUT_TAP, a], [MAHJONG_INPUT_TAP, b]];
const button = (a: number): Act => [MAHJONG_INPUT_BUTTON, a];
// mahjongRev 8 (2 Jan 2027) deals these stacks on a clock for each level; this check is mahjongRev 7's.
setDealPin("arcadePreDifficulty", true);
const puzzleOf = (level: MahjongBridgeLevel, seed: number) => ({ type: "mahjong", seed, mahjongRev: MAHJONG_REV_TWO, timeLimitMs: 78_000, ...(level === "normal" ? {} : { level }) }) as unknown as PuzzleData;

/** The acts played `gap` ticks apart from the first second on, to the end of the run. */
function play(level: MahjongBridgeLevel, seed: number, acts: readonly Act[], gap: number) {
  const game = mahjongBridgeGame(level, MAHJONG_REV_TWO);
  let state = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  const checkpoints: ReturnType<typeof mahjongCheckpoint>[] = [];
  let k = 0;
  while (!game.isOver(state)) {
    const t = state.tick + 1;
    let e: ArcadeInputEvent | null = null;
    if (k < acts.length && t >= 60 && (t - 60) % gap === 0) {
      e = { t, k: acts[k]![0], a: acts[k]![1], b: 0, c: 0, d: 0 };
      events.push(e);
      k++;
    }
    state = game.step(state, e);
    if (state.tick % MAHJONG_CHECKPOINT_INTERVAL === 0) checkpoints.push(mahjongCheckpoint(state));
  }
  return { state, raw: encodeMahjongRun({ seed, claimedScore: game.score(state), events, endTick: state.tick, checkpoints }) };
}

/* 1. */
const seeds = new Set<number>();
let proved = 0;
let slowest = 0;
for (const level of LEVELS) {
  const rules = MAHJONG_TWO_RULES[level];
  const bank = MAHJONG_TWO_DEALS[level];
  const stacks = [0, 0, 0];
  ok(bank.length === 200 && stdSpecMax(mahjongBridgeSpec(level, MAHJONG_REV_TWO)) === 200, `${level}: 200 deals, parts of exactly 200`);
  for (const seed of bank) {
    seeds.add(seed);
    const deal = mahjongTwoBuild(seed, level);
    const lay = mahjongLayoutFor({ rev: MAHJONG_REV_TWO, ...deal });
    const dig = mahjongTwoDig(MAHJONG_TWO_STACKS[deal.stack!]!);
    stacks[deal.stack!]!++;
    const count = new Map<number, number>();
    for (const f of deal.face) count.set(f, (count.get(f) ?? 0) + 1);
    const quads = [...count.values()].filter((n) => n === 4).length;
    ok(deal.face.length === 48 && quads === rules.quads && [...count.values()].every((n) => n === 2 || n === 4), `${level} ${seed}: 48 tiles, ${rules.quads} faces four times, the rest twice`);
    ok(deal.keys.length === 2 && deal.keys.every((k) => deal.face[k[0]] === deal.face[k[1]] && count.get(deal.face[k[0]]!) === 2), `${level} ${seed}: a keystone matches only its partner`);
    ok(deal.keys.every((k) => k.map((s) => dig[s]!).sort((a, b) => a - b).every((d, i) => d >= rules.dig[i]![0] && d <= rules.dig[i]![1])), `${level} ${seed}: its keystones lie as deep as the level says, outside both bridges`);
    ok(rules.dig[1][1] > 0 || deal.keys.every((k) => k.every((s) => mahjongFree(deal.face, s, lay))), `${level} ${seed}: Easy's keystones are free from the start`);
    ok(deal.bridges.every((b, i) => mahjongBridgeDown(deal.face, lay, i) && b.slots.every((s) => !mahjongFree(deal.face, s, lay))) && dig.filter((d) => d < 0).length >= 16, `${level} ${seed}: both bridges down, 16 tiles or more reached only through them`);
    const { raw, state } = play(level, seed, deal.order.flatMap(pairOf), MAHJONG_TWO_GAP);
    const g = gradeSubmission(puzzleOf(level, seed), raw, state.tick * 17);
    const x = g.extra as { flagged?: boolean; cleared?: boolean; clearedSeconds?: number; bridges?: number; bridgesLifted?: number; shuffles?: number };
    ok(g.score === 200 && !x.flagged && x.cleared === true && x.clearedSeconds! <= rules.speedFullS && x.bridgesLifted === 2 && x.bridges === 2 && x.shuffles === undefined, `${level} ${seed}: its clearing order scores 200 through the grade (${g.score} in ${x.clearedSeconds} s)`);
    if (g.score === 200) proved++;
    slowest = Math.max(slowest, state.tick / 60);
  }
  ok(stacks.every((n) => n >= 10 && n <= MOST_A_STACK), `${level}: all three stacks are dealt (${stacks.join(", ")})`);
}
ok(seeds.size === 800, "no deal is on two lists or twice on one");
console.log(`  ${proved} deals to 200 through gradeSubmission, the slowest in ${slowest.toFixed(1)} s`);

/* 2. */
const ladder: { forgiving: number; dig: number }[] = [];
for (const level of LEVELS) {
  const aim = TWO_AIM[level];
  const bank = MAHJONG_TWO_DEALS[level].filter((_, i) => FULL || i % 8 === 0);
  let forgiving = 0;
  let gap = 0;
  let deep = 0;
  for (const seed of bank) {
    const deal = mahjongTwoBuild(seed, level);
    const lay = mahjongLayoutFor({ rev: MAHJONG_REV_TWO, ...deal });
    const r = mahjongTwoRead(deal, seed);
    forgiving += r.forgiving / bank.length;
    gap += r.gap / bank.length;
    const dig = mahjongTwoDig(MAHJONG_TWO_STACKS[deal.stack!]!);
    deep += deal.keys.flat().reduce((n, s) => n + dig[s]!, 0) / bank.length;
    ok(r.forgiving >= aim.from && r.forgiving <= aim.to && r.gap >= aim.gap, `${level} ${seed}: as forgiving as the level says (${r.forgiving.toFixed(2)}), one bridge ${r.gap.toFixed(1)} s quicker to lift first`);
    ok(r.first[r.quick]!.clears >= 0.75 && r.first[1 - r.quick]!.clears >= aim.slow, `${level} ${seed}: either bridge first can clear it inside the clock`);
    ok(r.twins[r.quick]! > r.twins[1 - r.quick]!, `${level} ${seed}: the quicker bridge shows: more of its tiles have a match outside`);
    // Each bridge lifts with its own pair and no other: the pair's two tiles gone, that bridge is up and the other is not.
    for (const b of [0, 1]) {
      const face = deal.face.slice();
      for (const s of deal.keys[b]!) face[s] = -1;
      ok(!mahjongBridgeDown(face, lay, b) && mahjongBridgeDown(face, lay, 1 - b), `${level} ${seed}: keystone pair ${b + 1} lifts its own bridge alone`);
    }
  }
  ladder.push({ forgiving, dig: deep });
  console.log(`  ${level}: forgiveness ${forgiving.toFixed(2)}, the better bridge ${gap.toFixed(1)} s quicker, ${deep.toFixed(1)} tiles on the gold-capped four`);
}
ok(ladder.every((x, i) => i === 0 || (x.dig > ladder[i - 1]!.dig && x.forgiving < ladder[i - 1]!.forgiving + (i === 1 ? 0.01 : -0.1))), "the levels are a ladder: deeper keystones and a less forgiving order each step");

/* 3. */
for (const level of LEVELS) {
  for (const seed of MAHJONG_TWO_DEALS[level].slice(0, 10)) {
    const deal = mahjongTwoBuild(seed, level);
    const lay = mahjongLayoutFor({ rev: MAHJONG_REV_TWO, ...deal });
    const game = mahjongBridgeGame(level, MAHJONG_REV_TWO);
    let s = game.init(seed);
    const act = ([k, a]: Act) => (s = game.step(s, { t: s.tick + 1, k, a, b: 0, c: 0, d: 0 }));
    const down = () => [0, 1].map((i) => mahjongBridgeDown(s.face, lay, i)).join();
    let good = true;
    for (const pair of deal.order.slice(0, -1)) {
      const before = s;
      const bars = down();
      pairOf(pair).forEach(act);
      const after = s;
      act(button(MAHJONG_BUTTON_UNDO));
      if (s.face.join() !== before.face.join() || down() !== bars || s.pairs !== before.pairs || mahjongParts(s).total !== mahjongParts(before).total) good = false;
      pairOf(pair).forEach(act);
      if (s.face.join() !== after.face.join() || s.pairs !== after.pairs || mahjongParts(s).total !== mahjongParts(after).total) good = false;
    }
    ok(good && s.tick === 47 * 2 + 23 - 2, `${level} ${seed}: Undo puts back the tiles and the bridge, the clock runs on, and a pair taken again counts once`);
    act(button(MAHJONG_BUTTON_RESET));
    ok(s.face.join() === deal.face.join() && s.resets === 1 && mahjongParts(s).total === 0, `${level} ${seed}: Reset puts back the whole deal`);
  }
}
{
  const seed = MAHJONG_TWO_DEALS.normal[3]!;
  const all = mahjongTwoBuild(seed, "normal").order.flatMap(pairOf);
  const again = play("normal", seed, [...all.slice(0, 20), button(MAHJONG_BUTTON_RESET), ...all], 30);
  const g = gradeSubmission(puzzleOf("normal", seed), again.raw, again.state.tick * 17);
  ok(again.state.resets === 1 && g.score === 200 && !(g.extra as { flagged?: boolean }).flagged, `cleared after a Reset inside the time: 200 (${g.score})`);
  const farm = play("normal", seed, [...all.slice(0, 2), ...Array.from({ length: 60 }, () => [button(MAHJONG_BUTTON_UNDO), ...all.slice(0, 2)]).flat()], 6);
  ok(farm.state.pairs === 1 && farm.state.undos === 60 && mahjongParts(farm.state).total === 6, "a pair undone and taken sixty times scores one pair");
}

/* 4. */
for (const level of LEVELS) {
  const seed = MAHJONG_TWO_DEALS[level][1]!;
  const rules = MAHJONG_TWO_RULES[level];
  const deal = mahjongTwoBuild(seed, level);
  const game = mahjongBridgeGame(level, MAHJONG_REV_TWO);
  const start = game.init(seed);
  const press = (a: number) => game.step(start, { t: 1, k: MAHJONG_INPUT_BUTTON, a, b: 0, c: 0, d: 0 });
  ok(press(MAHJONG_BUTTON_SHUFFLE).face === start.face && press(MAHJONG_BUTTON_SHUFFLE).shuffles === 0 && game.inputRanges!.every((r) => r.k !== MAHJONG_INPUT_BUTTON || r.a![0] >= MAHJONG_BUTTON_UNDO), `${level}: there is no Shuffle`);
  ok(press(MAHJONG_BUTTON_HINT).hints === (level === "easy" ? 1 : 0) && mahjongParts(press(MAHJONG_BUTTON_HINT)).total === 0, `${level}: ${level === "easy" ? "a hint is free" : "no hints"}`);
  ok(start.oc === undefined && !("ocExtra" in start), `${level}: no Overcharge window`);
  const none = play(level, seed, [], 30).state;
  ok(none.pairs === 0 && game.score(none) === 0, `${level}: a run with no input scores 0`);
  const half = play(level, seed, deal.order.slice(0, 23).flatMap(pairOf), 30).state;
  const p = mahjongParts(half);
  ok(half.tick === 75 * 60 && p.core === 138 && p.speed === 0 && p.total === 138 && mahjongStdParts(half)!.length === 2, `${level}: at the buzzer the pairs taken score 6 each, with no speed`);
  const at = (t: number) => mahjongParts({ ...half, face: half.face.map(() => -1), pairs: 24, clearedTick: t }).total;
  ok(at(rules.speedFullS * 60) === 200 && at(rules.speedFullS * 60 + 120) < 200 && at(75 * 60) === 144, `${level}: speed is full by ${rules.speedFullS} s and nothing at 75 s`);
}
{
  const seed = MAHJONG_TWO_DEALS.easy[0]!;
  const start = mahjongBridgeGame("easy", MAHJONG_REV_TWO).init(seed);
  const hint = mahjongHintPair(start.face, 3000, mahjongLayoutFor(start))!;
  ok(start.keys!.some((k) => [...k].sort().join() === [...hint].sort().join()), "easy: the first hint is a keystone pair");
}

/* 5. */
{
  const six = mahjongBridgeBuild(20005, "normal");
  const sixLay = mahjongLayoutFor({ rev: MAHJONG_REV_BRIDGES, ...six });
  const sixState = mahjongBridgeGame("normal").init(20005);
  // The arena under the frame's bars on the two phones, as card-table-foot-check measures it.
  for (const [w, h, name] of [[375, 667 - 52, "375 × 667"], [390, 844 - 52, "390 × 844"]] as const) {
    const { h: tall, u } = signedView({ width: w, height: h });
    const was = mahjongSignedRect(0, sixLay, mahjongSignedTable(tall, u));
    MAHJONG_TWO_STACKS.forEach((stack, at) => {
      const lay = stack.layout;
      const table = mahjongSignedTable(tall, u, lay);
      const boxes = lay.slots.map((_, i) => mahjongSignedRect(i, lay, table));
      ok(boxes.every((b) => b.w >= was.w && b.h >= was.h), `${name}, stack ${at + 1}: a tile is at least as big as mahjongRev 6's Normal (${boxes[0]!.w.toFixed(1)} × ${boxes[0]!.h.toFixed(1)} against ${was.w.toFixed(1)} × ${was.h.toFixed(1)})`);
      const pads = mahjongSignedButtons(sixState, tall, u).map((b) => b.box.y);
      ok(boxes.every((b) => b.x >= 0 && b.x + b.w <= SIGNED_W && b.y >= 0 && b.y + b.h <= Math.min(...pads)), `${name}, stack ${at + 1}: every tile inside the table and clear of the buttons`);
    });
  }
  for (const level of LEVELS) {
    for (const seed of MAHJONG_TWO_DEALS[level].slice(0, 25)) {
      const s = mahjongBridgeGame(level, MAHJONG_REV_TWO).init(seed);
      const lay = mahjongLayoutFor(s);
      ok([0, 1].every((b) => s.bridges![b]!.slots.every((slot) => {
        const path = mahjongPath(s, slot);
        const keys = s.keys![s.bridges![b]!.key]!;
        const buried = keys.some((k) => !mahjongFree(s.face, k, lay));
        return path !== null && path.bridge === b && path.keys.join() === keys.join() && (path.on.length > 0) === buried && path.on.every((t) => s.face[t]! >= 0);
      })), `${level} ${seed}: a tap under a bridge shows its two keystones and what is in their way`);
    }
  }
  ok(MAHJONG_BRIDGE_RULES.normal.layout.tiles === 72, "mahjongRev 6's Normal is untouched");
}

/* 6. */
for (const level of LEVELS) {
  for (let i = 0; i < 6; i++) {
    const p = generatePuzzle("mahjong", { level: (level === "normal" ? undefined : level) as never }) as unknown as { mahjongRev?: number; seed: number; level?: string; timeLimitMs?: number };
    ok(p.mahjongRev === MAHJONG_REV_TWO && (p.level ?? "normal") === level && MAHJONG_TWO_DEALS[level].includes(p.seed) && p.timeLimitMs === 78_000, `${level}: rooms deal mahjongRev 7 from the level's list on a 75 s run`);
  }
}
{
  const before = withDealOptions({ pins: ["arcadePreB"] }, () => ({ deal: generatePuzzle("mahjong", {}) as unknown as { mahjongRev?: number }, score: PUZZLE_INSTRUCTIONS.mahjong.score }));
  ok(before.deal.mahjongRev === MAHJONG_REV_BRIDGES && before.score.includes("160"), "the pin deals mahjongRev 6 with its own help");
  const help = PUZZLE_INSTRUCTIONS.mahjong;
  ok(/There is no Shuffle/.test(JSON.stringify(help)) && !/shuffles/i.test(help.score) && help.score.includes("Total 200.") && help.score.includes("144") && help.score.includes("56") && help.score.includes("48 s"), `the help states the new parts (${help.score})`);
  const seed = MAHJONG_TWO_DEALS.normal[0]!;
  const order = mahjongTwoBuild(seed, "normal").order;
  const graded = (n: number) => {
    const r = play("normal", seed, order.slice(0, n).flatMap(pairOf), 30);
    const g = gradeSubmission(puzzleOf("normal", seed), r.raw, r.state.tick * 17);
    return { score: g.score, extra: g.extra as Record<string, unknown>, isCorrect: g.isCorrect };
  };
  const clean = challengesFor("mahjong").find((c) => c.name === "Clean sweep")!;
  ok(goalMet(clean.goal, graded(24)) && !goalMet(clean.goal, graded(23)), "the challenge to clear every pair is met by a clear alone");
  const rush = challengesFor("mahjong").find((c) => c.name === "Tile rush")!;
  const value = (extra: Record<string, unknown>) => evaluateChallenge(rush, { score: 0, level: "hard", extra: { mahjongRev: 7, ...extra } } as never).value;
  ok(value({ cleared: true, clearedSeconds: 74 }) === 30 && value({ cleared: false, clearedSeconds: 0 }) === 0, "Tile rush: a Hard clear inside the clock");
}

console.log(`${failed ? "FAIL" : "PASS"} mahjong-two-check: ${assertions - failed}/${assertions} assertions`);
if (failed) process.exit(1);
