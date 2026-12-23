import { boardBox } from "@/lib/boardBox";
import { prefersReducedMotion } from "@/lib/motion";
import { demoHushed } from "@/lib/sound";

import {
  BOARD_FINISH_REDUCED_MS,
  BOARD_LOSS_MS,
  BOARD_WIN_MS,
  boardFinishHandlers,
  type BoardFinishContext,
  type BoardFinishKind,
} from "./puzzleFrame";

/**
 * The round's in-world finish on the board (the puzzle frame, 14 Dec 2026): the DOM half of lib/frame/puzzleFrame.ts,
 * played from the verdict (a solve, useSignature) and the buzzer (finishMoment's playTimeoutFinish). Display only.
 */

function liveLayout(): HTMLElement | null {
  const stage = document.querySelector("[data-round-layout] [data-game-stage]");
  return stage ? (stage.closest("[data-round-layout]") as HTMLElement | null) : null;
}

/**
 * Plays the round's in-world finish on the board: the stage's own (useBoardFinish) or the frame's default (a light on
 * the board's edge only, in gold for a win and the loss red for a loss, whatever the game's family colour; never over the board itself). Returns how long it runs (ms), 0 when nothing plays (an intro
 * demo, no live puzzle board). The default's layer stays lit until the round's screen goes (every animation ends
 * visible); reduced motion: one short fade to that state.
 */
export function playBoardFinish(kind: BoardFinishKind, type: string, opts: { score?: number } = {}): number {
  if (typeof document === "undefined" || demoHushed()) return 0;
  const layout = liveLayout();
  const region = layout?.querySelector<HTMLElement>("[data-game-region]");
  if (!layout || !region || layout.getAttribute("data-frame") !== "puzzle") return 0;
  const reduced = prefersReducedMotion();
  const tray = region.querySelector<HTMLElement>("[data-game-tray][data-placed]");
  const arena = region.querySelector("[data-game-stage] [data-game-arena]");
  const r = region.getBoundingClientRect();
  let board: BoardFinishContext["board"] = null;
  if (tray) {
    const b = tray.getBoundingClientRect();
    board = { left: b.left, top: b.top, width: b.width, height: b.height };
  } else if (arena) {
    const b = boardBox(arena);
    board = { left: b.left, top: b.top, width: b.right - b.left, height: b.bottom - b.top };
  }
  const fallback = reduced ? BOARD_FINISH_REDUCED_MS : kind === "win" ? BOARD_WIN_MS : BOARD_LOSS_MS;
  layout.setAttribute("data-board-finish", kind);
  // The board it played on: a new board (the next round on the same screen) clears it (PuzzleFrame's centring).
  arena?.setAttribute("data-board-finished", kind);
  const own = boardFinishHandlers(type)?.[kind];
  if (own) {
    let ms: number | void = undefined;
    try {
      ms = own({ kind, reduced, board, ...(typeof opts.score === "number" ? { score: opts.score } : {}) });
    } catch {
      /* display only: a stage's finish that throws never stops the round */
    }
    return typeof ms === "number" && ms >= 0 ? ms : fallback;
  }
  if (!board) return 0;
  region.querySelector("[data-board-finish-fx]")?.remove();
  const fx = document.createElement("div");
  fx.setAttribute("data-board-finish-fx", kind);
  fx.setAttribute("aria-hidden", "true");
  if (reduced) fx.setAttribute("data-reduced", "");
  fx.style.left = `${board.left - r.left}px`;
  fx.style.top = `${board.top - r.top}px`;
  fx.style.width = `${board.width}px`;
  fx.style.height = `${board.height}px`;
  // The board's own light (a wash and the sweep, clipped to the board) inside; the glow round it is the box's own.
  const lit = document.createElement("b");
  lit.appendChild(document.createElement("i"));
  fx.appendChild(lit);
  region.appendChild(fx);
  return fallback;
}

// Development and checks only (puzzle-frame-check, the capture tool): play a finish on the live board from the page.
if (import.meta.env?.DEV && typeof window !== "undefined") {
  (window as unknown as { __duelzBoardFinish?: typeof playBoardFinish }).__duelzBoardFinish = playBoardFinish;
}
