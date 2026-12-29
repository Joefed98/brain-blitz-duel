/**
 * Rummy Rush (Dec 2026, rummyRev 1): the bank, the rules, the witness lines through the server's replay, the arcade
 * standard's score and the screens.
 *
 *  1. The bank: 300 distinct shuffles, none out at the deal, each level dealing only its own band of witness turns, its
 *     quick-out figure never below its band's top (so a perfect run can reach 200); the same seed deals the same table.
 *  2. The rules: melds (sets of three or four distinct suits, runs of three or more in a suit, Ace low, no wrapping),
 *     the arrangement against a brute force on 3,000 random hands, drawing and discarding, the discard pile's card that
 *     can't go straight back, Expert's stock only, going out, the stock running out, the buzzer.
 *  3. Every bank deal at every level it is dealt at: the witness line, played as the phone records it, replays through
 *     the server's replay to exactly 200 with every part at its maximum, unflagged; a claimed score that differs is
 *     flagged and the server's own score kept.
 *  4. The standard: the parts' maximums sum to 200; no input scores 0; any played run at least 1; the parts add up to
 *     the score; every kit run replays unflagged; going out always beats not going out.
 *  3b. The rooms' deal path: generatePuzzle and the server's gradeSubmission score every bank deal's witness 200 at
 *     every level, the stored turn log has one entry a turn, and room seeds land on a level deal.
 *  5. The screens (happy-dom): the stage mounts, the reveal, the run picture and the intro example draw, another
 *     puzzle draws nothing.
 *
 *   bun scripts/rummy-check.ts
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { stdSpecMax } from "../src/lib/arcade/arcadeStandard";
import { cardOf, DECK, rankOf, suitOf } from "../src/lib/arcade/cards/cards";
import {
  RUMMY_CORE_MAX,
  RUMMY_FROM_DISCARD,
  RUMMY_FROM_STOCK,
  RUMMY_HAND,
  RUMMY_INPUT_DISCARD,
  RUMMY_INPUT_DRAW,
  RUMMY_OUT,
  RUMMY_OUT_MAX,
  RUMMY_QUICK_MAX,
  RUMMY_SPEED_MAX,
  RUMMY_STD_SPEC,
  RUMMY_STOCK,
  RUMMY_STOCK_OUT,
  RUMMY_BUZZER,
  rummyApplyDiscard,
  rummyApplyDraw,
  rummyArrange,
  rummyDealCards,
  rummyDealOf,
  rummyGameAt,
  rummyInitFrom,
  rummyIsMeld,
  rummyIsOut,
  rummyLevelDeals,
  rummyScore,
  rummyStdParts,
} from "../src/lib/arcade/cards/rummy";
import { RUMMY_DEALS } from "../src/lib/arcade/cards/rummyDeals.data";
import { RUMMY_DEALS_V2 } from "../src/lib/arcade/cards/rummyDealsV2.data";
import { RUMMY_LEVELS, RUMMY_LEVELS_V2, RUMMY_LEVEL_NAMES } from "../src/lib/arcade/cards/rummyLevels";
import { decodeRummyRun, encodeRummyRunAt, generateRummy, gradeRummyAnswer, isRummyPuzzle, replayRummyRun } from "../src/lib/duel/rummy";
import { setDealPin } from "../src/lib/duel/dealEra";
import { playRummyKit, RUMMY_KIT_LEVELS, rummySolutionFor } from "./rummy-kits";

// This check is rummyRev 1's: the stamp every stored round before 22 Dec 2026 carries. rummy-par-check has rummyRev 2.
setDealPin("rummyPrePar", true);

const failures: string[] = [];
let assertions = 0;
const ok = (cond: boolean, label: string) => {
  assertions++;
  if (!cond) {
    failures.push(label);
    console.log(`FAIL ${label}`);
  }
};

/* 1. The bank. */
ok(RUMMY_DEALS.length === 300, `the bank holds 300 deals (${RUMMY_DEALS.length})`);
ok(new Set(RUMMY_DEALS.map((d) => d[0])).size === RUMMY_DEALS.length, "every bank shuffle is different");
ok(RUMMY_STOCK === 44, "the stock is the other 44 cards");
for (const [seed] of RUMMY_DEALS) {
  const d = rummyDealCards(seed);
  ok(new Set([...d.hand, d.discard, ...d.stock]).size === DECK && d.hand.length === RUMMY_HAND && d.stock.length === RUMMY_STOCK, `deal ${seed}: a whole deck, seven in hand, one discard, 44 in the stock`);
  ok(rummyArrange(d.hand).melded >= 3, `deal ${seed}: the opening hand holds a meld (the table opens with one, as the signed mockup)`);
  ok(!rummyIsOut(d.hand), `deal ${seed}: the opening hand is not already out`);
}
for (const name of RUMMY_LEVEL_NAMES) {
  const level = RUMMY_LEVELS[name];
  const list = rummyLevelDeals(level);
  ok(list.length >= 50, `${name}: deals from ${list.length} bank deals (at least 50)`);
  ok(level.quickFull >= level.dealMax, `${name}: quick out is full within ${level.quickFull} turns, no fewer than its deals' witness turns (${level.dealMax})`);
  ok(list.every((i) => {
    const t = level.discardDraw ? RUMMY_DEALS[i]![1] : RUMMY_DEALS[i]![2];
    return t >= level.dealMin && t <= level.dealMax;
  }), `${name}: every deal's witness goes out within the level's band`);
  const a = rummyGameAt(name).init(12345);
  const b = rummyGameAt(name).init(12345);
  ok(JSON.stringify(a) === JSON.stringify(b), `${name}: the same seed deals the same table`);
  ok(a.runTicks === level.runS * 60 && rummyGameAt(name).runTicks === level.runS * 60, `${name}: a ${level.runS} s run`);
}
const seeds = new Set<number>();
for (let s = 0; s < 400; s++) seeds.add(rummyDealOf(s * 7 + 3).dealSeed);
ok(seeds.size > 100, `different puzzle seeds deal different bank deals (${seeds.size} of 400)`);
{
  const p = generateRummy(0xdeadbeef);
  ok(isRummyPuzzle(p) && p.rummyRev === 1 && p.level === undefined && p.seed === 0xdeadbeef, "generateRummy stores a Normal rummyRev 1 deal with no level field");
  const e = generateRummy(5, "expert");
  ok(e.level === "expert" && (e.timeLimitMs ?? 0) === RUMMY_LEVELS.expert.runS * 1000 + 3000, "an Expert deal stores its level and its clock");
}

