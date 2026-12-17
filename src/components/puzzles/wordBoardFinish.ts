import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { gameFx } from "@/lib/fx/kit";
import type { BoardFinishContext, BoardFinishHandlers } from "@/lib/frame/puzzleFrame";

import { wordCue } from "./wordFinish";

/**
 * The Word redesign's in-world finishes (Joe's Word galleries, signed off 14 Dec 2026; the puzzle frame's
 * useBoardFinish). Display only: nothing here reads or writes an answer, a grade, a score or the clock, and the round
 * clock never stops for it (no freeze frame).
 *
 * - **Win**: the board lights word by word: each word's pieces lift gold in turn (`word.boardWord`), the last with a
 *   small particle burst (the kit's `win`) and `word.boardWin`.
 * - **Loss** (the buzzer): the words still unfinished are marked on the board one by one in the loss colour
 *   (`word.boardMiss`), starting with the word the player was on, then `word.boardLoss`. The answers stay on the server
 *   until the reveal (CLAUDE.md rule 5), so the live board marks where the missed words are; the reveal that follows
 *   shows their letters.
 *
 * Reduced motion: every word is lit / marked at once with a short fade, nothing moves, no particles.
 */

/**
 * True while a live puzzle board is on the puzzle frame, where the frame plays the stage's board finish: a stage's
 * older solve wave (useWordFinish) stands aside then, so the moment plays once.
 */
export function frameFinishes(): boolean {
  if (typeof document === "undefined") return false;
  const stage = document.querySelector("[data-round-layout] [data-game-stage]");
  return stage?.closest("[data-round-layout]")?.getAttribute("data-frame") === "puzzle";
}

/** One word on the board: its pieces, in reading order. */
export type FinishWord = readonly (Element | null | undefined)[];

/** Gap between words lighting (ms) and how long one word's light takes. */
export const WORD_STEP_MS = 140;
export const WORD_LIGHT_MS = 360;
/** The longest finish (ms): many words step faster so the reveal is never kept long. */
export const WORD_FINISH_CAP_MS = 1500;

const GOLD = "sepia(0.85) saturate(2.4) brightness(1.25) drop-shadow(0 0 6px color-mix(in oklab, var(--primary) 80%, transparent))";
const LOSS = "grayscale(0.6) brightness(0.75) drop-shadow(0 0 4px color-mix(in oklab, var(--destructive) 85%, transparent))";

function stepFor(count: number): number {
  if (count <= 1) return 0;
  return Math.min(WORD_STEP_MS, Math.floor((WORD_FINISH_CAP_MS - WORD_LIGHT_MS) / (count - 1)));
}

function animateAll(word: FinishWord, frames: Keyframe[], delay: number, duration: number): void {
  for (const el of word) {
    if (!(el instanceof Element) || typeof (el as HTMLElement).animate !== "function") continue;
    try {
      (el as HTMLElement).animate(frames, { delay, duration, easing: "cubic-bezier(.2,.9,.25,1)", fill: "forwards" });
    } catch {
      /* display only */
    }
  }
}

const timers = new Set<ReturnType<typeof setTimeout>>();
function later(ms: number, run: () => void): void {
  const t = setTimeout(() => {
    timers.delete(t);
    run();
  }, ms);
  timers.add(t);
}

// The glazed pieces set their own filter with !important. Mark their material as
// the wave arrives so the final colour survives the lift, including reduced motion.
function markWord(word: FinishWord, kind: "win" | "loss", delay: number): void {
  const paint = () => {
    for (const el of word) {
      if (!el?.isConnected || !el.closest(`[data-board-finish="${kind}"]`)) continue;
      const piece = el.closest("[data-wordsmith-tile]") ?? el;
      piece.setAttribute("data-word-finish-mark", kind);
    }
  };
  if (delay) later(delay, paint);
  else paint();
}

/** Lights `words` gold one by one; returns how long it runs (ms). */
export function playWordWin(words: readonly FinishWord[], ctx: Pick<BoardFinishContext, "reduced">): number {
  const real = words.filter((w) => w.some(Boolean));
  if (!real.length) return 0;
  const step = ctx.reduced ? 0 : stepFor(real.length);
  real.forEach((word, i) => markWord(word, "win", i * step));
  if (ctx.reduced) {
    real.forEach((w) => animateAll(w, [{ filter: "none" }, { filter: GOLD }], 0, 240));
    wordCue("word.boardWin");
    return 240;
  }
  real.forEach((w, i) => {
    animateAll(w, [{ transform: "translateY(0) scale(1)", filter: "none" }, { transform: "translateY(-3px) scale(1.08)", filter: GOLD, offset: 0.45 }, { transform: "translateY(0) scale(1)", filter: GOLD }], i * step, WORD_LIGHT_MS);
    later(i * step, () => wordCue("word.boardWord"));
  });
  const end = (real.length - 1) * step + WORD_LIGHT_MS;
  const last = real[real.length - 1]!.filter(Boolean);
  later(end - 120, () => {
    gameFx("win", last[Math.floor(last.length / 2)] ?? null, { silent: true, noHaptic: true });
    wordCue("word.boardWin");
  });
  return end;
}

/** Marks the unfinished `words` in the loss colour one by one; returns how long it runs (ms). */
export function playWordLoss(words: readonly FinishWord[], ctx: Pick<BoardFinishContext, "reduced">): number {
  const real = words.filter((w) => w.some(Boolean));
  if (!real.length) return 0;
  const step = ctx.reduced ? 0 : stepFor(real.length);
  real.forEach((word, i) => markWord(word, "loss", i * step));
  if (ctx.reduced) {
    real.forEach((w) => animateAll(w, [{ filter: "none" }, { filter: LOSS }], 0, 240));
    wordCue("word.boardLoss");
    return 240;
  }
  real.forEach((w, i) => {
    animateAll(w, [{ transform: "translateY(-6px)", filter: "none" }, { transform: "translateY(1px)", filter: LOSS, offset: 0.7 }, { transform: "translateY(0)", filter: LOSS }], i * step, WORD_LIGHT_MS);
    later(i * step, () => wordCue("word.boardMiss"));
  });
  const end = (real.length - 1) * step + WORD_LIGHT_MS;
  later(end - 80, () => wordCue("word.boardLoss"));
  return end;
}

/**
 * A Word stage's finishes on the frame: `win()` and `loss()` answer the words to light / mark at that moment (read
 * from the board as it stands; null skips to the frame's default).
 */
export function useWordBoardFinish(get: { win?: () => readonly FinishWord[] | null; loss?: () => readonly FinishWord[] | null }): void {
  const handlers: BoardFinishHandlers = {};
  if (get.win) {
    handlers.win = (ctx) => {
      const words = get.win?.();
      return words ? playWordWin(words, ctx) : undefined;
    };
  }
  if (get.loss) {
    handlers.loss = (ctx) => {
      const words = get.loss?.();
      return words ? playWordLoss(words, ctx) : undefined;
    };
  }
  useBoardFinish(handlers);
}
