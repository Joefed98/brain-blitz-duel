/**
 * Where a signed December 2026 look stands, for the games whose picture does not centre the board under a tray. Shared by
 * puzzle-frame-check and phone-gap-check, which hold each of them to its own picture in the centring line's place (Joe's
 * adviser, 24 and 25 Dec 2026: never a bare skip): where the board sits, and how far every control ends above the bottom.
 * Figures in CSS px, read off docs/design/signed-dec-2026/<id>/look/ (claude/signed-pack-dec24), for the checks' own deals
 * (seed 41).
 */
import type { Page } from "playwright";

type Box = readonly [left: number, top: number, width: number, height: number];

interface SignedPlace {
  why: string;
  /** The board's own element, or the elements that make it up. */
  board: string;
  /** Its place in the two pictures, 375×667 and 390×844; at another size its sides and ends stand on the line between them. */
  at?: { 667: Box; 844: Box };
  /** Or a board that fills from the count strip to the buttons: its gap at each side and under the strip, and the most above the buttons. */
  fills?: { side: number; top: number; foot: number };
  /** How far off an edge may be (px). */
  slack: number;
  /** What a finger presses or drags. */
  controls: string;
  /** The least clear space under a control (px): CONTROL_FOOT unless the picture itself has less. */
  clear?: number;
}

/** The least clear space under a control (px), as on every play screen. */
export const CONTROL_FOOT = 16;
/** On a phone larger than the pictures (430×932) some looks stop growing: an edge may be this far off the pictures' line. */
const PAST_PICTURES = 3;
/** Labyrinth's wooden edge round its grid (labyrinthGarden.ts EDGE). */
const GARDEN_EDGE = 8;

export const SIGNED_PLACE: Record<string, SignedPlace> = {
  wordslide: {
    why: "the drum runs from the count to Reset",
    board: "[data-drum]",
    at: { 667: [3, 122, 329, 471], 844: [2, 144, 344, 604] },
    slack: 1,
    controls: "button, [data-cell]",
  },
  swapword: {
    why: "the tiles run from the count to the foot",
    board: "[data-sw-board]",
    at: { 667: [8, 118, 359, 534], 844: [8, 145, 374, 675] },
    slack: 1,
    // The tiles as drawn: the last row's touch cell runs 3 px further, 15 px above the bottom at 375×667, as in the picture.
    controls: "button, [data-cap]",
  },
  wordhunt: {
    why: "the tiles hang from the target's line, with the plaque under them",
    board: "[data-wordhunt-board]",
    at: { 667: [5, 101.5, 365, 462], 844: [5, 132, 380, 564] },
    slack: 1,
    controls: "button, [data-cell]",
  },
  strikeout: {
    why: "the words run from the strikes' lamps to the buttons over the keys",
    board: "[data-so-row]",
    at: { 667: [5, 99.6, 365, 309.7], 844: [5, 118, 380, 429] },
    slack: 1,
    controls: "button",
    // The picture's own keyboard ends 14 px above the bottom, at both sizes.
    clear: 14,
  },
  tilegrid: {
    why: "the board hangs 12 px under the header, over the rack",
    board: ".il-board",
    at: { 667: [3, 64, 369, 418], 844: [3, 64, 384, 583] },
    slack: 1,
    controls: "button",
    // The picture's own Clear and Done end 13 px above the bottom, at both sizes.
    clear: 13,
  },
  // Gridlock's car park. The picture starts it 6 px under the header; the count has since moved over it (the build guide's
  // rule for every puzzle), so it starts 6 px under the count strip, and runs down to the buttons.
  unblock: {
    why: "the car park runs from the count to the buttons, edge to edge",
    board: ".gl-frame",
    fills: { side: 1, top: 6, foot: 14 },
    slack: 1,
    controls: "button",
  },
  // Labyrinth's garden fills the screen under the header and is dragged on: it has no tray and no buttons. Its board is the
  // sand bed on its wooden edge, 8 px round the grid. The picture's bed ends at the very foot; the built one 3 px above it.
  maze: {
    why: "a full-screen garden",
    board: "[data-maze-board]",
    at: { 667: [3, 52, 369, 615], 844: [3, 52, 384, 792] },
    slack: 3,
    controls: "button",
  },
};

