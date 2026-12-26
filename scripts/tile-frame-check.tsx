/**
 * tile-frame-check (stage 12 T1; presentation only; ~1 s, no browser). Proves:
 *  1. The v5 tiles are exactly the active games (T2, 4 Dec 2026; T1 the puzzle categories) (TILE_V5_SPOTS, written by
 *     scripts/shots/tile-scenes.ts from scripts/shots/tile-scenes/v5.ts), each with an image and its lit spot inside the tile.
 *  2. GameIcon draws a v5 tile with the fine edge and no coloured border (data-tile="v5", theme.css), and below 100 px
 *     its art alone, about 30 % larger, centred on the spot; an arcade game's v5 tile keeps its group (data-group) but
 *     draws the same frame (no group border or Retro glow).
 *  3. GameTile's card (frame B, 25 Dec 2026, Joe): the name plate in the category's colour, the stars above the name, the
 *     game's motif beside it, never an ellipsis: the name's fit steps (TILE_NAME_STEPS) shrink a
 *     line, then wrap to two (never three), never under 10 px; every long word in a live game's name has a break point
 *     (TILE_NAME_BREAKS), shown with a drawn hyphen, so the name's text is unchanged; the card's CSS clips nothing.
 *  4. The Games page's game of the day breaks a long name at its soft hyphen, so it never runs under Play.
 *
 *   bun scripts/tile-frame-check.tsx
 */
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";

import { GameIcon, V5_SMALL_PX } from "../src/components/app/GameIcon";
import { TILE_SCENES, TILE_V5_SPOTS } from "../src/components/app/gameIcons/tileScenes.data";
import { GameTile, TILE_NAME_BREAKS, TILE_NAME_STEPS, softBreaks } from "../src/design/components/GameTile";
import { ACTIVE_PUZZLE_TYPES, puzzleDef, puzzleName } from "../src/lib/duel/catalogue";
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
// T2 (4 Dec 2026): the v5 set is every active game, the arcade games included (it was the puzzle categories' 51 in T1).
const puzzles = [...ACTIVE_PUZZLE_TYPES];
const v5 = Object.keys(TILE_V5_SPOTS);
for (const type of puzzles) {
  const spot = TILE_V5_SPOTS[type];
  check(Boolean(spot), `${type}: a v5 tile`);
  check(Boolean(TILE_SCENES[type]), `${type}: has its tile image`);
  if (spot) check(spot[0] > 0.1 && spot[0] < 0.9 && spot[1] > 0 && spot[1] < 0.5, `${type}: the small crop's centre is in the art's area, the top half (${spot.join(", ")})`);
}
for (const type of v5) check((puzzles as string[]).includes(type), `${type}: a v5 tile for a game that is not active`);
check(v5.length === puzzles.length, `${v5.length} v5 tiles for ${puzzles.length} active games`);