/* 2. The rules. */
const C = (rank: number, suit: number) => cardOf(suit, rank);
ok(rummyIsMeld([C(7, 0), C(7, 1), C(7, 2)]), "three sevens of different suits are a set");
ok(rummyIsMeld([C(7, 0), C(7, 1), C(7, 2), C(7, 3)]), "four of a rank are a set");
ok(rummyIsMeld([C(1, 2), C(2, 2), C(3, 2)]), "A-2-3 of a suit is a run (Ace low)");
ok(rummyIsMeld([C(9, 3), C(10, 3), C(11, 3), C(12, 3), C(13, 3)]), "9 to King of a suit is a run");
ok(!rummyIsMeld([C(12, 1), C(13, 1), C(1, 1)]), "Q-K-A does not wrap");
ok(!rummyIsMeld([C(4, 0), C(5, 1), C(6, 0)]), "a run must be one suit");
ok(!rummyIsMeld([C(4, 0), C(5, 0)]), "two cards are no meld");
ok(!rummyIsMeld([C(4, 0), C(6, 0), C(7, 0)]), "a run has no gaps");
ok(rummyIsOut([C(5, 0), C(5, 1), C(5, 2), C(9, 3), C(10, 3), C(11, 3), C(12, 3)]), "a set of three and a run of four is out");
ok(!rummyIsOut([C(5, 0), C(5, 1), C(5, 2), C(9, 3), C(10, 3), C(11, 3), C(1, 0)]), "six in melds and one left over is not out");
ok(rummyArrange([C(5, 0), C(6, 0), C(7, 0), C(7, 1), C(7, 2), C(7, 3), C(1, 1)]).melded === 6, "a card wanted by a run and a set is used once (six of seven)");

