/**
 * Three Cups (Attention, Dec 2026, cupsRev 1; the first half: written, unregistered), shared rules: phone and server
 * read this file. Pure, integers only (round-clock milliseconds).
 *
 * A charge goes under one cup, the cups swap, and you pick the cup it is under. Each round is faster, with more swaps;
 * a 4th cup joins later and then a 5th, and now and then two cups start to swap and go back (a fake). The whole run —
 * every round's cups, starting cup, swaps, fakes and swap time — is dealt from the room seed and stored
 * (cups.server.ts), so every player watches the same shuffles.
 *
 * The run is paced by the player's picks, on fixed rules the server can rebuild from the picks alone:
 *  - the first round starts at CUPS_INTRO_MS; a round shows the charge under its cup (CUPS_SHOW_MS), lowers the cups
 *    (CUPS_LOWER_MS), plays its moves back to back (each the round's `swapMs`), then opens the pick window
 *    (CUPS_PICK_MS);
 *  - the first pick inside the window is the round's pick; no pick by its end is a miss;
 *  - the next round starts CUPS_RESULT_MS after the pick (or the miss);
 *  - the run ends on the miss past the run's `allowedErrors` (Joe, 18 Dec 2026: the third at Easy, Normal and Hard,
 *    the second at Expert; "out of misses"): nothing after it is played or read.
 *
 * The round clock is the level's own fixed figure (cupsLevels.ts `timeLimitMs`, 120 s or under, stored in the deal), and
 * the level's rounds are fitted inside it: the slowest legal run (every pick at its window's last moment) plus
 * CUPS_SPARE_MS fits the clock on every deal (cupsDealProblems refuses one that doesn't; cups-check proves the level's
 * worst case).
 *
 * The answer is the pick log, "cups1:2@4100,0@9030" (a slot, 0 = leftmost, at its round-clock ms); the server walks it
 * through `replayCups` against the stored run and works out every pick, right or wrong, itself. The phone never sends a
 * score; it runs the same replay for its live picture.
 *
 * The deal is public by nature (the phone must animate the swaps), as Ball Tracker's courses are: tracking the cups is
 * the game.
 */

import type { CupsHeat } from "./attentionPlay/cupsHeats";
import { cupsFakeReach, cupsPlay, type CupsPlayRules } from "./attentionPlay/threeCups";

export const CUPS_REV = 1;

/** Before the first round. */
export const CUPS_INTRO_MS = 1_200;
/** The charge shown under its lifted cup, then the cups lowered over it. */
export const CUPS_SHOW_MS = 1_100;
export const CUPS_LOWER_MS = 350;
/** The pick window after the cups stop. */
export const CUPS_PICK_MS = 5_000;
/** The result (your cup and the charge's lifted) before the next round (0.9 s since 18 Dec 2026, to fit the clock). */
export const CUPS_RESULT_MS = 900;
/** A pick this long after the cups stop counts as quick for the speed line (cupsFullByMs). */
export const CUPS_FAST_PICK_MS = 700;
/** Spare time on the round clock after the longest possible run. */
export const CUPS_SPARE_MS = 1_000;
/** No level's clock is longer (Joe, 18 Dec 2026; difficulty-check holds every game to it). */
export const CUPS_CLOCK_MAX_MS = 120_000;
/** A fake swap goes this share (per cent) of the way, then back. */
export const CUPS_FAKE_REACH = 40;
/** The most cups, and the most picks the server reads. */
export const CUPS_MAX = 5;
export const CUPS_LOG_MAX = 200;

/**
 * One move: the cups in slots a and b swap places, or (fake 1, and 2 on cupsRev 2's motion) start to and go back. With c
 * and d (cupsRev 3) a second pair, wholly to the right of the first, swaps in the same time.
 */
export type CupsMove = [a: number, b: number, fake: 0 | 1 | 2] | [a: number, b: number, fake: 0, c: number, d: number];

/** The real swaps of a move: none on a fake, two when two pairs go at once. */
function swapsOf(m: CupsMove): (readonly [number, number])[] {
  if (m[2]) return [];
  return m.length === 5 ? [[m[0], m[1]], [m[3], m[4]]] : [[m[0], m[1]]];
}

