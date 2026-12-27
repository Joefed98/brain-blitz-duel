/**
 * Codebreaker (Logic, Dec 2026, codebreakerRev 1), shared rules: phone and server read this file. Pure, integers only.
 *
 * A hidden code of `pegs` coloured pegs (from `colours` colours; repeats per the level) is dealt once from the room seed
 * on the server (codebreaker.server.ts) and kept in the private half (secrets.ts `code`). The player fills a row and
 * presses Check; each try comes back with a gold bead for every peg of the right colour in the right place and a gold
 * ring for every other peg of a right colour (the classic count), never saying which pegs. Crack it within the tries.
 *
 * The answer is the try log, "cb1:0123@4100,0345@9030" (each try's colours, left to right, at its round-clock ms). The
 * phone sends the same log to the server's live check after each Check (moves.server.ts), which answers only the marks;
 * grading replays the same log against the stored code (standard/codebreaker.server.ts). The phone never holds the code
 * and never sends a score.
 */

import { timeDigits } from "./longRound";
import { codebreakerLevelOf, type CodebreakerLevel } from "./codebreakerLevels";

export const CODEBREAKER_REV = 1;
/** The most colours any level has (the tray's eight glass pegs). */
export const CODEBREAKER_MAX_COLOURS = 8;
export const CODEBREAKER_MAX_PEGS = 6;
/** The log's prefix. */
export const CODEBREAKER_LOG_PREFIX = "cb1:";

export interface CodebreakerPuzzleData {
  type: "codebreaker";
  /** 1: the first rules, born on the puzzle scoring standard. */
  codebreakerRev?: number;
  pegs: number;
  colours: number;
  repeats: boolean;
  tries: number;
  /** The tries part is full at par (the level's, the oracle's worst case). */
  par: number;
  timeLimitMs: number;
  fullByMs: number;
  /** Private (secrets.ts): the code, one colour index a peg. Absent on the phone. */
  code?: number[];
  /** Absent: Normal. */
  level?: "easy" | "hard" | "expert";
  /** codebreakerRev 2 (agreed/codebreaker.ts): the free opening row everyone starts from, already marked. */
  probe?: { pegs: number[]; beads: number; rings: number };
  /** codebreakerRev 3 (puzzlesB/codebreaker.ts): the second free row, already marked. */
  probe2?: { pegs: number[]; beads: number; rings: number };
}

export function isCodebreakerPuzzle(p: unknown): p is CodebreakerPuzzleData {
  const x = p as Partial<CodebreakerPuzzleData> | null | undefined;
  return !!x && x.type === "codebreaker" && typeof x.pegs === "number" && typeof x.colours === "number" && typeof x.tries === "number";
}

export function codebreakerDealOf(p: unknown): CodebreakerPuzzleData | null {
  return isCodebreakerPuzzle(p) ? p : null;
}

/** The stored shape of a level (what the deal copies). */
export function codebreakerShape(level: CodebreakerLevel): Omit<CodebreakerPuzzleData, "type" | "code" | "level"> {
  return { codebreakerRev: CODEBREAKER_REV, pegs: level.pegs, colours: level.colours, repeats: level.repeats, tries: level.tries, par: level.par, timeLimitMs: level.timeLimitMs, fullByMs: level.fullByMs };
}

export function codebreakerTimeLimitMs(p: Pick<CodebreakerPuzzleData, "timeLimitMs" | "level">): number {
  return typeof p.timeLimitMs === "number" && p.timeLimitMs > 0 ? p.timeLimitMs : codebreakerLevelOf(p.level).timeLimitMs;
}

/* ================================ Marks ================================ */

/** A try's marks: beads (right colour, right place) and rings (right colour, wrong place). */
export interface CodebreakerMarks {
  beads: number;
  rings: number;
}

/** The classic count of beads and rings for `guess` against `code`. */
export function codebreakerMarks(code: readonly number[], guess: readonly number[]): CodebreakerMarks {
  let beads = 0;
  const inCode = new Array<number>(CODEBREAKER_MAX_COLOURS).fill(0);
  const inGuess = new Array<number>(CODEBREAKER_MAX_COLOURS).fill(0);
  for (let i = 0; i < code.length; i++) {
    if (code[i] === guess[i]) beads++;
    else {
      inCode[code[i]!]!++;
      inGuess[guess[i]!]!++;
    }
  }
  let rings = 0;
  for (let c = 0; c < CODEBREAKER_MAX_COLOURS; c++) rings += Math.min(inCode[c]!, inGuess[c]!);
  return { beads, rings };
}

