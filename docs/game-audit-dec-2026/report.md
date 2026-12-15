# Game screenshot audit, Dec 2026 (report only)

Pictures of every live game for Joe to judge (1) arcade art and graphics and (2) how well puzzle boards use the screen, especially where the board changes size with the level. Feeds Wave 0's art standard. Nothing under `src/`, `supabase/` or any existing check was changed; no fixes are proposed beyond one line each.

Taken on main 754c5240 with the local dev server only (Supabase pointed at a closed port; nothing on joulz.uk or the live database was touched). Tools: `scripts/audit-dec-2026/` (`arcade-capture.ts`, `puzzle-capture.ts`, `flags.ts`, `sheets.ts`, `report.ts`), built on `scripts/audit/botLog.ts` and the dev-only `auditInput` hook (arcade), `src/lib/boardBox.ts` and `scripts/shots/capture.ts`'s play-area measure (puzzles). Raw frames are in `.shots/game-audit-dec-2026/` (gitignored); only the contact sheets are committed.

## Contact sheets (`screenshots/game-audit-dec-2026/`)

| Sheet | Contents |
|---|---|
| `sheet-arcade-retro.jpg` | 10 games, start · mid · end, 390×844 @2x, Normal |
| `sheet-arcade-sports.jpg` | 6 games |
| `sheet-arcade-cards.jpg` | 5 games |
| `sheet-arcade-action.jpg` | 6 games |
| `sheet-arcade-strategy.jpg` | 5 games |
| `sheet-puzzles-word.jpg` | each game: 4 levels at 390×844 over 4 levels at 375×667; each frame labelled game · level · size, board share of height and smallest cell; a red edge marks a flagged frame |
| `sheet-puzzles-number.jpg`, `-speed.jpg`, `-attention.jpg`, `-pattern.jpg`, `-logic.jpg` | the same, one per category (Bonk, Tenfall and Pull! are in Speed, Minefield in Logic) |

## What was captured, and what it is not