export interface CupsRound {
  /** Cups on the table this round (3–5). */
  cups: number;
  /** The slot the charge starts under (shown before the moves). */
  start: number;
  /** Every move's time this round, ms. */
  swapMs: number;
  moves: CupsMove[];
}

export interface CupsPuzzleData {
  type: "cups";
  /** 1: the first rules, born on the puzzle scoring standard. */
  cupsRev?: number;
  /** The level's fixed clock (cupsLevels.ts), copied at the deal. */
  timeLimitMs?: number;
  rounds: CupsRound[];
  /** A finish allows at most this many wrong or missed picks (the level's, copied at the deal). */
  allowedErrors: number;
  /** Absent: Normal. */
  level?: "easy" | "hard" | "expert";
  /** cupsRev 2 (attentionPlay/threeCups.ts): what the round is graded on. */
  play?: CupsPlayRules;
}

export function isCupsPuzzle(puzzle: unknown): puzzle is CupsPuzzleData {
  const p = puzzle as Partial<CupsPuzzleData> | null | undefined;
  return !!p && p.type === "cups" && Array.isArray(p.rounds) && typeof p.allowedErrors === "number";
}

/** The stored puzzle as a run, or null (reads cleanly before Three Cups joins the PuzzleData union). */
export function cupsDealOf(puzzle: unknown): CupsPuzzleData | null {
  return isCupsPuzzle(puzzle) ? (puzzle as CupsPuzzleData) : null;
}

/** One round's moves, back to back, ms. */
export function cupsShuffleMs(round: CupsRound): number {
  return round.moves.length * round.swapMs;
}

/** What a run is paced by: cupsRev 3's fixed beat, or null where each round follows the pick before it. */
export function cupsHeatOf(p: unknown): CupsHeat | null {
  return cupsPlay(p)?.heat ?? null;
}

/** When heat `r`'s cups stop. */
export const heatOpenMs = (h: CupsHeat, r: number) => h.introMs + h.heatMs * (r + 1) - h.resultMs - h.pickMs;

/** The longest a run can take (every pick at the window's end), plus spare: it must fit the level's clock. */
export function cupsLimitFor(rounds: readonly CupsRound[], heat: CupsHeat | null = null): number {
  if (heat) return heat.introMs + heat.heatMs * rounds.length + CUPS_SPARE_MS;
  let ms = CUPS_INTRO_MS;
  for (const r of rounds) ms += CUPS_SHOW_MS + CUPS_LOWER_MS + cupsShuffleMs(r) + CUPS_PICK_MS + CUPS_RESULT_MS;
  return ms + CUPS_SPARE_MS;
}

export function cupsTimeLimitMs(puzzle: Pick<CupsPuzzleData, "timeLimitMs" | "rounds">): number {
  return typeof puzzle.timeLimitMs === "number" && puzzle.timeLimitMs > 0 ? puzzle.timeLimitMs : cupsLimitFor(puzzle.rounds, cupsHeatOf(puzzle));
}

/** The finish time of a run picked quickly every round (CUPS_FAST_PICK_MS after the cups stop): speed is full by it. */
export function cupsFullByMs(puzzle: Pick<CupsPuzzleData, "rounds">): number {
  let ms = CUPS_INTRO_MS;
  puzzle.rounds.forEach((r, i) => {
    ms += CUPS_SHOW_MS + CUPS_LOWER_MS + cupsShuffleMs(r) + CUPS_FAST_PICK_MS + (i < puzzle.rounds.length - 1 ? CUPS_RESULT_MS : 0);
  });
  return ms;
}

/** Follows the charge through a round's moves: the slot it ends under (the round's answer). */
export function cupsAnswerOf(round: CupsRound): number {
  let at = round.start;
  for (const m of round.moves) {
    const pair = swapsOf(m).find(([a, b]) => at === a || at === b);
    if (pair) at = at === pair[0] ? pair[1] : pair[0];
  }
  return at;
}

