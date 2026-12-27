/**
 * Who Blows First's deal (blowRev 1, 27 Dec 2026), server only. One call builds the whole run from the room seed (the
 * caller salts it by type, generate.server.ts `gameSeed`), so every player gets the same bombs in the same order.
 *
 * A deal is kept only when the patient run (every bomb cut on its last beat, one tap at a time) plays it clean through the
 * same rules the grade uses: never more than the level's `stack` on one beat, done by BLOW_DONE_BY, no shield lost, which
 * is the 200. It must also hold enough traps: cuts where the bomb nearest its end is not the next to blow, so reading the
 * numbers without their rates never works. Integers only; no Math.random.
 */
import {
  BLOW_BEATS,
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
  blowStart,
  blowTap,
  bombFuse,
  bombNumber,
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
  /** The most bombs cut in one beat. */
  stack: number;
  /** Cuts where another live bomb's number was nearer its end. */
  traps: number;
}

/** How far a bomb's number is from its end, as a player who ignores the rates reads it. */
export const bombGap = (b: Bomb, age: number): number => (b.k === BLOW_CLIMB ? BLOW_CEILING - bombNumber(b, age) : bombNumber(b, age));

/** Plays a deal by cutting every bomb on its last beat. */
export function patientRun(deal: BlowFirstPuzzleData): PatientRun {
  const s = blowStart(deal);
  const taps: BlowTap[] = [];
  let stack = 0;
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
  }
  return { taps, state: s, stack, traps };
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

/** The opening pair teaches the game: the bomb further from its end is the one that goes first. */
function openingTrap([a, b]: readonly Bomb[]): boolean {
  return !!a && !!b && a.k === BLOW_DROP && b.k === BLOW_DROP && a.n > b.n && bombFuse(a) < bombFuse(b) - 1;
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
  if (run.stack > L.stack) out.push(`${run.stack} on one beat`);
  if (run.state.beat > BLOW_DONE_BY) out.push(`the patient run ends on beat ${run.state.beat}`);
  if (run.traps * 100 < L.traps * L.bombs) out.push(`${run.traps} traps`);
  if (!openingTrap(deal.bombs)) out.push("the opening pair");
  return out;
}

/**
 * One draw of a run: bombs are made as the patient run loads them, each with a life that keeps its last beat from landing
 * on one already holding `stack` of them. Null when a socket finds no free beat.
 */
export function drawBombs(rng: SeededRng, L: BlowLevel): Bomb[] | null {
  const deal: BlowFirstPuzzleData = { type: "blowfirst", bombs: [], live: L.live, plates: L.plates, tell: L.tell };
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
  // The opening pair: the bigger number goes first.
  const pair = () => {
    deal.bombs.length = 0;
    due.clear();
    add(0);
    add(0);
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

export function generateBlowFirst(seed: number, level: BlowLevelName = "normal"): BlowFirstPuzzleData {
  const L: BlowLevel = BLOW_LEVELS[level];
  const rng = seededRng(seed);
  for (let tries = 0; tries < 2_000; tries++) {
    const bombs = drawBombs(rng, L);
    if (!bombs) continue;
    const deal: BlowFirstPuzzleData = { type: "blowfirst", blowRev: BLOW_REV, timeLimitMs: BLOW_TIME_MS, bombs, live: L.live, plates: L.plates, tell: L.tell };
    if (!blowDealProblems(deal, level).length) return deal;
  }
  throw new Error(`blowfirst: no ${level} deal found`);
}