- **Roster.** 83 live games from `ACTIVE_PUZZLE_TYPES` (retired games skipped): 32 arcade (Retro 10, Sports 6, Cards & Board 5, Action 6, Strategy 5; the arcade-group list also names retired games) and 51 puzzle-side (the puzzles plus Bonk, Tenfall, Pull! and Minefield, which sit in Speed and Logic). Every game offers Easy, Normal, Hard and Expert, so 51 × 4 levels × 2 sizes = 408 puzzle frames.
- **Arcade.** Practice on the fixed intro example at Normal, 390×844, DPR 2, Math.random seeded. All 32 games have a skill-band bot, so every run is the **Near-perfect bot's input log** played through the audit hook (no scripted fallback was needed). Three frames: *start* 0.7 s after Ready; *mid* the busiest frame (largest PNG) sampled between 25 % and 85 % of the round; *end* the last frame before the reveal appears. The busiest frame often lands on an Overcharge moment (gold edge, "Double points" pill), so mid frames show that more than a typical second of play. Summit's mid frame is the reveal beginning to fade in (the bot clears the board by 30 s, before the sampling window closed). Thirteen was re-run once because its first end frame was taken before the clear; the re-run ends on "CLEARED!". One bot run per game: a frame is one moment, not the whole game's look.
- **Puzzles.** A regular practice deal at the chosen level (the level is set in device storage, `duelz-levels:v1`; every response names the level it dealt), the board as first dealt, clock running, Ready pressed. **No mid-solve frames**: the capture drivers in `scripts/shots/drivers/` are written for the Normal intro example's solution and cannot play another level's deal, so every frame, Normal included, is the untouched board. Board size does not depend on solve progress, and every board shows its givens, but a half-filled look is not shown.
- **Measures** (in the page, `figures` per frame in `.shots/game-audit-dec-2026/puzzle-report.json`): *board* = `boardBox` of the arena (what `frame-probe.ts` measures); for four games (Nucleus, Roundabout, Strikeout, Topsy-Turvy) the arena is a small part of the play area (Nucleus' letter dial is outside it), so the play area (the stage without its controls) is the board. *Share* = of the viewport's width and height (a real iPhone also loses its notch and home-bar strips). *Smallest cell* = the smallest element of the largest group of six or more same-sized squarish elements in the board: a DOM heuristic, so it is reported **only for grid or tile boards** (it lands on wires, jugs, dials or scattered shapes elsewhere: Bomb Defusal, Brimful, Checkout, Ballpark, Counterweight, Exact, Operator, Flash, Ascend, Labyrinth, Chain, Hanoi, Safe Cracker, Bonk, Tenfall, Pull!, Polypotions, Tally, Minefield and Gridlock show "–"; Gridlock's and Minefield's boards are canvases). *Empty above / below* = vertical screen space above or below the board that no visible content (text, controls, images) covers, so it includes the band under the header and the gap above the board; *near* = the gap to the nearest content.
- **Flags** (Joe's rules): board under 55 % of the screen's height; smallest cell under 32 px; a cell size that drops more than 25 % from Normal; more than 120 px empty above or below the board; anything scrolling or cut off. Nothing scrolled in any frame. The `frame-probe` text-overflow test also fired on the header's "Score" label (a collapsed 1 px slot, never drawn: dropped) and, on the goal line, in 19 frames (14 at 375×667, 5 at 390×844; Loopline, Pipeline, Shikaku and Exact). In the frames looked at (Loopline Easy, Pipeline Easy at 375×667) the goal text is not visibly clipped, so it is listed apart and not counted as cut off.

## Arcade: the ten weakest-looking games

A judgement from the three frames on each sheet, not a measurement; ranked weakest first. Plain lines only, no proposals.

1. **Fission** (Retro): flat dark-green field with a few tiny atoms and a small ship in mostly empty space; no background or depth; the two big flat arrow buttons are the heaviest thing on screen.
2. **Rally** (Retro): one flat teal-blue court with faint lines, tiny balls and pads, most of the screen empty; the end frame is almost blank behind the banner.
3. **Meteor** (Retro): dark grid board, mostly empty, small rocks and a thin comet at low contrast; it is hard to tell where anything is.
4. **Wavefront** (Retro): small ships on empty dark space, a tiny player ship, big banner text laid over the formation; the end frame is nearly blank.
5. **Hover** (Retro): two repeating flat pillars and a small craft in a large empty field; start, mid and end look almost the same.
6. **Roofbound** (Action): murky grey-brown cave, a tiny hero that is hard to find, wide empty orange gradients, small HUD.
7. **Orbit** (Action): sparse black space with small planets and rocket; the end card is a flat brown wash with a small glowing orb.
8. **Ball Tracker** (Strategy): tan wood board of many near-identical tubes, tiny marbles, low contrast; busy but hard to read, and the end frame dims the whole board.
9. **Iron Wall** (Action): an empty grey road with tiny, nearly invisible tanks; most of the screen is flat sand and sky.
10. **Free Cell** (Cards & Board): small cards with tiny corner indices on flat navy felt, dense columns and a large empty bottom; Five Hands and Thirteen share the flat felt.

Stronger by comparison: Home Run, Top Bins, Apex, Cue Ball, Curl Champ, Pinball, Blockzone, High Rise, Moon Climb, Gemstone, Coral Pop and Rainbow Bridge fill the screen with detailed, lit art.

## Puzzles: what the figures say

- At Normal on 390×844, **32 of 51** boards are under 55 % of the screen's height (22 of 51 at 375×667). Most are square boards limited by width (94 % of the width, 366 px wide, 366 px tall = 43 % of the height) with the space left over above them. 186 of the 408 frames have more than 120 px empty above or below the board (38 games).
- **Boards that grow with the level** are the clearest gap: Shikaku 286 → 574 px tall, Tents and Trees 320 → 569, Lamplighter 325 → 567, Mosaic 340 → 561, Hanoi 284 → 414, Safe Cracker 381 → 541, Colour Flood 366 → 624, Chroma Lines 366 → 529, Operator 316 → 399, Pipeline 402 → 539, all at 390×844. On Easy these leave 300–420 px empty above the board. The reverse also happens: Cryptogrid's board **shrinks** with level (366×366 → 366×285), and Lookout and Roundabout narrow at Hard and Expert (366 → 305 and 316 px wide).
- **Cells under 32 px** (grid or tile boards only, 26 frames): Skid (27–31 px, every level), Colour Flood (19–31), Roundabout (18–31), Lookout (27–29, Hard and Expert), Mosaic (25–31, Hard and Expert at 375×667) and Double Take (30–32, Hard and Expert at 375×667).
- **Cell size down more than 25 % from Normal** (13 frames): Eagle Eye 70 → 42 px (Expert), Slider 56 → 39 (Expert), Matchmaker 71 → 50 (Expert), Swapword 56 → 40 (Hard), at 375×667 Colour Flood 25 → 19 (Expert), Mosaic 37 → 25 (Expert), Roundabout 27 → 20 (Hard) and 18 (Expert) and Integer Pyramid 64 → 44 (Expert).
- **Drawn past the screen's edge** (3 frames): Safe Cracker Expert's dial strip runs off both sides of the screen at both sizes, and Pipeline Easy at 375×667 has pieces up to 11 px past the right edge.
- Some boards are the same size at every level (Box Six, Forage, Heave, Lightbender, Topsy-Turvy, Labyrinth, Flash, Bonk, Tenfall, Pull!, Brimful, Checkout), so the level changes the puzzle, not the picture.

## Puzzles: ranked list and every frame

### Ten worst puzzle space problems (one line a game: its worst frame)

| # | Game | Level · size | Board (share of screen) | Smallest cell | Empty above / below | What is wrong |
|---|---|---|---|---|---|---|
| 1 | Shikaku | easy · 390x844 | 366×286 (94% w, 34% h) | 34 px | 420 px / 28 px | board 34% of height; 420px empty above (+7 other frames of this game flagged) |
| 2 | Tents and Trees | easy · 390x844 | 366×320 (94% w, 38% h) | 41 px | 386 px / 28 px | board 38% of height; 386px empty above (+4 other frames of this game flagged) |
| 3 | Lamplighter | easy · 390x844 | 366×325.4 (94% w, 39% h) | 38 px | 381 px / 28 px | board 39% of height; 381px empty above (+4 other frames of this game flagged) |
| 4 | Hanoi | easy · 390x844 | 366×284 (94% w, 34% h) | – | 358 px / 40 px | board 34% of height; 358px empty above (+7 other frames of this game flagged) |
| 5 | Mosaic | easy · 390x844 | 366×340.3 (94% w, 40% h) | 58 px | 366 px / 28 px | board 40% of height; 366px empty above (+7 other frames of this game flagged) |
| 6 | Slider | expert · 390x844 | 357×309 (92% w, 37% h) | 39 px | 343 px / 46 px | board 37% of height; 343px empty above; cell 30% smaller than Normal (+7 other frames of this game flagged) |
| 7 | Operator | hard · 390x844 | 337.5×288 (87% w, 34% h) | – | 326 px / 68 px | board 34% of height; 326px empty above (+6 other frames of this game flagged) |
| 8 | Swapword | hard · 390x844 | 366×366 (94% w, 43% h) | 40 px | 330 px / 44 px | board 43% of height; 330px empty above; cell 28% smaller than Normal (+7 other frames of this game flagged) |
| 9 | Chroma Lines | easy · 390x844 | 366×366 (94% w, 43% h) | 59 px | 314 px / 28 px | board 43% of height; 314px empty above (+5 other frames of this game flagged) |
| 10 | Safe Cracker | easy · 390x844 | 366×381.4 (94% w, 45% h) | – | 303 px / 40 px | board 45% of height; 303px empty above (+6 other frames of this game flagged) |

Flagged frames: 261 of 408. By rule:

- board under 55 % of the screen's height: 199
- smallest cell under 32 px: 26
- cell size down more than 25 % from Normal: 13
- more than 120 px empty above or below the board: 186
- scrolls: 0; something drawn past the screen's edge: 3; goal text overflowing its box (not visibly clipped; not counted as cut off): 19
- capture failed or level not confirmed: 0

### Every puzzle frame

Board = the board's box (src/lib/boardBox.ts); shares are of the screen's width and height. Cell = the smallest cell of the largest group of six or more same-sized squarish elements in the arena (– where the board has none, e.g. a canvas). Empty = vertical screen space above / below the board that no visible content covers; Near = the gap to the nearest content. Flags: see the rules above.

| Category | Game | Level | Size | Board w×h | Width share | Height share | Cell px (count) | Empty above / below | Near above / below | Scroll | Cut | Flags |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| word | Nucleus | easy | 390x844 | 351.4×555.3 | 90% | 66% | 66 (8) | 20 / 123 | 12 / 81 |  |  | 123px empty below |
| word | Nucleus | easy | 375x667 | 323.2×374.7 | 86% | 56% | 59 (9) | 20 / 126 | 12 / 84 |  |  | 126px empty below |
| word | Nucleus | normal | 390x844 | 349.3×547.2 | 90% | 65% | 66 (9) | 20 / 131 | 12 / 89 |  |  | 131px empty below |
| word | Nucleus | normal | 375x667 | 325×382 | 87% | 57% | 59 (8) | 20 / 119 | 12 / 77 |  |  |  |
| word | Nucleus | hard | 390x844 | 349.3×547.2 | 90% | 65% | 66 (9) | 20 / 131 | 12 / 89 |  |  | 131px empty below |
| word | Nucleus | hard | 375x667 | 323.2×374.7 | 86% | 56% | 59 (9) | 20 / 126 | 12 / 84 |  |  | 126px empty below |
| word | Nucleus | expert | 390x844 | 344.7×555.3 | 88% | 66% | 66 (10) | 20 / 123 | 12 / 81 |  |  | 123px empty below |
| word | Nucleus | expert | 375x667 | 319.1×382 | 85% | 57% | 59 (10) | 20 / 119 | 12 / 77 |  |  |  |
| word | Interlock | easy | 390x844 | 364×364 | 93% | 43% | 57 (36) | 228 / 44 | 220 / 12 |  |  | board 43% of height; 228px empty above |
| word | Interlock | easy | 375x667 | 346×346 | 92% | 52% | 54 (36) | 69 / 44 | 61 / 12 |  |  | board 52% of height |
| word | Interlock | normal | 390x844 | 360×360 | 92% | 43% | 48 (49) | 232 / 44 | 224 / 12 |  |  | board 43% of height; 232px empty above |
| word | Interlock | normal | 375x667 | 346×346 | 92% | 52% | 46 (49) | 69 / 44 | 61 / 12 |  |  | board 52% of height |
| word | Interlock | hard | 390x844 | 362×362 | 93% | 43% | 42 (64) | 190 / 52 | 182 / 12 |  |  | board 43% of height; 190px empty above |
| word | Interlock | hard | 375x667 | 346×346 | 92% | 52% | 40 (64) | 29 / 52 | 21 / 12 |  |  | board 52% of height |
| word | Interlock | expert | 390x844 | 362×362 | 93% | 43% | 42 (64) | 190 / 52 | 182 / 12 |  |  | board 43% of height; 190px empty above |
| word | Interlock | expert | 375x667 | 346×346 | 92% | 52% | 40 (64) | 29 / 52 | 21 / 12 |  |  | board 52% of height |
| word | Slider | easy | 390x844 | 356×308 | 91% | 37% | 71 (16) | 344 / 46 | 336 / 12 |  |  | board 37% of height; 344px empty above |
| word | Slider | easy | 375x667 | 340×292 | 91% | 44% | 67 (16) | 183 / 46 | 175 / 12 |  |  | board 44% of height; 183px empty above |
| word | Slider | normal | 390x844 | 356×308 | 91% | 37% | 56 (25) | 344 / 46 | 336 / 12 |  |  | board 37% of height; 344px empty above |
| word | Slider | normal | 375x667 | 341×293 | 91% | 44% | 53 (25) | 182 / 46 | 174 / 12 |  |  | board 44% of height; 182px empty above |
| word | Slider | hard | 390x844 | 356×308 | 91% | 37% | 46 (36) | 344 / 46 | 336 / 12 |  |  | board 37% of height; 344px empty above |
| word | Slider | hard | 375x667 | 338×290 | 90% | 44% | 43 (36) | 185 / 46 | 177 / 12 |  |  | board 44% of height; 185px empty above |
| word | Slider | expert | 390x844 | 357×309 | 92% | 37% | 39 (49) | 343 / 46 | 335 / 12 |  |  | board 37% of height; 343px empty above; cell 30% smaller than Normal |
| word | Slider | expert | 375x667 | 343×295 | 92% | 44% | 37 (49) | 180 / 46 | 172 / 12 |  |  | board 44% of height; 180px empty above; cell 30% smaller than Normal |
| number | Counterweight | easy | 390x844 | 366×568 | 94% | 67% | – (not a grid) | 32 / 62 | 24 / 12 |  |  |  |
| number | Counterweight | easy | 375x667 | 351×391 | 94% | 59% | – (not a grid) | 32 / 62 | 24 / 12 |  |  |  |
| number | Counterweight | normal | 390x844 | 366×568 | 94% | 67% | – (not a grid) | 32 / 62 | 24 / 12 |  |  |  |
| number | Counterweight | normal | 375x667 | 351×391 | 94% | 59% | – (not a grid) | 32 / 62 | 24 / 12 |  |  |  |
| number | Counterweight | hard | 390x844 | 366×568 | 94% | 67% | – (not a grid) | 32 / 62 | 24 / 12 |  |  |  |
| number | Counterweight | hard | 375x667 | 361×391 | 96% | 59% | – (not a grid) | 32 / 62 | 24 / 12 |  |  |  |
| number | Counterweight | expert | 390x844 | 366×568 | 94% | 67% | – (not a grid) | 32 / 62 | 24 / 12 |  |  |  |
| number | Counterweight | expert | 375x667 | 361×391 | 96% | 59% | – (not a grid) | 32 / 62 | 24 / 12 |  |  |  |
| number | Exact | easy | 390x844 | 366×424 | 94% | 50% | – (none) | 32 / 72 | 24 / 12 |  |  | board 50% of height |
| number | Exact | easy | 375x667 | 351×247 | 94% | 37% | – (none) | 32 / 72 | 24 / 12 |  |  | board 37% of height |
| number | Exact | normal | 390x844 | 366×424 | 94% | 50% | – (none) | 32 / 72 | 24 / 12 |  |  | board 50% of height |
| number | Exact | normal | 375x667 | 351×247 | 94% | 37% | – (none) | 32 / 72 | 24 / 12 |  |  | board 37% of height |
| number | Exact | hard | 390x844 | 366×424 | 94% | 50% | – (none) | 32 / 72 | 24 / 12 |  |  | board 50% of height |
| number | Exact | hard | 375x667 | 351×247 | 94% | 37% | – (none) | 32 / 72 | 24 / 12 |  |  | board 37% of height; goal text overflows its box (not visibly clipped) |
| number | Exact | expert | 390x844 | 366×424 | 94% | 50% | – (none) | 32 / 72 | 24 / 12 |  |  | board 50% of height |
| number | Exact | expert | 375x667 | 351×247 | 94% | 37% | – (none) | 32 / 72 | 24 / 12 |  |  | board 37% of height; goal text overflows its box (not visibly clipped) |
| number | Operator | easy | 390x844 | 337.5×316 | 87% | 37% | – (none) | 298 / 68 | 125 / 40 |  |  | board 37% of height; 298px empty above |
| number | Operator | easy | 375x667 | 326.3×313.2 | 87% | 47% | – (none) | 124 / 68 | 38 / 40 |  |  | board 47% of height; 124px empty above |
| number | Operator | normal | 390x844 | 337.5×305.5 | 87% | 36% | – (none) | 309 / 68 | 131 / 40 |  |  | board 36% of height; 309px empty above |
| number | Operator | normal | 375x667 | 326.3×306.9 | 87% | 46% | – (none) | 130 / 68 | 41 / 40 |  |  | board 46% of height; 130px empty above |
| number | Operator | hard | 390x844 | 337.5×288 | 87% | 34% | – (none) | 326 / 68 | 139 / 40 |  |  | board 34% of height; 326px empty above |
| number | Operator | hard | 375x667 | 326.3×288.7 | 87% | 43% | – (none) | 148 / 68 | 50 / 40 |  |  | board 43% of height; 148px empty above |
| number | Operator | expert | 390x844 | 342×398.8 | 88% | 47% | – (none) | 215 / 68 | 84 / 40 |  |  | board 47% of height; 215px empty above |
| number | Operator | expert | 375x667 | 327×418.3 | 87% | 63% | – (none) | 61 / 68 | 53 / 40 |  |  |  |
| speed | Flash | easy | 390x844 | 366×688 | 94% | 82% | – (none) | 62 / 26 | 54 / 26 |  |  |  |
| speed | Flash | easy | 375x667 | 351×511 | 94% | 77% | – (none) | 62 / 26 | 54 / 26 |  |  |  |
| speed | Flash | normal | 390x844 | 366×688 | 94% | 82% | – (none) | 62 / 26 | 54 / 26 |  |  |  |
| speed | Flash | normal | 375x667 | 351×511 | 94% | 77% | – (none) | 62 / 26 | 54 / 26 |  |  |  |
| speed | Flash | hard | 390x844 | 366×688 | 94% | 82% | – (none) | 62 / 26 | 54 / 26 |  |  |  |
| speed | Flash | hard | 375x667 | 351×511 | 94% | 77% | – (none) | 62 / 26 | 54 / 26 |  |  |  |
| speed | Flash | expert | 390x844 | 366×688 | 94% | 82% | – (none) | 62 / 26 | 54 / 26 |  |  |  |
| speed | Flash | expert | 375x667 | 351×511 | 94% | 77% | – (none) | 62 / 26 | 54 / 26 |  |  |  |
| speed | Ascend | easy | 390x844 | 366×682 | 94% | 81% | – (not a grid) | 42 / 26 | 12 / 26 |  |  |  |
| speed | Ascend | easy | 375x667 | 351×505 | 94% | 76% | – (not a grid) | 42 / 26 | 12 / 26 |  |  |  |
| speed | Ascend | normal | 390x844 | 366×642 | 94% | 76% | – (not a grid) | 58 / 26 | 20 / 26 |  |  |  |
| speed | Ascend | normal | 375x667 | 351×465 | 94% | 70% | – (not a grid) | 58 / 26 | 20 / 26 |  |  |  |
| speed | Ascend | hard | 390x844 | 366×642 | 94% | 76% | – (not a grid) | 58 / 26 | 20 / 26 |  |  |  |
| speed | Ascend | hard | 375x667 | 351×465 | 94% | 70% | – (not a grid) | 58 / 26 | 20 / 26 |  |  |  |
| speed | Ascend | expert | 390x844 | 366×642 | 94% | 76% | – (not a grid) | 58 / 26 | 20 / 26 |  |  |  |
| speed | Ascend | expert | 375x667 | 351×465 | 94% | 70% | – (not a grid) | 58 / 26 | 20 / 26 |  |  |  |
| attention | Eagle Eye | easy | 390x844 | 366×366 | 94% | 43% | 89 (16) | 267 / 28 | 32 / 12 |  |  | board 43% of height; 267px empty above |
| attention | Eagle Eye | easy | 375x667 | 351×351 | 94% | 53% | 85 (16) | 147 / 28 | 32 / 12 |  |  | board 53% of height; 147px empty above |
| attention | Eagle Eye | normal | 390x844 | 366×366 | 94% | 43% | 70 (25) | 267 / 28 | 32 / 12 |  |  | board 43% of height; 267px empty above |
| attention | Eagle Eye | normal | 375x667 | 351×351 | 94% | 53% | 67 (25) | 147 / 28 | 32 / 12 |  |  | board 53% of height; 147px empty above |
| attention | Eagle Eye | hard | 390x844 | 366×366 | 94% | 43% | 58 (36) | 267 / 28 | 32 / 12 |  |  | board 43% of height; 267px empty above |
| attention | Eagle Eye | hard | 375x667 | 351×351 | 94% | 53% | 55 (36) | 147 / 28 | 32 / 12 |  |  | board 53% of height; 147px empty above |
| attention | Eagle Eye | expert | 390x844 | 366×366 | 94% | 43% | 42 (64) | 267 / 28 | 32 / 12 |  |  | board 43% of height; 267px empty above; cell 40% smaller than Normal |
| attention | Eagle Eye | expert | 375x667 | 351×351 | 94% | 53% | 40 (64) | 147 / 28 | 32 / 12 |  |  | board 53% of height; 147px empty above; cell 40% smaller than Normal |
| attention | Double Take | easy | 390x844 | 366×573 | 94% | 68% | 68 (40) | 104 / 28 | 8 / 12 |  |  |  |
| attention | Double Take | easy | 375x667 | 351×472.4 | 94% | 71% | 56 (40) | 28 / 28 | 8 / 12 |  |  |  |
| attention | Double Take | normal | 390x844 | 366×573 | 94% | 68% | 46 (96) | 104 / 28 | 8 / 12 |  |  |  |
| attention | Double Take | normal | 375x667 | 351×472.4 | 94% | 71% | 37 (96) | 28 / 28 | 8 / 12 |  |  |  |
| attention | Double Take | hard | 390x844 | 366×573 | 94% | 68% | 39 (112) | 104 / 28 | 8 / 12 |  |  |  |
| attention | Double Take | hard | 375x667 | 351×472.4 | 94% | 71% | 32 (112) | 28 / 28 | 8 / 12 |  |  | cell 32px |
| attention | Double Take | expert | 390x844 | 366×573 | 94% | 68% | 37 (112) | 104 / 28 | 8 / 12 |  |  |  |
| attention | Double Take | expert | 375x667 | 351×472.4 | 94% | 71% | 30 (112) | 28 / 28 | 8 / 12 |  |  | cell 30px |
| attention | Tally | easy | 390x844 | 370×468.7 | 95% | 56% | – (none) | 42 / 109 | 34 / 81 |  |  |  |
| attention | Tally | easy | 375x667 | 352×383.2 | 94% | 57% | – (none) | 42 / 42 | 34 / 14 |  |  |  |
| attention | Tally | normal | 390x844 | 370×445.2 | 95% | 53% | – (not a grid) | 42 / 133 | 34 / 105 |  |  | board 53% of height; 133px empty below |
| attention | Tally | normal | 375x667 | 355×362.2 | 95% | 54% | – (not a grid) | 42 / 63 | 34 / 35 |  |  | board 54% of height |
| attention | Tally | hard | 390x844 | 370×468.7 | 95% | 56% | – (not a grid) | 42 / 109 | 34 / 81 |  |  |  |
| attention | Tally | hard | 375x667 | 352×383.2 | 94% | 57% | – (not a grid) | 42 / 42 | 34 / 14 |  |  |  |
| attention | Tally | expert | 390x844 | 370×451.7 | 95% | 54% | – (not a grid) | 42 / 126 | 34 / 98 |  |  | board 54% of height; 126px empty below |
| attention | Tally | expert | 375x667 | 355×368.2 | 95% | 55% | – (not a grid) | 42 / 57 | 34 / 29 |  |  |  |
| word | Forage | easy | 390x844 | 366×366 | 94% | 43% | 57 (36) | 170 / 54 | 41 / 12 |  |  | board 43% of height; 170px empty above |
| word | Forage | easy | 375x667 | 351×351 | 94% | 53% | 54 (36) | 90 / 54 | 40 / 12 |  |  | board 53% of height |
| word | Forage | normal | 390x844 | 366×366 | 94% | 43% | 57 (36) | 170 / 54 | 41 / 12 |  |  | board 43% of height; 170px empty above |
| word | Forage | normal | 375x667 | 351×351 | 94% | 53% | 54 (36) | 90 / 54 | 40 / 12 |  |  | board 53% of height |
| word | Forage | hard | 390x844 | 366×366 | 94% | 43% | 57 (36) | 170 / 54 | 41 / 12 |  |  | board 43% of height; 170px empty above |
| word | Forage | hard | 375x667 | 351×351 | 94% | 53% | 54 (36) | 90 / 54 | 40 / 12 |  |  | board 53% of height |
| word | Forage | expert | 390x844 | 366×366 | 94% | 43% | 57 (36) | 170 / 54 | 41 / 12 |  |  | board 43% of height; 170px empty above |
| word | Forage | expert | 375x667 | 351×351 | 94% | 53% | 54 (36) | 90 / 54 | 40 / 12 |  |  | board 53% of height |
| pattern | Gridlock | easy | 390x844 | 366×366 | 94% | 43% | – (none) | 280 / 52 | 127 / 12 |  |  | board 43% of height; 280px empty above |
| pattern | Gridlock | easy | 375x667 | 351×351 | 94% | 53% | – (none) | 118 / 52 | 46 / 12 |  |  | board 53% of height |
| pattern | Gridlock | normal | 390x844 | 366×366 | 94% | 43% | – (none) | 280 / 52 | 127 / 12 |  |  | board 43% of height; 280px empty above |
| pattern | Gridlock | normal | 375x667 | 351×351 | 94% | 53% | – (not a grid) | 118 / 52 | 46 / 12 |  |  | board 53% of height |
| pattern | Gridlock | hard | 390x844 | 366×366 | 94% | 43% | – (not a grid) | 280 / 52 | 127 / 12 |  |  | board 43% of height; 280px empty above |
| pattern | Gridlock | hard | 375x667 | 351×351 | 94% | 53% | – (not a grid) | 118 / 52 | 46 / 12 |  |  | board 53% of height |
| pattern | Gridlock | expert | 390x844 | 366×366 | 94% | 43% | – (not a grid) | 280 / 52 | 127 / 12 |  |  | board 43% of height; 280px empty above |
| pattern | Gridlock | expert | 375x667 | 351×351 | 94% | 53% | – (not a grid) | 118 / 52 | 46 / 12 |  |  | board 53% of height |
| pattern | Tessellate | easy | 390x844 | 366×366 | 94% | 43% | 73 (25) | 114 / 202 | 38 / 186 |  |  | board 43% of height; 202px empty below |
| pattern | Tessellate | easy | 375x667 | 351×349.8 | 94% | 52% | 70 (20) | 20 / 177 | 12 / 161 |  |  | board 52% of height; 177px empty below |
| pattern | Tessellate | normal | 390x844 | 366×366 | 94% | 43% | 52 (49) | 88 / 270 | 80 / 254 |  |  | board 43% of height; 270px empty below |
| pattern | Tessellate | normal | 375x667 | 351×350 | 94% | 53% | 50 (42) | 20 / 177 | 12 / 161 |  |  | board 53% of height; 177px empty below |
| pattern | Tessellate | hard | 390x844 | 366×366 | 94% | 43% | 46 (64) | 92 / 224 | 27 / 208 |  |  | board 43% of height; 224px empty below |
| pattern | Tessellate | hard | 375x667 | 351×349.7 | 94% | 52% | 44 (56) | 20 / 177 | 12 / 161 |  |  | board 52% of height; 177px empty below |
| pattern | Tessellate | expert | 390x844 | 366×366 | 94% | 43% | 46 (64) | 72 / 244 | 17 / 228 |  |  | board 43% of height; 244px empty below |
| pattern | Tessellate | expert | 375x667 | 351×349.8 | 94% | 52% | 44 (56) | 20 / 177 | 12 / 161 |  |  | board 52% of height; 177px empty below |
| pattern | Pipeline | easy | 390x844 | 366×402 | 94% | 48% | 68 (66) | 304 / 28 | 133 / 28 |  |  | board 48% of height; 304px empty above |
| pattern | Pipeline | easy | 375x667 | 351×387 | 94% | 58% | 65 (68) | 154 / 16 | 58 / 16 |  | past screen g 327..386 / 441 | 154px empty above; cut: past screen g 327..386 / 441; goal text overflows its box (not visibly clipped) |
| pattern | Pipeline | normal | 390x844 | 366×402 | 94% | 48% | 47 (114) | 304 / 28 | 133 / 28 |  |  | board 48% of height; 304px empty above |
| pattern | Pipeline | normal | 375x667 | 351×387 | 94% | 58% | 45 (125) | 154 / 16 | 58 / 16 |  |  | 154px empty above; goal text overflows its box (not visibly clipped) |
| pattern | Pipeline | hard | 390x844 | 366×402 | 94% | 48% | 41 (138) | 304 / 28 | 133 / 28 |  |  | board 48% of height; 304px empty above |
| pattern | Pipeline | hard | 375x667 | 351×387 | 94% | 58% | 39 (140) | 154 / 16 | 58 / 16 |  |  | 154px empty above; goal text overflows its box (not visibly clipped) |
| pattern | Pipeline | expert | 390x844 | 366×539.3 | 94% | 64% | 40 (200) | 167 / 28 | 65 / 28 |  |  | 167px empty above; goal text overflows its box (not visibly clipped) |
| pattern | Pipeline | expert | 375x667 | 351×518.6 | 94% | 78% | 38 (182) | 64 / 16 | 56 / 16 |  |  | goal text overflows its box (not visibly clipped) |
| logic | Box Six | easy | 390x844 | 366×366 | 94% | 43% | 58 (20) | 216 / 48 | 89 / 12 |  |  | board 43% of height; 216px empty above |
| logic | Box Six | easy | 375x667 | 351×351 | 94% | 53% | 56 (20) | 96 / 48 | 88 / 12 |  |  | board 53% of height |
| logic | Box Six | normal | 390x844 | 366×366 | 94% | 43% | 58 (20) | 216 / 48 | 89 / 12 |  |  | board 43% of height; 216px empty above |
| logic | Box Six | normal | 375x667 | 351×351 | 94% | 53% | 56 (20) | 96 / 48 | 88 / 12 |  |  | board 53% of height |
| logic | Box Six | hard | 390x844 | 366×366 | 94% | 43% | 58 (20) | 216 / 48 | 89 / 12 |  |  | board 43% of height; 216px empty above |
| logic | Box Six | hard | 375x667 | 351×351 | 94% | 53% | 56 (20) | 96 / 48 | 88 / 12 |  |  | board 53% of height |
| logic | Box Six | expert | 390x844 | 366×366 | 94% | 43% | 58 (20) | 216 / 48 | 89 / 12 |  |  | board 43% of height; 216px empty above |
| logic | Box Six | expert | 375x667 | 351×351 | 94% | 53% | 56 (20) | 96 / 48 | 88 / 12 |  |  | board 53% of height |
| pattern | Chroma Lines | easy | 390x844 | 366×366 | 94% | 43% | 59 (36) | 314 / 28 | 138 / 0 |  |  | board 43% of height; 314px empty above |
| pattern | Chroma Lines | easy | 375x667 | 351×351 | 94% | 53% | 57 (36) | 164 / 16 | 63 / 0 |  |  | board 53% of height; 164px empty above |
| pattern | Chroma Lines | normal | 390x844 | 366×366 | 94% | 43% | 39 (81) | 314 / 28 | 138 / 0 |  |  | board 43% of height; 314px empty above |
| pattern | Chroma Lines | normal | 375x667 | 351×351 | 94% | 53% | 37 (81) | 164 / 16 | 63 / 0 |  |  | board 53% of height; 164px empty above |
| pattern | Chroma Lines | hard | 390x844 | 366×447.3 | 94% | 53% | 39 (99) | 233 / 28 | 98 / 0 |  |  | board 53% of height; 233px empty above |
| pattern | Chroma Lines | hard | 375x667 | 351×429 | 94% | 64% | 37 (99) | 86 / 16 | 24 / 0 |  |  |  |
| pattern | Chroma Lines | expert | 390x844 | 366×528.7 | 94% | 63% | 39 (117) | 151 / 28 | 57 / 0 |  |  | 151px empty above |
| pattern | Chroma Lines | expert | 375x667 | 351×507 | 94% | 76% | 37 (117) | 50 / 16 | 42 / 0 |  |  |  |
| pattern | Skid | easy | 390x844 | 366×366 | 94% | 43% | 44 (64) | 220 / 60 | 97 / 12 |  |  | board 43% of height; 220px empty above |
| pattern | Skid | easy | 375x667 | 351×351 | 94% | 53% | 42 (64) | 58 / 60 | 50 / 12 |  |  | board 53% of height |
| pattern | Skid | normal | 390x844 | 366×366 | 94% | 43% | 29 (144) | 220 / 60 | 97 / 12 |  |  | board 43% of height; cell 29px; 220px empty above |
| pattern | Skid | normal | 375x667 | 351×351 | 94% | 53% | 27 (144) | 58 / 60 | 50 / 12 |  |  | board 53% of height; cell 27px |
| pattern | Skid | hard | 390x844 | 366×366 | 94% | 43% | 29 (144) | 220 / 60 | 97 / 12 |  |  | board 43% of height; cell 29px; 220px empty above |
| pattern | Skid | hard | 375x667 | 351×351 | 94% | 53% | 27 (144) | 58 / 60 | 50 / 12 |  |  | board 53% of height; cell 27px |
| pattern | Skid | expert | 390x844 | 366×432.5 | 94% | 51% | 31 (143) | 154 / 60 | 64 / 12 |  |  | board 51% of height; cell 31px; 154px empty above |
| pattern | Skid | expert | 375x667 | 329.1×389 | 88% | 58% | 28 (143) | 20 / 60 | 12 / 12 |  |  | cell 28px |
| pattern | Heave | easy | 390x844 | 366×366 | 94% | 43% | 41 (81) | 178 / 60 | 70 / 12 |  |  | board 43% of height; 178px empty above |
| pattern | Heave | easy | 375x667 | 351×351 | 94% | 53% | 39 (84) | 58 / 60 | 50 / 12 |  |  | board 53% of height |
| pattern | Heave | normal | 390x844 | 366×366 | 94% | 43% | 41 (81) | 178 / 60 | 70 / 12 |  |  | board 43% of height; 178px empty above |
| pattern | Heave | normal | 375x667 | 351×351 | 94% | 53% | 39 (86) | 58 / 60 | 50 / 12 |  |  | board 53% of height |
| pattern | Heave | hard | 390x844 | 366×366 | 94% | 43% | 41 (81) | 178 / 60 | 70 / 12 |  |  | board 43% of height; 178px empty above |
| pattern | Heave | hard | 375x667 | 351×351 | 94% | 53% | 39 (87) | 58 / 60 | 50 / 12 |  |  | board 53% of height |
| pattern | Heave | expert | 390x844 | 366×366 | 94% | 43% | 41 (81) | 178 / 60 | 70 / 12 |  |  | board 43% of height; 178px empty above |
| pattern | Heave | expert | 375x667 | 351×351 | 94% | 53% | 39 (88) | 58 / 60 | 50 / 12 |  |  | board 53% of height |
| pattern | Lightbender | easy | 390x844 | 366×366 | 94% | 43% | 35 (106) | 224 / 56 | 99 / 12 |  |  | board 43% of height; 224px empty above |
| pattern | Lightbender | easy | 375x667 | 351×351 | 94% | 53% | 33 (106) | 62 / 56 | 54 / 12 |  |  | board 53% of height |
| pattern | Lightbender | normal | 390x844 | 366×366 | 94% | 43% | 35 (106) | 224 / 56 | 99 / 12 |  |  | board 43% of height; 224px empty above |
| pattern | Lightbender | normal | 375x667 | 351×351 | 94% | 53% | 33 (106) | 62 / 56 | 54 / 12 |  |  | board 53% of height |
| pattern | Lightbender | hard | 390x844 | 366×366 | 94% | 43% | 35 (106) | 224 / 56 | 99 / 12 |  |  | board 43% of height; 224px empty above |
| pattern | Lightbender | hard | 375x667 | 351×351 | 94% | 53% | 33 (106) | 62 / 60 | 54 / 14 |  |  | board 53% of height |
| pattern | Lightbender | expert | 390x844 | 366×366 | 94% | 43% | 35 (106) | 224 / 60 | 99 / 14 |  |  | board 43% of height; 224px empty above |
| pattern | Lightbender | expert | 375x667 | 351×351 | 94% | 53% | 33 (106) | 62 / 60 | 54 / 14 |  |  | board 53% of height |
| logic | Hanoi | easy | 390x844 | 366×284 | 94% | 34% | – (none) | 358 / 40 | 160 / 12 |  |  | board 34% of height; 358px empty above |
| logic | Hanoi | easy | 375x667 | 351×284 | 94% | 43% | – (none) | 181 / 40 | 72 / 12 |  |  | board 43% of height; 181px empty above |
| logic | Hanoi | normal | 390x844 | 366×336 | 94% | 40% | – (none) | 306 / 40 | 134 / 12 |  |  | board 40% of height; 306px empty above |
| logic | Hanoi | normal | 375x667 | 351×309.8 | 94% | 46% | – (none) | 155 / 40 | 59 / 12 |  |  | board 46% of height; 155px empty above |
| logic | Hanoi | hard | 390x844 | 366×362 | 94% | 43% | – (none) | 280 / 40 | 121 / 12 |  |  | board 43% of height; 280px empty above |
| logic | Hanoi | hard | 375x667 | 351×311.4 | 94% | 47% | – (none) | 154 / 40 | 58 / 12 |  |  | board 47% of height; 154px empty above |
| logic | Hanoi | expert | 390x844 | 366×414 | 94% | 49% | – (none) | 228 / 40 | 95 / 12 |  |  | board 49% of height; 228px empty above |
| logic | Hanoi | expert | 375x667 | 351×314.6 | 94% | 47% | – (none) | 150 / 40 | 56 / 12 |  |  | board 47% of height; 150px empty above |
| attention | Labyrinth | easy | 390x844 | 366×483.1 | 94% | 57% | – (none) | 167 / 48 | 4 / 20 |  |  | 167px empty above |
| attention | Labyrinth | easy | 375x667 | 351×449 | 94% | 67% | – (none) | 24 / 48 | 4 / 20 |  |  |  |
| attention | Labyrinth | normal | 390x844 | 366×483.1 | 94% | 57% | – (none) | 167 / 48 | 4 / 20 |  |  | 167px empty above |
| attention | Labyrinth | normal | 375x667 | 351×449 | 94% | 67% | – (none) | 24 / 48 | 4 / 20 |  |  |  |
| attention | Labyrinth | hard | 390x844 | 366×483.1 | 94% | 57% | – (none) | 167 / 48 | 4 / 20 |  |  | 167px empty above |
| attention | Labyrinth | hard | 375x667 | 351×449 | 94% | 67% | – (none) | 24 / 48 | 4 / 20 |  |  |  |
| attention | Labyrinth | expert | 390x844 | 366×483.1 | 94% | 57% | – (none) | 167 / 48 | 4 / 20 |  |  | 167px empty above |
| attention | Labyrinth | expert | 375x667 | 351×449 | 94% | 67% | – (none) | 24 / 48 | 4 / 20 |  |  |  |
| logic | Polypotions | easy | 390x844 | 222×648 | 57% | 77% | – (not a grid) | 38 / 38 | 30 / 12 |  |  |  |
| logic | Polypotions | easy | 375x667 | 222×477 | 59% | 72% | – (not a grid) | 32 / 38 | 24 / 12 |  |  |  |
| logic | Polypotions | normal | 390x844 | 357.4×648 | 92% | 77% | – (not a grid) | 38 / 38 | 30 / 12 |  |  |  |
| logic | Polypotions | normal | 375x667 | 268.1×477 | 72% | 72% | – (not a grid) | 32 / 38 | 24 / 12 |  |  |  |
| logic | Polypotions | hard | 390x844 | 366×648 | 94% | 77% | – (not a grid) | 38 / 38 | 30 / 12 |  |  |  |
| logic | Polypotions | hard | 375x667 | 319.8×477 | 85% | 72% | – (not a grid) | 32 / 38 | 24 / 12 |  |  |  |
| logic | Polypotions | expert | 390x844 | 366×648 | 94% | 77% | – (not a grid) | 38 / 38 | 30 / 12 |  |  |  |
| logic | Polypotions | expert | 375x667 | 319.8×477 | 85% | 72% | – (not a grid) | 32 / 38 | 24 / 12 |  |  |  |
| logic | Safe Cracker | easy | 390x844 | 366×381.4 | 94% | 45% | – (none) | 303 / 40 | 139 / 12 |  |  | board 45% of height; 303px empty above |
| logic | Safe Cracker | easy | 375x667 | 351×337.4 | 94% | 51% | – (none) | 170 / 40 | 72 / 12 |  |  | board 51% of height; 170px empty above |
| logic | Safe Cracker | normal | 390x844 | 366×413.3 | 94% | 49% | – (none) | 271 / 40 | 123 / 12 |  |  | board 49% of height; 271px empty above |
| logic | Safe Cracker | normal | 375x667 | 351×365 | 94% | 55% | – (none) | 142 / 40 | 58 / 12 |  |  | board 55% of height; 142px empty above |
| logic | Safe Cracker | hard | 390x844 | 366×477 | 94% | 56% | – (none) | 207 / 40 | 91 / 12 |  |  | 207px empty above |
| logic | Safe Cracker | hard | 375x667 | 351×420.1 | 94% | 63% | – (none) | 87 / 40 | 79 / 12 |  |  |  |
| logic | Safe Cracker | expert | 390x844 | 366×540.8 | 94% | 64% | – (none) | 143 / 40 | 59 / 12 |  | past screen div "▲1015▼▲1015▼▲1015▼" -59..449 / 718 | 143px empty above; cut: past screen div "▲1015▼▲1015▼▲1015▼" -59..449 / 718 |
| logic | Safe Cracker | expert | 375x667 | 351×475.2 | 94% | 71% | – (none) | 32 / 40 | 24 / 12 |  | past screen div "▲1015▼▲1015▼▲1015▼" -3..379 / 541 | cut: past screen div "▲1015▼▲1015▼▲1015▼" -3..379 / 541 |
| attention | Bomb Defusal | easy | 390x844 | 366×588 | 94% | 70% | – (not a grid) | 96 / 40 | 88 / 12 |  |  |  |
| attention | Bomb Defusal | easy | 375x667 | 351×475 | 94% | 71% | – (not a grid) | 32 / 40 | 24 / 12 |  |  |  |
| attention | Bomb Defusal | normal | 390x844 | 366×652 | 94% | 77% | – (not a grid) | 32 / 40 | 24 / 12 |  |  |  |
| attention | Bomb Defusal | normal | 375x667 | 351×475 | 94% | 71% | – (not a grid) | 32 / 40 | 24 / 12 |  |  |  |
| attention | Bomb Defusal | hard | 390x844 | 366×652 | 94% | 77% | – (not a grid) | 32 / 40 | 24 / 12 |  |  |  |
| attention | Bomb Defusal | hard | 375x667 | 351×475 | 94% | 71% | – (not a grid) | 32 / 40 | 24 / 12 |  |  |  |
| attention | Bomb Defusal | expert | 390x844 | 366×652 | 94% | 77% | – (not a grid) | 32 / 40 | 24 / 12 |  |  |  |
| attention | Bomb Defusal | expert | 375x667 | 351×475 | 94% | 71% | – (not a grid) | 32 / 40 | 24 / 12 |  |  |  |
| pattern | Topsy-Turvy | easy | 390x844 | 366×426.8 | 94% | 51% | 34 (100) | 163 / 40 | 64 / 8 |  |  | board 51% of height; 163px empty above |
| pattern | Topsy-Turvy | easy | 375x667 | 351×411.8 | 94% | 62% | 33 (100) | 43 / 40 | 35 / 8 |  |  |  |
| pattern | Topsy-Turvy | normal | 390x844 | 366×427.3 | 94% | 51% | 34 (100) | 163 / 40 | 64 / 8 |  |  | board 51% of height; 163px empty above |
| pattern | Topsy-Turvy | normal | 375x667 | 351×412.3 | 94% | 62% | 33 (100) | 43 / 40 | 35 / 8 |  |  |  |
| pattern | Topsy-Turvy | hard | 390x844 | 366×427.3 | 94% | 51% | 34 (100) | 163 / 40 | 64 / 8 |  |  | board 51% of height; 163px empty above |
| pattern | Topsy-Turvy | hard | 375x667 | 351×412.3 | 94% | 62% | 33 (100) | 43 / 40 | 35 / 8 |  |  |  |
| pattern | Topsy-Turvy | expert | 390x844 | 366×427.3 | 94% | 51% | 34 (100) | 163 / 40 | 64 / 8 |  |  | board 51% of height; 163px empty above |
| pattern | Topsy-Turvy | expert | 375x667 | 351×412.3 | 94% | 62% | 33 (100) | 43 / 40 | 35 / 8 |  |  |  |
| speed | Don’t Break the Chain | easy | 390x844 | 366×611.6 | 94% | 73% | – (not a grid) | 79 / 28 | 24 / 28 |  |  |  |
| speed | Don’t Break the Chain | easy | 375x667 | 351×434.6 | 94% | 65% | – (not a grid) | 79 / 28 | 24 / 28 |  |  |  |
| speed | Don’t Break the Chain | normal | 390x844 | 366×611.6 | 94% | 73% | – (not a grid) | 79 / 28 | 24 / 28 |  |  |  |
| speed | Don’t Break the Chain | normal | 375x667 | 351×434.6 | 94% | 65% | – (not a grid) | 79 / 28 | 24 / 28 |  |  |  |
| speed | Don’t Break the Chain | hard | 390x844 | 366×611.6 | 94% | 73% | – (not a grid) | 79 / 28 | 24 / 28 |  |  |  |
| speed | Don’t Break the Chain | hard | 375x667 | 351×434.6 | 94% | 65% | – (not a grid) | 79 / 28 | 24 / 28 |  |  |  |
| speed | Don’t Break the Chain | expert | 390x844 | 366×611.6 | 94% | 73% | – (not a grid) | 79 / 28 | 24 / 28 |  |  |  |
| speed | Don’t Break the Chain | expert | 375x667 | 351×434.6 | 94% | 65% | – (not a grid) | 79 / 28 | 24 / 28 |  |  |  |
| logic | Mosaic | easy | 390x844 | 366×340.3 | 94% | 40% | 58 (25) | 366 / 28 | 164 / 28 |  |  | board 40% of height; 366px empty above |
| logic | Mosaic | easy | 375x667 | 351×326.6 | 94% | 49% | 55 (25) | 214 / 16 | 88 / 16 |  |  | board 49% of height; 214px empty above |
| logic | Mosaic | normal | 390x844 | 366×380.3 | 94% | 45% | 39 (64) | 326 / 28 | 144 / 28 |  |  | board 45% of height; 326px empty above |
| logic | Mosaic | normal | 375x667 | 351×364.9 | 94% | 55% | 37 (64) | 176 / 16 | 69 / 16 |  |  | board 55% of height; 176px empty above |
| logic | Mosaic | hard | 390x844 | 366×423 | 94% | 50% | 34 (99) | 283 / 28 | 123 / 28 |  |  | board 50% of height; 283px empty above |
| logic | Mosaic | hard | 375x667 | 350.2×421.7 | 93% | 63% | 31 (99) | 119 / 16 | 41 / 16 |  |  | cell 31px |
| logic | Mosaic | expert | 390x844 | 366×560.6 | 94% | 66% | 34 (126) | 145 / 28 | 54 / 28 |  |  | 145px empty above |
| logic | Mosaic | expert | 375x667 | 288.4×438.7 | 77% | 66% | 25 (126) | 102 / 16 | 32 / 16 |  |  | cell 25px; cell 32% smaller than Normal |
| attention | Matchmaker | easy | 390x844 | 366×455.3 | 94% | 54% | 89 (48) | 213 / 24 | 75 / 24 |  |  | board 54% of height; 213px empty above |
| attention | Matchmaker | easy | 375x667 | 351×351 | 94% | 53% | 86 (48) | 140 / 24 | 38 / 24 |  |  | board 53% of height; 140px empty above |
| attention | Matchmaker | normal | 390x844 | 366×546.1 | 94% | 65% | 71 (90) | 122 / 24 | 29 / 24 |  |  | 122px empty above |
| attention | Matchmaker | normal | 375x667 | 351×421.9 | 94% | 63% | 68 (90) | 69 / 24 | 3 / 24 |  |  |  |
| attention | Matchmaker | hard | 390x844 | 366×529.9 | 94% | 63% | 59 (126) | 138 / 24 | 37 / 24 |  |  | 138px empty above |
| attention | Matchmaker | hard | 375x667 | 351×410 | 94% | 62% | 56 (126) | 81 / 24 | 9 / 24 |  |  |  |
| attention | Matchmaker | expert | 390x844 | 366×518.1 | 94% | 61% | 50 (168) | 150 / 24 | 43 / 24 |  |  | 150px empty above; cell 30% smaller than Normal |
| attention | Matchmaker | expert | 375x667 | 351×401.6 | 94% | 60% | 48 (168) | 89 / 24 | 13 / 24 |  |  | cell 30% smaller than Normal |
| logic | Colour Flood | easy | 390x844 | 366×366 | 94% | 43% | 37 (100) | 236 / 54 | 99 / 12 |  |  | board 43% of height; 236px empty above |
| logic | Colour Flood | easy | 375x667 | 351×351 | 94% | 53% | 35 (100) | 74 / 54 | 18 / 12 |  |  | board 53% of height |
| logic | Colour Flood | normal | 390x844 | 366×366 | 94% | 43% | 26 (196) | 236 / 54 | 99 / 12 |  |  | board 43% of height; cell 26px; 236px empty above |
| logic | Colour Flood | normal | 375x667 | 351×351 | 94% | 53% | 25 (196) | 74 / 54 | 18 / 12 |  |  | board 53% of height; cell 25px |
| logic | Colour Flood | hard | 390x844 | 366×518.5 | 94% | 61% | 31 (204) | 84 / 54 | 23 / 12 |  |  | cell 31px |
| logic | Colour Flood | hard | 375x667 | 315.5×447 | 84% | 67% | 26 (204) | 20 / 54 | 12 / 12 |  |  | cell 26px |
| logic | Colour Flood | expert | 390x844 | 364×624 | 93% | 74% | 26 (336) | 20 / 54 | 12 / 12 |  |  | cell 26px |
| logic | Colour Flood | expert | 375x667 | 260.8×447 | 70% | 67% | 19 (336) | 20 / 54 | 12 / 12 |  |  | cell 19px; cell 26% smaller than Normal |
| logic | Minefield | easy | 390x844 | 390×513 | 100% | 61% | – (canvas) | 8 / 227 | 7 / 211 |  |  | 227px empty below |
| logic | Minefield | easy | 375x667 | 375×493 | 100% | 74% | – (canvas) | 8 / 70 | 7 / 54 |  |  |  |
| logic | Minefield | normal | 390x844 | 390×661 | 100% | 78% | – (canvas) | 8 / 79 | 7 / 63 |  |  |  |
| logic | Minefield | normal | 375x667 | 318×539 | 85% | 81% | – (canvas) | 8 / 24 | 7 / 8 |  |  |  |
| logic | Minefield | hard | 390x844 | 390×661 | 100% | 78% | – (canvas) | 8 / 79 | 7 / 63 |  |  |  |
| logic | Minefield | hard | 375x667 | 318×539 | 85% | 81% | – (canvas) | 8 / 24 | 7 / 8 |  |  |  |
| logic | Minefield | expert | 390x844 | 390×661 | 100% | 78% | – (canvas) | 8 / 79 | 7 / 63 |  |  |  |
| logic | Minefield | expert | 375x667 | 318×539 | 85% | 81% | – (canvas) | 8 / 24 | 7 / 8 |  |  |  |
| speed | Bonk | easy | 390x844 | 390×390 | 100% | 46% | – (canvas) | 172 / 159 | 154 / 159 |  |  | board 46% of height; 172px empty above; 159px empty below |
| speed | Bonk | easy | 375x667 | 375×375 | 100% | 56% | – (canvas) | 91 / 78 | 73 / 78 |  |  |  |
| speed | Bonk | normal | 390x844 | 390×390 | 100% | 46% | – (canvas) | 172 / 159 | 154 / 159 |  |  | board 46% of height; 172px empty above; 159px empty below |
| speed | Bonk | normal | 375x667 | 375×375 | 100% | 56% | – (canvas) | 91 / 78 | 73 / 78 |  |  |  |
| speed | Bonk | hard | 390x844 | 390×390 | 100% | 46% | – (canvas) | 172 / 159 | 154 / 159 |  |  | board 46% of height; 172px empty above; 159px empty below |
| speed | Bonk | hard | 375x667 | 375×375 | 100% | 56% | – (canvas) | 91 / 78 | 73 / 78 |  |  |  |
| speed | Bonk | expert | 390x844 | 390×390 | 100% | 46% | – (canvas) | 172 / 159 | 154 / 159 |  |  | board 46% of height; 172px empty above; 159px empty below |
| speed | Bonk | expert | 375x667 | 375×375 | 100% | 56% | – (canvas) | 91 / 78 | 73 / 78 |  |  |  |
| logic | Tents and Trees | easy | 390x844 | 366×320 | 94% | 38% | 41 (48) | 386 / 28 | 174 / 28 |  |  | board 38% of height; 386px empty above |
| logic | Tents and Trees | easy | 375x667 | 351×308.8 | 94% | 46% | 39 (48) | 232 / 16 | 97 / 16 |  |  | board 46% of height; 232px empty above |
| logic | Tents and Trees | normal | 390x844 | 366×444.5 | 94% | 53% | 41 (72) | 262 / 28 | 112 / 28 |  |  | board 53% of height; 262px empty above |
| logic | Tents and Trees | normal | 375x667 | 351×427.6 | 94% | 64% | 39 (72) | 113 / 16 | 38 / 16 |  |  |  |
| logic | Tents and Trees | hard | 390x844 | 366×527.5 | 94% | 63% | 41 (88) | 179 / 28 | 71 / 28 |  |  | 179px empty above |
| logic | Tents and Trees | hard | 375x667 | 351×506.9 | 94% | 76% | 39 (88) | 76 / 16 | 68 / 16 |  |  |  |
| logic | Tents and Trees | expert | 390x844 | 366×569 | 94% | 67% | 41 (96) | 137 / 28 | 50 / 28 |  |  | 137px empty above |
| logic | Tents and Trees | expert | 375x667 | 346×539 | 92% | 81% | 38 (96) | 44 / 16 | 36 / 16 |  |  |  |
| logic | Shikaku | easy | 390x844 | 366×286 | 94% | 34% | 34 (70) | 420 / 28 | 191 / 28 |  |  | board 34% of height; 420px empty above |
| logic | Shikaku | easy | 375x667 | 351×275.5 | 94% | 41% | 33 (70) | 266 / 16 | 114 / 16 |  |  | board 41% of height; 266px empty above; goal text overflows its box (not visibly clipped) |
| logic | Shikaku | normal | 390x844 | 366×430 | 94% | 51% | 34 (110) | 276 / 28 | 119 / 28 |  |  | board 51% of height; 276px empty above |
| logic | Shikaku | normal | 375x667 | 351×413.5 | 94% | 62% | 33 (110) | 128 / 16 | 45 / 16 |  |  | 128px empty above; goal text overflows its box (not visibly clipped) |
| logic | Shikaku | hard | 390x844 | 366×502 | 94% | 60% | 34 (130) | 204 / 28 | 83 / 28 |  |  | 204px empty above |
| logic | Shikaku | hard | 375x667 | 351×482.5 | 94% | 72% | 33 (130) | 101 / 16 | 93 / 16 |  |  | goal text overflows its box (not visibly clipped) |
| logic | Shikaku | expert | 390x844 | 366×574 | 94% | 68% | 34 (150) | 132 / 28 | 47 / 28 |  |  | 132px empty above |
| logic | Shikaku | expert | 375x667 | 351×551.5 | 94% | 83% | 33 (150) | 32 / 16 | 24 / 16 |  |  | goal text overflows its box (not visibly clipped) |
| logic | Lamplighter | easy | 390x844 | 366×325.4 | 94% | 39% | 38 (54) | 381 / 28 | 172 / 28 |  |  | board 39% of height; 381px empty above |
| logic | Lamplighter | easy | 375x667 | 351×315.4 | 94% | 47% | 37 (54) | 226 / 16 | 94 / 16 |  |  | board 47% of height; 226px empty above |
| logic | Lamplighter | normal | 390x844 | 366×486.3 | 94% | 58% | 38 (90) | 220 / 28 | 91 / 28 |  |  | 220px empty above |
| logic | Lamplighter | normal | 375x667 | 351×469.6 | 94% | 70% | 37 (90) | 71 / 16 | 17 / 16 |  |  |  |
| logic | Lamplighter | hard | 390x844 | 366×526.6 | 94% | 62% | 38 (99) | 179 / 28 | 71 / 28 |  |  | 179px empty above |
| logic | Lamplighter | hard | 375x667 | 351×508.2 | 94% | 76% | 37 (99) | 75 / 16 | 67 / 16 |  |  |  |
| logic | Lamplighter | expert | 390x844 | 366×566.8 | 94% | 67% | 38 (108) | 139 / 28 | 51 / 28 |  |  | 139px empty above |
| logic | Lamplighter | expert | 375x667 | 351×546.8 | 94% | 82% | 37 (108) | 36 / 16 | 28 / 16 |  |  |  |
| word | Lookout | easy | 390x844 | 366×366 | 94% | 43% | 44 (64) | 192 / 146 | 8 / 146 |  |  | board 43% of height; 192px empty above; 146px empty below |
| word | Lookout | easy | 375x667 | 351×351 | 94% | 53% | 42 (64) | 72 / 146 | 8 / 146 |  |  | board 53% of height; 146px empty below |
| word | Lookout | normal | 390x844 | 366×366.1 | 94% | 43% | 35 (100) | 192 / 146 | 8 / 146 |  |  | board 43% of height; 192px empty above; 146px empty below |
| word | Lookout | normal | 375x667 | 351×351.1 | 94% | 53% | 33 (100) | 72 / 146 | 8 / 146 |  |  | board 53% of height; 146px empty below |
| word | Lookout | hard | 390x844 | 305×366.4 | 78% | 43% | 29 (120) | 158 / 180 | 8 / 180 |  |  | board 43% of height; cell 29px; 158px empty above; 180px empty below |
| word | Lookout | hard | 375x667 | 292.5×351.4 | 78% | 53% | 27 (120) | 38 / 180 | 8 / 180 |  |  | board 53% of height; cell 27px; 180px empty below |
| word | Lookout | expert | 390x844 | 305×366.4 | 78% | 43% | 29 (120) | 158 / 180 | 8 / 180 |  |  | board 43% of height; cell 29px; 158px empty above; 180px empty below |
| word | Lookout | expert | 375x667 | 292.5×351.4 | 78% | 53% | 27 (120) | 38 / 180 | 8 / 180 |  |  | board 53% of height; cell 27px; 180px empty below |
| word | Roundabout | easy | 390x844 | 366×641.9 | 94% | 76% | 51 (42) | 34 / 48 | 26 / 16 |  |  |  |
| word | Roundabout | easy | 375x667 | 351×423.5 | 94% | 64% | 37 (36) | 76 / 48 | 68 / 16 |  |  |  |
| word | Roundabout | normal | 390x844 | 366×634.7 | 94% | 75% | 31 (99) | 41 / 48 | 33 / 16 |  |  | cell 31px |
| word | Roundabout | normal | 375x667 | 311.4×475 | 83% | 71% | 27 (80) | 24 / 48 | 16 / 16 |  |  | cell 27px |
| word | Roundabout | hard | 390x844 | 316×652 | 81% | 77% | 29 (99) | 24 / 48 | 16 / 16 |  |  | cell 29px |
| word | Roundabout | hard | 375x667 | 264.6×475 | 71% | 71% | 20 (108) | 24 / 48 | 16 / 16 |  |  | cell 20px; cell 27% smaller than Normal |
| word | Roundabout | expert | 390x844 | 316×652 | 81% | 77% | 24 (130) | 24 / 48 | 16 / 16 |  |  | cell 24px |
| word | Roundabout | expert | 375x667 | 267.1×475 | 71% | 71% | 18 (130) | 24 / 48 | 16 / 16 |  |  | cell 18px; cell 33% smaller than Normal |
| word | Strikeout | easy | 390x844 | 358×544 | 92% | 65% | 41 (8) | 32 / 44 | 24 / 12 |  |  |  |
| word | Strikeout | easy | 375x667 | 343×367 | 92% | 55% | 39 (8) | 32 / 44 | 24 / 12 |  |  |  |
| word | Strikeout | normal | 390x844 | 358×546 | 92% | 65% | 41 (8) | 30 / 44 | 22 / 12 |  |  |  |
| word | Strikeout | normal | 375x667 | 342.9×369 | 91% | 55% | 46 (7) | 30 / 44 | 22 / 12 |  |  |  |
| word | Strikeout | hard | 390x844 | 357.9×546 | 92% | 65% | 48 (7) | 30 / 44 | 22 / 12 |  |  |  |
| word | Strikeout | hard | 375x667 | 342.9×369 | 91% | 55% | 46 (7) | 30 / 44 | 22 / 12 |  |  |  |
| word | Strikeout | expert | 390x844 | 357.9×546 | 92% | 65% | 48 (7) | 30 / 44 | 22 / 12 |  |  |  |
| word | Strikeout | expert | 375x667 | 342.9×369 | 91% | 55% | 46 (7) | 30 / 44 | 22 / 12 |  |  |  |
| word | Cryptogrid | easy | 390x844 | 366×366 | 94% | 43% | 72 (25) | 134 / 76 | 54 / 12 |  |  | board 43% of height; 134px empty above |
| word | Cryptogrid | easy | 375x667 | 303×303 | 81% | 45% | 59 (25) | 24 / 76 | 16 / 12 |  |  | board 45% of height |
| word | Cryptogrid | normal | 390x844 | 366×366 | 94% | 43% | 51 (49) | 134 / 76 | 54 / 12 |  |  | board 43% of height; 134px empty above |
| word | Cryptogrid | normal | 375x667 | 303×303 | 81% | 45% | 42 (49) | 24 / 76 | 16 / 12 |  |  | board 45% of height |
| word | Cryptogrid | hard | 390x844 | 366×320.2 | 94% | 38% | 44 (56) | 180 / 76 | 77 / 12 |  |  | board 38% of height; 180px empty above |
| word | Cryptogrid | hard | 375x667 | 346.3×303 | 92% | 45% | 42 (56) | 24 / 76 | 16 / 12 |  |  | board 45% of height |
| word | Cryptogrid | expert | 390x844 | 366×284.7 | 94% | 34% | 39 (63) | 215 / 76 | 95 / 12 |  |  | board 34% of height; 215px empty above |
| word | Cryptogrid | expert | 375x667 | 351×273 | 94% | 41% | 37 (63) | 54 / 76 | 46 / 12 |  |  | board 41% of height |
| word | Swapword | easy | 390x844 | 366×366 | 94% | 43% | 56 (36) | 330 / 44 | 18 / 16 |  |  | board 43% of height; 330px empty above |
| word | Swapword | easy | 375x667 | 351×351 | 94% | 53% | 54 (36) | 168 / 44 | 18 / 16 |  |  | board 53% of height; 168px empty above |
| word | Swapword | normal | 390x844 | 366×366 | 94% | 43% | 56 (36) | 330 / 44 | 18 / 16 |  |  | board 43% of height; 330px empty above |
| word | Swapword | normal | 375x667 | 351×351 | 94% | 53% | 54 (36) | 168 / 44 | 18 / 16 |  |  | board 53% of height; 168px empty above |
| word | Swapword | hard | 390x844 | 366×366 | 94% | 43% | 40 (64) | 330 / 44 | 18 / 16 |  |  | board 43% of height; 330px empty above; cell 28% smaller than Normal |
| word | Swapword | hard | 375x667 | 351×351 | 94% | 53% | 39 (64) | 168 / 44 | 18 / 16 |  |  | board 53% of height; 168px empty above; cell 28% smaller than Normal |
| word | Swapword | expert | 390x844 | 366×366 | 94% | 43% | 47 (49) | 330 / 44 | 18 / 16 |  |  | board 43% of height; 330px empty above |
| word | Swapword | expert | 375x667 | 351×351 | 94% | 53% | 45 (49) | 168 / 44 | 18 / 16 |  |  | board 53% of height; 168px empty above |
| speed | Tenfall | easy | 390x844 | 390×563.3 | 100% | 67% | – (canvas) | 30 / 173 | 12 / 173 |  |  | 173px empty below |
| speed | Tenfall | easy | 375x667 | 375×541.7 | 100% | 81% | – (canvas) | 30 / 17 | 12 / 17 |  |  |  |
| speed | Tenfall | normal | 390x844 | 390×563.3 | 100% | 67% | – (canvas) | 30 / 173 | 12 / 173 |  |  | 173px empty below |
| speed | Tenfall | normal | 375x667 | 375×541.7 | 100% | 81% | – (canvas) | 30 / 17 | 12 / 17 |  |  |  |
| speed | Tenfall | hard | 390x844 | 390×563.3 | 100% | 67% | – (canvas) | 30 / 173 | 12 / 173 |  |  | 173px empty below |
| speed | Tenfall | hard | 375x667 | 375×541.7 | 100% | 81% | – (canvas) | 30 / 17 | 12 / 17 |  |  |  |
| speed | Tenfall | expert | 390x844 | 390×563.3 | 100% | 67% | – (canvas) | 30 / 173 | 12 / 173 |  |  | 173px empty below |
| speed | Tenfall | expert | 375x667 | 375×541.7 | 100% | 81% | – (canvas) | 30 / 17 | 12 / 17 |  |  |  |
| speed | Pull! | easy | 390x844 | 390×736.7 | 100% | 87% | – (canvas) | 20 / 29 | 13 / 29 |  |  |  |
| speed | Pull! | easy | 375x667 | 303.3×573 | 81% | 86% | – (canvas) | 20 / 16 | 13 / 16 |  |  |  |
| speed | Pull! | normal | 390x844 | 390×736.7 | 100% | 87% | – (canvas) | 20 / 29 | 13 / 29 |  |  |  |
| speed | Pull! | normal | 375x667 | 303.3×573 | 81% | 86% | – (canvas) | 20 / 16 | 13 / 16 |  |  |  |
| speed | Pull! | hard | 390x844 | 390×736.7 | 100% | 87% | – (canvas) | 20 / 29 | 13 / 29 |  |  |  |
| speed | Pull! | hard | 375x667 | 303.3×573 | 81% | 86% | – (canvas) | 20 / 16 | 13 / 16 |  |  |  |
| speed | Pull! | expert | 390x844 | 390×736.7 | 100% | 87% | – (canvas) | 20 / 29 | 13 / 29 |  |  |  |
| speed | Pull! | expert | 375x667 | 303.3×573 | 81% | 86% | – (canvas) | 20 / 16 | 13 / 16 |  |  |  |
| number | Integer Pyramid | easy | 390x844 | 361×416 | 93% | 49% | 115 (14) | 184 / 46 | 12 / 20 |  |  | board 49% of height; 184px empty above |
| number | Integer Pyramid | easy | 375x667 | 346×398 | 92% | 60% | 110 (14) | 67 / 46 | 12 / 20 |  |  |  |
| number | Integer Pyramid | normal | 390x844 | 359×413 | 92% | 49% | 67 (32) | 137 / 52 | 12 / 20 |  |  | board 49% of height; 137px empty above |
| number | Integer Pyramid | normal | 375x667 | 344×368 | 92% | 55% | 64 (32) | 47 / 52 | 12 / 20 |  |  |  |
| number | Integer Pyramid | hard | 390x844 | 359×413 | 92% | 49% | 67 (32) | 87 / 58 | 12 / 20 |  |  | board 49% of height |
| number | Integer Pyramid | hard | 375x667 | 344×318 | 92% | 48% | 58 (32) | 47 / 58 | 12 / 20 |  |  | board 48% of height |
| number | Integer Pyramid | expert | 390x844 | 358×410 | 92% | 49% | 55 (44) | 90 / 58 | 12 / 20 |  |  | board 49% of height |
| number | Integer Pyramid | expert | 375x667 | 346×296 | 92% | 44% | 44 (44) | 20 / 64 | 12 / 20 |  |  | board 44% of height; cell 31% smaller than Normal |
| logic | Trail | easy | 390x844 | 356×471 | 91% | 56% | 68 (50) | 137 / 56 | 50 / 20 |  |  | 137px empty above |
| logic | Trail | easy | 375x667 | 341×451 | 91% | 68% | 65 (40) | 32 / 46 | 24 / 10 |  |  |  |
| logic | Trail | normal | 390x844 | 356×470 | 91% | 56% | 56 (72) | 138 / 56 | 50 / 20 |  |  | 138px empty above |
| logic | Trail | normal | 375x667 | 338×446 | 90% | 67% | 53 (60) | 32 / 51 | 24 / 15 |  |  |  |
| logic | Trail | hard | 390x844 | 353×465 | 91% | 55% | 47 (98) | 143 / 56 | 53 / 20 |  |  | 143px empty above |
| logic | Trail | hard | 375x667 | 339×444 | 90% | 67% | 45 (84) | 32 / 53 | 24 / 17 |  |  |  |
| logic | Trail | expert | 390x844 | 353×465 | 91% | 55% | 47 (98) | 143 / 56 | 53 / 20 |  |  | 143px empty above |
| logic | Trail | expert | 375x667 | 339×444 | 90% | 67% | 45 (84) | 32 / 53 | 24 / 17 |  |  |  |
| number | Brimful | easy | 390x844 | 366×586 | 94% | 69% | – (not a grid) | 42 / 44 | 7 / 12 |  |  |  |
| number | Brimful | easy | 375x667 | 351×409 | 94% | 61% | – (none) | 42 / 44 | 7 / 12 |  |  |  |
| number | Brimful | normal | 390x844 | 366×586 | 94% | 69% | – (not a grid) | 42 / 44 | 7 / 12 |  |  |  |
| number | Brimful | normal | 375x667 | 351×409 | 94% | 61% | – (not a grid) | 42 / 44 | 7 / 12 |  |  |  |
| number | Brimful | hard | 390x844 | 366×586 | 94% | 69% | – (not a grid) | 42 / 44 | 7 / 12 |  |  |  |
| number | Brimful | hard | 375x667 | 351×409 | 94% | 61% | – (not a grid) | 42 / 44 | 7 / 12 |  |  |  |
| number | Brimful | expert | 390x844 | 366×586 | 94% | 69% | – (not a grid) | 42 / 44 | 7 / 12 |  |  |  |
| number | Brimful | expert | 375x667 | 351×409 | 94% | 61% | – (not a grid) | 42 / 44 | 7 / 12 |  |  |  |
| number | Checkout | easy | 390x844 | 366×366 | 94% | 43% | – (not a grid) | 152 / 59 | 124 / 18 |  |  | board 43% of height; 152px empty above |
| number | Checkout | easy | 375x667 | 351×311 | 94% | 47% | – (not a grid) | 30 / 59 | 2 / 18 |  |  | board 47% of height |
| number | Checkout | normal | 390x844 | 366×366 | 94% | 43% | – (not a grid) | 152 / 59 | 124 / 18 |  |  | board 43% of height; 152px empty above |
| number | Checkout | normal | 375x667 | 351×311 | 94% | 47% | – (not a grid) | 30 / 59 | 2 / 18 |  |  | board 47% of height |
| number | Checkout | hard | 390x844 | 366×366 | 94% | 43% | – (not a grid) | 152 / 59 | 124 / 18 |  |  | board 43% of height; 152px empty above |
| number | Checkout | hard | 375x667 | 351×311 | 94% | 47% | – (not a grid) | 30 / 59 | 2 / 18 |  |  | board 47% of height |
| number | Checkout | expert | 390x844 | 366×366 | 94% | 43% | – (not a grid) | 156 / 59 | 126 / 18 |  |  | board 43% of height; 156px empty above |
| number | Checkout | expert | 375x667 | 351×311 | 94% | 47% | – (not a grid) | 30 / 59 | 2 / 18 |  |  | board 47% of height |
| number | Ballpark | easy | 390x844 | 366×612 | 94% | 73% | – (not a grid) | 52 / 34 | 44 / 12 |  |  |  |
| number | Ballpark | easy | 375x667 | 351×435 | 94% | 65% | – (not a grid) | 52 / 34 | 44 / 12 |  |  |  |
| number | Ballpark | normal | 390x844 | 366×612 | 94% | 73% | – (none) | 52 / 34 | 44 / 12 |  |  |  |
| number | Ballpark | normal | 375x667 | 351×435 | 94% | 65% | – (none) | 52 / 34 | 44 / 12 |  |  |  |
| number | Ballpark | hard | 390x844 | 366×612 | 94% | 73% | – (none) | 52 / 34 | 44 / 12 |  |  |  |
| number | Ballpark | hard | 375x667 | 351×435 | 94% | 65% | – (none) | 52 / 34 | 44 / 12 |  |  |  |
| number | Ballpark | expert | 390x844 | 366×612 | 94% | 73% | – (none) | 52 / 34 | 44 / 12 |  |  |  |
| number | Ballpark | expert | 375x667 | 351×435 | 94% | 65% | – (none) | 52 / 34 | 44 / 12 |  |  |  |
| logic | Loopline | easy | 390x844 | 366×394 | 94% | 47% | 59 (25) | 260 / 28 | 111 / 12 |  |  | board 47% of height; 260px empty above; goal text overflows its box (not visibly clipped) |
| logic | Loopline | easy | 375x667 | 351×379 | 94% | 57% | 56 (25) | 98 / 28 | 30 / 12 |  |  | goal text overflows its box (not visibly clipped) |
| logic | Loopline | normal | 390x844 | 366×394 | 94% | 47% | 49 (36) | 260 / 28 | 111 / 12 |  |  | board 47% of height; 260px empty above; goal text overflows its box (not visibly clipped) |
| logic | Loopline | normal | 375x667 | 351×379 | 94% | 57% | 47 (36) | 98 / 28 | 30 / 12 |  |  | goal text overflows its box (not visibly clipped) |
| logic | Loopline | hard | 390x844 | 366×394 | 94% | 47% | 43 (49) | 260 / 28 | 111 / 12 |  |  | board 47% of height; 260px empty above; goal text overflows its box (not visibly clipped) |
| logic | Loopline | hard | 375x667 | 351×379 | 94% | 57% | 41 (49) | 98 / 28 | 30 / 12 |  |  | goal text overflows its box (not visibly clipped) |
| logic | Loopline | expert | 390x844 | 366×394 | 94% | 47% | 38 (64) | 260 / 28 | 111 / 12 |  |  | board 47% of height; 260px empty above; goal text overflows its box (not visibly clipped) |
| logic | Loopline | expert | 375x667 | 351×379 | 94% | 57% | 36 (64) | 98 / 28 | 30 / 12 |  |  | goal text overflows its box (not visibly clipped) |
| logic | Regions | easy | 390x844 | 366×406 | 94% | 48% | 60 (36) | 126 / 46 | 44 / 12 |  |  | board 48% of height; 126px empty above |
| logic | Regions | easy | 375x667 | 337×377 | 90% | 56% | 55 (36) | 20 / 46 | 12 / 12 |  |  |  |
| logic | Regions | normal | 390x844 | 366×406 | 94% | 48% | 51 (49) | 126 / 46 | 44 / 12 |  |  | board 48% of height; 126px empty above |
| logic | Regions | normal | 375x667 | 337×377 | 90% | 56% | 47 (49) | 20 / 46 | 12 / 12 |  |  |  |
| logic | Regions | hard | 390x844 | 366×406 | 94% | 48% | 45 (64) | 126 / 46 | 44 / 12 |  |  | board 48% of height; 126px empty above |
| logic | Regions | hard | 375x667 | 337×377 | 90% | 56% | 41 (64) | 20 / 46 | 12 / 12 |  |  |  |
| logic | Regions | expert | 390x844 | 366×406 | 94% | 48% | 45 (64) | 126 / 46 | 44 / 12 |  |  | board 48% of height; 126px empty above |
| logic | Regions | expert | 375x667 | 337×377 | 90% | 56% | 41 (64) | 20 / 46 | 12 / 12 |  |  |  |
| logic | Island Link | easy | 390x844 | 366×394 | 94% | 47% | 48 (7) | 260 / 28 | 111 / 12 |  |  | board 47% of height; 260px empty above |
| logic | Island Link | easy | 375x667 | 351×379 | 94% | 57% | 46 (7) | 98 / 28 | 30 / 12 |  |  |  |
| logic | Island Link | normal | 390x844 | 366×394 | 94% | 47% | 41 (11) | 260 / 28 | 111 / 12 |  |  | board 47% of height; 260px empty above |
| logic | Island Link | normal | 375x667 | 351×379 | 94% | 57% | 39 (10) | 98 / 28 | 30 / 12 |  |  |  |
| logic | Island Link | hard | 390x844 | 366×394 | 94% | 47% | 36 (13) | 260 / 28 | 111 / 12 |  |  | board 47% of height; 260px empty above |
| logic | Island Link | hard | 375x667 | 351×379 | 94% | 57% | 34 (13) | 98 / 28 | 30 / 12 |  |  |  |
| logic | Island Link | expert | 390x844 | 366×394 | 94% | 47% | 36 (19) | 260 / 28 | 111 / 12 |  |  | board 47% of height; 260px empty above |
| logic | Island Link | expert | 375x667 | 351×379 | 94% | 57% | 34 (18) | 98 / 28 | 30 / 12 |  |  |  |
| number | Kakuro | easy | 390x844 | 366×394 | 94% | 47% | 70 (15) | 202 / 34 | 82 / 12 |  |  | board 47% of height; 202px empty above |
| number | Kakuro | easy | 375x667 | 351×379 | 94% | 57% | 67 (16) | 82 / 34 | 74 / 12 |  |  |  |
| number | Kakuro | normal | 390x844 | 366×394 | 94% | 47% | 58 (20) | 202 / 34 | 82 / 12 |  |  | board 47% of height; 202px empty above |
| number | Kakuro | normal | 375x667 | 351×379 | 94% | 57% | 56 (20) | 82 / 34 | 74 / 12 |  |  |  |
| number | Kakuro | hard | 390x844 | 366×342.6 | 94% | 41% | 50 (22) | 253 / 34 | 108 / 12 |  |  | board 41% of height; 253px empty above |
| number | Kakuro | hard | 375x667 | 351×329.7 | 94% | 49% | 48 (22) | 89 / 34 | 26 / 12 |  |  | board 49% of height |
| number | Kakuro | expert | 390x844 | 366×394 | 94% | 47% | 50 (26) | 202 / 34 | 82 / 12 |  |  | board 47% of height; 202px empty above |
| number | Kakuro | expert | 375x667 | 351×379 | 94% | 57% | 48 (28) | 82 / 34 | 74 / 12 |  |  |  |
