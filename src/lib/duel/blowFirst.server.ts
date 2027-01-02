/**
 * Who Blows First's deal (blowRev 1, 27 Dec 2026), server only. One call builds the whole run from the room seed (the
 * caller salts it by type, generate.server.ts `gameSeed`), so every player gets the same bombs in the same order.
 *
 * A deal is kept only when the patient run (every bomb cut on its last beat, one tap at a time) plays it clean through the
 * same rules the grade uses: never more than the level's `stack` on one beat, done by BLOW_DONE_BY, no shield lost, which
 * is the 200. It must also hold enough traps: cuts where the bomb nearest its end is not the next to blow, so reading the
 * numbers without their rates never works. Its calls (two ringed bombs, name the earlier) are picked from the moments the
 * patient run meets: spread over the run, never two at once, never on a beat that is already full, always between bombs that
 * blow on different beats, and mixed so that no habit names them all (the left one, the right one, the nearer number, the
 * further one, the quicker one). Integers only; no Math.random.
 *
 * blowRev 2 (30 Dec 2026) deals the same bombs and calls from the same seed; only the late grace differs (blowFirst.ts).
 */
import {
  BLOW_BEATS,
  BLOW_CALL_SHUT,
  BLOW_CEILING,
  BLOW_CLIMB,
  BLOW_DONE_BY,
  BLOW_DROP,
  BLOW_HALF,
  BLOW_LOAD_MS,
  BLOW_REV,
  BLOW_TIME_MS,
  blowAdvance,
  blowBeatAt,
  blowLeft,
  blowLive,
  blowPartner,
  blowStart,
  blowTap,
  bombFuse,
  bombGap,
  bombNumber,
  type BlowCallDeal,
  type BlowFirstPuzzleData,
  type BlowState,
  type BlowTap,
  type Bomb,
} from "./blowFirst";
import { BLOW_LEVELS, type BlowLevel, type BlowLevelName } from "./blowFirstLevels";
import { seededRng, type SeededRng } from "./seededRng";

/** The patient player's first cut after a beat, and the time from one cut to the next (ms). */
export const PATIENT_FROM_MS = 300;
export const PATIENT_STEP_MS = 230;

export interface PatientRun {
  taps: BlowTap[];
  state: BlowState;
  /** The most bombs cut in one beat, and the most taps. */
  stack: number;
  acts: number;
  /** Cuts where another live bomb's number was nearer its end. */
  traps: number;
}

/** The most taps the perfect run ever needs in one beat. */
export const PATIENT_ACTS = 3;

/** Plays a deal by cutting every bomb on its last beat and naming every call right, on a beat with nothing to cut if it has one. */
export function patientRun(deal: BlowFirstPuzzleData): PatientRun {
  const s = blowStart(deal);
  const taps: BlowTap[] = [];
  let stack = 0;
  let acts = 0;
  let traps = 0;
  for (let beat = 0; beat < BLOW_BEATS && !s.over; beat++) {
    let t = blowBeatAt(beat) + PATIENT_FROM_MS;
    blowAdvance(deal, s, t);
    let cuts = 0;
    for (let i = 0; i < s.sockets.length && !s.over; i++) {
      const q = s.sockets[i]!;
      if (!blowLive(q, t) || blowLeft(deal, q) !== 1) continue;
      const mine = bombGap(deal.bombs[q.id]!, q.age);
      if (s.sockets.some((o) => blowLive(o, t) && blowLeft(deal, o) > 1 && bombGap(deal.bombs[o.id]!, o.age) < mine)) traps += 1;
      blowTap(deal, s, i, t);
      taps.push({ socket: i, t });
      cuts += 1;
      t += PATIENT_STEP_MS;
    }
    stack = Math.max(stack, cuts);
    if (!s.over && s.call && (cuts === 0 || blowLeft(deal, s.sockets[s.call.first]!) <= BLOW_CALL_SHUT + 1)) {
      taps.push({ socket: s.call.first, t });
      blowTap(deal, s, s.call.first, t);
      cuts += 1;
    }
    acts = Math.max(acts, cuts);
  }
  return { taps, state: s, stack, acts, traps };
}

function makeBomb(rng: SeededRng, L: BlowLevel, fuse: number): Bomb {
  const roll = rng.below(100);
  if (roll < L.half && fuse >= 4 && fuse <= 7) return { k: BLOW_HALF, n: rng.int(2 ** (fuse - 1), Math.min(99, 2 ** fuse - 1)), r: 2 };
  const climb = roll >= 100 - L.climb;
  const top = climb ? 96 : 99;
  const r = rng.pick(L.rates.filter((x) => x * fuse <= top));
  const short = L.exact ? 0 : rng.below(r);
  return climb ? { k: BLOW_CLIMB, n: BLOW_CEILING - r * fuse + short, r } : { k: BLOW_DROP, n: r * fuse - short, r };
}

