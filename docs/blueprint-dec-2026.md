# Blueprint (Pattern, Dec 2026, `blueprintRev` 1)

Built to Joe's signed round-3 mockup (PR 752: `docs/mockups/new-games-dec-2026/games/blueprint.md`, page
`src/pages/blueprint.js`). Code: `src/lib/duel/blueprint.ts` (shared rules), `blueprint.server.ts` (the deal),
`blueprintLevels.ts`, `standard/blueprint.server.ts` and `standard/blueprintRules.ts` (the grade), `src/puzzles/blueprint.tsx`
(stage, reveal, intro picture), `blueprintScene.ts` (layout, 2D painter, taps), `src/lib/three/games/blueprint3d.ts` (3D).

## Rules

A base of n × n columns. The goal's shadows are shown on cards: Front (each column line's tallest, left to right),
Side (each row's tallest, seen from the right) and Top (which columns stand). Tap a column to add a cube to it; Remove
takes the picked column's top cube off; Undo takes back the last cube move. Check tests the stack: the first Check whose
stack casts every shown shadow is the finish. Many stacks cast the same shadows; any of them is a finish. Fewer cubes
score more.

- Easy draws the player's own shadows live beside the goal's.
- From Normal up the player's shadows show the last Check and go stale after a move; a Check that misses costs 5.
- On Normal and Hard, one lamp a puzzle: a tap on a card lights that view live for the rest of the puzzle.
- Expert shows the front and the side only, with no lamp.

## Levels (`src/lib/duel/blueprintLevels.ts`)

| Level | Base | Tallest | Views | Live | Lamp | Clock | Full speed by | Par (1,000 deals) |
|---|---|---|---|---|---|---|---|---|
| Easy | 3 × 3 | 2 | front, side, top | yes | no | 90 s | 30 s | 4–6 |
| Normal | 4 × 4 | 3 | front, side, top | on Check | one | 120 s | 45 s | 6–10 |
| Hard | 4 × 4 | 4 | front, side, top | on Check | one | 120 s | 55 s | 8–12 |
| Expert | 5 × 5 | 5 | front, side | on Check | no | 120 s | 65 s | 9–16 |

## The deal (`blueprint.server.ts`)

From the room seed the server builds a random stack (the level's fill, one column at the tallest), keeps it when its
cubes are in the level's range and no shadow is all but full, and stores the shadows, par and one par stack. The
shadows are the clue, so they are public; the par stack is the only secret (`secrets.ts`), for the reveal.

## Par, proved

Par is the fewest cubes that cast the shown shadows (`blueprintFewest`): every standing column needs a cube; each row
needs one column as tall as its shadow and each column line one too; one column can serve both only when the two
heights are equal, so the best is a largest matching of equal heights (per height, over the columns the top shadow
allows). `blueprint-check` proves it against an independent exact search (a dynamic programme row by row over the
covered column lines, where a cell is 0, its row's height or its line's height: any other height covers nothing and
can drop without changing a shadow) on 1,200 random shadow sets and on every one of the 4,000 deals it checks, and on
Easy also against a brute force over every stack.

## Scoring (puzzle scoring standard, `standard/blueprintRules.ts`)

- Matched: **150** + **speed** up to 30 (full by the level's full-speed time, 0 at the buzzer) + **cubes** up to 20
  (full at par, 0 at twice par). Up to 200. From Normal up each missed Check takes 5, off speed first and then cubes,
  never below 150.
- Not matched: up to **120** by the best share of the shadows' squares the stack reached (hits less extras, over the
  goal's squares) plus up to **10** for how early; at most 130.
- The design page proposed 25 + 25; this build uses the standard's 30 + 20 the build message set.
- The server replays the move log (`bp1:` + `+c@t`, `-c@t`, `c@t`, `lv@t`); the phone never sends a score.

`blueprint-check` proves every one of 1,000 room seeds a level reaches 200 through the room grade and the practice
grade (the par stack built a cube every 1.5 s, then Check).

## The look

The mockup's drafting table: the shadow cards and status line over a deep-blue sheet; ice-white bevelled cubes on a
navy lacquer plate with an engraved grid and a brass trim, on a walnut block. One true isometric orthographic camera
(`blueprintBoardTypes.ts` `bpIso` / `bpCamera`) serves the 3D view, the 2D painter, the SVG overlay (labels, the picked
column's outline and ghost cube, the readout "B2 · 2 cubes" above the column) and the taps (`blueprintPick`, the
frontmost column under the finger, else the nearest cell). The win turns the cubes gold under a warm light, the loss
graphite under a red light; the reveal shows spare cubes in amber glass.

## Differences from the signed mockup

Sheets at 375×667 and 390×844 are in `screenshots/new-games-dec-2026/blueprint/build/` (each state beside the
signed mockup, plus `blueprint-sheet-*.png` with every state). What differs:

1. The header is `main`'s shared frame (#760): game name, goal line with progress, the figure row; no Best, no Checks
   chip and no level chip in the header. The goal reads "Stack cubes to cast every shadow" (the mockup: "Cast all three
   shadows").
2. The figure is the frame's row figure (cubes on the left, par on the right), not the mockup's centred 0 CUBES | PAR.
3. The build is drawn live with three.js primitives (rounded cubes, walnut plinth, navy plate), not a Blender render:
   flatter iso camera, less depth of field, no wood grain on the plinth, a gold trim round the plate.
4. The plate keeps headroom above it for the level's tallest stack, so on a blank base it sits lower in the board.
5. No 44 px ring or ghost thumb (mockup annotations); the picked column shows the cyan ghost cube and the readout tag.
6. Win and loss: the frame draws the finish (gold figure, the result card after the round), not a card over the board;
   the board has no purple or red outline. Win cubes are flat gold; loss cubes graphite with a red pool.
7. The answer reveal is the shared option-B reveal (score ring, stat tiles, the cards and the par stack drawn in 2D)
   rather than the mockup's own top bar and Breakdown button; there is no Challenge button.
8. Scoring is the puzzle standard (150 + 30 speed + 20 cubes), not the design page's 25/25 split; par ranges follow the
   proved deals (4–6, 6–10, 8–12, 9–16), so the mockup's sample numbers (par 10, 12, 14) differ.
9. Undo and Remove use the shared secondary button (category-coloured outline); the mockup's are navy.
10. Reset is not in the ⋮ menu (Undo goes back one move at a time).