/** For the reveal only: which peg of a try earned which mark (right place first, then wrong place left to right). */
export type PegMark = "bead" | "ring" | "none";
export function codebreakerPegMarks(code: readonly number[], guess: readonly number[]): PegMark[] {
  const out: (PegMark | null)[] = guess.map((v, i) => (v === code[i] ? "bead" : null));
  const left = new Array<number>(CODEBREAKER_MAX_COLOURS).fill(0);
  code.forEach((v, i) => {
    if (guess[i] !== v) left[v]!++;
  });
  return out.map((o, i) => {
    if (o) return o;
    const g = guess[i]!;
    if (left[g]! > 0) {
      left[g]!--;
      return "ring";
    }
    return "none";
  });
}

/* ================================ The log ================================ */

export interface CodebreakerTry {
  pegs: number[];
  /** Round-clock ms the try was checked. */
  t: number;
}

export function encodeCodebreakerLog(tries: readonly CodebreakerTry[]): string {
  return `${CODEBREAKER_LOG_PREFIX}${tries.map((x) => `${x.pegs.join("")}@${Math.max(0, Math.round(x.t))}`).join(",")}`;
}

export interface CodebreakerLogDiag {
  received: number;
  clamped: number;
  dropped: number;
  first: string | null;
}

/**
 * Reads a try log against the puzzle's shape, repairing what it can and counting what it drops; never trusts it. A try
 * of the wrong length or with a colour outside the tray is dropped; tries past the board's last row are dropped. On a
 * deal with free rows (codebreakerRev 2 and 3) a row already tried, those included, is dropped: the phone refuses it.
 */
export function decodeCodebreakerLog(answer: string, p: Pick<CodebreakerPuzzleData, "pegs" | "colours" | "tries" | "probe" | "probe2">, latestMs: number): { tries: CodebreakerTry[]; diag: CodebreakerLogDiag } {
  const diag: CodebreakerLogDiag = { received: 0, clamped: 0, dropped: 0, first: null };
  const tries: CodebreakerTry[] = [];
  const text = typeof answer === "string" ? answer.trim() : "";
  if (!text.startsWith(CODEBREAKER_LOG_PREFIX)) {
    if (text) {
      diag.dropped = 1;
      diag.first = "not a try log";
    }
    return { tries, diag };
  }
  const body = text.slice(CODEBREAKER_LOG_PREFIX.length);
  if (!body) return { tries, diag };
  const note = (why: string) => {
    diag.first ??= why;
  };
  const re = new RegExp(`^([0-${CODEBREAKER_MAX_COLOURS - 1}]{${p.pegs}})@(\\d{1,8})$`);
  for (const raw of body.split(",")) {
    diag.received++;
    const m = re.exec(raw);
    if (!m || m[2]!.length > timeDigits()) {
      diag.dropped++;
      note(`unreadable try "${raw.slice(0, 16)}"`);
      continue;
    }
    const pegs = [...m[1]!].map(Number);
    if (pegs.some((c) => c >= p.colours)) {
      diag.dropped++;
      note("a colour outside the tray");
      continue;
    }
    if (p.probe && [p.probe, ...(p.probe2 ? [p.probe2] : []), ...tries].some((x) => x.pegs.join("") === m[1])) {
      diag.dropped++;
      note("a row already tried");
      continue;
    }
    if (tries.length >= p.tries) {
      diag.dropped++;
      note("more tries than rows");
      continue;
    }
    let t = Number(m[2]);
    if (t > latestMs) {
      diag.dropped++;
      note("a try after the round's end or the server's receipt");
      continue;
    }
    const last = tries[tries.length - 1];
    if (last && t < last.t) {
      t = last.t;
      diag.clamped++;
      note("tries out of order");
    }
    tries.push({ pegs, t });
  }
  return { tries, diag };
}

/* ================================ The replay ================================ */

export interface CodebreakerRow extends CodebreakerMarks {
  pegs: number[];
  t: number;
}

