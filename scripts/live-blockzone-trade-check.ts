/**
 * live-blockzone-trade-check (docs/live/games/blockzone.md "Trade"): Blockzone live rev 2 (src/lib/live/games/blockzone/trade.ts).
 * The shared attack rules are live-attack-kit-check's; here is what Blockzone adds to them.
 *
 *  1. What a clear is worth, the streak, the answer, rows that come up only as a piece locks, and a hit that never ends a run.
 *  2. The end: a full well, points, the lower stack, a draw, and extra time in a round that must be settled.
 *  3. Fair: the same match whichever seat, the same pieces, and a well nobody attacks is Blockzone's own run.
 *  4. Two scripted players through the real server and phone code on lines from 10 to 240 ms (live-field-prove.ts).
 *  5. Rev 1 is still there, and its matches play as they did.
 *
 *   bun scripts/live-blockzone-trade-check.ts              (`--measure=40`: how the pairings come out, instead)
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  BF6_CORE_MAX, BF6_START_SQUARE, BF_INPUT_DROP, BF_ROWS, BF_W, BLOCKFALL_REV_CASCADE, bfFits, bfStackHeight, blockfallGameFor,
} from "../src/lib/arcade/blockfall";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { FIELD_SETUP, fieldChecksum, fieldResult, type FieldSetup } from "../src/lib/live/field/game";
import { FIELD_SUPPORTED, fieldGameFor } from "../src/lib/live/field/games";
import { replayFieldRecord } from "../src/lib/live/field/record";
import { blockzoneLiveGame } from "../src/lib/live/games/blockzone/game";
import { BLOCKZONE_TRADE as T, blockzoneTradeGame as game, blockzoneTradeWith, tradeHeight, tradeTurn, type BlockzoneTradeState, type TradeSeat } from "../src/lib/live/games/blockzone/trade";
import { ATTACK as A, waitingIn, type AttackLane } from "../src/lib/live/games/kit/attack";
import { BOT_SHARP, BOT_SLOW, BOT_STEADY, BotThumb, type BotSkill } from "./live-blockzone-bot";
import { playLocal as playRev1 } from "./live-blockzone-rules";
import { TradeBot } from "./live-blockzone-trade-bot";
import { checker, proveFieldGame, proveMatch, same } from "./live-field-prove";
import { playSim } from "./live-field-sim";

const FULL = T.seconds * 60;
const DECIDER: FieldSetup = { ...FIELD_SETUP, decider: true };
const event = (t: number, k: number, a = 0): ArcadeInputEvent => ({ t, k, a, b: 0, c: 0, d: 0 });
type Inputs = (ArcadeInputEvent | null)[];

function play(seed: number, skills: readonly BotSkill[], look?: (was: BlockzoneTradeState, now: BlockzoneTradeState, inputs: Inputs) => void, on = game, setup = FIELD_SETUP): BlockzoneTradeState {
  const thumbs = skills.map((skill, i) => new BotThumb(seed * 31 + i, skill));
  let s = on.init(seed, setup);
  while (!on.isOver(s)) {
    const t = s.tick + 1;
    const inputs = thumbs.map((thumb, i) => {
      const p = thumb.press(s.seats[i as 0 | 1].well, t);
      return p ? event(t, p.k, p.a) : null;
    });
    const now = on.step(s, inputs);
    look?.(s, now, inputs);
    s = now;
  }
  return s;
}

const measure = process.argv.find((a) => a.startsWith("--measure"));
if (measure) {
  const n = Number(measure.split("=")[1] ?? 40);
  const kinds = { sharp: BOT_SHARP, steady: BOT_STEADY, slow: BOT_SLOW };
  for (const [a, b] of [["sharp", "sharp"], ["sharp", "steady"], ["steady", "steady"], ["steady", "slow"], ["slow", "slow"]] as const) {
    const sum = { won: 0, drawn: 0, full: 0, stack: 0, sent: 0, off: 0, landed: 0, points: [0, 0] };
    for (let i = 0; i < n; i++) {
      // Each plays as many matches from either seat.
      const flip = i % 2;
      const end = play(100 + i, flip ? [kinds[b], kinds[a]] : [kinds[a], kinds[b]]);
      const { winner } = game.standing(end);
      if (winner === flip) sum.won++;
      if (winner === null) sum.drawn++;
      if (end.tick < FULL) sum.full++;
      else if (end.seats[0].score === end.seats[1].score) sum.stack++;
      for (const { lane } of end.seats) {
        sum.sent += lane.sent / 2;
        sum.off += lane.answered / 2;
        sum.landed += lane.landed / 2;
      }
      sum.points[0]! += end.seats[flip as 0 | 1].score;
      sum.points[1]! += end.seats[(1 - flip) as 0 | 1].score;
    }
    const each = (v: number): string => (v / n).toFixed(1);
    console.log(`${a} v ${b}: the first wins ${sum.won} of ${n} (${sum.drawn} drawn), ${sum.full} full wells, ${sum.stack} by the stack; a player sends ${each(sum.sent)}, takes off ${each(sum.off)}, ${each(sum.landed)} land; points ${each(sum.points[0]!)} ${each(sum.points[1]!)}`);
  }
  process.exit(0);
}

const check = checker("live-blockzone-trade-check");

/* ---------------------------------------------------------------- 1. What a clear is worth, and a hit's landing */

