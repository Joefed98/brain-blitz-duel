/**
 * The attack rules, played by 2 to 16 seats (a drawing for Joe, not app code: docs/live/attack/README.md).
 * Each well is Blockzone's own step (blockfallRev 6), imported and unchanged. Whole numbers, seeded, no clock: the same
 * seed and the same presses always play the same match. The three options differ only in `when` rows are sent.
 */
import { BF6_CORE_MAX, BF6_START_SQUARE, BF_W, BLOCKFALL_REV_CASCADE, bf6Init, bf6Resolve, bfFits, bfStackHeight, blockfallGameFor, type BfState } from "@/lib/arcade/blockfall";
import { rngBelow, type ArcadeInputEvent } from "@/lib/arcade/engine";
import { scoresInOrder } from "@/lib/live/crowd/scores";

export type Option = "throw" | "trade" | "bell";
/** The one extra press: throw what you have charged. */
export const INPUT_THROW = 20;

export const KIT = {
  seconds: 90,
  /** Every hit is seen this long before it can land, ticks. */
  warn: 180,
  /** Once due it waits for the piece in hand to lock, this long at most. */
  grace: 120,
  /** The most rows that come up at once, and the ticks before any more may. */
  lump: 4,
  rest: 120,
  /** The most that can wait for one player; anything over is lost. */
  queue: 8,
  /** A hit never lifts a stack above this row, so a hit alone never ends a run. */
  brim: 17,
  /** What clearing 1, 2, 3 or 4 rows at once is worth, to send or to answer with. */
  worth: [0, 0, 1, 2, 4],
  /** Trade: clearing with one piece after another adds this much from the second on. */
  streak: 1,
  /** Throw: the lights, and what a throw of all of them is worth. */
  charge: 6,
  full: 8,
  /** Bell: how often it rings, and the most it sends. */
  bell: 15 * 60,
  bellMost: 4,
} as const;

export interface Lump { rows: number; at: number; from: number }
export interface Seat {
  well: BfState; score: number; waiting: Lump[]; gaps: number; rest: number;
  charge: number; streak: number; since: number; aimed: number; sent: number; cancelled: number; landed: number; out: number;
}
export type Ev =
  | { k: "send"; from: number; to: number; rows: number; big?: boolean }
  | { k: "cancel"; seat: number; rows: number; left: number }
  | { k: "land"; seat: number; rows: number; from: number }
  | { k: "clear"; seat: number; rows: number }
  | { k: "bell"; level: boolean }
  | { k: "out"; seat: number };
export interface Match { option: Option; tick: number; seats: Seat[]; ev: Ev[]; over: boolean }

const zone = blockfallGameFor(BLOCKFALL_REV_CASCADE);
const LEVEL = { gravityPct: 100, lockDelay: 30, previews: 3, startMin: 0, startMax: 0, startGaps: 0, startRowMax: 0 };
export const waitingOf = (s: Seat): number => s.waiting.reduce((n, w) => n + w.rows, 0);

export function newMatch(option: Option, seats: number, seed: number): Match {
  const seat = (): Seat => ({ well: { ...bf6Init(seed), lv6: LEVEL }, score: 0, waiting: [], gaps: (seed ^ 0x51c3a7d9) | 0, rest: 0, charge: 0, streak: 0, since: 0, aimed: 0, sent: 0, cancelled: 0, landed: 0, out: 0 });
  return { option, tick: 0, seats: Array.from({ length: seats }, seat), ev: [], over: false };
}

/** Who a player's next hit goes to: whoever still in has had the fewest rows aimed at them, then the next seat round. */
export function targetOf(m: Match, me: number): number {
  let best = -1;
  for (let i = 1; i < m.seats.length; i++) {
    const j = (me + i) % m.seats.length;
    if (!m.seats[j]!.out && (best < 0 || m.seats[j]!.aimed < m.seats[best]!.aimed)) best = j;
  }
  return best;
}

/** Rows cleared since the last bell, less the middle player's (with two, the other's). Below nothing: that many rows are coming. */
export function bellLead(m: Match, seat: number): number {
  const all = m.seats.filter((s) => !s.out).map((s) => s.since).sort((a, b) => b - a);
  return m.seats[seat]!.since - (all[Math.floor((all.length - 1) / 2)] ?? 0);
}

function cancel(s: Seat, n: number): { s: Seat; used: number } {
  let left = n;
  const waiting = s.waiting.flatMap((w) => { const take = Math.min(left, w.rows); left -= take; return take === w.rows ? [] : [{ ...w, rows: w.rows - take }]; });
  return { s: { ...s, waiting, cancelled: s.cancelled + n - left }, used: n - left };
}

function land(s: Seat, rows: number): Seat {
  const gap = rngBelow(s.gaps, BF_W), { board, piece } = s.well;
  const row = Array.from({ length: BF_W }, (_, x) => (x === gap.value ? 0 : BF6_START_SQUARE));
  const raised = [...board.slice(rows * BF_W), ...Array.from({ length: rows }, () => row).flat()];
  let y = piece.y;
  while (!bfFits(raised, piece.shape, piece.turn, piece.x, y)) y--;
  return { ...s, well: { ...s.well, board: raised, piece: { ...piece, y } }, gaps: gap.state, landed: s.landed + rows };
}

