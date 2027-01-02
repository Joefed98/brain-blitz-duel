/**
 * Summit tripeaksRev 8, the park (22 Dec 2026, docs/gameplay/games/tripeaks.md).
 *
 *  1. Every dealt deal reaches exactly 200 on every level: its stored line (its stock par in draws, a run of ten in the
 *     same line) through generatePuzzle's own puzzle and the server's gradeSubmission, unflagged, inside the clock.
 *  2. The par is the fewest draws: a sample of each level's deals searched again, every lower count exhausted.
 *  3. The rules: up or down, an Ace on a King and a Two; one park a game, of an exposed card only, neither breaking nor
 *     lengthening the run; the parked card played back by the same rule, and needed to finish; no undo, hint or shuffle.
 *  4. The score: 5 a card, 3 a card of the longest run to ten, the stock for a clear only, 3 off a draw over par.
 *  5. The table: the button's words, a tap, a drag to the park and one from it.
 *  6. No Overcharge and no speed in the state, the help or the parts.
 *  7. Older stamps: revisions 1 to 7, levels included, replay to the runs recorded on main.
 *
 *   bun scripts/summit-park-check.ts
 */
import { readFileSync } from "node:fs";
import { stdSpecMax } from "../src/lib/arcade/arcadeStandard";
import { rankOf } from "../src/lib/arcade/cards/cards";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  SUMMIT_DRAWS, SUMMIT_LEVELS, SUMMIT_SECONDS, SUMMIT_STD_SPEC, summitApply, summitCanPark, summitDeal, summitInit, summitParkGame, summitStockPoints, summitStuck, TP_CARDS, TP_INPUT_HINT, TP_INPUT_PARK, TP_INPUT_TAP, TP_INPUT_UNDO,
  TP_PARK_PILE, TP_REV_PARK, TP_STOCK_PILE, tpFree, tpNext, tripeaksStdParts, type SummitLevel, type TpState,
} from "../src/lib/arcade/cards/tripeaks";
import { SUMMIT_PARK_DEALS } from "../src/lib/arcade/cards/summitParkDeals.data";
import { TP_PARK_BOX, TP_PARK_BUTTON, tpButtonHit, tpCardBox, tpCardPointer, tpNewView, tpParkPress, tpParkText, TP_DISCARD_X, TP_PILE_Y } from "../src/lib/arcade/cards/tripeaks.renderer";
import { setDealPin, withDealOptions } from "../src/lib/duel/dealEra";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeSubmission } from "../src/lib/duel/grade";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import type { PuzzleData } from "../src/lib/duel/types";
import { summitOlderStampsSum } from "./cards/summitOlderStamps";
import { summitLineAct, summitPlay } from "./cards/summitParkBots";
import { summitFewestDraws } from "./cards/summitParkSolver";

// Since 2 Jan 2027 (the difficulty pass) rooms deal tripeaksRev 9: this check reads the deal before it, tripeaksRev 8.
setDealPin("arcadePreDifficulty", true);

const failures: string[] = [];
let assertions = 0;
const ok = (cond: boolean, label: string) => {
  assertions++;
  if (!cond) {
    failures.push(label);
    console.log(`FAIL ${label}`);
  }
};
const fixture = JSON.parse(readFileSync(new URL("./fixtures/summit-park-deals.json", import.meta.url), "utf8")) as Record<SummitLevel, { seed: number; par: number; line: string }[]>;
const lineOf = (level: SummitLevel, i: number) => fixture[level][i]!.line.split(",").map(Number);
const puzzleOf = (level: SummitLevel, seed: number) => ({ type: "tripeaks", seed, tripeaksRev: TP_REV_PARK, ...(level === "normal" ? {} : { level }) }) as unknown as PuzzleData;
const follow = (line: readonly number[]) => (_s: TpState, k: number) => (k < line.length ? summitLineAct(line[k]!) : null);