/** The opening pair teaches the game: the bomb further from its end is the one that goes first (on either side of the rack). */
function openingTrap(bombs: readonly Bomb[]): boolean {
  if (bombs.length < 2) return false;
  const [a, b] = bombs[0]!.n > bombs[1]!.n ? [bombs[0]!, bombs[1]!] : [bombs[1]!, bombs[0]!];
  return a.k === BLOW_DROP && b.k === BLOW_DROP && a.n > b.n && bombFuse(a) < bombFuse(b) - 1;
}

/** A call as it opens in the patient run. */
export interface CallMoment {
  beat: number;
  lead: BlowCallDeal;
  first: number;
  other: number;
  /** Beats between the two blasts. */
  apart: number;
  /** Which bomb each habit would name: true when it would be right. */
  habits: readonly boolean[];
}
export const CALL_HABITS = ["the left one", "the right one", "the nearer number", "the further number", "the quicker number"] as const;

const step = (b: Bomb, age: number): number => Math.abs(bombNumber(b, age + 1) - bombNumber(b, age));
function momentOf(deal: BlowFirstPuzzleData, s: BlowState, lead: BlowCallDeal, first: number, other: number): CallMoment {
  const [p, q] = [s.sockets[first]!, s.sockets[other]!];
  const [a, b] = [deal.bombs[p.id]!, deal.bombs[q.id]!];
  // Left of the other: by its column, then by the order they are read in.
  const side = first % 2 === other % 2 ? first < other : first % 2 === 0;
  const near = bombGap(a, p.age) - bombGap(b, q.age);
  return { beat: s.beat, lead, first, other, apart: blowLeft(deal, q) - blowLeft(deal, p), habits: [side, !side, near < 0, near > 0, step(a, p.age) > step(b, q.age)] };
}
/** Every call the patient run meets, as it opens. */
export function callMoments(deal: BlowFirstPuzzleData): CallMoment[] {
  const out: CallMoment[] = [];
  const s = blowStart(deal);
  for (const tap of patientRun(deal).taps) {
    for (let beat = s.beat; beat <= BLOW_BEATS && blowBeatAt(beat) + 1 <= tap.t; beat++) {
      blowAdvance(deal, s, blowBeatAt(beat) + 1);
      if (s.call?.beat === beat && out.at(-1)?.beat !== beat) out.push(momentOf(deal, s, deal.calls.find((c) => c.id === s.sockets[s.call!.first]!.id)!, s.call.first, s.call.other));
    }
    blowTap(deal, s, tap.socket, tap.t);
  }
  return out;
}
/** Calls each habit must get wrong at the least. */
export const habitMisses = (calls: number): number => (calls > 6 ? 2 : 1);

/** Picks a run's calls from the moments its patient run meets, or null when it has too few that mix. */
function pickCalls(rng: SeededRng, deal: BlowFirstPuzzleData, L: BlowLevel): BlowCallDeal[] | null {
  const found: CallMoment[] = [];
  const s = blowStart(deal);
  for (let beat = 0; beat < BLOW_BEATS && !s.over; beat++) {
    let t = blowBeatAt(beat) + PATIENT_FROM_MS;
    blowAdvance(deal, s, blowBeatAt(beat));
    s.sockets.forEach((q, i) => {
      if (beat < 2 || !blowLive(q, s.t) || blowLeft(deal, q) !== L.callAt) return;
      for (const near of [true, false]) {
        const other = blowPartner(deal, s, i, near, s.t);
        if (other < 0) continue;
        const m = momentOf(deal, s, { id: q.id, near }, i, other);
        if (m.apart >= L.callGap[0] && m.apart <= L.callGap[1]) found.push(m);
      }
    });
    blowAdvance(deal, s, t);
    for (let i = 0; i < s.sockets.length && !s.over; i++) {
      const q = s.sockets[i]!;
      if (!blowLive(q, t) || blowLeft(deal, q) !== 1) continue;
      blowTap(deal, s, i, t);
      t += PATIENT_STEP_MS;
    }
  }
  const end = s.beat;
  const wide = L.callAt - BLOW_CALL_SHUT;
  for (let tries = 0; tries < 60; tries++) {
    const got: CallMoment[] = [];
    for (let k = 0; k < L.calls; k++) {
      const from = Math.max(2 + Math.floor(((end - 8) * k) / L.calls), got.length ? got.at(-1)!.beat + wide + 1 : 0);
      const to = 2 + Math.floor(((end - 8) * (k + 1)) / L.calls);
      const free = found.filter((m) => m.beat >= from && m.beat < to);
      if (!free.length) break;
      got.push(rng.pick(free));
    }
    if (got.length < L.calls) continue;
    if (CALL_HABITS.every((_, h) => got.filter((m) => !m.habits[h]).length >= habitMisses(L.calls))) return got.map((m) => m.lead);
  }
  return null;
}

