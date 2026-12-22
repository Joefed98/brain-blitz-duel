# Number puzzle mockups, 22 December 2026

Pictures only, for Joe's pick. No game code, check or fixture changed. The rules behind each screen are its page in `docs/gameplay/games/`.

**Start here:** [Kakuro in three palettes](kakuro/palettes.webp). Then one sheet a game: [Counterweight](balance/sheet.webp), [Checkout](checkout/sheet.webp), [Kakuro](kakuro/sheet.webp), [Ballpark](numline/sheet.webp), [Integer Pyramid](numpyramid/sheet.webp) (rules still being tested), [Exact](target/sheet.webp).

Each sheet has start, mid-play, three win frames and three loss frames on Normal at 390×844 and 375×667, then the smallest and largest level (Counterweight adds Hard), with last week's page beside them. Every frame is also saved on its own at twice size in the game's folder.

Kakuro's full set is drawn in palette B (navy, white, gold). It redraws in A or C by changing one word (`PICK` in `source/kakuro.mjs`).

## What changed from last week's redesign

"Last week" is `docs/independent-art/` on `codex/joulz-independent-art`. Sizes are CSS pixels at 390×844, with 375×667 after the slash.

### Counterweight

| | Last week | Now | Why |
|---|---|---|---|
| Scales on screen | One | Two, or three on Hard and Expert, on one mast | The agreed rules share one tray across them |
| Top line | Centred count line at 18 and a 38 px "7 : 0" under it | One line: hangs left, par and group pips right, 17 / 16 | One slim line, as asked. The space goes to the scales |
| Balance | One "7 : 0" for the only scale | A small bar over each pivot with its two numbers at 23 / 19 (19 / 16 on Hard). Expert has bars alone | The page keeps each beam's balance |
| Beam | 358 wide, distances at 17 on tiles above it | 378 / 363 wide and 31 / 27 thick, distances at 20 / 18 cut into the brass (18 / 15 with three beams) | One layer fewer and bigger numbers |
| Chains | About 215 on the one scale | Up to about 145 / 110 with two scales, 75 / 57 with three | Shorter, because two or three scales share the height |
| Hung weights | 44 to 48 | 49 to 56 / 42 to 48 with two scales, about 40 / 34 with three | Bigger on Easy and Normal, smaller where ten notches need it |
| Tray | 366×82, weights at 58 | 374×82 / 359×64, weights at 56 / 46, an empty place for each weight out | The tray now holds up to eight |
| Buttons | None | None | The group secures itself, so there is no Confirm |
| Setting | Dark teal | Calm sunset, one soft sun, faint hills | As asked |

### Checkout

| | Last week | Now | Why |
|---|---|---|---|
| Board | 366 / 349 across | 378 / 363 across, 6 px from each edge | As wide as the screen allows. Ring proportions match today's board, so aiming is the same |
| Header | "Board 1/5, Exactly 2 darts, Double out" over a 64 px number | Five target cells. The live one is 107×122 / 103×80 with the number left at 64 / 47, the rest at 34 / 28 | The rules show every target from the start |
| Darts | Three pills under the board | Dots in the cell, hollow once thrown | One layer fewer |
| Finish rule | Words | A small ring mark: a ring for double out, a filled disc for any ring | As asked |
| Exact count (Expert) | "Exactly 2 darts" | The dots sit in a capsule | My reading, since the brief gives no mark for this. Please check it |
| Preview | "S30 = 30" at 18, top right | "T12 = 36" at 25, floating at the aim point | As asked |
| Buttons | Two at 178×52 with words | Two round icons, 58 / 52, in the corners beside the board | As asked |
| Setting | Dark teal | Plain dark wall and one green lamp | The lamp fills the height a round board can't, and it dims on the loss |

### Kakuro