/** What is wrong with a signed look's place: its board off its picture's figures, or a control too near the bottom. */
export async function signedPlace(page: Page, game: string, w: number, h: number, dealt: { cells?: unknown[]; cols?: number }): Promise<string[]> {
  const signed = SIGNED_PLACE[game]!;
  const wrong: string[] = [];
  const seen = await page.evaluate(([board, controls]) => {
    const box = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { left: r.left, top: r.top, right: r.right, foot: r.bottom, name: (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 12) || el.className.toString().slice(0, 24) };
    };
    const all = (q: string) => [...document.querySelectorAll(`[data-game-stage] :is(${q})`)].map(box).filter((b) => b.right > b.left && b.foot > b.top);
    const strip = [...document.querySelectorAll(".play-count-host")].filter((el) => el.childElementCount > 0).map(box).find((b) => b.foot > b.top);
    return { board: all(board), controls: all(controls), strip: strip?.foot ?? null };
  }, [signed.board, signed.controls] as const);
  if (!seen.board.length) return [`no board (${signed.board})`];
  const edge = game === "maze" ? GARDEN_EDGE : 0;
  const grid = [Math.min(...seen.board.map((b) => b.left)), Math.min(...seen.board.map((b) => b.top)), Math.max(...seen.board.map((b) => b.right)), Math.max(...seen.board.map((b) => b.foot))] as const;
  const at = [grid[0] - edge, grid[1] - edge, grid[2] + edge, grid[3] + edge] as const;
  const say = (edges: readonly number[]) => edges.map((v) => v.toFixed(1)).join(", ");
  if (signed.at) {
    const edges = ([l, t, wide, tall]: Box) => [l, t, l + wide, t + tall];
    const [small, large] = [edges(signed.at[667]), edges(signed.at[844])];
    // Sides by the screen's width, ends by its height.
    const want = small.map((v, i) => v + (large[i]! - v) * (i % 2 ? (h - 667) / (844 - 667) : (w - 375) / (390 - 375)));
    const slack = h > 844 ? Math.max(signed.slack, PAST_PICTURES) : signed.slack;
    if (at.some((v, i) => Math.abs(v - want[i]!) > slack))
      wrong.push(`the board's edges are at ${say(at)} (left, top, right, foot), not its signed ${say(want)} (${signed.why})`);
  }
  if (signed.fills) {
    const { side, top, foot } = signed.fills;
    const buttons = Math.min(...seen.controls.map((c) => c.top));
    if (seen.strip === null) wrong.push("no count strip over the board");
    else if (Math.abs(at[0] - side) > signed.slack || Math.abs(w - at[2] - side) > signed.slack || Math.abs(at[1] - seen.strip - top) > signed.slack || at[3] > buttons || buttons - at[3] > foot)
      wrong.push(`the board's edges are at ${say(at)} (left, top, right, foot), not ${side} px from each side, ${top} under the count (${seen.strip.toFixed(1)}) and at most ${foot} above the buttons (${buttons.toFixed(1)}) (${signed.why})`);
  }
  const clear = signed.clear ?? CONTROL_FOOT;
  if (game === "maze") {
    // No buttons, as signed; the lowest thing a finger must reach is the flag's cell, in the last row.
    if (seen.controls.length) wrong.push(`${seen.controls.length} button(s) on the garden, which has none in its picture`);
    const rows = (dealt.cells?.length ?? 0) / (dealt.cols ?? 0);
    const flag = h - (grid[3] - (grid[3] - grid[1]) / rows / 2);
    if (!(rows > 1)) wrong.push("the dealt garden has no rows to read the flag's cell from");
    else if (flag < clear) wrong.push(`the flag's cell is centred ${flag.toFixed(1)} px above the bottom (at least ${clear})`);
  } else if (!seen.controls.length) wrong.push(`no controls found (${signed.controls})`);
  // A twentieth of a pixel: a laid-out edge's rounding, never a figure's.
  for (const c of seen.controls) if (h - c.foot < clear - 0.05) wrong.push(`${c.name} ends ${(h - c.foot).toFixed(1)} px above the bottom (at least ${clear})`);
  return wrong;
}