// The arrangement against a brute force: every way of splitting the hand into melds and leftovers.
function bruteMelded(hand: number[]): number {
  let best = 0;
  const rec = (left: number[], melded: number) => {
    best = Math.max(best, melded);
    const n = left.length;
    for (let mask = 1; mask < 1 << n; mask++) {
      const pick = left.filter((_, i) => mask & (1 << i));
      if (pick.length < 3 || !rummyIsMeld(pick)) continue;
      // Only extend from the lowest remaining card in the subset to keep it finite and complete.
      rec(left.filter((_, i) => !(mask & (1 << i))), melded + pick.length);
    }
  };
  rec(hand, 0);
  return best;
}
let x = 0x1234567;
const rnd = (n: number) => {
  x = (Math.imul(x, 1103515245) + 12345) >>> 0;
  return (x >>> 8) % n;
};
let agree = 0;
for (let i = 0; i < 3000; i++) {
  const deck = Array.from({ length: DECK }, (_, k) => k);
  const hand: number[] = [];
  // Hands rich in melds: draw from a narrow slice of ranks half the time.
  const narrow = i % 2 === 0;
  while (hand.length < (i % 3 === 0 ? 8 : 7)) {
    const c = narrow ? cardOf(rnd(4), 1 + ((rnd(5) + (i % 9)) % 13)) : deck[rnd(DECK)]!;
    if (!hand.includes(c)) hand.push(c);
  }
  if (rummyArrange(hand).melded === bruteMelded(hand)) agree++;
}
ok(agree === 3000, `the arrangement finds the most cards in melds on every random hand (${agree} of 3000 agree with a brute force)`);

{
  const s0 = rummyInitFrom(RUMMY_DEALS[0]![0], 0);
  ok(rummyApplyDiscard(s0, s0.hand[0]!) === null, "no discard before a draw");
  const drawn = rummyApplyDraw(s0, RUMMY_FROM_DISCARD)!;
  ok(drawn.hand.length === 8 && drawn.pile.length === 0 && drawn.drawn === s0.pile[0], "drawing the discard takes its top card");
  ok(rummyApplyDraw(drawn, RUMMY_FROM_STOCK) === null, "no second draw in a turn");
  ok(rummyApplyDiscard(drawn, drawn.drawn) === null, "the card just taken from the discard can't go straight back");
  const absent = Array.from({ length: DECK }, (_, k) => k).find((k) => !drawn.hand.includes(k))!;
  ok(rummyApplyDiscard(drawn, absent) === null, "a card not in the hand can't be discarded");
  const card = drawn.hand.find((c) => c !== drawn.drawn)!;
  const after = rummyApplyDiscard(drawn, card)!;
  ok(after.hand.length === 7 && after.turns === 1 && after.pile[after.pile.length - 1] === card && after.drew === -1, "a discard ends the turn: seven in hand, the card on the pile");
  const fromStock = rummyApplyDraw(s0, RUMMY_FROM_STOCK)!;
  ok(fromStock.drawn === s0.stock[0] && fromStock.stockPos === 1, "the stock deals its cards in order");
  const exp = rummyInitFrom(RUMMY_DEALS[0]![0], 0, RUMMY_LEVELS.expert);
  ok(rummyApplyDraw(exp, RUMMY_FROM_DISCARD) === null && rummyApplyDraw(exp, RUMMY_FROM_STOCK) !== null, "Expert draws from the stock only");
  // The stock runs out: 44 turns of stock draws and discarding what was drawn.
  const g = rummyGameAt("easy");
  let st = g.init(7);
  let t = 0;
  const ev = (k: number, a: number): ArcadeInputEvent => ({ t: ++t, k, a, b: 0, c: 0, d: 0 });
  while (!g.isOver(st) && st.tick < 1000) {
    st = g.step(st, st.drew < 0 ? ev(RUMMY_INPUT_DRAW, RUMMY_FROM_STOCK) : ev(RUMMY_INPUT_DISCARD, st.drawn));
  }
  ok(st.ended === RUMMY_STOCK_OUT || st.ended === RUMMY_OUT, `drawing and throwing back every card ends with the stock out (ended ${st.ended}, ${st.turns} turns)`);
  // The buzzer.
  let idle = rummyGameAt(null).init(9);
  while (!rummyGameAt(null).isOver(idle)) idle = rummyGameAt(null).step(idle, null);
  ok(idle.ended === RUMMY_BUZZER && idle.tick === RUMMY_LEVELS.normal.runS * 60 && rummyScore(idle) === 0, "with no input the run ends at the buzzer and scores 0");
}