/** A seat about to clear `n` rows with one drop: the bottom `n` are full but for the last column, under a standing bar. */
function ready(p: TradeSeat, n: number): TradeSeat {
  const board = new Array<number>(BF_ROWS * BF_W).fill(0);
  for (let y = BF_ROWS - n; y < BF_ROWS; y++) for (let x = 0; x < BF_W - 1; x++) board[y * BF_W + x] = 1;
  return { ...p, well: { ...p.well, board, piece: { shape: 0, turn: 1, x: BF_W - 3, y: 2 } } };
}
const boardOf = (rows: number): number[] => Array.from({ length: BF_ROWS * BF_W }, (_, c) => (Math.floor(c / BF_W) >= BF_ROWS - rows && c % BF_W < BF_W - 1 ? 1 : 0));
const seats = (s: BlockzoneTradeState, a: Partial<TradeSeat>, b: Partial<TradeSeat> = {}): BlockzoneTradeState => ({ ...s, seats: [{ ...s.seats[0], ...a }, { ...s.seats[1], ...b }] });
const drop = (s: BlockzoneTradeState): BlockzoneTradeState => game.step(s, [event(s.tick + 1, BF_INPUT_DROP), null]);
const wait = (s: BlockzoneTradeState, ticks: number, until?: (s: BlockzoneTradeState) => boolean): BlockzoneTradeState => {
  for (let i = 0; i < ticks && !until?.(s); i++) s = game.step(s, [null, null]);
  return s;
};
const lane = (p: TradeSeat, over: Partial<AttackLane>): AttackLane => ({ ...p.lane, ...over });
const start = game.init(5, FIELD_SETUP);
const mine = start.seats[0];

