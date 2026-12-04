/**
 * tile-frame-check (stage 12 T1; presentation only; ~1 s, no browser). Proves:
 *  1. The v5 tiles are exactly the active games in a puzzle category (TILE_V5_SPOTS, written by
 *     scripts/shots/tile-scenes.ts from scripts/shots/tile-scenes/v5.ts), each with an image and its lit spot inside the tile.
 *  2. GameIcon draws a v5 tile with the fine edge and no coloured border (data-tile="v5", theme.css), and below 100 px
 *     its art alone, about 30 % larger, centred on the spot; an arcade game's tile is untouched until T2.
 *  3. GameTile's card: the fade, the stars just above the name, the name with the game's motif just after its last
 *     word (a word joiner keeps them on one line), never an ellipsis: the name's fit steps (TILE_NAME_STEPS) shrink a
 *     line, then wrap to two, and the card's CSS clips nothing.
 *
 *   bun scripts/tile-frame-check.tsx
 */
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";

import { GameIcon, V5_SMALL_PX } from "../src/components/app/GameIcon";
import { TILE_SCENES, TILE_V5_SPOTS } from "../src/components/app/gameIcons/tileScenes.data";
import { GameTile, TILE_NAME_STEPS } from "../src/design/components/GameTile";
import { ACTIVE_PUZZLE_TYPES, puzzleDef } from "../src/lib/duel/catalogue";
import type { PuzzleType } from "../src/lib/duel/types";

let failures = 0;
let assertions = 0;
function check(ok: boolean, message: string) {
  assertions++;
  if (!ok) {
    failures++;
    console.log(`FAIL ${message}`);
  }
}

// 1. The v5 set.
const puzzles = ACTIVE_PUZZLE_TYPES.filter((t) => puzzleDef(t).category !== "arcade");
const v5 = Object.keys(TILE_V5_SPOTS);
for (const type of puzzles) {
  const spot = TILE_V5_SPOTS[type];
  check(Boolean(spot), `${type}: a v5 tile`);
  check(Boolean(TILE_SCENES[type]), `${type}: has its tile image`);
  if (spot) check(spot.every((v) => v > 0.1 && v < 0.9), `${type}: its spot is inside the tile (${spot.join(", ")})`);
}
for (const type of v5) check((puzzles as string[]).includes(type), `${type}: a v5 tile for a game that is not an active puzzle`);
check(v5.length === puzzles.length, `${v5.length} v5 tiles for ${puzzles.length} active puzzle-category games`);

// 2. GameIcon.
const big = renderToStaticMarkup(<GameIcon type="sudoku" size={160} />);
check(/data-tile="v5"/.test(big) && !/data-tile-small/.test(big), "a v5 tile at 160 px: data-tile, the full frame");
check(/--gi-spot:\d+% \d+%/.test(big), "a v5 tile carries its spot");
const small = renderToStaticMarkup(<GameIcon type="sudoku" size={V5_SMALL_PX - 1} />);
check(/data-tile-small=""/.test(small), `a v5 tile under ${V5_SMALL_PX} px: the art-only crop`);
const arcade = renderToStaticMarkup(<GameIcon type="breaker" size={160} />);
check(!/data-tile=/.test(arcade), "an arcade tile keeps today's frame until T2");
const theme = readFileSync("src/polish-layout/theme.css", "utf8");
check(/\.game-icon\[data-cat\]\[data-tile="v5"\] \{\s*border: 0;/.test(theme), "a v5 tile has no coloured border");
check(/\.game-icon\[data-tile="v5"\]::after \{[^}]*box-shadow: var\(--jz-tile-edge\)/.test(theme), "a v5 tile draws the fine light edge");
check(/\[data-tile-small\] > \.game-icon-img \{\s*transform: scale\(1\.3\);\s*transform-origin: var\(--gi-spot/.test(theme), "the small crop: 1.3× about the spot");

// 3. GameTile's card.
for (const type of ["sudoku", "chain", "breaker"] as PuzzleType[]) {
  const html = renderToStaticMarkup(<GameTile type={type} size="card" name="Don’t Break the Chain" stars={{ easy: true, classic: false, hard: false }} />);
  check(html.includes('class="jz-tile-fade"'), `${type}: the card's fade`);
  check(html.indexOf('data-jz="stars"') > -1 && html.indexOf('data-jz="stars"') < html.indexOf("jz-tile-name"), `${type}: the stars sit above the name`);
  const name = /<span[^>]*class="jz-tile-name"[\s\S]*?<\/svg><\/span><\/span>/.exec(html)?.[0] ?? "";
  check(name.includes(`data-game-motif="${type}"`), `${type}: the motif sits inside the name, after its words`);
  check(name.includes("⁠"), `${type}: a word joiner keeps the motif with the last word`);
  check(/data-lines="[12]"/.test(name), `${type}: the first frame's estimate of the name's lines`);
}
const css = readFileSync("src/design/components.css", "utf8");
const card = /\.jz-tile\[data-size="card"\] \.jz-tile-name \{([^}]*)\}/.exec(css)?.[1] ?? "";
check(/text-overflow: clip/.test(card) && !/ellipsis/.test(card), "the card's name is never cut with an ellipsis");
check(/font-stretch: 125%/.test(card) && /font-weight: 800/.test(card) && /text-transform: uppercase/.test(card), "the name: Archivo at its widest and heaviest, capitals");
check(TILE_NAME_STEPS[0]![0] === 1 && TILE_NAME_STEPS[0]![1] === 1, "the fit starts at one line, full size");
check(TILE_NAME_STEPS.some(([lines]) => lines === 2) && TILE_NAME_STEPS.findIndex(([l]) => l === 2) > TILE_NAME_STEPS.findIndex(([l, s]) => l === 1 && s < 1), "a name shrinks on one line before it takes two");
for (let i = 1; i < TILE_NAME_STEPS.length; i++) {
  const [l0, s0] = TILE_NAME_STEPS[i - 1]!;
  const [l1, s1] = TILE_NAME_STEPS[i]!;
  check(l1 > l0 || (l1 === l0 && s1 < s0), `fit step ${i}: more lines, or the same lines smaller`);
}

console.log(`tile-frame-check: ${v5.length} v5 tiles; ${assertions} assertions.`);
if (failures) {
  console.log(`FAIL tile-frame-check: ${failures} failure(s)`);
  process.exit(1);
}
console.log("PASS tile-frame-check");