/* 3. Every witness line at every level it is dealt at, through the server's replay. */
const solutions = JSON.parse(readFileSync(join(import.meta.dir, "fixtures/rummy-solutions.json"), "utf8")) as { seed: number }[];
ok(solutions.length === RUMMY_DEALS.length && solutions.every((s, i) => s.seed === RUMMY_DEALS[i]![0]), "a witness line for every bank deal");
let proved = 0;
for (const name of RUMMY_LEVEL_NAMES) {
  const level = RUMMY_LEVELS[name];
  const list = rummyLevelDeals(level);
  // A puzzle seed for each bank deal the level deals: the index in its list.
  for (let k = 0; k < list.length; k++) {
    const run = playRummyKit("witness", k, name);
    const rep = replayRummyRun(k, run.answer, 1, name);
    const parts = rummyStdParts(rep.state)!;
    const deal = RUMMY_DEALS[list[k]!]!;
    const line = level.discardDraw ? rummySolutionFor(deal[0]).withDiscard : rummySolutionFor(deal[0]).stockOnly!;
    ok(rep.score === 200 && rep.out && !rep.flagged && rep.turns === line.length, `${name} deal ${list[k]}: the witness line replays to 200 (${rep.score}, out ${rep.out}, flagged ${rep.flagged})`);
    ok(parts.every((p) => p.points === p.max), `${name} deal ${list[k]}: every part at its maximum`);
    proved++;
  }
}
console.log(`witness lines proved at 200 through the server's replay: ${proved}`);
/* 3b. The deal path the rooms use: generatePuzzle stamps the deal, gradeSubmission (the server's grader) replays the
   phone's log. Every bank deal at every level it is dealt at reaches 200 there too, the stored turn log has one entry a
   turn, and room seeds (bankSeed) land on a bank deal the witness clears. */
{
  const { generatePuzzle } = await import("../src/lib/duel/generate.server");
  const { gradeSubmission } = await import("../src/lib/duel/grade");
  let graded200 = 0;
  for (const name of RUMMY_LEVEL_NAMES) {
    const list = rummyLevelDeals(RUMMY_LEVELS[name]);
    const dealt = generatePuzzle("rummy", { level: name === "normal" ? undefined : name, bankSeed: 1 }) as ReturnType<typeof generateRummy>;
    ok(dealt.type === "rummy" && dealt.rummyRev === 1 && (dealt.level ?? "normal") === name, `${name}: the deal path stamps rummyRev 1 and the level (${dealt.level ?? "normal"})`);
    for (let k = 0; k < list.length; k++) {
      const puzzle = { ...dealt, seed: k };
      const run = playRummyKit("witness", k, name);
      const g = gradeSubmission(puzzle as never, run.answer, (puzzle.timeLimitMs ?? 90_000) - 5_000);
      const log = (g.extra as { turnLog?: unknown } | null)?.turnLog;
      const rep = replayRummyRun(k, run.answer, 1, name);
      ok(g.score === 200 && g.isCorrect, `${name} deal ${list[k]}: gradeSubmission scores the witness 200 (${g.score})`);
      ok(Array.isArray(log) && log.length === rep.turns && (log as number[][]).at(-1)?.[2] === RUMMY_HAND, `${name} deal ${list[k]}: the stored turn log has one entry a turn, the last all seven melded`);
      if (g.score === 200) graded200++;
    }
    for (let s = 0; s < 24; s++) {
      const roomPuzzle = generatePuzzle("rummy", { level: name === "normal" ? undefined : name, bankSeed: 9_000 + s * 7919 }) as ReturnType<typeof generateRummy>;
      const run = playRummyKit("witness", roomPuzzle.seed, name);
      const g = gradeSubmission(roomPuzzle as never, run.answer, (roomPuzzle.timeLimitMs ?? 90_000) - 5_000);
      ok(list.includes(rummyDealOf(roomPuzzle.seed, RUMMY_LEVELS[name]).index) && g.score === 200, `${name} room seed ${roomPuzzle.seed}: a level deal the witness clears to 200 (${g.score})`);
    }
  }
  console.log(`every dealt deal graded 200 through gradeSubmission: ${graded200}`);
}
{
  const run = playRummyKit("witness", 3, null);
  const decoded = decodeRummyRun(run.answer);
  const tampered = encodeRummyRunAt(null)({ ...decoded, claimedScore: 150, endTick: decoded.endTick ?? 0, checkpoints: decoded.checkpoints ?? [] });
  const rep = replayRummyRun(3, tampered, 1, null);
  ok(rep.flagged && rep.score === 200, "a claimed score that differs is flagged and the server's own score is kept");
  const wrongSeed = replayRummyRun(4, run.answer, 1, null);
  ok(wrongSeed.flagged, "a run replayed on another deal is flagged");
  // An event out of range (a card that does not exist) is repaired and flagged, never trusted.
  const bad = encodeRummyRunAt(null)({ ...decoded, events: [...decoded.events.slice(0, 1), { t: decoded.events[1]!.t, k: RUMMY_INPUT_DISCARD, a: 400, b: 0, c: 0, d: 0 }], endTick: decoded.endTick ?? 0, checkpoints: [] });
  ok(replayRummyRun(3, bad, 1, null).flagged, "an out-of-range card is repaired and flagged");
}