/** A deal's rule breaks (empty when sound): the checks and the generator call it. */
export function cupsDealProblems(p: CupsPuzzleData): string[] {
  const out: string[] = [];
  const heat = cupsHeatOf(p);
  if (!p.rounds.length) out.push("no rounds");
  p.rounds.forEach((r, i) => {
    if (!(r.cups >= 3 && r.cups <= CUPS_MAX)) out.push(`round ${i}: ${r.cups} cups`);
    if (!(r.start >= 0 && r.start < r.cups)) out.push(`round ${i}: start ${r.start}`);
    if (!(r.swapMs >= 100)) out.push(`round ${i}: swap ${r.swapMs} ms`);
    if (!r.moves.some((m) => !m[2])) out.push(`round ${i}: no real swap`);
    for (const [a, b] of r.moves) if (a === b || a < 0 || b < 0 || a >= r.cups || b >= r.cups) out.push(`round ${i}: bad move ${a}-${b}`);
    for (const m of r.moves) if (m.length === 5 && !(heat && m[0] < m[1] && m[1] < m[3] && m[3] < m[4] && m[4] < r.cups)) out.push(`round ${i}: two pairs ${m.join("-")}`);
    if (heat && cupsShuffleMs(r) + heat.lowerMs + heat.pickMs + heat.resultMs + 900 > heat.heatMs) out.push(`round ${i}: ${cupsShuffleMs(r)} ms of swaps does not fit its heat`);
    if (i > 0 && r.cups < p.rounds[i - 1]!.cups) out.push(`round ${i}: a cup taken away`);
  });
  if (typeof p.timeLimitMs === "number") {
    if (p.timeLimitMs > CUPS_CLOCK_MAX_MS) out.push(`a ${p.timeLimitMs} ms clock (over ${CUPS_CLOCK_MAX_MS} ms)`);
    if (cupsLimitFor(p.rounds, heat) > p.timeLimitMs) out.push(`the slowest run (${cupsLimitFor(p.rounds, heat)} ms) does not fit the ${p.timeLimitMs} ms clock`);
  }
  return out;
}

/* ================================ The log ================================ */

export interface CupsPick {
  slot: number;
  t: number;
}

export function encodeCupsLog(picks: readonly CupsPick[]): string {
  return `cups1:${picks.map((p) => `${p.slot}@${Math.max(0, Math.round(p.t))}`).join(",")}`;
}

export interface CupsLogDiag {
  received: number;
  /** Picks moved up to the one before (out of order). */
  clamped: number;
  /** Picks dropped: unreadable, after `latestMs`, or beyond the cap. */
  dropped: number;
  first: string | null;
}

/** Reads a pick log, repairing what it can and counting what it drops; never trusts it. */
export function decodeCupsLog(answer: string, latestMs: number): { picks: CupsPick[]; diag: CupsLogDiag } {
  const diag: CupsLogDiag = { received: 0, clamped: 0, dropped: 0, first: null };
  const picks: CupsPick[] = [];
  const text = typeof answer === "string" ? answer.trim() : "";
  if (!text.startsWith("cups1:")) {
    if (text) {
      diag.dropped = 1;
      diag.first = "not a pick log";
    }
    return { picks, diag };
  }
  const body = text.slice(6);
  if (!body) return { picks, diag };
  const note = (why: string) => {
    diag.first ??= why;
  };
  for (const raw of body.split(",")) {
    diag.received++;
    const m = /^([0-9])@(\d{1,7})$/.exec(raw);
    if (!m) {
      diag.dropped++;
      note(`unreadable pick "${raw.slice(0, 12)}"`);
      continue;
    }
    if (picks.length >= CUPS_LOG_MAX) {
      diag.dropped++;
      note("too many picks");
      continue;
    }
    let t = Number(m[2]);
    if (t > latestMs) {
      diag.dropped++;
      note("a pick after the round's end or the server's receipt");
      continue;
    }
    const last = picks[picks.length - 1];
    if (last && t < last.t) {
      t = last.t;
      diag.clamped++;
      note("picks out of order");
    }
    picks.push({ slot: Number(m[1]), t });
  }
  return { picks, diag };
}

