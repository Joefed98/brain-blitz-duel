/**
 * Touches and keys on Mahjong's signed table (mahjongRev 6): Undo, Hint and Reset are drawn on the baize, and Reset asks
 * first on the table too. It only turns presses into the same inputs the old button row sent; tiles stay with the stage.
 */
import { MAHJONG_BUTTON_RESET, MAHJONG_INPUT_BUTTON, type MahjongState } from "../mahjong";
import type { MahjongView } from "../mahjong.renderer";
import { confirmHit } from "./cardButtons.renderer";
import { cardConfirmCue } from "@/lib/fx/gameSounds";
import { type MahjongTable, mahjongSignedButtonHit } from "./mahjongSigned.renderer";
import { SIGNED_W } from "./signedDeck.renderer";

type Press = { k: number; a: number; b: number; c: number };
const press = (a: number): Press => ({ k: MAHJONG_INPUT_BUTTON, a, b: 0, c: 0 });

/** Opens Reset's question, if there is anything to reset. */
function ask(state: MahjongState | null, view: MahjongView): void {
  if (!state?.history?.length) return;
  view.confirm = true;
  cardConfirmCue();
}

/** A touch the buttons or the question take: the input it sends, null for none; undefined when it belongs to the tiles. */
export function mahjongSignedPress(
  state: MahjongState,
  view: MahjongView,
  table: MahjongTable,
  kind: "down" | "move" | "up",
  x: number,
  y: number,
): Press | null | undefined {
  if (view.confirm) {
    const hit = confirmHit(SIGNED_W, table.h, x, y);
    if (kind === "down") view.confirmHeld = hit;
    if (kind !== "up") return null;
    const held = view.confirmHeld;
    view.confirmHeld = null;
    if (!held || held !== hit) return null;
    view.confirm = false;
    return hit === "ok" ? press(MAHJONG_BUTTON_RESET) : null;
  }
  if (kind !== "down" && view.button === undefined) return undefined;
  const button = mahjongSignedButtonHit(state, x, y, table);
  if (kind === "down") {
    if (button < 0) return undefined;
    view.button = button;
    view.hold = null;
    // Undo and Hint act at once, as before; Reset asks when it is let go.
    return button === MAHJONG_BUTTON_RESET ? null : press(button);
  }
  const held = view.button;
  if (kind === "up" || button !== held) view.button = undefined;
  if (kind === "up" && button === held && held === MAHJONG_BUTTON_RESET) ask(state, view);
  return null;
}

/** R asks, Enter resets, Escape keeps the board. True when the key was the table's. */
export function mahjongSignedKey(
  state: MahjongState | null,
  view: MahjongView,
  kind: "down" | "up",
  key: string,
  send: (input: Press) => void,
): boolean {
  if (key === "r" || key === "R") {
    if (kind === "down") ask(state, view);
    return true;
  }
  if (!view.confirm || (key !== "Enter" && key !== "Escape")) return false;
  if (kind === "down") {
    view.confirm = false;
    if (key === "Enter") send(press(MAHJONG_BUTTON_RESET));
  }
  return true;
}