/* 4. The standard. */
ok(stdSpecMax(RUMMY_STD_SPEC) === 200 && RUMMY_CORE_MAX + RUMMY_OUT_MAX + RUMMY_QUICK_MAX + RUMMY_SPEED_MAX === 200, "the parts' maximums sum to exactly 200");
ok(RUMMY_STD_SPEC.parts[0]!.key === "core", "the core part comes first");
const figures: Record<string, Record<string, number[]>> = {};
for (const name of RUMMY_LEVEL_NAMES) {
  figures[name] = {};
  for (const kit of RUMMY_KIT_LEVELS) {
    const scores: number[] = [];
    for (let s = 0; s < 16; s++) {
      const seed = 10_000 + s * 131;
      const run = playRummyKit(kit, seed, name, seed + 1);
      const graded = gradeRummyAnswer(generateRummy(seed, name === "normal" ? null : name), run.answer);
      const rep = replayRummyRun(seed, run.answer, 1, name);
      scores.push(graded.score);
      ok(!rep.flagged, `${name} ${kit} seed ${seed}: the kit's run replays unflagged`);
      ok(graded.score === rep.score && graded.isCorrect === rep.out, `${name} ${kit} seed ${seed}: gradeRummyAnswer is the replay's score`);
      const parts = rummyStdParts(rep.state)!;
      const sum = parts.reduce((a, p) => a + p.points, 0);
      const acted = run.events.length > 0;
      ok(rep.score === (acted ? Math.max(1, Math.min(200, sum)) : 0), `${name} ${kit} seed ${seed}: the parts add up to the score (${sum} → ${rep.score})`);
      ok(acted ? rep.score >= 1 : rep.score === 0, `${name} ${kit} seed ${seed}: ${acted ? "a played run scores at least 1" : "no input scores 0"}`);
      if (rep.out) ok(rep.score >= RUMMY_CORE_MAX + RUMMY_OUT_MAX, `${name} ${kit} seed ${seed}: going out scores at least ${RUMMY_CORE_MAX + RUMMY_OUT_MAX}`);
      else ok(rep.score <= Math.floor((RUMMY_CORE_MAX * 6) / 7), `${name} ${kit} seed ${seed}: not going out scores at most six cards' worth`);
    }
    figures[name]![kit] = scores;
  }
}
const med = (xs: number[]) => [...xs].sort((a, b) => a - b)[xs.length >> 1]!;
for (const name of RUMMY_LEVEL_NAMES) {
  ok(figures[name]!["nothing"]!.every((s) => s === 0), `${name}: no input scores 0 on every seed`);
  ok(figures[name]!["witness"]!.every((s) => s === 200), `${name}: the witness scores 200 on every seed`);
  ok(med(figures[name]!["random"]!) < med(figures[name]!["near"]!), `${name}: a careful player beats random play`);
}
ok(rankOf(cardOf(2, 5)) === 5 && suitOf(cardOf(2, 5)) === 2, "the shared card model reads as before");
{
  // The level picker's table (gameLevels.ts) mirrors the sim's live rows (RUMMY_LEVELS_V2 since rummyRev 2, 22 Dec 2026).
  const { GAME_LEVELS } = await import("../src/lib/levels/gameLevels");
  const table = (GAME_LEVELS as Record<string, { levels: Record<string, { settings: Record<string, unknown> }> }>).rummy;
  for (const name of ["easy", "hard", "expert"] as const) {
    const lv = RUMMY_LEVELS_V2[name];
    const st = table?.levels[name]?.settings;
    const pars = RUMMY_DEALS_V2[name].map((d) => d[1]);
    ok(!!st && st.seconds === lv.runS && st.discard === lv.discardDraw && st.pars === `${Math.min(...pars)}-${Math.max(...pars)}` && st.melds === (lv.showMelds ? "shown" : "hidden"), `${name}: gameLevels.ts mirrors RUMMY_LEVELS_V2 and its deals' pars`);
  }
}