/* ================================ The replay ================================ */

export type CupsPhase = "intro" | "show" | "lower" | "shuffle" | "pick" | "result" | "done";

export interface CupsRoundResult {
  /** Round-clock ms the round started, the cups stopped (the window opened) and the window closes. */
  startMs: number;
  openMs: number;
  closeMs: number;
  /** The slot picked (null: missed), when, and the right slot. */
  pick: number | null;
  pickMs: number | null;
  answer: number;
  correct: boolean;
}

export interface CupsReplay {
  /** Rounds settled (picked or missed) by `now`, in order. */
  rounds: CupsRoundResult[];
  correct: number;
  wrong: number;
  missed: number;
  /** Picks before a window opened, or outside the cups on the table (ignored). */
  stray: number;
  /** Every round settled by the run's end. */
  complete: boolean;
  /** Out of misses: the run ended on the miss past its `allowedErrors` (the rounds after it are never played). */
  out: boolean;
  /** The round-clock ms the run's last round was settled (complete or out runs only). */
  endMs: number | null;
  /** The live view at `now`: the round being played (rounds.length when none), its phase and timings. */
  live: { round: number; phase: CupsPhase; startMs: number; openMs: number; closeMs: number; nextMs: number | null };
}

/**
 * Walks the picks against the stored run up to round-clock `now` (the server: the round's end or its receipt; the
 * phone: its clock). Deterministic and pure: the same picks give the same result everywhere.
 */
export function replayCups(puzzle: CupsPuzzleData, picks: readonly CupsPick[], now = Number.POSITIVE_INFINITY): CupsReplay {
  const out: CupsRoundResult[] = [];
  let correct = 0;
  let wrong = 0;
  let missed = 0;
  let stray = 0;
  let i = 0;
  // cupsRev 3's heats keep their own beat: a pick brings the next charge into view sooner, and moves nothing else.
  const heat = cupsHeatOf(puzzle);
  const pickMs = heat?.pickMs ?? CUPS_PICK_MS;
  const resultMs = heat?.resultMs ?? CUPS_RESULT_MS;
  const lowerMs = heat?.lowerMs ?? CUPS_LOWER_MS;
  let start = heat?.introMs ?? CUPS_INTRO_MS;
  let live: CupsReplay["live"] | null = null;
  let outOfMisses = false;
  // cupsRev 2 plays every shuffle, whatever has been missed.
  const play = cupsPlay(puzzle);
  const allowed = play ? Number.POSITIVE_INFINITY : puzzle.allowedErrors;
  for (let r = 0; r < puzzle.rounds.length; r++) {
    if (wrong + missed > allowed) {
      outOfMisses = true;
      break;
    }
    const round = puzzle.rounds[r]!;
    const openMs = heat ? heatOpenMs(heat, r) : start + CUPS_SHOW_MS + CUPS_LOWER_MS + cupsShuffleMs(round);
    const closeMs = openMs + pickMs;
    const swapsFrom = openMs - cupsShuffleMs(round);
    const phaseAt = (t: number): CupsPhase =>
      t < start ? "result" : t < swapsFrom - lowerMs ? "show" : t < swapsFrom ? "lower" : t < openMs ? "shuffle" : "pick";
    // Picks before the window, or at a slot not on the table, count for nothing.
    // (The older stamp also drops a later shuffle's pick on a cup that only joins then; cupsRev 2 leaves it for its own.)
    while (i < picks.length && picks[i]!.t <= now && (picks[i]!.t < openMs || (picks[i]!.slot >= round.cups && !(play && picks[i]!.t > closeMs)))) {
      stray++;
      i++;
    }
    const answer = cupsAnswerOf(round);
    const pick = i < picks.length && picks[i]!.t <= closeMs && picks[i]!.t <= now ? picks[i]! : null;
    if (pick) {
      i++;
      const ok = pick.slot === answer;
      if (ok) correct++;
      else wrong++;
      out.push({ startMs: start, openMs, closeMs, pick: pick.slot, pickMs: pick.t, answer, correct: ok });
      start = pick.t + resultMs;
      continue;
    }
    if (now < closeMs) {
      live = { round: r, phase: r === 0 && now < start ? "intro" : phaseAt(now), startMs: start, openMs, closeMs, nextMs: null };
      break;
    }
    missed++;
    out.push({ startMs: start, openMs, closeMs, pick: null, pickMs: null, answer, correct: false });
    start = closeMs + resultMs;
  }
  // The last round's miss can run the misses out too.
  if (!live && wrong + missed > allowed) outOfMisses = true;
  const complete = !outOfMisses && out.length === puzzle.rounds.length;
  const ended = complete || outOfMisses;
  const lastSettled = out[out.length - 1];
  const endMs = ended && lastSettled ? (lastSettled.pickMs ?? lastSettled.closeMs) : null;
  if (!live) {
    // Between rounds (or after the last, or out of misses): the result of the round just settled.
    const settled = lastSettled ?? null;
    const at = settled ? (settled.pickMs ?? settled.closeMs) : 0;
    live = ended
      ? { round: out.length, phase: now < at + resultMs ? "result" : "done", startMs: start, openMs: start, closeMs: start, nextMs: null }
      : { round: out.length, phase: "result", startMs: start, openMs: start, closeMs: start, nextMs: start };
  }
  return { rounds: out, correct, wrong, missed, stray, complete, out: outOfMisses, endMs, live };
}