// 2. GameIcon.
const big = renderToStaticMarkup(<GameIcon type="sudoku" size={160} />);
check(/data-tile="v5"/.test(big) && !/data-tile-small/.test(big), "a v5 tile at 160 px: data-tile, the full frame");
check(/--gi-spot:\d+% \d+%/.test(big), "a v5 tile carries its spot");
const small = renderToStaticMarkup(<GameIcon type="sudoku" size={V5_SMALL_PX - 1} />);
check(/data-tile-small=""/.test(small), `a v5 tile under ${V5_SMALL_PX} px: the art-only crop`);
const arcade = renderToStaticMarkup(<GameIcon type="breaker" size={160} />);
check(/data-tile="v5"/.test(arcade) && /data-group="retro"/.test(arcade), "an arcade tile (T2) is a v5 tile and keeps its group");
check(/\.game-icon\[data-cat\]\[data-tile="v5"\]\[data-group\] \{\s*box-shadow: var\(--jz-shadow-tile\);/.test(readFileSync("src/polish-layout/theme.css", "utf8")), "an arcade v5 tile draws no group glow");
const theme = readFileSync("src/polish-layout/theme.css", "utf8");
check(/\.game-icon\[data-cat\]\[data-tile="v5"\] \{\s*border: 0;/.test(theme), "a v5 tile has no coloured border");
check(/\.game-icon\[data-tile="v5"\]::after \{[^}]*box-shadow: var\(--jz-tile-edge\)/.test(theme), "a v5 tile draws the fine light edge");
check(/\[data-tile-small\] > \.game-icon-img \{\s*transform: scale\(1\.3\);\s*transform-origin: var\(--gi-spot/.test(theme), "the small crop: 1.3× about the spot");

// 3. GameTile's card.
for (const type of ["sudoku", "chain", "breaker"] as PuzzleType[]) {
  const html = renderToStaticMarkup(<GameTile type={type} size="card" name="Don’t Break the Chain" stars={{ easy: true, classic: false, hard: false }} />);
  check(/class="jz-tile-plate" data-tab/.test(html) && /--tile-cat:var\(--jz-motif-[a-z]+\)/.test(html), `${type}: the card's name plate, in its category's colour`);
  check(html.indexOf('data-jz="stars"') > -1 && html.indexOf('data-jz="stars"') < html.indexOf("jz-tile-name"), `${type}: the stars sit above the name`);
  const name = /<span[^>]*class="jz-tile-name"[\s\S]*?<\/svg><\/span><\/span>/.exec(html)?.[0] ?? "";
  check(name.includes(`data-game-motif="${type}"`), `${type}: the motif sits inside the name, after its words`);
  check(/<\/span><svg[^>]*class="jz-motif jz-tile-motif"/.test(name), `${type}: the motif stands beside the name, never on a line of its own`);
  check(/data-lines="[12]"/.test(name), `${type}: the first frame's estimate of the name's lines`);
}
const css = readFileSync("src/design/components.css", "utf8");
const card = /\.jz-tile\[data-size="card"\] \.jz-tile-name \{([^}]*)\}/.exec(css)?.[1] ?? "";
check(/text-overflow: clip/.test(card) && !/ellipsis/.test(card), "the card's name is never cut with an ellipsis");
check(/font-stretch: var\(--tile-name-stretch, 105%\)/.test(card) && /font-weight: 800/.test(card) && !/text-transform/.test(card), "the name: Archivo 800 at 105 % width, in its own capitals (frame B)");
check(TILE_NAME_STEPS[0]![0] === 1 && TILE_NAME_STEPS[0]![1] === 1, "the fit starts at one line, full size");
check(TILE_NAME_STEPS.some(([lines]) => lines === 2) && TILE_NAME_STEPS.findIndex(([l]) => l === 2) > TILE_NAME_STEPS.findIndex(([l, s]) => l === 1 && s < 1), "a name shrinks on one line before it takes two");
for (let i = 1; i < TILE_NAME_STEPS.length; i++) {
  const [l0, s0, w0 = 125] = TILE_NAME_STEPS[i - 1]!;
  const [l1, s1, w1 = 125] = TILE_NAME_STEPS[i]!;
  check(l1 > l0 || (l1 === l0 && (s1 < s0 || (s1 === s0 && w1 < w0))), `fit step ${i}: more lines, or the same lines smaller or narrower`);
}

check(/font-size: max\(10px, calc\(11\.2cqw \* var\(--tile-name-scale, 1\)\)\)/.test(card), "the name is never under 10 px");
check(TILE_NAME_STEPS.every(([lines]) => lines <= 2), "a name takes two lines at most");
// Joe's polish list, 4 Dec 2026 ("TESSEL-LATE"): a one-word name narrows on one line before it breaks, and one line
// means one line of text, not one line's width.
{
  const firstTwo = TILE_NAME_STEPS.findIndex(([l]) => l === 2);
  const oneWord = TILE_NAME_STEPS.map(([l, , w, only], i) => ({ l, w, only, i })).filter((s) => s.only);
  check(oneWord.length > 0 && oneWord.every((s) => s.l === 1 && s.w !== undefined && s.w < 125 && s.i < firstTwo), "a one-word name narrows on one line before it takes two");
  const src = readFileSync("src/design/components/GameTile.tsx", "utf8");
  check(/getClientRects\(\)/.test(src) && /oneLine &&/.test(src), "one line is judged by the text's line boxes, not its width alone");
}
check(/\.jz-tile-hy\[data-on\]::after \{\s*content: "-";/.test(css), "a broken word shows a drawn hyphen");
for (const type of ACTIVE_PUZZLE_TYPES) {
  for (const word of puzzleName(type).split(/\s+/)) {
    if (word.length < 9 || word.includes("-")) continue;
    const at = TILE_NAME_BREAKS[word];
    check(Boolean(at) && at!.replace("|", "") === word, `${type}: "${word}" has a break point`);
  }
}
const broken = renderToStaticMarkup(<GameTile type="balance" size="card" name="Counterweight" />);
check(/Counter<span aria-hidden="true" class="jz-tile-hy"><\/span><wbr\/>weight/.test(broken), "Counterweight breaks as Counter-/weight, the hyphen drawn");
check(broken.replace(/<[^>]+>/g, "").replace("\u2060", "") === "Counterweight", "the name's text is unchanged by its break");
// 4. The game of the day.
check(softBreaks("Counterweight") === "Counter\u00ADweight" && softBreaks("Island Link") === "Island Link", "the hero name's soft hyphens");
const games = readFileSync("src/polish-layout/games.css", "utf8");
check(/\.gm-hero-name \{[^}]*hyphens: manual;[^}]*overflow-wrap: anywhere;/.test(games), "the hero name wraps inside its column, never under Play");
check(readFileSync("src/components/games/GamesCatalogue.tsx", "utf8").includes("{softBreaks(name)}"), "the hero draws its name with the soft breaks");

console.log(`tile-frame-check: ${v5.length} v5 tiles; ${assertions} assertions.`);
if (failures) {
  console.log(`FAIL tile-frame-check: ${failures} failure(s)`);
  process.exit(1);
}
console.log("PASS tile-frame-check");
