/**
 * On-screen buttons on a computer (stage 2a PR 5, 29 Nov 2026; Joe's decision). Phones and tablets never change: everything here
 * is gated on the live round's control scheme, which is null outside a computer (GameLayout).
 *
 *  - `hide`: a direction-only pad (the four-arrow pad, Fission's ◀ ▶). On a computer the arrow keys (and WASD) do the job, so the
 *    pad is hidden, but only where the game stays fully playable: `when: "keys"` hides it while the keys are on (the default
 *    "Keyboard" scheme); in the "Mouse" scheme, which turns the keys off, a game the mouse cannot move alone keeps its pad. `when:
 *    "desktop"` hides it in both schemes because dragging on the board already moves (Labyrinth, Skid, Heave).
 *  - `keep`: a choice pad (numbers, Pencil / Clear, Undo / Reset, Putt / Chip...). It stays under the board, unchanged for the mouse,
 *    and each button the keyboard can press gets a small key hint, a corner badge drawn in a layer OVER the button (KeyHints), so the
 *    button keeps its own label, size and markup. A button with no key gets no hint (input mapping is lib/desktopKeys.ts's, never
 *    invented here), and neither does one whose label already is the key (the digits, the operators, Enter).
 *
 * Every game with on-screen DOM buttons (THUMB_ROW `buttons`) has a line (desktop-buttons-check fails on one without); the table is
 * printed in docs/design/desktop-buttons.md for Joe. The card games' Undo / Reset / Hint are drawn in the canvas (THUMB_ROW `drawn`)
 * and are not DOM buttons, so they are out of this list.
 */
import type { ControlScheme } from "@/lib/gameControls";

export interface HintRule {
  /** Matches the button's text or its aria-label. */
  match?: RegExp;
  /** The key shown. */
  key: string;
  /** Only buttons inside this `data-game-controls` row (every hint is limited to a controls row; board cells never get one). */
  row?: string;
  /** The key is the button's place in its row, 1-based (Colour Flood's pots are 1–5 left to right). */
  nth?: boolean;
}

export type DesktopButtons =
  | { mode: "hide"; pad: "arrows" | "pad"; when: "keys" | "desktop"; how: string; /** Its other buttons' keys (Undo and Reset stay on screen). */ hints?: readonly HintRule[] }
  | { mode: "keep"; hints: readonly HintRule[]; note?: string };

// The word, and the word with its cost beside it ("Undo free", "Reset (free)").
const Z = { match: /^undo(\s*\(?free\)?)?$/i, key: "Z" } as const;
const R = { match: /^reset(\s*\(?free\)?)?$/i, key: "R" } as const;
const ENTER = (re: RegExp): HintRule => ({ match: re, key: "Enter" });
const BACK = (re: RegExp): HintRule => ({ match: re, key: "⌫" });