/* 4b. The table's geometry (display only): the live play screen draws the table at its slot's shape (Joe, 18 Dec 2026:
   the felt fills the play space, the cards grow with it). At every view height a phone gives, every card sits on the
   felt, the spreads clear the piles' prompt and the loose row's heading, and a tap on a card's visible part picks it. */
{
  const { rummyGeom, rummyTableLayout, rummyHit, RUMMY_PILE_W, RUMMY_PILE_Y, RUMMY_MELD_W, RUMMY_CARD_W, RUMMY_HAND_Y } = await import("../src/lib/arcade/cards/rummy.renderer");
  const g0 = rummyGeom(772);
  ok(g0.pileW === 104 && g0.pileY === 80 && g0.meldW === 84 && g0.cardW === 80 && g0.k === 1, "at the world's own 772 the geometry is the design's (piles 104, spreads 84, loose 80)");
  ok(RUMMY_PILE_W === g0.pileW && RUMMY_PILE_Y === g0.pileY && RUMMY_MELD_W === g0.meldW && RUMMY_CARD_W === g0.cardW && RUMMY_HAND_Y === g0.handY, "the exported constants are the 772 geometry");
  ok(rummyGeom(840).meldW > g0.meldW && rummyGeom(680).meldW < g0.meldW, "a taller view grows the cards, a shorter one shrinks them");
  for (const h of [620, 680, 720, 772, 840, 900, 1000]) {
    const g = rummyGeom(h);
    let placed = 0;
    let bad = 0;
    let hits = 0;
    for (const name of RUMMY_LEVEL_NAMES) {
      const level = RUMMY_LEVELS[name]!;
      for (const deal of rummyLevelDeals(level).slice(0, 30)) {
        const live = rummyInitFrom(RUMMY_DEALS[deal]![0], deal, level);
        for (const state of [live, { ...live, ended: RUMMY_BUZZER, rest: live.hand }]) {
          const t = rummyTableLayout(state, h);
          for (const sp of t.spots) {
            placed++;
            if (sp.x < 4 || sp.x + sp.w > 410 || sp.y < g.pileLabelY || sp.y + sp.h > g.feltBottom) bad++;
          }
          for (const m of t.melds) if (m.mat.y < g.promptY + 14 || (t.loose.length && m.mat.y + m.mat.h > g.looseHeadY - 16)) bad++;
          t.spots.forEach((sp, i) => {
            const next = t.spots[i + 1];
            const right = next && next.meld === sp.meld && next.y === sp.y ? Math.min(sp.x + sp.w, next.x) : sp.x + sp.w;
            const hit = rummyHit(state, (sp.x + right) / 2, sp.y + sp.h / 2, h);
            if (hit?.kind === "card" && hit.card === sp.card) hits++;
          });
        }
      }
    }
    ok(placed > 0 && bad === 0, `view ${h}: every card on the felt, spreads clear of the prompt and the loose row (${bad} of ${placed} out)`);
    ok(hits === placed, `view ${h}: a tap on each card's visible part picks it (${hits} of ${placed})`);
    ok(rummyHit({ ...rummyInitFrom(RUMMY_DEALS[0]![0], 0), drew: -1 }, g.stockX + g.pileW / 2, g.pileY + g.pileH / 2, h)?.kind === "stock", `view ${h}: the stock's middle is the stock`);
  }
}

