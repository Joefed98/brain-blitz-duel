import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { Window } from "happy-dom";
import { PUZZLE_REGISTRY } from "../src/lib/duel/registry";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { withSeededRandom } from "../src/lib/duel/random";
import { INTRO_EXAMPLE_SEED } from "../src/lib/duel/puzzleDemo";
import { extendWordHuntPath, wordHuntInnerCell, toggleWordsmithTile, puzzleInputDemoCompatible, PUZZLE_INPUT_PRESENTATION, WORDSMITH_PRESENTATION, POLISH_B_PRESENTATION, LOGIC_POLISH_PRESENTATION, LOGIC_OVERHAUL1_PRESENTATION } from "../src/components/puzzles/wordInput";
import { shuffleLetterOrder } from "../src/components/puzzles/letterShuffle";
import { applyPuzzleSurfaces } from "../src/components/puzzles/usePuzzleSurfaces";
import { WORDSMITH_SIZES, type PuzzleType } from "../src/lib/duel/types";

// No browser or pretend layout engine: input arithmetic and SSR/DOM structure only.
assert.deepEqual(toggleWordsmithTile([0, 1, 4, 7], 1), [0, 4, 7]);
assert.deepEqual(toggleWordsmithTile([0, 4], 1), [0, 4, 1]);
assert.deepEqual(toggleWordsmithTile(toggleWordsmithTile([], 3), 3), []);
let hitChecks = 0;
for (const [width, height] of [[390, 700], [375, 667]]) {
  for (const size of [width - 8, height - 220]) {
    const gap = 6, cell = (size - 4 * gap) / 5;
    for (let index = 0; index < 25; index++) {
      const col = index % 5, row = Math.floor(index / 5);
      for (const [fx, fy] of [[0.5, 0.5], [0.21, 0.79], [0.01, 0.5], [0.81, 0.5], [0.5, 0.99]]) {
        const g = { width: size, height: size, cellW: cell, cellH: cell, gapX: gap, gapY: gap, x: col * (cell + gap) + cell * fx, y: row * (cell + gap) + cell * fy };
        const expected = fx >= .2 && fx <= .8 && fy >= .2 && fy <= .8 ? index : null;
        assert.equal(wordHuntInnerCell(g, 5, 5), expected);
        hitChecks++;
      }
      if (col < 4) {
        const g = { width: size, height: size, cellW: cell, cellH: cell, gapX: gap, gapY: gap, x: col * (cell + gap) + cell + gap / 2, y: row * (cell + gap) + cell / 2 };
        assert.equal(wordHuntInnerCell(g, 5, 5), null);
      }
    }
  }
}
assert.deepEqual(extendWordHuntPath([0, 1, 7], 1, 5), [0, 1]);
assert.deepEqual(extendWordHuntPath([0, 1], 7, 5), [0, 1, 7]);
assert.deepEqual(extendWordHuntPath([0, 1], 24, 5), [0, 1]);
assert.deepEqual(extendWordHuntPath([0, 1, 7, 6], 0, 5), [0, 1, 7, 6]);
assert.equal(puzzleInputDemoCompatible("wordsmith", { actions: [] }), false);
assert.equal(puzzleInputDemoCompatible("maze", { actions: [] }), false);
assert.equal(puzzleInputDemoCompatible("wordsmith", { presentation: PUZZLE_INPUT_PRESENTATION }), false);
assert.equal(puzzleInputDemoCompatible("wordsmith", { presentation: WORDSMITH_PRESENTATION }), true);
// Sudoku joined the Polish B demo set: only recordings stamped with that presentation replay.
assert.equal(puzzleInputDemoCompatible("sudoku", {}), false);
// Logic polish (13 Oct 2026) moved Sudoku's board again: Polish B recordings no longer replay.
assert.equal(puzzleInputDemoCompatible("sudoku", { presentation: POLISH_B_PRESENTATION }), false);
// The Logic overhaul (15 Nov 2026) moved it once more: Logic polish recordings no longer replay.
// Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Logic overhaul).
assert.equal(puzzleInputDemoCompatible("sudoku", { presentation: LOGIC_POLISH_PRESENTATION }), false);
assert.equal(puzzleInputDemoCompatible("sudoku", { presentation: LOGIC_OVERHAUL1_PRESENTATION }), true);