export const DESKTOP_BUTTONS: Readonly<Record<string, DesktopButtons>> = {
  // Direction-only pads: hidden on a computer.
  burst: { mode: "hide", pad: "pad", when: "keys", how: "← → / A D hold to move, Space fires; the mouse clicks the arena to fire but moves only with the pad, so the Mouse scheme (keys off) keeps it" },
  maze: { mode: "hide", pad: "arrows", when: "desktop", how: "← → ↑ ↓ / WASD move; or drag on the board" },
  gravity: { mode: "hide", pad: "arrows", when: "keys", how: "← → ↑ ↓ / WASD tilt; the pad was its only mouse control, so the Mouse scheme (keys off) keeps it", hints: [{ match: /^undo\b/i, key: "Z" }, { match: /^reset\b/i, key: "R" }] },
  iceslide: { mode: "hide", pad: "arrows", when: "desktop", how: "← → ↑ ↓ / WASD slide; or drag-flick on the board", hints: [{ match: /^undo\b/i, key: "Z" }, { match: /^reset\b/i, key: "R" }] },
  push: { mode: "hide", pad: "arrows", when: "desktop", how: "← → ↑ ↓ / WASD step; or drag-flick on the board", hints: [{ match: /^undo\b/i, key: "Z" }, { match: /^reset\b/i, key: "R" }] },
  // Choice pads: kept, with key hints.
  curling: { mode: "keep", hints: [{ match: /\bIn$/, key: "I" }, { match: /\bOut$/, key: "O" }, ENTER(/^throw$/i)] },
  // retired 31 Dec 2026, kept for its return: homerun: { mode: "keep", hints: [], note: "no buttons since homerunRev 9 (23 Dec 2026): the swipe is the swing" },
  inkbridge: { mode: "keep", hints: [{ match: /^undo$/i, key: "Z" }, R, { match: /^clear$/i, key: "R" }, ENTER(/^(release|drop)$/i)] },
  mahjong: { mode: "keep", hints: [{ match: /undo( · free)?$/i, key: "Z" }, { match: /reset( · free)?$/i, key: "R" }] },
  minigolf: { mode: "keep", hints: [{ match: /^(putt|chip)$/i, key: "C" }], note: "C switches between putt and chip" },
  orbit: { mode: "keep", hints: [] },
  pool: { mode: "keep", hints: [{ match: /^spin/i, key: "WASD" }, { match: /^where the tip strikes/i, key: "WASD" }, { match: /^(up to|down behind)/i, key: "V" }] },
  outpost: {
    mode: "keep",
    hints: [
      { match: /^Bolt(?! II)/, key: "1", row: "build" },
      { match: /^Frost(?! II)/, key: "2", row: "build" },
      { match: /^Mortar(?! II)/, key: "3", row: "build" },
      { match: /II: (Arc|Glacier|Cluster)/, key: "1", row: "build" },
      { match: /II: (Lance|Shatter|Skyburst)/, key: "2", row: "build" },
      { match: /^Send early/, key: "Space", row: "build" },
    ],
  },
  bomb: { mode: "keep", hints: [ENTER(/^defuse$/i), R], note: "the wires (1–9) and buttons (A / B) are on the board, not a pad: no hint" },
  spotdiff: { mode: "keep", hints: [{ match: /^next/i, key: "N" }] },
  bridges: { mode: "keep", hints: [Z, R] },
  roundtrip: { mode: "keep", hints: [{ match: /^undo( leg)?$/i, key: "Z" }, { match: /^clear$/i, key: "R" }] },
  fences: { mode: "keep", hints: [Z, R] },
  queens: { mode: "keep", hints: [Z, R] },
  pipes: { mode: "keep", hints: [{ match: /\bundo$/i, key: "Z" }, { match: /\breset\b/i, key: "R" }] },
  shikaku: { mode: "keep", hints: [Z, R] },
  lightup: { mode: "keep", hints: [Z, R] },
  nonogram: { mode: "keep", hints: [Z, R], note: "Fill / Cross have no key: Space turns a cell through both" },
  fillomino: { mode: "keep", hints: [{ match: /^eraser$/i, key: "0" }], note: "1–9 are the labels on their buttons: no hint" },
  flood: { mode: "keep", hints: [{ row: "colours", key: "", nth: true }] },
  minesweeper: { mode: "keep", hints: [{ match: /reveal|flag/i, key: "F" }], note: "F switches between Reveal and Flag" },
  safe: { mode: "keep", hints: [ENTER(/^try$/i)], note: "the ▲ ▼ buttons act on one drum: ← → pick it, ↑ ↓ turn it" },
  sudoku: { mode: "keep", hints: [{ match: /^pencil$/i, key: "P" }, BACK(/^clear$/i)], note: "1–6 are the labels on their buttons: no hint" },
  tower: { mode: "keep", hints: [Z, R] },
  tents: { mode: "keep", hints: [Z, R] },
  trail: { mode: "keep", hints: [Z, R] },
  tubes: { mode: "keep", hints: [Z, R] },
  checkout: { mode: "keep", hints: [Z] },
  kakuro: { mode: "keep", hints: [{ match: /^pencil$/i, key: "P" }, BACK(/^clear$/i)], note: "1–9 are the labels on their buttons: no hint" },
  numline: { mode: "keep", hints: [ENTER(/^place$/i)] },
  blockparty: { mode: "keep", hints: [R], note: "no Undo since the connector pieces: a piece is lifted off the board instead" },
  laser: { mode: "keep", hints: [{ match: /^fire$/i, key: "Space" }, R] },
  unblock: { mode: "keep", hints: [Z, R] },
  untangle: { mode: "keep", hints: [Z, R] },
  letterwheel: { mode: "keep", hints: [ENTER(/^submit$/i), { match: /^clear/i, key: "Esc" }, { match: /^shuffle/i, key: "Space" }] },
  strikeout: { mode: "keep", hints: [BACK(/^delete$/i), ENTER(/^solve$/i)], note: "the keypad's keys are the letters themselves" },
  tilegrid: { mode: "keep", hints: [ENTER(/^done$/i)] },
  wordhunt: { mode: "keep", hints: [ENTER(/^submit$/i)] },
  wordsearch: { mode: "keep", hints: [ENTER(/^done$/i)] },
  wordsmith: { mode: "keep", hints: [{ match: /^clear$/i, key: "Esc" }], note: "Enter is the label on its button: no hint" },
  // Word Thief (Dec 2026): as Nucleus, Clear / Done / Enter.
  wordthief: { mode: "keep", hints: [{ match: /^clear$/i, key: "Esc" }], note: "Enter is the label on its button: no hint" },
  codebreaker: { mode: "keep", hints: [BACK(/^lift$/i), ENTER(/^check$/i)], note: "1–8 pick a colour on the tray, which is not a pad: no hint" },
  // The December games (24 Dec 2026).
  // retired 31 Dec 2026, kept for its return: bintoss: { mode: "keep", hints: [], note: "its one button is the cancel spot shown while a flick is held: no key" },
  circuit: { mode: "keep", hints: [{ match: /overdrive/i, key: "O", row: "overdrive" }] },
  divide: { mode: "keep", hints: [], note: "the strip is a thumb's own; the keys are in the Controls list (← → ↑ ↓, Space)" },
  flow: { mode: "keep", hints: [{ match: /^undo\b/i, key: "Z" }, { match: /^reset\b/i, key: "R" }] },
  numpyramid: { mode: "keep", hints: [], note: "Undo and Skip have no key" },
  puckrush: { mode: "keep", hints: [], note: "the row under the rink is a line of words, not a button" },
  rings: { mode: "keep", hints: [{ match: /^undo\b/i, key: "Z" }, { match: /^reset\b/i, key: "R" }, { match: /^turn left$/i, key: "←" }, { match: /^turn right$/i, key: "→" }] },
  trio: { mode: "keep", hints: [], note: "Undo and Reset have no key" },
  blueprint: { mode: "keep", hints: [Z, BACK(/^remove$/i), ENTER(/^(check|done)$/i)] },
  sprint: { mode: "keep", hints: [], note: "the two thumb halves draw nothing: the keys are in the Controls list (F / J or ← →, Space, S)" },
  vertigo: { mode: "keep", hints: [], note: "the thumbs are a phone's own; the keys are in the Controls list (← → / A D, Space, the arrows in the air)" },
};