/* 5. The screens (happy-dom). */
{
  const { mount, React } = await import("./new-games-dom");
  const { RummyStage, RummyReveal, RummyIntroExample, rummyPuzzleParts, rummyLine } = await import("../src/puzzles/rummy");
  const p = generateRummy(77);
  const run = playRummyKit("good", 77, null);
  let m = await mount(React.createElement(RummyIntroExample));
  ok(m.container.querySelector("canvas") !== null && /seven/.test(m.container.textContent ?? ""), "the intro example draws a table and its caption");
  await m.unmount();
  m = await mount(React.createElement(RummyReveal, { puzzle: p as never, myAnswer: run.answer, myCorrect: true, myReactionAvgMs: null, timeLimitMs: 93_000 }));
  const rep = replayRummyRun(77, run.answer, 1, null);
  ok(m.container.querySelector("[data-rummy-reveal]") !== null && (m.container.textContent ?? "").includes(`${rep.melded} of 7`), "the reveal shows the cards melded of 7");
  ok((m.container.textContent ?? "").includes(rummyLine(rep)), "the reveal's line is the run's");
  await m.unmount();
  {
    const { RummyRunPicture } = await import("../src/puzzles/rummy");
    const pm = await mount(React.createElement(RummyRunPicture, { puzzle: p as never, myAnswer: run.answer }));
    const text = pm.container.textContent ?? "";
    ok(pm.container.querySelector("[data-rummy-run-picture]") !== null && text.includes(`${rep.melded}/7`) && text.includes("Turns"), "the run picture shows Melded n/7 and Turns");
    ok(text.includes(rep.out ? "Out in" : "Left"), "the run picture's third number is Out in, or the points left");
    await pm.unmount();
  }
  m = await mount(React.createElement(RummyReveal, { puzzle: { type: "fences" } as never, myAnswer: "", myCorrect: false, myReactionAvgMs: null, timeLimitMs: 1 }));
  ok(m.container.innerHTML === "", "another puzzle's data draws no reveal");
  await m.unmount();
  m = await mount(React.createElement(RummyStage, { puzzle: p as never, phaseStartedAt: Date.now(), now: Date.now(), locked: false, onSubmit: () => undefined }));
  ok(m.container.querySelector("canvas") !== null, "the stage mounts its canvas");
  await m.unmount();
  ok(rummyPuzzleParts.timeLimitMs === 93_000 && rummyPuzzleParts.instructions.how.length >= 2 && rummyPuzzleParts.instructions.score.includes("Total 200"), "the parts a definition needs are there");
}

console.log("figures (median score, 16 seeds a level):");
for (const name of RUMMY_LEVEL_NAMES) console.log(`  ${name.padEnd(7)} ${RUMMY_KIT_LEVELS.map((k) => `${k} ${med(figures[name]![k]!)}`).join(" · ")}`);
if (failures.length) {
  console.log(`\nFAIL rummy-check: ${failures.length} failure(s)`);
  process.exit(1);
}
console.log(`rummy-check: all passed (${assertions} assertions)`);
process.exit(0);