check(same(T.worth, [0, 0, 1, 2, 4]), "worth: two, three and four rows at once are one, two and four, and a single row nothing");
for (const n of [1, 2, 3, 4]) {
  const first = drop(seats(start, ready(mine, n)));
  check(first.seats[0].lane.sent === T.worth[n] && waitingIn(first.seats[1].lane) === T.worth[n] && first.seats[1].lane.waiting.every((h) => h.at === first.tick + A.warn && h.from === 0), `send: ${n} at once sends ${T.worth[n]}, three seconds away`);
  const again = drop(seats(start, { ...ready(mine, n), lane: lane(mine, { streak: 1 }) }));
  check(again.seats[0].lane.sent === T.worth[n]! + 1 && again.seats[0].lane.streak === 2, `streak: ${n} at once with the very next piece sends one more`);
  const answer = drop(seats(start, { ...ready(mine, n), lane: lane(mine, { waiting: [{ n: 2, at: 900, from: 1 }, { n: 1, at: 901, from: 1 }] }) }));
  check(answer.seats[0].lane.answered === Math.min(3, T.worth[n]!) && answer.seats[0].lane.sent === Math.max(0, T.worth[n]! - 3), `answer: ${n} at once takes ${Math.min(3, T.worth[n]!)} of three off, and sends what is left`);
}
{
  const plain = drop(seats(start, { lane: lane(mine, { streak: 3 }) }));
  check(plain.seats[0].lane.streak === 0 && plain.seats[0].lane.sent === 0, "streak: a piece that clears nothing ends it");
  const held = game.step(seats(start, { lane: lane(mine, { streak: 3 }) }), [event(1, 4), null]);
  check(held.seats[0].lane.streak === 3, "streak: holding a piece doesn't");
}
{
  const due = (over: Partial<TradeSeat> = {}, at = 1, n = 3): BlockzoneTradeState => seats(start, { ...over, lane: lane(mine, { waiting: [{ n, at, from: 1 }] }) });
  const before = { ...mine.well, board: boardOf(5) };
  const still = wait(due({ well: before }), 20);
  check(still.seats[0].lane.landed === 0, "landing: rows that are due wait while a piece is in the air");
  const locked = drop(due({ well: before }));
  const after = locked.seats[0];
  const bottom = [0, 1, 2].map((r) => after.well.board.slice((BF_ROWS - 1 - r) * BF_W, (BF_ROWS - r) * BF_W));
  check(after.lane.landed === 3 && after.well.pieces === 1, "landing: and come up as it locks");
  check(bottom.every((row) => row.filter((v) => v === BF6_START_SQUARE).length === BF_W - 1 && same(row, bottom[0])), "landing: full but for one gap, the same in every row of one landing");
  check(bfFits(after.well.board, after.well.piece.shape, after.well.piece.turn, after.well.piece.x, after.well.piece.y), "landing: the next piece is clear of them");
  const resting = wait(due({ well: { ...before, piece: { ...mine.well.piece, y: 2 } } }), 400, (s) => s.seats[0].lane.landed > 0);
  check(resting.tick <= 1 + A.grace, `landing: a piece kept in the air holds them off for two seconds at most (${resting.tick})`);
  // With a clear: it plays out first.
  let s = drop(seats(start, { ...ready(mine, 1), lane: lane(mine, { waiting: [{ n: 2, at: 1, from: 1 }] }) }));
  let early = false;
  while (s.seats[0].well.chain) {
    early ||= s.seats[0].lane.landed > 0;
    s = wait(s, 1);
  }
  check(!early && s.seats[0].lane.landed === 2, "landing: and after a clear they come up when it has played out");
  for (const rows of [12, 15, 16, 17, 18, 20]) {
    // A gap down the last column only, so nothing clears; the piece locks where it is put.
    const high = drop(due({ well: { ...mine.well, board: boardOf(rows), piece: { shape: 1, turn: 0, x: 0, y: 0 } } }, 1, 4));
    const p = high.seats[0];
    const stood = bfStackHeight(p.well.board);
    check(p.lane.landed === 0 || stood <= T.brim, `never fatal: a stack ${rows} high is lifted to ${T.brim} at most (${stood}, ${p.lane.landed} landed)`);
    check(p.lane.landed + waitingIn(p.lane) === 4, `never fatal: and the rest waits (${rows})`);
  }
}

/* ---------------------------------------------------------------- 2. The end */
{
  const last = { ...start, tick: FULL };
  const of = (rows: number, score = 0, coming = 0): Partial<TradeSeat> => ({ well: { ...mine.well, board: boardOf(rows), ended: 1 }, score, lane: lane(mine, { waiting: coming ? [{ n: coming, at: 9999, from: 1 }] : [] }) });
  const wins = (a: Partial<TradeSeat>, b: Partial<TradeSeat>, state = last): number | null => {
    const one = game.standing(seats(state, a, b)).winner;
    const other = game.standing(seats(state, b, a)).winner;
    check(one === null ? other === null : other === 1 - one, "the end: the same whichever seat");
    return one;
  };
  check(wins(of(9, 90), of(3, 89)) === 0, "the buzzer: more points win, whatever the stacks");
  check(wins(of(3, 120), of(4, 120)) === 0 && wins(of(3, BF6_CORE_MAX), of(4, BF6_CORE_MAX)) === 0, "the buzzer: level points go to the lower stack, at 200 too");
  check(wins(of(3, 120, 2), of(4, 120)) === 1 && tradeHeight(seats(last, of(3, 120, 2)).seats[0]) === 5, "the buzzer: rows still coming count as landed");
  check(wins(of(3, 120), of(3, 120)) === null, "the buzzer: level on both is a draw");
  const full = { ...of(20, 199), well: { ...mine.well, board: boardOf(20), ended: 2 } };
  check(wins(full, of(3, 0)) === 1 && game.isOver(seats(start, full)), "a full well loses at once, even 199 points ahead");
  check(wins(full, full) === null, "both full on one tick is a draw");
  check(wins(full, { ...full, score: 120 }, { ...last, settle: 1 }) === 0, "and in a round that must be settled it goes by the points");
  let s = start;
  while (!game.isOver(s)) s = drop(s);
  check(s.seats[0].well.ended === 2 && game.standing(s).winner === 1, "a player who only drops loses");

  const late = drop({ ...seats(start, { ...ready(mine, 4), well: { ...ready(mine, 4).well, tick: FULL - 1 } }), tick: FULL - 1 });
  check(game.isOver(late) && late.seats[0].score > 0 && late.seats[0].well.lines === 4 && waitingIn(late.seats[1].lane) === 0, "the buzzer: a clear on the last tick scores, and sends nothing that could never land");

  check([FIELD_SETUP, DECIDER, { ...FIELD_SETUP, mustWin: true as const }].map((setup) => game.init(5, setup).settle).join() === "0,1,1", "extra time: in the last round of a level room, and in a ranked or knockout match; no other");
  const still = { ...mine.well, tick: FULL - 1 };
  const at: BlockzoneTradeState = { ...seats(start, { well: still }, { well: still }), tick: FULL - 1, settle: 1 };
  check(game.isOver(wait({ ...at, settle: 0 }, 1)), "extra time: a level match in any other round is over, a draw");
  let on = wait(at, 1);
  check(!game.isOver(on) && on.extra !== null && on.seats.every((p) => !p.well.ended), "extra time: level at the buzzer plays on");
  on = wait(on, 700);
  check(!game.isOver(on), "extra time: on past Blockzone's own clock");
  for (const seat of [0, 1] as const) {
    const press: Inputs = [null, null];
    press[seat] = event(on.tick + 1, BF_INPUT_DROP);
    const won = game.step(seat ? seats(on, {}, ready(on.seats[1], 1)) : seats(on, ready(on.seats[0], 1)), press);
    check(game.isOver(won) && game.standing(won).winner === seat, `extra time: the next row wins it (seat ${seat})`);
  }
  check(game.runTicks === FULL + T.extraSeconds * 60, "extra time: half a minute at most");
}