/* 1 and 2. */
let proved = 0;
const seeds = new Set<number>();
for (const level of SUMMIT_LEVELS) {
  const bank = SUMMIT_PARK_DEALS[level];
  ok(bank.length === fixture[level].length && bank.length >= 100, `${level}: a stored line for each of ${bank.length} deals`);
  for (let i = 0; i < 6; i++) {
    const p = generatePuzzle("tripeaks", { level: (level === "normal" ? undefined : level) as never }) as PuzzleData & { tripeaksRev?: number; seed: number; level?: string; timeLimitMs?: number };
    ok(p.tripeaksRev === TP_REV_PARK && (p.level ?? "normal") === level && p.seed >= 0 && p.seed < bank.length && p.timeLimitMs! >= SUMMIT_SECONDS[level] * 1000, `${level}: rooms deal tripeaksRev 8 from the level's bank, on its clock`);
  }
  for (let i = 0; i < bank.length; i++) {
    seeds.add(bank[i]![0]);
    const line = lineOf(level, i);
    ok(bank[i]![0] === fixture[level][i]!.seed && bank[i]![1] === fixture[level][i]!.par && bank[i]![1] <= SUMMIT_DRAWS[level], `${level} deal ${i}: the bank and its line agree, par within the level's stock`);
    const { raw, state } = summitPlay(level, i, follow(line), Math.floor((SUMMIT_SECONDS[level] * 60) / (line.length + 1)));
    const g = gradeSubmission(puzzleOf(level, i), raw, state.tick * 17);
    const x = g.extra as { flagged?: boolean; stockTurns?: number; stockPar?: number; bestRun?: number; finished?: boolean };
    ok(g.score === 200 && !x.flagged && x.finished === true && x.stockTurns === bank[i]![1] && x.stockPar === x.stockTurns && x.bestRun! >= 10, `${level} deal ${i}: its line scores 200 through the grade (${g.score}: ${x.stockTurns} draws, par ${x.stockPar}, run ${x.bestRun})`);
    if (g.score === 200) proved++;
    if (i % 50 === 0) ok(summitFewestDraws(bank[i]![0], bank[i]![1], 0, 300_000)?.draws === bank[i]![1], `${level} deal ${i}: no line clears it in fewer draws than its par`);
  }
}
ok(seeds.size === SUMMIT_LEVELS.reduce((n, l) => n + SUMMIT_PARK_DEALS[l].length, 0), "no deal is dealt twice, on one level or two");
console.log(`  ${proved} deals to 200 through gradeSubmission`);

/* 3. */
ok(tpNext(0, 12) && tpNext(12, 0) && tpNext(0, 1) && !tpNext(0, 2) && !tpNext(3, 3), "an Ace goes with a King and a Two, a card with neither its own rank nor two away");
for (const level of SUMMIT_LEVELS) {
  let parks = 0;
  let back = 0;
  for (let i = 0; i < SUMMIT_PARK_DEALS[level].length; i += 5) {
    const d = summitDeal(level, i);
    let s = summitInit(level, d.dealSeed, d.par, i);
    ok(s.stock.length - 1 === SUMMIT_DRAWS[level], `${level} deal ${i}: ${SUMMIT_DRAWS[level]} stock cards to draw`);
    for (const a of lineOf(level, i)) {
      for (let c = 0; c < TP_CARDS; c++) if (!tpFree(s, c) && (summitApply(s, TP_INPUT_PARK, c) || summitApply(s, TP_INPUT_TAP, c))) ok(false, `${level} deal ${i}: a covered card moved`);
      const free = Array.from({ length: TP_CARDS }, (_, c) => c).filter((c) => tpFree(s, c));
      if (!s.parkUsed && free.length) {
        const p = summitApply(s, TP_INPUT_PARK, free[0]!)!;
        parks++;
        ok(p.run === s.run && p.bestRun === s.bestRun && p.top === s.top && p.clearedCount === s.clearedCount && p.turns === s.turns, `${level} deal ${i}: parking leaves the run, the discard, the cards cleared and the stock as they were`);
        ok(free.slice(1).every((c) => summitApply(p, TP_INPUT_PARK, c) === null), `${level} deal ${i}: one park a game`);
        const home = summitApply(p, TP_INPUT_TAP, TP_PARK_PILE);
        ok((home !== null) === tpNext(s.tab[free[0]!]!, s.top), `${level} deal ${i}: the parked card plays by the same rule`);
        if (home) {
          back++;
          ok(home.run === s.run + 1 && home.clearedCount === s.clearedCount + 1 && home.parked === -1, `${level} deal ${i}: played back, the parked card counts and lengthens the run`);
          ok(!summitCanPark(home, free[1] ?? 0), `${level} deal ${i}: the park is not given back`);
        }
      }
      const act = summitLineAct(a);
      const n = summitApply(s, act.k, act.a)!;
      if (act.k === TP_INPUT_TAP && act.a === TP_STOCK_PILE) ok(n.run === 0 && n.top === s.stock[s.stockPos], `${level} deal ${i}: a draw turns the card shown and ends the run`);
      s = n;
    }
    ok(s.clearedCount === TP_CARDS && s.parked === -1, `${level} deal ${i}: the line clears every card, the parked one too`);
  }
  ok(parks > 100 && back > 10, `${level}: parks tried (${parks}) and played back (${back})`);
}
{
  // A card left parked: 27 cleared, the stock gone and nothing to play ends the run without a clear.
  const s = summitInit("normal", SUMMIT_PARK_DEALS.normal[0]![0], 5);
  const held = 0;
  const top = s.stock.find((c) => !tpNext(c, s.tab[held]!))!;
  const end: TpState = { ...s, acted: 1, cleared: new Array<number>(TP_CARDS).fill(1), clearedCount: 27, parked: held, parkUsed: 1, stockPos: s.stock.length, top, bestRun: 10, run: 3 };
  ok(summitStuck(end), "a parked card that cannot be played, with no stock left, is stuck");
  const over = summitParkGame("normal").step(end, null);
  ok(over.ended === 3 && tripeaksStdParts(over)!.map((p) => p.points).join("/") === "135/30/0", "a run that ends with a card parked is not a clear: 135 / 30 / 0");
  ok(!summitStuck({ ...end, stockPos: s.stock.length - 1 }) && !summitStuck({ ...s, stockPos: s.stock.length, top }), "stock to draw or a card to park keeps the run alive");
}

