/**
 * Blockzone versus, its rules on their own (docs/live/games/blockzone.md): part 1 of live-blockzone-check, which calls it.
 * Every expected number is read from tuning.ts, so tuning the game does not break it.
 */
import {
  BF6_CORE_MAX, BF_INPUT_DROP, BF_INPUT_HOLD, BF_INPUT_MOVE, BF_INPUT_SOFT, BF_INPUT_TURN, BF_ROWS, BF_W, BF_ZONE_RUN_TICKS, BLOCKFALL_REV_CASCADE, bfFits, bfStackHeight,
  blockfallGameFor, type BfState,
} from "../src/lib/arcade/blockfall";
import { rngBelow, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { FIELD_SETUP, fieldResult, type FieldGame, type FieldResult, type FieldSetup } from "../src/lib/live/field/game";
import {
  BLOCKZONE_LIVE_SENT_SQUARE, blockzoneLiveGame as game, blockzoneLiveHeight, blockzoneLiveSwap, blockzoneLiveWith, waitingRows, type BlockzoneLiveState,
  type BlockzoneSeat,
} from "../src/lib/live/games/blockzone/game";
import { BLOCKZONE_LIVE_TUNING as T } from "../src/lib/live/games/blockzone/tuning";
import { BOT_SHARP, BOT_SLOW, BOT_STEADY, BotThumb, type BotSkill } from "./live-blockzone-bot";

type Check = (ok: boolean, message: string) => void;
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const event = (t: number, k: number, a = 0): ArcadeInputEvent => ({ t, k, a, b: 0, c: 0, d: 0 });
type Inputs = (ArcadeInputEvent | null)[];
const FULL = T.seconds * 60;
const resultOf = (s: BlockzoneLiveState): FieldResult => fieldResult(game, s, []);
const scoresOf = (s: BlockzoneLiveState): number[] => [0, 1].map((seat) => game.score(resultOf(s), seat));

/** A match of two scripted players, or of random presses (`null`), looked at on every tick. */
export function playLocal(seed: number, skills: readonly (BotSkill | null)[], look?: (before: BlockzoneLiveState, after: BlockzoneLiveState, inputs: Inputs) => void, on: FieldGame<BlockzoneLiveState> = game, setup: FieldSetup = FIELD_SETUP): BlockzoneLiveState {
  const thumbs = skills.map((skill, i) => (skill ? new BotThumb(seed * 7 + i * 13 + 1, skill) : null));
  let rng = seed;
  const wild = (t: number): ArcadeInputEvent | null => {
    const roll = rngBelow(rng, 90);
    const by = rngBelow(roll.state, 9);
    rng = by.state;
    const kinds = [[BF_INPUT_MOVE, by.value - 4], [BF_INPUT_MOVE, 4 - by.value], [BF_INPUT_TURN, by.value % 2 ? 1 : -1], [BF_INPUT_DROP, 0], [BF_INPUT_HOLD, 0], [BF_INPUT_SOFT, by.value % 2]] as const;
    const press = kinds[roll.value];
    return press ? event(t, press[0], press[1]) : null;
  };
  let s = on.init(seed, setup);
  while (!on.isOver(s)) {
    const t = s.tick + 1;
    const inputs = thumbs.map((thumb, i) => {
      if (!thumb) return wild(t);
      const p = thumb.press(s.seats[i as 0 | 1].well, t);
      return p ? event(t, p.k, p.a) : null;
    });
    const after = on.step(s, inputs);
    look?.(s, after, inputs);
    s = after;
  }
  return s;
}

/** A seat about to clear `n` rows with one drop: the bottom `n` rows are full but for the last column, under a standing bar. */
function ready(p: BlockzoneSeat, n: number): BlockzoneSeat {
  const board = new Array<number>(BF_ROWS * BF_W).fill(0);
  for (let y = BF_ROWS - n; y < BF_ROWS; y++) for (let x = 0; x < BF_W - 1; x++) board[y * BF_W + x] = 1;
  return { ...p, well: { ...p.well, board, piece: { shape: 0, turn: 1, x: BF_W - 3, y: 2 } } };
}
const withSeats = (s: BlockzoneLiveState, a: Partial<BlockzoneSeat>, b: Partial<BlockzoneSeat> = {}): BlockzoneLiveState => ({ ...s, seats: [{ ...s.seats[0], ...a }, { ...s.seats[1], ...b }] });
const drop = (s: BlockzoneLiveState): BlockzoneLiveState => game.step(s, [event(s.tick + 1, BF_INPUT_DROP), null]);
/** Quiet ticks; the wells are emptied of time passing by nothing but gravity. */
const wait = (s: BlockzoneLiveState, ticks: number): BlockzoneLiveState => {
  for (let i = 0; i < ticks; i++) s = game.step(s, [null, null]);
  return s;
};
const boardOf = (rows: number): number[] => Array.from({ length: BF_ROWS * BF_W }, (_, c) => (Math.floor(c / BF_W) >= BF_ROWS - rows && c % BF_W < BF_W - 1 ? 1 : 0));

export function checkRules(check: Check, report: string[]): void {
  /* Whole matches: scripted against scripted, and random presses. */
  let mirrored = true;
  let whole = true;
  let kept = true;
  let fits = true;
  let capped = true;
  let past200 = 0;
  let landings = 0;
  let clears = 0;
  let onTime = true;
  const gapsSeen = new Set<string>();
  const kinds: [string, BotSkill | null, BotSkill | null, number][] = [["sharp v sharp", BOT_SHARP, BOT_SHARP, 6], ["sharp v steady", BOT_SHARP, BOT_STEADY, 6], ["steady v slow", BOT_STEADY, BOT_SLOW, 4], ["random presses", null, null, 8]];
  for (const [name, a, b, count] of kinds) {
    const sum = { won: [0, 0, 0], out: 0, sent: 0, landed: 0, rows: 0 };
    for (let seed = 1; seed <= count; seed++) {
      const orders: number[][] = [[], []];
      const end = playLocal(seed * 101, [a, b], (before, after, inputs) => {
        mirrored &&= same(blockzoneLiveSwap(after), game.step(blockzoneLiveSwap(before), [inputs[1]!, inputs[0]!]));
        whole &&= game.sums(after).every(Number.isInteger);
        after.seats.forEach((p, i) => {
          const was = before.seats[i]!;
          const other = after.seats[1 - i]!;
          kept &&= other.sent === p.cancelled + p.landed + waitingRows(p);
          fits &&= !!p.well.ended || !!p.well.chain || bfFits(p.well.board, p.well.piece.shape, p.well.piece.turn, p.well.piece.x, p.well.piece.y);
          capped &&= p.score >= was.score && p.score <= BF6_CORE_MAX;
          if (was.score === BF6_CORE_MAX) past200++;
          clears += p.well.lines - was.well.lines;
          // The order pieces leave the queue in, whatever is held.
          for (let k = orders[i]!.length; k < p.well.pieces + (p.well.hold >= 0 ? 1 : 0); k++) orders[i]!.push(was.well.queue[0]!);
          if (p.landed > was.landed) {
            landings++;
            onTime &&= was.waiting.length > 0 && was.waiting[0]!.at <= after.tick && (was.waiting[0]!.at === after.tick || !!was.well.chain);
            const floor = p.well.board.slice(-BF_W);
            gapsSeen.add(String(floor.indexOf(0)));
          } else onTime &&= p.well.ended !== 0 || !!p.well.chain || !p.waiting.length || p.waiting[0]!.at > after.tick;
        });
      });
      const n = Math.min(orders[0]!.length, orders[1]!.length);
      check(n > 5 && same(orders[0]!.slice(0, n), orders[1]!.slice(0, n)), `${name} ${seed}: both players get the same pieces in the same order`);
      check(same(end, playLocal(seed * 101, [a, b])), `${name} ${seed}: played twice it is the same match`);
      const r = resultOf(end);
      const [p, q] = end.seats;
      if (end.tick < FULL) {
        sum.out++;
        check([p, q].filter((x) => x.well.ended === 2).length >= 1 && (r.winner === null) === (p.well.ended === 2 && q.well.ended === 2), `${name} ${seed}: a match that ends early ended on a topped-out well`);
        if (r.winner !== null) check(end.seats[r.winner]!.well.ended !== 2, `${name} ${seed}: the one who topped out loses`);
      } else check(r.endTick === FULL && !p.well.chain && !q.well.chain, `${name} ${seed}: at the buzzer both wells are settled`);
      check(scoresOf(end).every((n) => Number.isInteger(n) && n >= 0 && n <= 200), `${name} ${seed}: no score above 200`);
      sum.won[r.winner ?? 2]!++;
      for (const x of end.seats) {
        sum.sent += x.sent;
        sum.landed += x.landed;
        sum.rows += x.well.lines;
      }
    }
    report.push(`${name.padEnd(15)} ${count} matches: won ${sum.won.slice(0, 2).join("-")}${sum.won[2] ? `, ${sum.won[2]} drawn` : ""}, ${sum.out} topped out; a player clears ${(sum.rows / 2 / count).toFixed(0)} rows, sends ${(sum.sent / 2 / count).toFixed(1)}, ${(sum.landed / 2 / count).toFixed(1)} land on them`);
  }
  check(mirrored, "fair: every tick with the seats swapped is the same tick of the swapped match");
  check(whole, "whole: every number that decides play is whole");
  check(kept, "queue: every row sent is waiting, cancelled or landed, on every tick");
  check(fits, "landing: the falling piece never overlaps the well");
  check(capped && past200 > 0, `score: never goes down or above 200, and a match goes on past it (${past200} ticks at 200)`);
  check(onTime && landings > 30, `landing: rows land the tick their warning is up, or as soon as a clear has played out (${landings} landings)`);
  check(clears > 500 && gapsSeen.size > 5, `the matches above have clears and gaps in many columns (${clears}, ${gapsSeen.size})`);

  /* One clear at a time. */
  const start = game.init(5, FIELD_SETUP);
  for (const n of [1, 2, 3, 4] as const) {
    const sent = drop(withSeats(start, ready(start.seats[0], n)));
    check(waitingRows(sent.seats[1]) === T.sends[n] && sent.seats[0].sent === T.sends[n] && sent.seats[1].waiting.every((w) => w.at === sent.tick + T.warnTicks), `send: ${n} at once sends ${T.sends[n]}, ${T.warnTicks} ticks away`);
    for (const waiting of [1, 3, 6]) {
      const queue = [{ rows: 1, at: 900 }, ...(waiting > 1 ? [{ rows: waiting - 1, at: 901 }] : [])];
      const s = drop(withSeats(start, { ...ready(start.seats[0], n), waiting: queue }));
      const used = Math.min(waiting, T.cancels[n]);
      check(waitingRows(s.seats[0]) === waiting - used && s.seats[0].cancelled === used && waitingRows(s.seats[1]) === Math.max(0, T.sends[n] - used), `cancel: ${n} at once with ${waiting} waiting cancels ${used} and sends the rest`);
      if (used && used < waiting) check(s.seats[0].waiting[0]!.at === 901, "cancel: the oldest rows go first, and what is left keeps its time");
    }
  }
  check(waitingRows(game.step(start, [event(1, BF_INPUT_DROP), null]).seats[1]) === 0, "send: a placement that clears nothing sends nothing");
  const four = 4;
  {
    // Cancelled on the very tick it was due to land.
    const due = drop(withSeats(start, { ...ready(start.seats[0], four), waiting: [{ rows: T.cancels[four], at: 1 }] }));
    check(due.seats[0].landed === 0 && !due.seats[0].waiting.length, "cancel: a clear on the last tick of the warning still counts");
    // Rows due while a clear plays out wait for it.
    let s = drop(withSeats(start, { ...ready(start.seats[0], 1), waiting: [{ rows: 6, at: 3 }] }));
    let early = false;
    while (s.seats[0].well.chain) {
      early ||= s.seats[0].landed > 0;
      s = wait(s, 1);
    }
    check(!early && s.seats[0].landed === 6 - Math.min(6, T.cancels[1]), "landing: rows due while a clear plays out land when it is done");
  }
  {
    // A landing: the stack goes up as it was, full rows but for one gap come in under it, and the piece keeps its column.
    const s = withSeats(start, { well: { ...start.seats[0].well, board: boardOf(5) }, waiting: [{ rows: 3, at: 2 }] });
    const after = wait(s, 2).seats[0];
    const bottom = [0, 1, 2].map((r) => after.well.board.slice((BF_ROWS - 1 - r) * BF_W, (BF_ROWS - r) * BF_W));
    check(after.landed === 3 && bfStackHeight(after.well.board) === 8 && same(after.well.board.slice(0, (BF_ROWS - 3) * BF_W), boardOf(5).slice(3 * BF_W)), "landing: the stack goes up by exactly the rows that land");
    check(bottom.every((row) => row.filter((v) => v === BLOCKZONE_LIVE_SENT_SQUARE).length === BF_W - 1 && same(row, bottom[0])), "landing: each row is full but for one gap, the same in one attack");
    check(after.well.piece.x === start.seats[0].well.piece.x, "landing: the falling piece keeps its column");
    // The nth landing has the same gap for either player, whenever each comes.
    const gapsOf = (seat: 0 | 1, every: number): number[] => {
      let m = withSeats(start, {}, {});
      return Array.from({ length: 8 }, (_, k) => {
        const seats = [...m.seats] as [BlockzoneSeat, BlockzoneSeat];
        seats[seat] = { ...seats[seat], well: { ...start.seats[0].well, tick: m.tick }, waiting: [{ rows: 1 + (k % 3), at: m.tick + every }] };
        m = wait({ ...m, seats }, every);
        return m.seats[seat].well.board.slice(-BF_W).indexOf(0);
      });
    };
    check(same(gapsOf(0, 7), gapsOf(1, 23)) && new Set(gapsOf(0, 7)).size > 2, `landing: the nth landing has the same gap for either player (${gapsOf(0, 7).join(" ")})`);
    // A piece resting on the stack rides up with it.
    const low = { shape: 1, turn: 0, x: 0, y: BF_ROWS - 7 };
    const ridden = wait(withSeats(start, { well: { ...start.seats[0].well, board: boardOf(5), piece: low }, waiting: [{ rows: 3, at: 1 }] }), 1).seats[0];
    check(ridden.well.piece.y === low.y - 3 && !ridden.well.ended, "landing: a piece on the stack rides up with it");
    // Pushed out of the top.
    const high = withSeats(start, { well: { ...start.seats[0].well, board: boardOf(BF_ROWS - 3), piece: { shape: 1, turn: 0, x: 0, y: 0 } }, waiting: [{ rows: 4, at: 1 }] });
    const lost = wait(high, 1);
    check(game.isOver(lost) && resultOf(lost).winner === 1 && resultOf(lost).endTick === 1, "top out: squares pushed out of the top end the match, and that player loses");
    const both = wait(withSeats(high, {}, { well: high.seats[0].well, waiting: high.seats[0].waiting }), 1);
    check(game.isOver(both) && resultOf(both).winner === null, "top out: both on one tick is a draw");
  }
  {
    // A blocked entry, as in Blockzone.
    let s = start;
    while (!game.isOver(s)) s = drop(s);
    check(s.seats[0].well.ended === 2 && resultOf(s).winner === 1, "top out: a player who only drops loses");
    const idle = wait(start, FULL);
    check(game.isOver(idle) && resultOf(idle).winner === null && same(scoresOf(idle), [0, 0]), "nobody plays: a draw, and nobody scores");
  }
  {
    // The buzzer.
    const last = { ...start, tick: FULL };
    const of = (rows: number, over: Partial<BlockzoneSeat> = {}, well: Partial<BfState> = {}): Partial<BlockzoneSeat> => ({ well: { ...start.seats[0].well, board: boardOf(rows), ended: 1, ...well }, ...over });
    const wins = (a: Partial<BlockzoneSeat>, b: Partial<BlockzoneSeat>): number | null => {
      const one = resultOf(withSeats(last, a, b)).winner;
      const other = resultOf(withSeats(last, b, a)).winner;
      check(one === null ? other === null : other === 1 - one, "buzzer: the same whichever seat");
      return one;
    };
    check(wins(of(3), of(4)) === 0, "buzzer: the lower stack wins");
    check(wins(of(3, { waiting: [{ rows: 2, at: 9999 }] }), of(4)) === 1, "buzzer: rows still waiting count as landed");
    check(blockzoneLiveHeight(withSeats(last, of(3, { waiting: [{ rows: 2, at: 9999 }] })).seats[0]) === 5, "buzzer: a stack's height with rows waiting");
    check(wins(of(3), of(3)) === null, "buzzer: level is a draw");
    check(wins(of(3, {}, { lines: 9 }), of(3, {}, { lines: 8 })) === null, "buzzer: level points and stacks are a draw, whoever cleared more rows");
    check(wins(of(3, { score: BF6_CORE_MAX }, { lines: 80 }), of(3, { score: BF6_CORE_MAX }, { lines: 70 })) === null, "buzzer: both on 200 with level stacks is a draw");
    if (T.buzzer === "points") check(wins(of(9, { score: 90 }), of(3, { score: 89 })) === 0, "buzzer: more points win");
    // Joe's rule (24 Dec 2026): more points win; level points go to the lower stack; topping out loses at once.
    if (T.buzzer === "points") {
      check(wins(of(9, { score: 121 }), of(3, { score: 120 })) === 0, "buzzer: more points win, even with the higher stack");
      check(wins(of(3, { score: 120 }), of(4, { score: 120 })) === 0, "buzzer: level points go to the lower stack");
      check(wins(of(3, { score: 120 }, { lines: 5 }), of(4, { score: 120 }, { lines: 30 })) === 0, "buzzer: level points go to the lower stack, however many rows each cleared");
      check(wins(of(3, { score: 120, waiting: [{ rows: 2, at: 9999 }] }), of(4, { score: 120 })) === 1, "buzzer: on level points, rows still waiting count as landed");
      check(wins(of(3, { score: BF6_CORE_MAX }), of(4, { score: BF6_CORE_MAX })) === 0, "buzzer: two players at 200 are level on points, and the lower stack wins");
    }
    {
      // Ahead by any margin, a player who tops out loses there and then.
      const full = { well: { ...start.seats[0].well, board: boardOf(BF_ROWS - 3), piece: { shape: 1, turn: 0, x: 0, y: 0 } }, score: 199, waiting: [{ rows: 4, at: 1 }] };
      for (const seat of [0, 1] as const) {
        const end = wait(seat ? withSeats(start, {}, full) : withSeats(start, full), 1);
        check(game.isOver(end) && end.tick === 1 && resultOf(end).winner === 1 - seat && resultOf(end).points[seat] === 199, `top out: ends the match at once and loses it, even 199 points ahead (seat ${seat})`);
      }
    }
    for (const [buzzer, first] of [["stack", 1], ["points", 0]] as const) {
      const on = blockzoneLiveWith({ ...T, buzzer });
      const by = (a: Partial<BlockzoneSeat>, b: Partial<BlockzoneSeat>): number | null => on.standing(withSeats(last, a, b)).winner;
      check(by(of(9, { score: 90 }), of(3, { score: 89 })) === first && by(of(3, { score: 200 }), of(4, { score: 200 })) === 0 && by(of(3, {}, { lines: 8 }), of(3, {}, { lines: 9 })) === null, `buzzer: set to "${buzzer}", it compares that first, then the stack, and nothing after`);
    }
    // A clear made on the last tick plays out, scores and sends.
    const late = drop({ ...withSeats(start, ready(start.seats[0], four)), tick: FULL - 1, seats: [{ ...ready(start.seats[0], four), well: { ...ready(start.seats[0], four).well, tick: FULL - 1 } }, start.seats[1]] });
    check(game.isOver(late) && late.seats[0].well.lines === four && late.seats[0].score > 0 && waitingRows(late.seats[1]) === T.sends[four] && !late.seats[0].well.chain, "buzzer: a clear made on the last tick plays out, scores and sends");
  }

  {
    // A ranked or knockout match: level at the buzzer plays on, and the next row cleared wins.
    const ranked: FieldSetup = { ...FIELD_SETUP, mustWin: true };
    const level = game.init(5, ranked);
    // The room's own last level round means nothing here (Joe, 24 Dec 2026): friendly is a draw, ranked and knockout are not.
    check(game.init(5, { ...FIELD_SETUP, decider: true }).mustWin === 0 && level.mustWin === 1, "must win: read from the match being ranked or knockout, not from the room's score");
    const still = { ...level.seats[0].well, tick: FULL - 1 };
    const at: BlockzoneLiveState = { ...level, tick: FULL - 1, seats: [{ ...level.seats[0], well: still }, { ...level.seats[1], well: still }] };
    let s = wait(at, 1);
    check(!game.isOver(s) && s.extra !== null && s.seats.every((p) => !p.well.ended), "must win: level at the buzzer plays on");
    check(game.isOver(wait({ ...at, mustWin: 0 }, 1)), "must win: any other match level at the buzzer is over, a draw");
    s = wait(s, 700);
    check(!game.isOver(s), "must win: extra time runs on past Blockzone's own clock");
    for (const seat of [0, 1] as const) {
      const seats = [...s.seats] as [BlockzoneSeat, BlockzoneSeat];
      seats[seat] = ready(seats[seat], 1);
      const won = game.step({ ...s, seats }, seat ? [null, event(s.tick + 1, BF_INPUT_DROP)] : [event(s.tick + 1, BF_INPUT_DROP), null]);
      check(game.isOver(won) && resultOf(won).winner === seat, `must win: the next row cleared wins (seat ${seat})`);
    }
    {
      // Both on 200 with level stacks: a draw in a friendly match, the next row cleared in a ranked or knockout one.
      const full = at.seats.map((p) => ({ ...p, score: BF6_CORE_MAX })) as [BlockzoneSeat, BlockzoneSeat];
      const friendly = wait({ ...at, mustWin: 0, seats: full }, 1);
      check(game.isOver(friendly) && resultOf(friendly).winner === null && same(resultOf(friendly).points, [200, 200]), "friendly: both on 200 with level stacks is a draw");
      const on = wait({ ...at, seats: full }, 1);
      check(!game.isOver(on), "must win: both on 200 with level stacks plays on");
      const won = game.step({ ...on, seats: [on.seats[0], ready(on.seats[1], 1)] }, [null, event(on.tick + 1, BF_INPUT_DROP)]);
      check(game.isOver(won) && resultOf(won).winner === 1 && same(resultOf(won).points, [200, 200]), "must win: and the next row cleared wins it at 200 each");
    }
    {
      // A row cleared on the last tick is in the comparison at the buzzer. If that is level, it doesn't also win extra time.
      const clearing = { ...ready(at.seats[0], 1), well: { ...ready(at.seats[0], 1).well, tick: FULL - 1 } };
      const press = [event(FULL, BF_INPUT_DROP), null];
      const alone = game.step({ ...at, mustWin: 0, seats: [clearing, at.seats[1]] }, press).seats;
      const other = { ...at.seats[1], score: alone[0].score, well: { ...still, board: boardOf(blockzoneLiveHeight(alone[0]) - waitingRows(alone[1])) } };
      let on = game.step({ ...at, seats: [clearing, other] }, press);
      check(alone[0].score > 0 && !game.isOver(on) && on.extra !== null, "must win: level through a row cleared on the last tick plays on");
      on = wait(on, 40);
      check(!game.isOver(on), "must win: and that row doesn't win extra time as well");
    }
    const ahead = game.step({ ...at, seats: [at.seats[0], { ...at.seats[1], well: { ...still, board: boardOf(2) } }] }, [null, null]);
    check(game.isOver(ahead) && resultOf(ahead).winner === 0, "must win: ahead at the buzzer wins at once");
    // Whole ranked matches between scripted players, short so that some are level.
    const brief = blockzoneLiveWith({ ...T, seconds: 2 });
    let extra = 0;
    let decided = 0;
    let fair = true;
    for (let seed = 1; seed <= 12; seed++) {
      const end = playLocal(seed, [BOT_SHARP, BOT_SHARP], (before, after, inputs) => (fair &&= same(blockzoneLiveSwap(after), brief.step(blockzoneLiveSwap(before), [inputs[1]!, inputs[0]!]))), brief, ranked);
      if (end.extra) extra++;
      if (brief.standing(end).winner !== null) decided++;
    }
    check(fair && extra > 2 && decided >= 11, `must win: extra time is the same whichever seat, and nearly always finds a winner (${extra} of 12 went to it, ${decided} decided)`);
    check(game.runTicks === FULL + T.extraSeconds * 60, "must win: the longest match counts extra time");
  }

  /* Blockzone itself: with nobody attacking, a well here is Blockzone's own run, tick for tick, to its 200 or its end. */
  if (T.gravityPct === 100 && T.lockTicks === 30) {
    const solo = blockfallGameFor(BLOCKFALL_REV_CASCADE);
    let matched = 0;
    let points = true;
    for (const seed of [3, 4, 5]) {
      const thumb = new BotThumb(seed, BOT_SHARP);
      let own = solo.init(seed);
      let s = game.init(seed, FIELD_SETUP);
      while (!solo.isOver(own) && !game.isOver(s)) {
        const p = thumb.press(own, own.tick + 1);
        const e = p ? event(own.tick + 1, p.k, p.a) : null;
        own = solo.step(own, e);
        s = game.step(s, [e, null]);
        if (solo.isOver(own)) break;
        if (!same({ ...own, pts: 0 }, { ...s.seats[0].well })) break;
        points &&= s.seats[0].score === Math.min(200, own.pts!);
        matched++;
      }
    }
    check(points && matched > 3 * 2000, `Blockzone: an unattacked well is Blockzone's own run, tick for tick, points and all (${matched} ticks)`);
  }
  check(T.seconds * 60 <= BF_ZONE_RUN_TICKS, "tuning: the match is no longer than Blockzone's own clock");
  check([T.sends, T.cancels].every((t) => t.length === 5 && t[0] === 0 && t.every((n) => Number.isInteger(n) && n >= 0)) && Number.isInteger(T.warnTicks), "tuning: whole numbers of rows and ticks");
}

if (import.meta.main) {
  const failures: string[] = [];
  let passes = 0;
  const report: string[] = [];
  checkRules((ok, m) => (ok ? passes++ : failures.push(m)), report);
  console.log(report.join("\n"));
  console.log(failures.length ? `FAIL\n${failures.join("\n")}` : `PASS ${passes}`, Math.round(performance.now()), "ms");
}
