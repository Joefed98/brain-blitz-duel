/**
 * Loopline on its agreed rules (fencesRev 2, 22 Dec 2026; docs/gameplay/games/fences.md): tagged pairs of edges are both
 * used or both left out (Expert's one pair: exactly one), and a stroke that makes a branch, an overfilled number or a
 * loop closed too soon costs once. The grid and the answer are fences.ts's. Pure; shared by phone and server.
 */
import { levelPaceLive } from "../levelPace";
import { FENCES_CROSS, FENCES_EMPTY, FENCES_LINE, cellLineCount, decodeFences, dotEdges, edgeDots, fencesLines, fencesSolved } from "../fences";
import type { PuzzleInstructions } from "../instructions";
import { puzzleScoreList } from "../scoreList";
import type { TimedDraft } from "../standard/timeline";
import type { FencesPuzzleData } from "../types";
import { ownChanges } from "./changes";

export const FENCES_REV_AGREED = 2;

export type LooplineLevel = "easy" | "normal" | "hard" | "expert";

export interface LooplineLevelRules {
  size: number;
  /**
   * The level's pairs. `used`: both edges are on the loop; `unused`: neither is; `any`: either; `remote`: neither, or
   * both, with no number beside either edge and the two at least half the board apart; `opposite`: exactly one is.
   */
  ties: readonly ("used" | "unused" | "any" | "remote" | "opposite")[];
  minClues: number;
  /** One-step trials a person-style solver needs (logicHuman.server.ts). */
  person: readonly [number, number];
  timeLimitMs: number;
  fullByS: number;
}

/** Trial values, for Joe's tuning. */
export const LOOPLINE_AGREED = {
  speed: 30,
  clean: 20,
  /** Off the clean bonus for each stroke that makes a branch, an overfilled number or a loop closed too soon. */
  perStroke: 5,
  unfinished: 130,
  /** A tap goes line, ✕, blank: a line turned into a ✕ within this long was only on the way to the ✕, and is free. */
  passThroughMs: 1_000,
  levels: {
    easy: { size: 5, ties: ["any"], minClues: 11, person: [0, 1], timeLimitMs: 90_000, fullByS: 45 },
    normal: { size: 6, ties: ["used", "unused"], minClues: 13, person: [0, 6], timeLimitMs: 90_000, fullByS: 45 },
    hard: { size: 7, ties: ["any", "any", "remote"], minClues: 16, person: [3, 15], timeLimitMs: 120_000, fullByS: 48 },
    expert: { size: 8, ties: ["opposite"], minClues: 19, person: [8, 40], timeLimitMs: 120_000, fullByS: 74 },
  } satisfies Record<LooplineLevel, LooplineLevelRules> as Record<LooplineLevel, LooplineLevelRules>,
} as const;

/** The level pace's boards (paceRev 1, 2 Jan 2027): Hard and Expert a size smaller or with more shown. The clocks here are only the proof's; the round's are levelPace.data.ts's. */
export const LOOPLINE_PACE_LEVELS: Readonly<Record<LooplineLevel, LooplineLevelRules>> = {
  ...LOOPLINE_AGREED.levels,
  hard: { size: 6, ties: ["any", "any", "remote"], minClues: 13, person: [6, 8], timeLimitMs: 90_000, fullByS: 48 },
  expert: { size: 7, ties: ["opposite"], minClues: 17, person: [7, 11], timeLimitMs: 110_000, fullByS: 74 },
};
/** The second lap (paceRev 2): Easy deals only the boards whose loop is this short, so a newcomer finishes. */
export const LOOPLINE_PACE2_LOOP: Partial<Record<LooplineLevel, number>> = { easy: 16 };
/** The levels new deals are built and dealt at. */
export const looplineLevels = (): Readonly<Record<LooplineLevel, LooplineLevelRules>> => (levelPaceLive() ? LOOPLINE_PACE_LEVELS : LOOPLINE_AGREED.levels);

export function usesLooplineAgreed(p: { type?: string; fencesRev?: number } | null | undefined): boolean {
  return p?.type === "fences" && (p.fencesRev ?? 0) >= FENCES_REV_AGREED;
}

/** What is plainly wrong on a board, as stable keys: branches, overfilled numbers and closed loops. */
export function looplineViolations(p: Pick<FencesPuzzleData, "size" | "clues">, lines: readonly number[]): Set<string> {
  const { size } = p;
  const set = new Set(lines);
  const out = new Set<string>();
  const deg = (d: number) => dotEdges(size, d).filter((e) => set.has(e)).length;
  for (let d = 0; d < (size + 1) ** 2; d++) if (deg(d) > 2) out.add(`b${d}`);
  p.clues.forEach((n, c) => {
    if (n >= 0 && cellLineCount(size, c, set) > n) out.add(`n${c}`);
  });
  const seen = new Set<number>();
  for (const s of lines) {
    if (seen.has(s)) continue;
    seen.add(s);
    const stack = [s];
    let least = s;
    let closed = true;
    while (stack.length) {
      const e = stack.pop()!;
      least = Math.min(least, e);
      for (const d of edgeDots(size, e)) {
        if (deg(d) !== 2) closed = false;
        for (const f of dotEdges(size, d)) if (set.has(f) && !seen.has(f)) (seen.add(f), stack.push(f));
      }
    }
    if (closed) out.add(`l${least}`);
  }
  return out;
}