/* ---------------------------------------------------------------- 3. Fair */
{
  let mirrored = true;
  let whole = true;
  let fits = true;
  let between = true;
  let brim = true;
  let landings = 0;
  for (const [seed, pair] of [[1, [BOT_SHARP, BOT_SHARP]], [2, [BOT_SHARP, BOT_STEADY]], [3, [BOT_STEADY, BOT_STEADY]], [4, [BOT_SHARP, BOT_SLOW]], [5, [BOT_SHARP, BOT_SHARP]], [6, [BOT_SLOW, BOT_SLOW]]] as const) {
    const orders: number[][] = [[], []];
    const end = play(seed * 101, pair, (was, now, inputs) => {
      mirrored &&= same(mirror(now), game.step(mirror(was), [inputs[1]!, inputs[0]!]));
      whole &&= game.sums(now).every(Number.isInteger);
      now.seats.forEach((p, i) => {
        const old = was.seats[i as 0 | 1];
        fits &&= !!p.well.ended || !!p.well.chain || bfFits(p.well.board, p.well.piece.shape, p.well.piece.turn, p.well.piece.x, p.well.piece.y);
        for (let k = orders[i]!.length; k < p.well.pieces + (p.well.hold >= 0 ? 1 : 0); k++) orders[i]!.push(old.well.queue[0]!);
        if (p.lane.landed <= old.lane.landed) return;
        landings++;
        between &&= p.well.pieces > old.well.pieces || !!old.well.chain || now.tick >= old.lane.waiting[0]!.at + A.grace;
        brim &&= bfStackHeight(p.well.board) <= T.brim;
      });
    });
    const n = Math.min(orders[0]!.length, orders[1]!.length);
    check(n > 5 && same(orders[0]!.slice(0, n), orders[1]!.slice(0, n)), `match ${seed}: both players get the same pieces in the same order`);
    check(same(end, play(seed * 101, pair)), `match ${seed}: played twice it is the same match`);
    check(end.seats.every((p, i) => end.seats[1 - i]!.lane.sent >= p.lane.answered + p.lane.landed + waitingIn(p.lane)), `match ${seed}: nothing came that the other did not send`);
  }
  check(mirrored, "fair: every tick with the seats swapped is the same tick of the swapped match");
  check(whole, "whole: every number that decides play is whole");
  check(fits, "landing: the piece in hand never overlaps the well");
  check(between && brim && landings > 30, `landing: always between two pieces or after the two seconds, never above row ${T.brim} (${landings} landings)`);

  const solo = blockfallGameFor(BLOCKFALL_REV_CASCADE);
  let ticks = 0;
  for (const seed of [3, 4, 5]) {
    const thumb = new BotThumb(seed, BOT_SHARP);
    let own = solo.init(seed);
    let s = game.init(seed, FIELD_SETUP);
    for (;;) {
      const p = thumb.press(own, own.tick + 1);
      const e = p ? event(own.tick + 1, p.k, p.a) : null;
      own = solo.step(own, e);
      s = game.step(s, [e, null]);
      if (solo.isOver(own) || game.isOver(s) || !same({ ...own, pts: 0 }, s.seats[0].well) || s.seats[0].score !== Math.min(200, own.pts!)) break;
      ticks++;
    }
  }
  check(ticks > 3 * 2000, `Blockzone: a well nobody attacks is Blockzone's own run, tick for tick, points and all (${ticks} ticks)`);
}
/** `tradeTurn`, with each hit from the other seat too. */
function mirror(s: BlockzoneTradeState): BlockzoneTradeState {
  const t = tradeTurn(s);
  const turned = (p: TradeSeat): TradeSeat => ({ ...p, lane: { ...p.lane, waiting: p.lane.waiting.map((h) => ({ ...h, from: 1 - h.from })) } });
  return { ...t, seats: [turned(t.seats[0]), turned(t.seats[1])] };
}

