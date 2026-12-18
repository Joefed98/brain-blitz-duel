/**
 * Five Hands (fiveHandsRev 4 today): real deals and real bot runs for the "today" frames, and the same decks played by a
 * small drafting player for the new version (visible drafting: each turn pick one of two face-up cards; the other is
 * passed to the discard line). The drafting player is a mockup's stand-in, not a skill-band bot: a greedy row-potential
 * reader (strong), or the same with slips (weak). Its runs are built as FhState-shaped records whose deck holds, for each
 * turn played, the picked card first and the passed card second, so main's renderer draws rows and discards as they are.
 */
import { botRun, seedRandom } from "../runs";

const R = "../../../../../";

type Hand = { points: number; name: string };

export async function plan() {
  const fh = (await import(R + "src/lib/arcade/cards/fiveHands")) as Record<string, any>;
  const { rankOf, suitOf } = (await import(R + "src/lib/arcade/cards/cards")) as Record<string, any>;
  const hand = (row: number[], table = 3): Hand => fh.fhRowHand(row, table);

  /* ---------------- today: main's game at fiveHandsRev 4, skill-band bots ---------------- */
  const near = await botRun("fivehands", { bot: "near", dealSeed: 11, every: 30 });
  const elite = await botRun("fivehands", { bot: "perfect", dealSeed: 11 });
  const weak = await botRun("fivehands", { bot: "weak", dealSeed: 23, every: 30 });
  const pickTurn = (run: typeof near, turn: number) => {
    const ticks = Object.keys(run.states).map(Number).sort((a, b) => a - b);
    for (const t of ticks) if ((run.states[t] as any).turn >= turn) return run.states[t];
    return run.states[ticks.at(-1)!];
  };
  const todayPlay = pickTurn(near, 12);
  const todayMoment = pickTurn(near, 7);
  const todayWin = elite.states[elite.lastTick];
  // Today's loss: the buzzer before the rows are done (the weak player at turn 15 when the clock runs out), as main draws
  // a run the buzzer ends (ended 2: the empty slots in red, the plaque).
  const weakMid = pickTurn(weak, 15) as any;
  const todayLoss = { ...weakMid, tick: 3600, ended: 2, finishTick: 0 };

  /* ---------------- new: the drafting player ---------------- */
  const remaining = (seen: Set<number>) => {
    const left: number[] = [];
    for (let c = 0; c < 52; c++) if (!seen.has(c)) left.push(c);
    return left;
  };
  // A row's worth as it may end: its hand now, plus draws (a flush or straight still open), weighed by how far along.
  function potential(row: number[], table: number, seen: Set<number>): number {
    if (row.length >= 5) return hand(row, table).points;
    const h = hand(row, table).points;
    const n = row.length;
    const suits = new Set(row.map((c) => suitOf(c)));
    const ranks = row.map((c) => rankOf(c));
    const left = remaining(seen);
    let draw = 0;
    if (suits.size === 1) {
      const s = row[0]! >= 0 ? suitOf(row[0]) : 0;
      const outs = left.filter((c) => suitOf(c) === s).length;
      if (outs >= 5 - n) draw = Math.max(draw, 35 * (n / 5) ** 1.6 * Math.min(1, outs / (2.5 * (5 - n))));
    }
    const uniq = new Set(ranks);
    if (uniq.size === n) {
      const lo = Math.min(...ranks);
      const hi = Math.max(...ranks);
      if (hi - lo <= 4) draw = Math.max(draw, 30 * (n / 5) ** 1.8 * 0.8);
    }
    // Pairs grow: a pair now with cards to come may become trips or two pair.
    const grow = h > 0 ? h * 0.25 * ((5 - n) / 5) : 0;
    return h + Math.max(draw, grow);
  }
  const rng = (seed: number) => {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  interface Draft {
    deck: number[];
    /** Five rows of five slots, -1 for an empty slot (free placement: any empty slot of any row). */
    rows: number[][];
    turn: number;
    /** For each turn played: which of the two was picked (0 the lower card id, 1 the higher), its row and slot. */
    picks: { pick: number; row: number; slot: number; card: number; passed: number }[];
  }
  const compact = (row: number[]) => row.filter((c) => c >= 0);
  const column = (rows: number[][], k: number) => rows.map((r) => r[k]!);
  /** Free placement: the dealt five go into slot 1 of each row (column 1); each pick into any empty slot. The drafter
   *  weighs the row it improves and, more lightly, the column the slot builds (the bonus column is now its own work). */
  function draft(deck0: number[], o: { turns: number; slip: number; seed: number; lock?: { row: number; slot: number; until: number } }): Draft {
    const r = rng(o.seed);
    const deck = deck0.slice();
    const rows = deck0.slice(0, 5).map((c) => [c, -1, -1, -1, -1]);
    const seen = new Set(deck0.slice(0, 5));
    const picks: Draft["picks"] = [];
    for (let t = 0; t < o.turns && t < 20; t++) {
      const pair = [deck0[5 + 2 * t]!, deck0[6 + 2 * t]!].sort((x, y) => x - y);
      seen.add(pair[0]!);
      seen.add(pair[1]!);
      const options: { v: number; pick: number; row: number; slot: number }[] = [];
      for (const pick of [0, 1]) {
        const card = pair[pick]!;
        for (let row = 0; row < 5; row++) {
          for (let slot = 0; slot < 5; slot++) {
            if (rows[row]![slot]! >= 0) continue;
            if (o.lock && o.lock.row === row && o.lock.slot === slot && t < o.lock.until) continue;
            const rv = potential([...compact(rows[row]!), card], 3, seen) - potential(compact(rows[row]!), 3, seen);
            const col = compact(column(rows, slot));
            const cv = potential([...col, card], 3, seen) - potential(col, 3, seen);
            // Rows fill towards five together: a pick that leaves a row far behind costs a little (time and options).
            const lag = compact(rows[row]!).length - Math.min(...rows.map((x) => compact(x).length));
            options.push({ v: rv + 0.45 * cv - 1.5 * lag, pick, row, slot });
          }
        }
      }
      options.sort((x, y) => y.v - x.v);
      const best = r() < o.slip ? options[Math.floor(r() * options.length)]! : options[0]!;
      const card = pair[best.pick]!;
      const passed = pair[1 - best.pick]!;
      rows[best.row]![best.slot] = card;
      picks.push({ pick: best.pick, row: best.row, slot: best.slot, card, passed });
    }
    return { deck, rows, turn: Math.min(20, o.turns), picks };
  }
  function bestColumn(rows: number[][]) {
    let best = { k: -1, points: 0, name: "" };
    if (rows.some((row) => row.some((c) => c < 0))) return best;
    for (let k = 0; k < 5; k++) {
      const h = hand(column(rows, k), 3);
      if (h.points > best.points || best.k < 0) best = { k, ...h };
    }
    return best;
  }
  /** Joe's split (18 Dec 2026): the five rows 130 (full at 125 hand points), the chosen column 50 (full at 25, three of
   *  a kind), rows of two pair or better 20 (5 each, full at 4 rows). One hand table at every level. */
  function split(rows: number[][], colPts: number) {
    const hands = rows.map((row) => hand(compact(row), 3));
    const rowPts = hands.reduce((s2, h) => s2 + h.points, 0);
    const twoPair = hands.filter((h) => h.points >= 20).length;
    const parts = { rows: Math.floor((130 * Math.min(125, rowPts)) / 125), col: Math.floor((50 * Math.min(25, colPts)) / 25), two: 5 * Math.min(4, twoPair) };
    return { rowPts, twoPair, colPts, parts, total: parts.rows + parts.col + parts.two };
  }
  const deck = (todayPlay as any).deck as number[];
  // Strong drafters over the whole deck: the best of a few weightings (the mockup's stand-in for a strong player).
  const strong = draft(deck, { turns: 20, slip: 0, seed: 5 });
  const col = bestColumn(strong.rows);
  // A rival on the same room deck (same pairs, their own picks and slots): the race / ghost mini-view.
  const rival = draft(deck, { turns: 20, slip: 0.3, seed: 7 });
  const winSplit = split(strong.rows, col.points);
  const weakDeck = (weakMid as any).deck as number[];
  const poor = draft(weakDeck, { turns: 14, slip: 0.6, seed: 9 });
  const poorSplit = split(poor.rows, 0);
  const lvDeck = async (level: "easy" | "hard" | "expert", seed: number) => ((await botRun("fivehands", { level, dealSeed: seed, until: 1 })).states[0] as any).deck as number[];
  const easyDeck = await lvDeck("easy", 31);
  const hardDeck = await lvDeck("hard", 32);
  const expertDeck = await lvDeck("expert", 33);
  const lock = { row: 2, slot: 3, until: 10 };
  const lv = {
    easy: draft(easyDeck, { turns: 8, slip: 0, seed: 1 }),
    normal: draft(deck, { turns: 10, slip: 0, seed: 5 }),
    hard: draft(hardDeck, { turns: 12, slip: 0, seed: 1 }),
    expert: draft(expertDeck, { turns: 9, slip: 0, seed: 1, lock }),
  };
  if (process.env.FH_PROBE) {
    // Reach probe (not part of the mockup): the strong drafter over N shuffled decks, best of 4 weightings.
    const n = Number(process.env.FH_PROBE);
    const totals: number[] = [];
    for (let i = 0; i < n; i++) {
      const r = rng(1000 + i);
      const dk = Array.from({ length: 52 }, (_, j) => j);
      for (let j = 51; j > 0; j--) {
        const q = Math.floor(r() * (j + 1));
        [dk[j], dk[q]] = [dk[q]!, dk[j]!];
      }
      let best = 0;
      for (const sd of [1, 5, 7, 11]) {
        const dd = draft(dk, { turns: 20, slip: 0, seed: sd });
        best = Math.max(best, split(dd.rows, bestColumn(dd.rows).points).total);
      }
      totals.push(best);
    }
    totals.sort((x, y) => x - y);
    console.log("FH_PROBE", n, "decks: 200 on", totals.filter((x) => x >= 200).length, "min", totals[0], "median", totals[n >> 1]);
  }
  void seedRandom;
  return {
    today: { play: todayPlay, moment: todayMoment, win: todayWin, loss: todayLoss, rev: near.rev, nearScore: near.score, eliteScore: elite.score },
    news: { strong, rival, col, winSplit, poor, poorSplit, lv, lock, lvSplits: Object.fromEntries(Object.entries(lv).map(([k, d]) => [k, split(d.rows, 0)])) },
  };
}