const css = readFileSync("src/styles.css", "utf8");
assert.match(css, /\.game-screen,[\s\S]*?canvas,\s*button,[\s\S]*?-webkit-tap-highlight-color: transparent !important/);
// Changed for Tempo's redesign (#761, 18 Dec 2026): the 2D background is clear while the 3D table shows.
assert.match(readFileSync("src/puzzles/beat.tsx", "utf8"), /style=\{\{ \.\.\.NO_SCROLL_STYLE, background: three\.shown \? "transparent" : BEAT_BG \}\}/);
assert.match(css, /sudoku-box-top[^}]*border-top: 3px/);
const wordsmithSource = readFileSync("src/components/puzzles/WordsmithPuzzle.tsx", "utf8");
assert.doesNotMatch(wordsmithSource, /<input|onPointerMove|Math.random/);
// Shuffle is now a deterministic visual reorder that keeps the centre tile fixed.
assert.match(wordsmithSource, /shuffleLetterOrder\(current, WORDSMITH_CENTRE_INDEX\)/);
{
  const start = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const once = shuffleLetterOrder(start, 4);
  assert.equal(once[4], 4);
  assert.deepEqual([...once].sort((a, b) => a - b), start);
  assert.notDeepEqual(once, start);
  assert.deepEqual(shuffleLetterOrder(start, 4), once);
}
assert.match(wordsmithSource, /toggleWordsmithTile/);
assert.match(wordsmithSource, /checkWord\(/);
const keys: PuzzleType[] = ["wordsmith", "wordhunt", "target", "maze", "rings", "lightsout", "sudoku", "flood", "shikaku", "beat"];
const window = new Window();
const root = window.document.createElement("div");
const report = ["# Puzzle input tuning audit", "", "No browser tests. PASS below means source, explicit geometry and SSR structure, not measured device fit or native hold appearance.", "", "## Shared checks", "", `- ${hitChecks} inner-60% Word Hunt hit tests, plus gap, adjacency, diagonal, reuse and backtrack regressions.`, "- Wordsmith tile toggles remove only the re-tapped tile; no input box, typing, shuffle or drag handlers.", "- Game roots, all canvases/buttons and Beat hold canvas explicitly suppress native tap highlights/selection/callouts.", "- Old coordinate-based demos for changed controls fall back to fixed examples until re-recorded.", "", "## Both-size per-game audit", "", "| Game | 390×700 | 375×667 | Source geometry and remaining device checks |", "|---|---|---|---|"];
const notes: Record<string, string> = {
  wordsmith: "Square height/width-fitted segmented regular octagon; eight wedges plus category-accent centre. 52px live/32px static letters, shared intro/reveal geometry. 44px word/action rows and fixed gold-chip slot unchanged. Dropdown unchanged; long reveal lists retain internal scrolling.",
  wordhunt: "Existing 5×5 height/width-fitted square retained. Inner-60% boxes create 40%-cell plus gap dead zones. Previous-cell removes last; nonadjacent/reused hits ignored; second pointer ignored. Drag retained; real finger reliability awaits devices.",
  target: "Undo/Reset each 44×44 with centred 20px SVG; gap 8px. Actions need 88+8+12px plus Lock width: usable widths 382/367px leave 274/259px for Lock. Existing step history is bounded/internal scrolling.",
  maze: "Reset removed. Shared preference retained. 343px control width: four 76.75×68px arrows, 12px gaps; switch on separate 28px row. 104px total replaces old 60+4+44=108px stack; maze loses no height.",
  rings: "Undo/Reset removed, two rotation buttons now (usable-width−8)/2 = 187/179.5px wide, 52px tall. Move replay unchanged. Existing unsolved two-board reveal can internally scroll: not certified no-scroll on short phones.",
  lightsout: "Two 44×44 secondary SVG controls, 12px gap. Board shrinks through existing size container, so larger controls cannot force the board out of its region.",
  sudoku: "Heavy 3px box borders belong to actual cell edges: perimeter plus column 3, rows 2/4. No separate overlay. Equal minmax tracks; fixed 190px reveal and 150px example retained. Device fit remains unverified.",
  flood: "Undo removed, count remains. 52px colour choices + four 8px gaps = 292px, within 358/343px inset widths. Width-led board maximum 358/343px plus controls/count fits estimated 552/519px game space.",
  shikaku: "Explicit size/rows aspect and equal minmax tracks. Reveal max width 170px each, 12px gutter: total 352px fits 382/367px. For every rectangle, all corners and number rows share same tracks; 170px square unaffected by text overlays.",
  beat: "Full flexible canvas within overflow-hidden wrapper, unchanged lane input and replay. Native suppression added inline to canvas and inherited from screen CSS, including long holds; intentional blue lane art remains.",
};
let phases = 0;
for (const key of keys) {
  const def = PUZZLE_REGISTRY[key];
  const full = withSeededRandom(INTRO_EXAMPLE_SEED, () => generatePuzzle(key));
  const pub = splitPuzzle(full).pub;
  for (const [width, height] of [[390, 700], [375, 667]]) {
    window.happyDOM.setWindowSize({ width, height });
    for (const phase of ["live", "intro", "reveal"]) {
      root.innerHTML = phase === "live" ? renderToStaticMarkup(<def.Stage puzzle={pub} phaseStartedAt={0} now={0} locked={false} onSubmit={() => undefined} stateKey={`tuning-${key}`} />)
        : phase === "intro" ? renderToStaticMarkup(<def.IntroExample />)
        : renderToStaticMarkup(<def.Reveal puzzle={full} myAnswer={null} myCorrect={false} myReactionAvgMs={null} timeLimitMs={def.timeLimitMs ?? 60000} />);
      assert.ok(root.innerHTML.length);
      applyPuzzleSurfaces(root as unknown as HTMLElement, key);
      if (key === "wordsmith") {
        // Boards now hold 8-11 letters (WORDSMITH_SIZES); live/reveal show this puzzle's letters.
        const tiles = root.querySelectorAll("[data-wordsmith-tile]").length;
        assert.ok((WORDSMITH_SIZES as readonly number[]).includes(tiles));
        if (phase !== "intro" && full.type === "wordsmith") assert.equal(tiles, full.letters.length);
        assert.equal(root.querySelectorAll("input").length, 0);
        assert.equal(root.querySelectorAll("[data-wordsmith-tile][data-puzzle-cell]").length, 0);
      }
      // Changed 24 Dec 2026 (Joe's standing rule): Turntable's agreed rules (docs/gameplay/games/rings.md, 22 Dec 2026) allow a free Undo and
      // Reset; before: Turntable, like Labyrinth and Colour Flood, had no secondary control.
      if (key === "rings" && phase === "live") {
        assert.deepEqual([...root.querySelectorAll('[data-puzzle-action="secondary"]')].map((b) => b.getAttribute("aria-label")), ["Undo", "Reset"]);
      }
      if (["maze", "flood"].includes(key) && phase === "live") assert.equal(root.querySelectorAll('[data-puzzle-action="secondary"]').length, 0);
      // Changed 24 Dec 2026 (Joe's standing rule): the signed Exact's Undo and Clear are word keys on its pad, at least 43 px high; before: the
      // same two svg icon buttons as Blackout (Undo, Reset).
      if (key === "target" && phase === "live") {
        for (const word of ["Undo", "Clear"]) {
          const button = [...root.querySelectorAll("button.nex-word")].find((b) => b.textContent === word);
          assert.ok(button, `Exact: a ${word} key`);
          assert.ok(Number(/height:\s*([\d.]+)px/.exec(button.getAttribute("style") ?? "")?.[1]) >= 43, `Exact: ${word} is tall enough to tap`);
        }
      }
      if (key === "lightsout" && phase === "live") {
        for (const label of ["Undo", "Reset"]) {
          const button = root.querySelector(`[aria-label="${label}"]`);
          assert.ok(button?.querySelector("svg"));
          assert.equal(button?.getAttribute("data-puzzle-icon"), null);
          assert.ok(button?.classList.contains("puzzle-secondary-control"));
        }
      }
      if (key === "sudoku") {
        // The reveal shows two boards, Solution and Yours (the Logic overhaul's reveal, 15 Nov 2026): every board
        // keeps the box edges. Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Logic overhaul).
        // Changed 24 Dec 2026 (Joe's standing rule): Box Six is Killer Sudoku since 14 Dec 2026: 36 cells under one line drawing whose heavy
        // lines are the box edges, column 3 and rows 2 and 4. Before: .sudoku-grid cells with .sudoku-box-* borders.
        const grids = [...root.querySelectorAll(".killer-face")];
        assert.equal(grids.length, phase === "reveal" ? 2 : 1);
        for (const grid of grids) {
          assert.equal(grid.querySelectorAll(".killer-board > .killer-cell").length, 36);
          assert.equal(grid.querySelectorAll(".killer-box-line").length, 1);
          assert.equal(grid.querySelector(".killer-box-line")?.getAttribute("d"), "M300 0V600M0 200H600M0 400H600");
        }
        assert.equal(root.querySelectorAll('.sudoku-box-outline').length, 0);
      }
      if (key === "shikaku") for (const grid of root.querySelectorAll(".grid")) {
        assert.ok(grid.getAttribute("style")?.includes("aspect-ratio:"));
        assert.ok(grid.getAttribute("style")?.includes("minmax(0, 1fr)"));
      }
      phases++;
    }
  }
  report.push(`| ${def.name} | PASS source/SSR | PASS source/SSR | ${notes[key]} |`);
}
// Segmented octagon is audited independently by presentation-geometry-check.tsx.
report.push("", "## Limits", "", "The document root remains viewport-locked and touched controls introduce no page scrolling. Actual content fit, long text wrapping, native hold highlights, physical drag accuracy and audio require the user's device checks. Existing internal-scroll reveals/dropdowns are explicitly not certified scroll-free.");
mkdirSync(".lovable/audits", { recursive: true });
writeFileSync(".lovable/audits/puzzle-input-oct6.md", report.join("\n") + "\n");
console.log(`PASS ${hitChecks} hit samples; 10 games × 2 sizes × 3 phases = ${phases} source/SSR audits, geometry and input regressions. Device fit unverified.`);