/** Strokes (a tap or a whole drag) that made something plainly wrong: one charge each; ✕, taking lines away and Undo are free. */
export function looplineViolationStrokes(p: Pick<FencesPuzzleData, "size" | "clues" | "ties">, drafts: readonly TimedDraft[]): number {
  const changes = ownChanges(drafts, (d) => decodeFences(d, p.size).map((s) => (s === FENCES_LINE ? "1" : s === FENCES_CROSS ? "x" : "0")).join(""));
  let n = 0;
  changes.forEach((ch, i) => {
    const before = decodeFences(ch.from, p.size);
    const after = decodeFences(ch.to, p.size);
    const drawn = after.flatMap((s, e) => (s === FENCES_LINE && before[e] !== FENCES_LINE ? [e] : []));
    if (!drawn.length || fencesSolved(p, ch.to)) return;
    const next = changes[i + 1];
    if (next && drawn.length === 1 && before[drawn[0]!] === FENCES_EMPTY && next.from === ch.to && next.t - ch.t <= LOOPLINE_AGREED.passThroughMs && decodeFences(next.to, p.size)[drawn[0]!] === FENCES_CROSS) return;
    const was = looplineViolations(p, fencesLines(ch.from, p.size));
    if ([...looplineViolations(p, fencesLines(ch.to, p.size))].some((k) => !was.has(k))) n++;
  });
  return n;
}

/** The numbers with exactly that many sides drawn, of all the board's numbers (what the others see). */
export function looplineNumbersMet(p: Pick<FencesPuzzleData, "size" | "clues">, answer: string): { met: number; of: number } {
  const lines = new Set(fencesLines(answer, p.size));
  const clued = p.clues.flatMap((n, c) => (n >= 0 ? [{ n, c }] : []));
  return { met: clued.filter(({ n, c }) => cellLineCount(p.size, c, lines) === n).length, of: clued.length };
}

export const LOOPLINE_AGREED_INTRO = "Close the loop; bonuses for speed and clean strokes. Up to 200.";

export function looplineAgreedInstructions(): PuzzleInstructions {
  const { easy, normal, hard, expert } = looplineLevels();
  const s = (ms: number) => `${ms / 1000} seconds`;
  return {
    goal: "Draw one closed loop along the grid lines.",
    how: [
      { action: "Tap an edge", detail: "for a line, again for a ✕ (no line), again to clear it. Drag for several." },
      { action: "Each number", detail: "is how many of its sides the loop uses." },
      { action: "Two edges with matching tags", detail: "are both on the loop, or both off it." },
      { action: "Tap a tagged edge", detail: "and both its tags turn gold. The partner is not drawn for you.", helpOnly: true },
      { action: "Two edges marked ≠", detail: "(Expert): exactly one of them is on the loop.", helpOnly: true },
      { action: "A pair turns red", detail: "only when one edge is a line and the other a ✕ that cannot both stand. A blank edge is undecided.", helpOnly: true },
      { action: "The loop", detail: "never branches, crosses or splits in two. Separate pieces are fine while you draw.", helpOnly: true },
      { action: `Each stroke costs ${LOOPLINE_AGREED.perStroke}`, detail: "when it makes a branch, gives a number too many sides or closes a loop too soon. A whole drag is one stroke.", helpOnly: true },
      { action: "✕ marks, taking lines away, Undo and Reset", detail: "are free, but the clock runs on and a stroke already charged still counts.", helpOnly: true },
      { action: "Levels:", detail: `Easy is ${easy.size} × ${easy.size} with one pair, ${s(easy.timeLimitMs)}; Normal ${normal.size} × ${normal.size} with two, ${s(normal.timeLimitMs)}; Hard ${hard.size} × ${hard.size} with three, one with no number beside it, ${s(hard.timeLimitMs)}; Expert ${expert.size} × ${expert.size} with one ≠ pair, ${s(expert.timeLimitMs)}.`, helpOnly: true },
    ],
    score: puzzleScoreList({
      finish: "close the one loop that fits",
      speed: { max: LOOPLINE_AGREED.speed, fullByS: normal.fullByS, note: `Hard ${hard.fullByS} s, Expert ${expert.fullByS} s` },
      bonuses: [{ label: "Clean strokes", how: `${LOOPLINE_AGREED.perStroke} less for each that makes a branch, an overfilled number or a loop too soon`, max: LOOPLINE_AGREED.clean }],
      unfinished: "the share of the loop drawn, less lines off it",
      total: 200,
    }),
  };
}