/* 4. */
ok(stdSpecMax(SUMMIT_STD_SPEC) === 200 && SUMMIT_STD_SPEC.parts.map((p) => p.max).join("/") === "140/30/30", "cards 140, longest run 30, stock 30: 200");
{
  const s = summitInit("normal", 1, 6);
  const pts = (over: Partial<TpState>) => tripeaksStdParts({ ...s, acted: 1, ...over })!.map((p) => p.points).join("/");
  for (let n = 0; n <= TP_CARDS; n++) ok(pts({ clearedCount: n }) === `${5 * n}/0/0`, `${n} cards pay ${5 * n}`);
  for (let n = 0; n <= 14; n++) ok(pts({ bestRun: n }) === `0/${3 * Math.min(10, n)}/0`, `a run of ${n} pays ${3 * Math.min(10, n)}`);
  for (let over = -2; over <= 17; over++) {
    const want = over <= 0 ? 30 : Math.max(0, 30 - 3 * over);
    ok(summitStockPoints(6 + over, 6) === want && pts({ clearedCount: 28, ended: 1, turns: 6 + over }) === `140/0/${want}`, `a clear ${over} draws over par pays ${want}`);
    ok(pts({ clearedCount: 27, ended: 2, turns: Math.max(0, 6 + over) }) === "135/0/0", "the stock pays a clear only");
  }
  ok(pts({ clearedCount: 28, ended: 1, turns: 6, finishTick: 60 }) === pts({ clearedCount: 28, ended: 1, turns: 6, finishTick: 3599 }), "a fast clear and a slow one score the same");
  const g = summitParkGame("normal");
  ok(g.score(g.init(3)) === 0 && g.score(g.step(g.init(3), { t: 1, k: TP_INPUT_TAP, a: 0, b: 0, c: 0, d: 0 })) >= 1, "no input scores 0, a played run at least 1");
}
for (const level of SUMMIT_LEVELS) {
  const g = summitParkGame(level);
  ok(g.runTicks === SUMMIT_SECONDS[level] * 60, `${level}: ${SUMMIT_SECONDS[level]} seconds`);
  const start = g.init(2);
  for (const k of [TP_INPUT_HINT, TP_INPUT_UNDO, 5, 9]) {
    const e: ArcadeInputEvent = { t: 1, k, a: 0, b: 0, c: 0, d: 0 };
    ok(JSON.stringify(g.step(start, e)) === JSON.stringify(g.step(start, null)), `${level}: input kind ${k} does nothing`);
  }
  for (const a of [-1, 28, 29, 99]) {
    const s = g.step(start, { t: 1, k: TP_INPUT_PARK, a, b: 0, c: 0, d: 0 });
    ok(s.parkUsed === 0 && s.rejects === 1, `${level}: parking pile ${a} is refused and keeps the park`);
  }
  let s = start;
  while (!g.isOver(s)) s = g.step(s, null);
  ok(s.ended === 2 && s.tick === g.runTicks, `${level}: the buzzer ends the run`);
}

