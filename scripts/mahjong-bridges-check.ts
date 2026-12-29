/**
 * Mahjong Solitaire mahjongRev 6, keystones and bridges (22 Dec 2026, docs/gameplay/games/mahjong.md).
 *
 *  1. Every dealt deal reaches exactly 200 on every level: its build order at a human pace through the server's
 *     gradeSubmission, unflagged, inside the level's full-Speed time; the stack, the bridges and the faces as the level says.
 *  2. The bridges: tiles under one can't be taken; the keystone pair alone lifts it and every bridge it is connected to;
 *     Hard's last keystones lie under the other two bridges, each of Expert's under the bridge before.
 *  3. Undo puts back a keystone pair and its bridges, through an interconnected release too; Reset puts back the deal;
 *     neither has a limit or a cost, and a pair undone and taken again counts once.
 *  4. No Shuffle, no Overcharge, no keystone points; hints on Easy alone; the score is pairs 160 and speed 40.
 *  5. The table: a blocked tile names its keystones, a held partner previews what the pair frees, the hint takes keystones first.
 *  6. The help, the summary and the challenges.
 *  7. Older stamps: revisions 1 to 5, levels included, replay to the runs recorded on main.
 *
 *   bun scripts/mahjong-bridges-check.ts
 */
import { stdSpecMax } from "../src/lib/arcade/arcadeStandard";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  MAHJONG_BRIDGE_RULES, mahjongBlockers, mahjongBridgeBuild, mahjongBridgeDown, mahjongBridgeGame, mahjongBridgesLeft, mahjongBridgeSpec, MAHJONG_BUTTON_HINT, MAHJONG_BUTTON_RESET, MAHJONG_BUTTON_SHUFFLE, MAHJONG_BUTTON_UNDO, mahjongCheckpoint,
  MAHJONG_CHECKPOINT_INTERVAL, mahjongFree, mahjongHintPair, MAHJONG_INPUT_BUTTON, MAHJONG_INPUT_TAP, mahjongLayoutFor, mahjongMoves, mahjongParts, mahjongRelease, MAHJONG_REV_BRIDGES, mahjongStdParts, type MahjongBridgeLevel, type MahjongState,
} from "../src/lib/arcade/mahjong";
import { MAHJONG_HOLD_MS, mahjongBridgeBox, mahjongNewView, mahjongPartner, mahjongPreview } from "../src/lib/arcade/mahjong.renderer";
import { cardsDemoPlays, cardsDemoTeaches } from "../src/lib/duel/cardsDemoRules";
import { setDealPin, withDealOptions } from "../src/lib/duel/dealEra";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeSubmission } from "../src/lib/duel/grade";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { encodeMahjongRun } from "../src/lib/duel/mahjong";
import { MAHJONG_BRIDGE_DEALS } from "../src/lib/duel/mahjongBridgeDeals.server";
import { challengesFor, evaluateChallenge, goalMet } from "../src/lib/duel/practiceChallenges";
import type { PuzzleData } from "../src/lib/duel/types";
import { mahjongOlderStampsSum } from "./cards/mahjongOlderStamps";

// Since 26 Dec 2026 rooms deal mahjongRev 7 (scripts/mahjong-two-check.ts): this check reads mahjongRev 6's deal and help.
setDealPin("arcadePreB", true);

const LEVELS: MahjongBridgeLevel[] = ["easy", "normal", "hard", "expert"];
const failures: string[] = [];
let assertions = 0;
const ok = (cond: boolean, label: string) => {
  assertions++;
  if (!cond) {
    failures.push(label);
    console.log(`FAIL ${label}`);
  }
};
type Act = readonly [kind: number, a: number];
const tap = (a: number): Act => [MAHJONG_INPUT_TAP, a];
const pairOf = ([a, b]: readonly [number, number]): Act[] => [tap(a), tap(b)];
const button = (a: number): Act => [MAHJONG_INPUT_BUTTON, a];
const puzzleOf = (level: MahjongBridgeLevel, seed: number) => ({ type: "mahjong", seed, mahjongRev: MAHJONG_REV_BRIDGES, ...(level === "normal" ? {} : { level }) }) as unknown as PuzzleData;

