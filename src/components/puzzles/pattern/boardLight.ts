import type { BoardFinishContext } from "@/lib/frame/puzzleFrame";

// The frame normally snapshots the tray, which can be a row of indicators.
// Put its light inside the moving artwork instead, so resizing, perspective
// and the win bounce apply to the art and light together.
export function lightPatternBoard(board: Element | null, { kind, reduced }: BoardFinishContext) {
  if (!board) return;
  board.querySelector(":scope > [data-board-finish-fx]")?.remove();
  const light = document.createElement("div");
  light.setAttribute("data-board-finish-fx", kind);
  light.setAttribute("aria-hidden", "true");
  if (reduced) light.setAttribute("data-reduced", "");
  light.style.inset = "0";
  light.style.borderRadius = "inherit";
  const wash = document.createElement("b");
  wash.append(document.createElement("i"));
  light.append(wash);
  board.append(light);
}