| | Last week | Now | Why |
|---|---|---|---|
| Squares, Normal | 61×61 | 63×76 / 60.5×60.5 | Taller squares fill the tall phone |
| Squares, Easy and Expert | Same grid width | Easy 76×91 / 73×73, Expert 54×65 / 52×52 | The grid fills the same area at every level |
| Keys | 54×52 in two rows | 88×60 in three rows of three on a tall phone, 54×60 in two rows on a short one | 60 px tall, as asked. A short phone has no room for three rows |
| Header | Count line | None | As asked |
| Counts | None on keys | A small badge on a restricted key; excluded is struck through; spent is greyed | As asked |
| Combinations | None | Up to four small tiles under the grid after tapping a clue | The page adds them. They use the gap already there |
| Notes, Clear | Text at 15 at the end of the rows | Text at 16, in their own column on a tall phone | Keeps the digits in a clean block |

### Ballpark

| | Last week | Now | Why |
|---|---|---|---|
| Ruler | 118×560 / 402 tall | 122×602 / 464 tall, and taller still in the finish | Grown into the freed space |
| Ruler look | Rounded tube with a bevel | Flat white with crisp dashes | As asked |
| Expression | 56 | 64 / 52 | Large at the top. Long ones shrink to fit |
| Counts | "Line 1/3, Placed 0/5" | Five dots under the expression | As asked |
| Place | 172×52, bottom right | 140×48, just under the handle, and it moves with it | The thumb is already there. Near the foot of the ruler it sits above the handle |
| Estimates | Marks on the ruler | Numbered pins on the left | The right side is free for the true marks |
| Setting | Dark teal | Light blue | The dashes and pins read more sharply on it |

### Integer Pyramid (rules still being tested)

| | Last week | Now | Why |
|---|---|---|---|
| Pyramids | One | Two at one brick size | The rules pair them |
| Bricks | 66×92 | 72×52 / 69×40, and 90×60 on Easy | Nine rows now share the height five had. This is the one size that goes down |
| Digits | 27 | 29 / 22 | Bigger on the tall phone, smaller on the short one |
| Tray stones | 66×56 | 47×54 / 45×46 | Seven to a row, so each tray is one row |
| Trays | One | One in each pyramid's colour; one cream tray on Expert | Colour says which pyramid they belong to, with no words |
| Links | None | A line round to the twin; Expert's second link is blue | Two links in one colour could not be told apart |
| Buttons | Two at 180×52 | One Check at 132×48 / 132×44 | Compact, as asked |
| Counts | Count line | Two small pips for the two pairs | No header |

### Exact

| | Last week | Now | Why |
|---|---|---|---|
| Display | 264×110 | 346×262 / 331×162 | Fills the empty band above it |
| Target | 68 with a "Target" label | 108 / 70, no label | As asked |
| Number keys | 109×102 / 66 tall | 109×142 / 104×130 | Grown into the freed space |
| Operators | 46×58 | 79×88 / 75×64 | Thumb size |
| Moves and par | "Moves 0, Par 4" above the display | "Par 4" and one pip a step, inside the display | Same facts in one place |
| Expert | Count line | Three pips, top left of the display | As asked |
| Undo, Clear | An Undo icon and Lock in | Undo and a quiet outlined Clear, 168×54 / 160×44 | The rules page lists Undo and Clear |
| Look | Gold bevelled keys | Flat cream and coral keys in a plain teal case | As asked |

## Questions for Joe

1. **Kakuro:** which palette, A, B or C? B is my pick: clues, squares and gold are the easiest to tell apart, and gold then means only "selected" and "won".
2. **Exact:** the rules page lists no Lock in button, but today's app has one. These pictures leave it out.
3. **Checkout:** does the capsule round the dots read as "use exactly this many darts"?

## Notes

- Rivals' counts belong to the shared header in rooms, which was not redrawn, so they are not shown.
- The Claude mockup trial's Kakuro was not on GitHub when these were drawn, so it was not used.
- The boards are legal deals under the December rules, from `claude/number-gameplay-dec-2026`. Checkout Normal is the rules page's own worked deal.

## Redrawing

From `source/`: `node render.mjs <game>`, then `node sheet.mjs palettes <game…> --last=<folder of last week's frames>`, then `./webp.sh`.
`render.mjs` also lists any text under 10 px or off the screen.