/* ================================ The picture ================================ */

/** One cup's place mid-round: its slot as a fraction (0 … cups−1) and how far it is lifted out of line (−1 … 1). */
export interface CupPose {
  slot: number;
  lift: number;
}

/**
 * Where every cup is, `ms` into a round's moves (cup i is the cup that started in slot i; display only). A real swap
 * carries the two cups past each other on arcs, one above the line and one below; a fake carries them CUPS_FAKE_REACH %
 * of the way and back.
 */
export function cupsPoses(round: CupsRound, ms: number): CupPose[] {
  const slotOf = Array.from({ length: round.cups }, (_, i) => i);
  const poses: CupPose[] = slotOf.map((s) => ({ slot: s, lift: 0 }));
  const done = Math.max(0, Math.floor(ms / round.swapMs));
  for (let m = 0; m < round.moves.length; m++) {
    const move = round.moves[m]!;
    if (m < done) {
      for (const [a, b] of swapsOf(move)) {
        const ca = slotOf.indexOf(a), cb = slotOf.indexOf(b);
        slotOf[ca] = b;
        slotOf[cb] = a;
      }
      continue;
    }
    const fake = move[2];
    for (let c = 0; c < round.cups; c++) poses[c] = { slot: slotOf[c]!, lift: 0 };
    const p = Math.min(1, (ms - m * round.swapMs) / round.swapMs);
    const ease = p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p);
    const reach = fake === 2 ? cupsFakeReach(p) : fake ? (CUPS_FAKE_REACH / 100) * (p < 0.5 ? ease * 2 : (1 - ease) * 2) : ease;
    const arc = Math.sin(Math.PI * reach);
    for (const [a, b] of fake ? [[move[0], move[1]] as const] : swapsOf(move)) {
      poses[slotOf.indexOf(a)] = { slot: a + (b - a) * reach, lift: -arc };
      poses[slotOf.indexOf(b)] = { slot: b + (a - b) * reach, lift: arc };
    }
    return poses;
  }
  for (let c = 0; c < round.cups; c++) poses[c] = { slot: slotOf[c]!, lift: 0 };
  return poses;
}

/** The cup (by its starting slot) standing in `slot` after the round's moves. */
export function cupsCupAt(round: CupsRound, slot: number): number {
  const poses = cupsPoses(round, cupsShuffleMs(round) + 1);
  return poses.findIndex((p) => Math.round(p.slot) === slot);
}

/** When a round that starts at `startMs` opens its pick window (the cups stop); cupsRev 3's heats open on their beat (replayCups). */
export function cupsOpenMs(startMs: number, round: CupsRound): number {
  return startMs + CUPS_SHOW_MS + CUPS_LOWER_MS + cupsShuffleMs(round);
}