/** What a deal must keep at its level (the deal throws on any; the check reads them too). */
export function blowDealProblems(deal: BlowFirstPuzzleData, level: BlowLevelName): string[] {
  const L: BlowLevel = BLOW_LEVELS[level];
  const out: string[] = [];
  if (deal.bombs.length !== L.bombs || deal.live !== L.live) out.push("bomb and socket counts");
  if (deal.plates !== L.plates || deal.tell !== L.tell) out.push("plates");
  for (const b of deal.bombs) {
    const f = bombFuse(b);
    if (!(b.n >= 1 && b.n < BLOW_CEILING) || f < L.fuse[0] || f > L.fuse[1]) out.push(`bomb ${b.k}:${b.n}:${b.r} lives ${f}`);
  }
  const run = patientRun(deal);
  if (run.state.blasts || run.state.wrong || run.state.last !== L.bombs) out.push("the patient run is not clean");
  if (deal.calls.length !== L.calls || run.state.called !== L.calls || run.state.miscalled) out.push(`${run.state.called} of ${deal.calls.length} calls`);
  if (run.acts > PATIENT_ACTS) out.push(`${run.acts} taps in one beat`);
  const calls = callMoments(deal);
  if (calls.length !== L.calls || calls.some((m) => m.apart < L.callGap[0] || m.apart > L.callGap[1])) out.push("the calls' gaps");
  CALL_HABITS.forEach((habit, h) => {
    if (calls.filter((m) => !m.habits[h]).length < habitMisses(L.calls)) out.push(`calls all named by ${habit}`);
  });
  if (run.stack > L.stack) out.push(`${run.stack} on one beat`);
  if (run.state.beat > BLOW_DONE_BY) out.push(`the patient run ends on beat ${run.state.beat}`);
  if (run.traps * 100 < L.traps * L.bombs) out.push(`${run.traps} traps`);
  if (!openingTrap(deal.bombs)) out.push("the opening pair");
  return out;
}

/** The parts of a deal that its level settles. */
function shell(L: BlowLevel, bombs: Bomb[], calls: BlowCallDeal[] = []): BlowFirstPuzzleData {
  return { type: "blowfirst", blowRev: BLOW_REV, timeLimitMs: BLOW_TIME_MS, bombs, live: L.live, plates: L.plates, tell: L.tell, calls, callAt: L.callAt, callGap: L.callGap };
}

/**
 * One draw of a run: bombs are made as the patient run loads them, each with a life that keeps its last beat from landing
 * on one already holding `stack` of them. Null when a socket finds no free beat.
 */
export function drawBombs(rng: SeededRng, L: BlowLevel): Bomb[] | null {
  const deal = shell(L, []);
  const due = new Map<number, number>();
  /** Makes the bomb that loads in the beat after `beat`. */
  const add = (beat: number): boolean => {
    if (deal.bombs.length >= L.bombs) return true;
    const free = Array.from({ length: L.fuse[1] - L.fuse[0] + 1 }, (_, i) => L.fuse[0] + i).filter((f) => (due.get(beat + f) ?? 0) < L.stack);
    if (!free.length) return false;
    const fuse = rng.pick(free);
    due.set(beat + fuse, (due.get(beat + fuse) ?? 0) + 1);
    deal.bombs.push(makeBomb(rng, L, fuse));
    return true;
  };
  // The opening pair: the bigger number goes first, on the left or on the right.
  const pair = () => {
    deal.bombs.length = 0;
    due.clear();
    add(0);
    add(0);
    if (rng.below(2)) deal.bombs.reverse();
    return openingTrap(deal.bombs);
  };
  for (let n = 0; !pair(); n++) if (n > 200) return null;
  const s = blowStart(deal);
  for (let beat = 0; beat < BLOW_BEATS && !s.over; beat++) {
    const opens = s.sockets.filter((q) => q.shut === beat && beat > 0).length;
    for (let i = 0; i < opens; i++) if (!add(beat)) return null;
    let t = blowBeatAt(beat) + PATIENT_FROM_MS;
    blowAdvance(deal, s, t);
    for (let i = 0; i < s.sockets.length && !s.over; i++) {
      const q = s.sockets[i]!;
      if (!blowLive(q, t) || blowLeft(deal, q) !== 1) continue;
      // Cut late in the beat, its next bomb drops in after the next one.
      if (!add(t + BLOW_LOAD_MS >= blowBeatAt(beat + 1) ? beat + 1 : beat)) return null;
      blowTap(deal, s, i, t);
      t += PATIENT_STEP_MS;
    }
  }
  return deal.bombs.length === L.bombs ? deal.bombs : null;
}

export function generateBlowFirst(seed: number, level: BlowLevelName = "normal", rev: number = BLOW_REV): BlowFirstPuzzleData {
  const L: BlowLevel = BLOW_LEVELS[level];
  const rng = seededRng(seed);
  for (let tries = 0; tries < 2_000; tries++) {
    const bombs = drawBombs(rng, L);
    if (!bombs) continue;
    const calls = pickCalls(rng, shell(L, bombs), L);
    if (!calls) continue;
    const deal = shell(L, bombs, calls);
    if (!blowDealProblems(deal, level).length) return { ...deal, blowRev: rev };
  }
  throw new Error(`blowfirst: no ${level} deal found`);
}