/* ---------------------------------------------------------------- 4. Through the server and both phones */

await proveFieldGame(check, { game, bot: (_, seed) => new TradeBot(seed, BOT_STEADY) });
{
  const line = { ms: 40, jitter: 10 };
  const brief = { ...T, seconds: 2 };
  const on = blockzoneTradeWith(brief);
  const other = { ...BOT_SHARP, react: BOT_SHARP.react + 3 };
  let extra = 0;
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const r = await playSim({ game: on, seed, links: [line, line], bots: [new TradeBot(seed, BOT_SHARP, 120, on), new TradeBot(seed + 50, other, 120, on)], setup: DECIDER });
    proveMatch(check, `a deciding round (${seed})`, on, DECIDER, r);
    if (r.row.done!.result!.endTick > 120 && r.row.done!.result!.winner !== null) extra++;
  }
  check(extra > 1, `a deciding round: some of these were level and won in extra time, online (${extra} of 6)`);
  let landed = 0;
  for (const seed of [41, 42, 43]) {
    const bots = [new TradeBot(seed, BOT_SHARP), new TradeBot(seed + 50, BOT_SHARP)] as const;
    // The second player's line stalls for longer than the settling delay; the first's is good.
    const r = await playSim({ game, bots, seed, links: [line, { ms: 120, jitter: 40, stallEvery: 40, stallMs: 900 }] });
    proveMatch(check, `a stalling line (${seed})`, game, FIELD_SETUP, r);
    check(bots[0].corrected === 0, `a stalling line (${seed}): the player on the good line never sees their own well corrected (${bots[0].corrected})`);
    landed += replayFieldRecord(game, seed, FIELD_SETUP, r.row.done!.record!).state.seats[0].lane.landed;
  }
  check(landed > 10, `a stalling line: rows landed on the player on the good one (${landed})`);
}

/* ---------------------------------------------------------------- 5. Both revs, and whole numbers only */

check(fieldGameFor("blockzonelive", 1) === (blockzoneLiveGame as unknown) && fieldGameFor("blockzonelive", 2) === (game as unknown), "both are registered: a stored match finds its own rules");
check(FIELD_SUPPORTED.filter((g) => g.startsWith("blockzonelive@")).at(-1) === "blockzonelive@2", "and the newer is the one a room is dealt");
{
  // Three matches played by rev 1 before this one was written: where they ended, and every number of it.
  const then = [[11, 5400, 2687773861], [12, 5400, 1114655438], [13, 5400, 4060100999]];
  check(same(then.map(([seed]) => { const end = playRev1(seed!, [BOT_SHARP, BOT_STEADY]); return [seed, end.tick, fieldChecksum(blockzoneLiveGame.sums(end))]; }), then), "rev 1: its matches play exactly as they did");
}
const text = readFileSync(join(import.meta.dir, "../src/lib/live/games/blockzone/trade.ts"), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "");
check(!/Math\.random|Date|performance|setTimeout|\d\.\d/.test(text), "rules: no clock, no loose randomness, no fractions");
check(fieldResult(game, start, [1]).winner === 0, "leaving: the one who stays wins");

check.report();