/** The acts played `gap` ticks apart from the first second on, to the end of the run or `until`. */
function play(level: MahjongBridgeLevel, seed: number, acts: readonly Act[], gap: number, until = Infinity) {
  const game = mahjongBridgeGame(level);
  let state = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  const checkpoints: ReturnType<typeof mahjongCheckpoint>[] = [];
  let k = 0;
  while (!game.isOver(state) && state.tick < until) {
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
let proved = 0;
const seeds = new Set<number>();
for (const level of LEVELS) {
  const rules = MAHJONG_BRIDGE_RULES[level];
  const bank = MAHJONG_BRIDGE_DEALS[level];
  ok(bank.length === 200 && stdSpecMax(mahjongBridgeSpec(level)) === 200, `${level}: 200 deals, parts of exactly 200`);
  for (let i = 0; i < 6; i++) {
    const p = generatePuzzle("mahjong", { level: (level === "normal" ? undefined : level) as never }) as unknown as { mahjongRev?: number; seed: number; level?: string; timeLimitMs?: number };
    ok(p.mahjongRev === MAHJONG_REV_BRIDGES && (p.level ?? "normal") === level && bank.includes(p.seed) && p.timeLimitMs! >= rules.seconds * 1000, `${level}: rooms deal mahjongRev 6 from the level's list, on its clock`);
  }
  for (const seed of bank) {
    seeds.add(seed);
    const deal = mahjongBridgeBuild(seed, level);
    const lay = mahjongLayoutFor({ rev: MAHJONG_REV_BRIDGES, ...deal });
    const count = new Map<number, number>();
    for (const f of deal.face) count.set(f, (count.get(f) ?? 0) + 1);
    const quads = [...count.values()].filter((n) => n === 4).length;
    ok(deal.face.length === rules.layout.tiles && quads === rules.quads && [...count.values()].every((n) => n === 2 || n === 4), `${level} ${seed}: ${rules.layout.tiles} tiles, ${rules.quads} faces four times, the rest twice`);
    ok(deal.keys.every((k) => deal.face[k[0]] === deal.face[k[1]] && count.get(deal.face[k[0]]!) === 2), `${level} ${seed}: a keystone matches only its partner`);
    ok(deal.bridges.length === rules.bridges.length && deal.bridges.every((b, i) => b.slots.length === rules.bridges[i]!.len && b.slots.every((s) => rules.layout.coverers[s]!.length === 0 && !mahjongFree(deal.face, s, lay))) && new Set(deal.bridges.flatMap((b) => b.slots)).size === deal.bridges.reduce((n, b) => n + b.slots.length, 0), `${level} ${seed}: its bridges lie on tiles nothing covers, none of them free, no tile under two`);
    ok(rules.keys.every((k, i) => k.under.every((b) => deal.keys[i]!.some((s) => deal.bridges[b]!.slots.includes(s)))), `${level} ${seed}: each keystone pair lies under the bridges the level says`);
    ok(rules.open ? deal.keys.every((k) => k.every((s) => mahjongFree(deal.face, s, lay))) : deal.keys.every((k) => k.some((s) => !mahjongFree(deal.face, s, lay))), `${level} ${seed}: its keystones are ${rules.open ? "open from the start" : "to be dug for"}`);
    const { raw, state } = play(level, seed, deal.order.flatMap(pairOf), 30);
    const g = gradeSubmission(puzzleOf(level, seed), raw, state.tick * 17);
    const x = g.extra as { flagged?: boolean; cleared?: boolean; clearedSeconds?: number; bridges?: number; bridgesLifted?: number; shuffles?: number };
    ok(g.score === 200 && !x.flagged && x.cleared === true && x.clearedSeconds! <= rules.speedFullS && x.bridgesLifted === x.bridges && x.bridges === rules.bridges.length && x.shuffles === undefined, `${level} ${seed}: its build order scores 200 through the grade (${g.score} in ${x.clearedSeconds} s)`);
    if (g.score === 200) proved++;
  }
}
ok(seeds.size === 800, "no deal is on two lists or twice on one");
console.log(`  ${proved} deals to 200 through gradeSubmission`);

/* 2 and 3. */
for (const level of LEVELS) {
  for (const seed of MAHJONG_BRIDGE_DEALS[level].slice(0, 25)) {
    const deal = mahjongBridgeBuild(seed, level);
    const lay = mahjongLayoutFor({ rev: MAHJONG_REV_BRIDGES, ...deal });
    const game = mahjongBridgeGame(level);
    let s = game.init(seed);
    let good = true;
    let undone = true;
    let once = true;
    const act = ([k, a]: Act) => (s = game.step(s, { t: s.tick + 1, k, a, b: 0, c: 0, d: 0 }));
    const down = () => deal.bridges.map((_, i) => mahjongBridgeDown(s.face, lay, i)).join();
    for (const pair of deal.order) {
      const before = s;
      const downBefore = down();
      const release = mahjongRelease(s, pair[0], pair[1]);
      const key = deal.keys.findIndex((k) => k[0] === pair[0] && k[1] === pair[1]);
      pairOf(pair).forEach(act);
      const lifted = deal.bridges.map((_, i) => i).filter((i) => mahjongBridgeDown(before.face, lay, i) && !mahjongBridgeDown(s.face, lay, i));
      // Only a keystone pair lifts, and it lifts exactly the bridges connected to it, freeing at least a tile under each.
      if (lifted.join() !== deal.bridges.map((_, i) => i).filter((i) => deal.bridges[i]!.key === key).join() || release.bridges.join() !== lifted.join()) good = false;
      for (const b of lifted) if (!deal.bridges[b]!.slots.some((t) => mahjongFree(s.face, t, lay))) good = false;
      const free = (f: readonly number[]) => f.map((_, i) => i).filter((i) => mahjongFree(f, i, lay));
      if (release.tiles.join() !== free(s.face).filter((i) => !free(before.face).includes(i)).join()) good = false;
      // Undo: the pair, its bridges and what they held come back; taken again the pair counts once.
      const after = s;
      if (after.pairs < deal.order.length) {
        act(button(MAHJONG_BUTTON_UNDO));
        if (s.face.join() !== before.face.join() || down() !== downBefore || s.pairs !== before.pairs) undone = false;
        if (mahjongParts(s).total !== mahjongParts(before).total) once = false;
        pairOf(pair).forEach(act);
        if (s.pairs !== after.pairs || mahjongParts(s).total !== mahjongParts(after).total || s.face.join() !== after.face.join()) once = false;
      }
    }
    ok(good, `${level} ${seed}: a bridge lifts with its own keystone pair and no other, freeing a tile under it, and the preview says exactly what opens`);
    ok(undone, `${level} ${seed}: Undo after any pair puts back the tiles and the bridges`);
    ok(once && s.pairs === deal.order.length, `${level} ${seed}: a pair undone and taken again counts once`);
  }
}
// An interconnected release, all the way back: Hard's three keystone pairs undone in turn drop the bridges one by one.
{
  const seed = MAHJONG_BRIDGE_DEALS.hard[0]!;
  const deal = mahjongBridgeBuild(seed, "hard");
  const last = Math.max(...deal.keys.map((k) => deal.order.findIndex((o) => o[0] === k[0])));
  const { state } = play("hard", seed, deal.order.slice(0, last + 1).flatMap(pairOf), 6, 60 + 6 * 2 * (last + 1));
  ok(state.pairs === last + 1 && mahjongBridgesLeft(state) === 0, "hard: every bridge up once its three keystone pairs are taken");
  const game = mahjongBridgeGame("hard");
  let s: MahjongState = state;
  const left: number[] = [];
  while (s.pairs > 0) {
    s = game.step(s, { t: s.tick + 1, k: MAHJONG_INPUT_BUTTON, a: MAHJONG_BUTTON_UNDO, b: 0, c: 0, d: 0 });
    left.push(mahjongBridgesLeft(s));
  }
  ok(s.face.join() === deal.face.join() && left.join() === [...left].sort((a, b) => a - b).join() && [1, 2, 3].every((n) => left.includes(n)) && s.undos === last + 1, "hard: undone to the start, the bridges come down one at a time and the deal is back");
  ok(mahjongParts(s).total === 0 && game.score(s) === 1, "hard: with every pair put back the run scores the least a played run can");
  const under = deal.keys[2]!.map((k) => deal.bridges.findIndex((b) => b.slots.includes(k)));
  ok([...under].sort().join() === "0,1", "hard: the last bridge's keystones lie one under each of the others");
  const blockedTap = game.step(game.init(seed), { t: 1, k: MAHJONG_INPUT_TAP, a: deal.bridges[0]!.slots[0]!, b: 0, c: 0, d: 0 });
  const lay = mahjongLayoutFor(blockedTap);
  ok(blockedTap.sel === -1 && blockedTap.blocked === 1 && mahjongBlockers(blockedTap.face, blockedTap.lastBlocked, lay).join() === deal.keys[deal.bridges[0]!.key]!.join(), "a tap on a tile under a bridge is refused and names the keystones that lift it");
}
{
  const seed = MAHJONG_BRIDGE_DEALS.normal[3]!;
  const deal = mahjongBridgeBuild(seed, "normal");
  const all = deal.order.flatMap(pairOf);
  const again = play("normal", seed, [...all.slice(0, 40), button(MAHJONG_BUTTON_RESET), ...all], 12);
  const g = gradeSubmission(puzzleOf("normal", seed), again.raw, again.state.tick * 17);
  ok(again.state.resets === 1 && g.score === 200 && !(g.extra as { flagged?: boolean }).flagged, `Reset puts back the deal at no cost: cleared after one inside the time, 200 (${g.score})`);
  const farm = play("normal", seed, [...all.slice(0, 2), ...Array.from({ length: 60 }, () => [button(MAHJONG_BUTTON_UNDO), ...all.slice(0, 2)]).flat()], 6);
  ok(farm.state.pairs === 1 && farm.state.undos === 60 && mahjongParts(farm.state).total === Math.floor(160 / 36), "a pair undone and taken sixty times scores one pair");
}

/* 4. */
for (const level of LEVELS) {
  const seed = MAHJONG_BRIDGE_DEALS[level][1]!;
  const rules = MAHJONG_BRIDGE_RULES[level];
  const deal = mahjongBridgeBuild(seed, level);
  const game = mahjongBridgeGame(level);
  const start = game.init(seed);
  const press = (a: number) => game.step(start, { t: 1, k: MAHJONG_INPUT_BUTTON, a, b: 0, c: 0, d: 0 });
  ok(press(MAHJONG_BUTTON_SHUFFLE).face === start.face && press(MAHJONG_BUTTON_SHUFFLE).shuffles === 0 && game.inputRanges!.every((r) => r.k !== MAHJONG_INPUT_BUTTON || r.a![0] >= MAHJONG_BUTTON_UNDO), `${level}: there is no Shuffle`);
  ok(press(MAHJONG_BUTTON_HINT).hints === (level === "easy" ? 1 : 0) && mahjongParts(press(MAHJONG_BUTTON_HINT)).total === 0, `${level}: ${level === "easy" ? "a hint is free" : "no hints"}`);
  ok(start.oc === undefined && !("ocExtra" in start), `${level}: no Overcharge window`);
  ok(play(level, seed, [], 30).state.pairs === 0 && game.score(play(level, seed, [], 30).state) === 0, `${level}: a run with no input scores 0`);
  const half = play(level, seed, deal.order.slice(0, rules.layout.pairs - 1).flatMap(pairOf), 20).state;
  const p = mahjongParts(half);
  ok(half.tick === rules.seconds * 60 && p.core === Math.floor((160 * (rules.layout.pairs - 1)) / rules.layout.pairs) && p.speed === 0 && p.total === p.core && mahjongStdParts(half)!.length === 2, `${level}: at the buzzer the pairs taken score, with no speed`);
  const at = (t: number) => mahjongParts({ ...half, face: half.face.map(() => -1), pairs: rules.layout.pairs, clearedTick: t }).total;
  ok(at(rules.speedFullS * 60) === 200 && at(rules.speedFullS * 60 + 120) < 200 && at(rules.seconds * 60) === 160, `${level}: speed is full by ${rules.speedFullS} s and nothing at ${rules.seconds} s`);
}
ok(LEVELS.map((l) => MAHJONG_BRIDGE_RULES[l].layout.tiles).join() === "56,72,80,88" && LEVELS.map((l) => MAHJONG_BRIDGE_RULES[l].seconds).join() === "120,120,120,110" && MAHJONG_BRIDGE_RULES.normal.speedFullS === 65, "the page's Trial values: 56 / 72 / 80 / 88 tiles, 120 s and Expert 110, Normal's speed full by 65 s");

/* 5. */
{
  const seed = MAHJONG_BRIDGE_DEALS.easy[0]!;
  const deal = mahjongBridgeBuild(seed, "easy");
  const game = mahjongBridgeGame("easy");
  const start = game.init(seed);
  const hint = mahjongHintPair(start.face, 3000, mahjongLayoutFor(start))!;
  ok([...hint].sort().join() === [...deal.keys[0]!].sort().join(), "easy: the first hint is the keystone pair");
  const picked = game.step(start, { t: 1, k: MAHJONG_INPUT_TAP, a: deal.keys[0]![0], b: 0, c: 0, d: 0 });
  const view = mahjongNewView();
  ok(!mahjongPartner(start, deal.keys[0]![1]) && mahjongPartner(picked, deal.keys[0]![1]) && !mahjongPartner(picked, deal.keys[0]![0]), "a partner is the matching open tile once one is picked");
  view.hold = { a: deal.keys[0]![0], b: deal.keys[0]![1], at: 1000 };
  ok(mahjongPreview(picked, view, 1000 + MAHJONG_HOLD_MS - 1) === null, "a short press shows no preview");
  const shown = mahjongPreview(picked, view, 1000 + MAHJONG_HOLD_MS);
  ok(shown !== null && shown.bridges.join() === "0" && shown.tiles.length > 0, "held, the keystones' partner shows the bridge that lifts and the tiles that open");
  ok(mahjongMoves(start.face, mahjongLayoutFor(start)).every(([a, b]) => mahjongFree(start.face, a, mahjongLayoutFor(start)) && mahjongFree(start.face, b, mahjongLayoutFor(start))), "the free pairs shown are pairs that can be taken");
  const box = mahjongBridgeBox(start, 0);
  ok(box.x >= 0 && box.x + box.w <= 356 && box.w > 60 && box.h > 12, "the bridge is drawn inside the table");
}

/* 6. */
{
  const help = PUZZLE_INSTRUCTIONS.mahjong;
  const words = JSON.stringify(help);
  ok(!/Overcharge/i.test(words) && /There is no Shuffle/.test(words) && !/shuffles/i.test(help.score) && help.score.includes("Total 200.") && help.score.includes("160") && help.score.includes("65 s"), `the help states the new parts and no Overcharge (${help.score})`);
  const before = withDealOptions({ pins: ["mahjongPreBridges"] }, () => generatePuzzle("mahjong", {}) as unknown as { mahjongRev?: number });
  ok(before.mahjongRev === 5, "the pin deals mahjongRev 5");
  ok(cardsDemoPlays("mahjong", { type: "mahjong", mahjongRev: 5 }) && !cardsDemoTeaches("mahjong", { type: "mahjong", mahjongRev: 5 }) && cardsDemoTeaches("mahjong", { type: "mahjong", mahjongRev: 6 }), "a demo of the old rules still plays but is not the intro's");
  const seed = MAHJONG_BRIDGE_DEALS.normal[0]!;
  const order = mahjongBridgeBuild(seed, "normal").order;
  const graded = (n: number) => {
    const r = play("normal", seed, order.slice(0, n).flatMap(pairOf), 30);
    const g = gradeSubmission(puzzleOf("normal", seed), r.raw, r.state.tick * 17);
    return { score: g.score, extra: g.extra as Record<string, unknown>, isCorrect: g.isCorrect };
  };
  const clean = challengesFor("mahjong").find((c) => c.name === "Clean sweep")!;
  ok(goalMet(clean.goal, graded(36)) && !goalMet(clean.goal, graded(35)), "the challenge to clear every pair is met by a clear alone");
  ok(clean.id === "mahjong.no-shuffle", "the renamed challenge keeps the id its stored progress is under");
  const rush = challengesFor("mahjong").find((c) => c.name === "Tile rush")!;
  const value = (s: number, cleared = true) => evaluateChallenge(rush, { score: 0, level: "hard", extra: { mahjongRev: 6, cleared, clearedSeconds: s } } as never).value;
  ok(value(75) === 30 && value(76) < 30 && value(120) === 0 && value(60, false) === 0, "Tile rush reads the clear's time on Hard");
}

/* 7. */
ok(mahjongOlderStampsSum() === "8aa0c290", "revisions 1 to 5 replay to the runs recorded on main");

console.log(failures.length ? `mahjong-bridges-check: ${failures.length} of ${assertions} FAILED` : `PASS mahjong-bridges-check: ${assertions} assertions`);
process.exit(failures.length ? 1 : 0);