export function desktopButtonsOf(type: string | undefined): DesktopButtons | null {
  return type ? (DESKTOP_BUTTONS[type] ?? null) : null;
}

/** The pad to hide for this game under this scheme, or null. `scheme` is null off a computer (phones, tablets, demos). */
export function hiddenPadFor(type: string | undefined, scheme: ControlScheme | null): "arrows" | "pad" | null {
  if (!scheme) return null;
  const line = desktopButtonsOf(type);
  if (!line || line.mode !== "hide") return null;
  if (line.when === "keys" && scheme !== "keys") return null;
  return line.pad;
}

/** Whether key hints show: a computer with the keys on. */
export function keyHintsOn(type: string | undefined, scheme: ControlScheme | null): boolean {
  const line = desktopButtonsOf(type);
  return scheme === "keys" && (line?.mode === "keep" || Boolean(line?.hints?.length));
}

/** The key for one button, or null. `text` is its text or aria-label, `row` its `data-game-controls` row, `index` its place in that row. */
export function hintFor(type: string | undefined, text: string, row: string, index: number): string | null {
  const line = desktopButtonsOf(type);
  for (const rule of line?.hints ?? []) {
    if (rule.row !== undefined && rule.row !== row) continue;
    const key = rule.nth ? String(index + 1) : rule.match && rule.match.test(text) ? rule.key : null;
    if (key === null) continue;
    // Joe, 30 Nov 2026: no badge where the key is what the button already says (a "1" button, an "Enter" button).
    return key.trim().toLowerCase() === text.trim().toLowerCase() ? null : key;
  }
  return null;
}