export type In = { k: number; a: number } | null;
export function step(m: Match, inputs: readonly In[]): Match {
  if (m.over) return { ...m, ev: [] };
  const tick = m.tick + 1, full = KIT.seconds * 60, last = tick >= full, ev: Ev[] = [];
  const sends: { from: number; rows: number; big?: boolean }[] = [];
  const seats = m.seats.map((p, i) => {
    if (p.out) return p;
    const input = inputs[i] ?? null, before = p.well, thrown = input?.k === INPUT_THROW;
    let well = zone.step(before, thrown || !input ? null : ({ t: tick, k: input.k, a: input.a, b: 0, c: 0 } as unknown as ArcadeInputEvent));
    if (last && !well.ended) well = { ...bf6Resolve(well), ended: 1 };
    const all = well.lines - before.lines, direct = all - ((well.chained ?? 0) - (before.chained ?? 0));
    let s: Seat = { ...p, well: { ...well, pts: 0 }, score: Math.min(BF6_CORE_MAX, p.score + (well.pts ?? 0)) };
    const answer = (n: number): number => { const r = cancel(s, n); s = r.s; if (r.used) ev.push({ k: "cancel", seat: i, rows: r.used, left: waitingOf(s) }); return r.used; };
    if (all > 0) {
      ev.push({ k: "clear", seat: i, rows: all });
      // Throw: a row cleared takes off a row that is coming, and only otherwise lights a light.
      if (m.option === "throw") { const used = answer(all); s = { ...s, charge: Math.min(KIT.charge, s.charge + all - used) }; }
      else {
        const streak = direct && m.option === "trade" ? s.streak + 1 : s.streak;
        const worth = direct ? (KIT.worth[direct] ?? 0) + (streak > 1 ? KIT.streak : 0) : 0, used = answer(worth);
        s = { ...s, streak };
        if (m.option === "bell") s = { ...s, since: s.since + all };
        else if (worth > used) sends.push({ from: i, rows: worth - used });
      }
    }
    // A piece placed without a clear ends the streak.
    if (well.pieces > before.pieces && !direct) s = { ...s, streak: 0 };
    if (thrown && s.charge && !s.well.ended) {
      const big = s.charge >= KIT.charge, rows = big ? KIT.full : s.charge;
      s = { ...s, charge: 0 };
      sends.push({ from: i, rows, big });
    }
    const next = s.waiting[0];
    if (next && next.at <= tick && s.rest <= tick && !s.well.ended && !s.well.chain && (s.well.pieces > before.pieces || !!before.chain || tick >= next.at + KIT.grace)) {
      const rows = Math.min(next.rows, KIT.lump, KIT.brim - bfStackHeight(s.well.board));
      if (rows > 0) {
        s = { ...land(s, rows), rest: tick + KIT.rest, waiting: rows === next.rows ? s.waiting.slice(1) : [{ ...next, rows: next.rows - rows }, ...s.waiting.slice(1)] };
        ev.push({ k: "land", seat: i, rows, from: next.from });
      }
    }
    if (s.well.ended === 2) { s = { ...s, out: tick, waiting: [] }; ev.push({ k: "out", seat: i }); }
    return s;
  });
  let next: Match = { ...m, tick, seats, ev, over: false };
  const receive = (to: number, from: number, rows: number, big?: boolean): void => {
    const s = next.seats[to]!, fits = Math.min(rows, KIT.queue - waitingOf(s));
    const list = next.seats.slice();
    list[to] = { ...s, aimed: s.aimed + rows, waiting: fits > 0 ? [...s.waiting, { rows: fits, at: tick + KIT.warn, from }] : s.waiting };
    if (from >= 0) list[from] = { ...list[from]!, sent: list[from]!.sent + rows };
    next = { ...next, seats: list };
    ev.push({ k: "send", from, to, rows, ...(big ? { big } : {}) });
  };
  if (!last) for (const s of sends) { const to = targetOf(next, s.from); if (to >= 0) receive(to, s.from, s.rows, s.big); }
  if (m.option === "bell" && !last && tick % KIT.bell === 0) {
    const leads = seats.map((s, i) => (s.out ? 0 : bellLead(next, i)));
    ev.push({ k: "bell", level: leads.every((n) => n >= 0) });
    const top = seats.reduce((b, s, i) => (!s.out && (b < 0 || s.since > seats[b]!.since) ? i : b), -1);
    leads.forEach((n, i) => { if (n < 0) receive(i, top, Math.min(KIT.bellMost, -n)); });
    next = { ...next, seats: next.seats.map((s) => ({ ...s, since: 0 })) };
  }
  const left = seats.filter((s) => !s.out).length;
  return { ...next, over: last || left <= 1 };
}

/** Places (1 is best): still in beats out, later out beats earlier; then points, then the lower stack. */
export function places(m: Match): number[] {
  const key = (s: Seat): number[] => [s.out ? s.out : 1e9, s.score, -(bfStackHeight(s.well.board) + waitingOf(s))];
  const cmp = (a: Seat, b: Seat): number => { const x = key(a), y = key(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return y[i]! - x[i]!; return 0; };
  return m.seats.map((s) => 1 + m.seats.filter((o) => cmp(o, s) < 0).length);
}
/** The round's scores: each player's own Blockzone points, handed out in finishing order (the live rule already on main). */
export const roundScores = (m: Match): number[] => scoresInOrder(m.seats.map((s) => s.score), places(m));