/* 5. */
{
  const s0 = { ...summitParkGame("normal").init(4), tick: 60 };
  const view = tpNewView();
  const at = { x: TP_PARK_BUTTON.x + 20, y: TP_PARK_BUTTON.y + 20 };
  ok(tpButtonHit(s0, at.x, at.y) === TP_INPUT_PARK && tpParkText(s0) === "Park a card (1 left)", "the park's button says one is left");
  ok(tpParkPress(s0, view) === null && view.parking === true && tpParkText(s0, true) === "Tap a card to park", "pressed, it asks for the card");
  const card = tpCardBox(27);
  const tap = (s: TpState, x: number, y: number) => (tpCardPointer(s, view, "down", x, y), tpCardPointer(s, view, "up", x, y));
  const act = tap(s0, card.x + card.w - 8, card.y + card.h - 8);
  ok(act?.k === TP_INPUT_PARK && act.a === 27 && !view.parking, "a card tapped then is parked");
  const s1 = summitApply(s0, TP_INPUT_PARK, 27)!;
  ok(tpParkText(s1).startsWith("Play parked ") && tpParkText({ ...s1, parked: -1 }) === "Park used", "the button names the parked card, then says the park is used");
  const mid = { x: TP_PARK_BOX.x + TP_PARK_BOX.w / 2, y: TP_PARK_BOX.y + TP_PARK_BOX.h / 2 };
  const played = tap(s1, mid.x, mid.y);
  ok(played?.k === TP_INPUT_TAP && played.a === TP_PARK_PILE, "a tap on the parked card plays it");
  const drag = (s: TpState, x0: number, y0: number, x1: number, y1: number) => (tpCardPointer(s, view, "down", x0, y0), tpCardPointer(s, view, "move", x1, y1), tpCardPointer(s, view, "up", x1, y1));
  const dropped = drag(s0, card.x + card.w - 8, card.y + card.h - 8, mid.x, mid.y);
  ok(dropped?.k === TP_INPUT_PARK && dropped.a === 27, "a card dragged to the park is parked");
  const from = drag(s1, mid.x, mid.y, TP_DISCARD_X + 40, TP_PILE_Y + 60);
  ok(from?.k === TP_INPUT_TAP && from.a === TP_PARK_PILE, "the parked card dragged to the discard is played");
  const top = tpCardBox(0);
  ok(tap(s0, top.x + 12, top.y + 12) === null, "a covered card does nothing when tapped");
}

/* 6. */
for (const level of SUMMIT_LEVELS) {
  const s = summitParkGame(level).init(0);
  ok(!("oc" in s) && !("ocExtra" in s), `${level}: no Overcharge window`);
}
{
  const text = JSON.stringify(PUZZLE_INSTRUCTIONS.tripeaks);
  ok(!/overcharge|speed|undo|hint/i.test(text) && /Park/.test(text), "the help teaches the park and says nothing of Overcharge, speed, undos or hints");
  const before = withDealOptions({ pins: ["tripeaksPrePark"] }, () => JSON.stringify(PUZZLE_INSTRUCTIONS.tripeaks));
  ok(/Overcharge/.test(before) && !/Park/.test(before), "revision 7's help is kept for the rounds before");
}
{
  const p = withDealOptions({ pins: ["tripeaksPrePark"] }, () => generatePuzzle("tripeaks", {})) as { tripeaksRev?: number };
  ok(p.tripeaksRev === 7, "tripeaksPrePark deals revision 7");
  ok(rankOf(0) === 1, "ranks run from the Ace");
}

/* 7. */
ok(summitOlderStampsSum() === "36ffdec1", "revisions 1 to 7 replay exactly as recorded on main");

console.log(failures.length ? `FAIL summit-park-check: ${failures.length} of ${assertions} assertions` : `PASS summit-park-check: ${assertions} assertions`);
process.exit(failures.length ? 1 : 0);