export interface CodebreakerReplay {
  /** Every try read, up to and including the crack. */
  rows: CodebreakerRow[];
  cracked: boolean;
  /** The try that cracked it (1-based), or null. */
  crackedOn: number | null;
  /** Round-clock ms of the crack, or null. */
  crackMs: number | null;
  /** Every row used without a crack. */
  out: boolean;
}

/** Walks the tries against the code: the marks of each, stopping at the crack. Pure; the server's and the checks'. */
export function replayCodebreaker(code: readonly number[], tries: readonly CodebreakerTry[], rowsAllowed: number): CodebreakerReplay {
  const rows: CodebreakerRow[] = [];
  for (const x of tries) {
    if (rows.length >= rowsAllowed) break;
    const m = codebreakerMarks(code, x.pegs);
    rows.push({ pegs: [...x.pegs], t: x.t, ...m });
    if (m.beads === code.length) return { rows, cracked: true, crackedOn: rows.length, crackMs: x.t, out: false };
  }
  return { rows, cracked: false, crackedOn: null, crackMs: null, out: rows.length >= rowsAllowed };
}

/**
 * The live check's answer (moves.ts `codebreaker`): each try's marks, whether it is cracked, and the code once it is
 * cracked (the player has just shown it) or, in practice only, once every row is used (the lid forced open). A room never
 * gets the code before the round's reveal.
 */
export interface CbView {
  marks: [beads: number, rings: number][];
  cracked: boolean;
  out: boolean;
  code?: number[];
}

/** The live check, from the full stored puzzle and the phone's log (no time cut: the grade makes that). */
export function checkCodebreakerMoves(p: CodebreakerPuzzleData, moves: string, opts: { revealOnLoss: boolean }): CbView {
  const code = p.code ?? [];
  const { tries } = decodeCodebreakerLog(moves, p, Number.MAX_SAFE_INTEGER);
  const r = replayCodebreaker(code, tries, p.tries);
  return {
    marks: r.rows.map((x) => [x.beads, x.rings]),
    cracked: r.cracked,
    out: r.out,
    ...(r.cracked || (r.out && opts.revealOnLoss) ? { code: [...code] } : {}),
  };
}

/**
 * Calls `visit` with every code of a shape, in canonical order (colour index per peg, first peg most significant). The
 * array is the same one each time: a visitor that keeps a code copies it. Expert's 262,144 codes held at once take 31 MB,
 * a quarter of a Worker's memory (docs/build-dec-2026/server-cost-size.md), so a count never lists them.
 */
export function eachCodebreakerCode(pegs: number, colours: number, repeats: boolean, visit: (code: readonly number[]) => void): void {
  const c = new Array<number>(pegs).fill(0);
  const rec = (i: number) => {
    if (i === pegs) {
      visit(c);
      return;
    }
    for (let v = 0; v < colours; v++) {
      if (!repeats && c.slice(0, i).includes(v)) continue;
      c[i] = v;
      rec(i + 1);
    }
  };
  rec(0);
}

/** Every code of a shape, in canonical order. */
export function allCodebreakerCodes(pegs: number, colours: number, repeats: boolean): number[][] {
  const out: number[][] = [];
  eachCodebreakerCode(pegs, colours, repeats, (code) => out.push(code.slice()));
  return out;
}

/** The deal's rule breaks (empty when sound): the generator and the checks call it. */
export function codebreakerDealProblems(p: CodebreakerPuzzleData): string[] {
  const out: string[] = [];
  if (!(p.pegs >= 3 && p.pegs <= CODEBREAKER_MAX_PEGS)) out.push(`${p.pegs} pegs`);
  if (!(p.colours >= 4 && p.colours <= CODEBREAKER_MAX_COLOURS)) out.push(`${p.colours} colours`);
  if (!(p.par >= 1 && p.par <= p.tries)) out.push(`par ${p.par} over ${p.tries} tries`);
  if (p.timeLimitMs > 120_000) out.push(`a ${p.timeLimitMs} ms clock`);
  if (p.code) {
    if (p.code.length !== p.pegs) out.push("code length");
    if (p.code.some((c) => !(c >= 0 && c < p.colours))) out.push("code colour");
    if (!p.repeats && new Set(p.code).size !== p.code.length) out.push("a repeat in a no-repeat code");
  }
  return out;
}
