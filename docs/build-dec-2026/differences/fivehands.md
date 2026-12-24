# Five Hands: what still differs from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/fivehands/`. Most visible first. Positions are CSS px at 390 x 844 unless said. Written from the sheets `bun scripts/shots/signed-compare.ts fivehands` made on 24 December 2026: the built side is a real round, played to its end in the app.

## Left to close
1. **Box, the two chips.** Signed "Five rows 160" and "Column 1 / Full house 40", or one chip for each row that scored. The server stores one scored part, so the blue chip is "Hand points 200" and the red one is the stored count "5/5, Rows with a hand". Joe, 24 December: boxes show only the parts the server stores.
2. **Box, result line.** Signed "Row 5 made a straight flush." and "Two rows scored in time.". Built: the loss is the signed one, from the stored count of rows. The win keeps the reveal's "185 from the rows + 30 from column 5 = 215 hand points", on two lines at 13 px and a plate 9 px taller: the server does not store which row made which hand.
3. **Box, height on the screen.** Signed: centred on the whole screen (y 422, and y 334 at 375 x 667). Built: centred in the play area under the header, 26 px lower (28 px at 375 x 667). The shared host places it (README: "The host centres it in the play area").
4. **First 0.4 s of a finish.** Twelve 4 px red dots spread 12 to 32 px from a point near the top centre (x 195, y 101) and fade. The app's shared effects layer draws them on the submit cue (`src/components/duel/FxLayer.tsx`).
5. **Empty squares** are lit evenly from the top left; the picture's lighten more towards their feet (up to 15 levels in 255).

## Different on purpose (a note or rule beats the picture)
1. **No figures under the chip stacks** ("20 30 35 25 50 40"): no tallies in a scene, the box counts. The stacks stay as objects, one five-point chip for each five points.
2. **The gold star.** The start and loss pictures show one column's star gold before the grid is full. The agreed rules name the column once the grid is full, so a star is gold only for the column under the card in hand (as in the mid picture) and for the column named. In a run the clock ends, no star is gold: no column scored.
3. **A finished table under 150** is a loss (Joe, 24 Dec: a game with no finish line is won at 150). No picture shows one: its rows that made a hand are lit mint, its others turn face down, as in the clock's picture.
4. **The two cards in hand** stand 6 px higher at both sizes and "Poker hands" 5 px (16 px from the foot, signed 10 to 12), so 6 px less of the next pair shows over them. Joe, 24 December: the felt runs to the bottom edge, and nothing a player taps sits in its last 16 px.

## Not in any signed picture, built to match
- **Naming the column:** the five star tabs' edges pulse gold once the grid is full; a tap on a tab or anywhere in its column names it. The older "PICK A COLUMN TO ADD" panel is gone.
- **The table "Poker hands" opens:** nine hands and their points on a wood-framed panel over the grid.
- **Easy's two suggested squares** keep a thin gold edge while a card is in hand (agreed guidance).
- A card tapped rather than dragged lifts 9 px with a gold edge.
- **The header's score.** The older table drew its own POINTS, so the header showed none. The signed table draws none, so the header shows it, for this stamp only.
- The answer's picture names each hand on a gold ribbon over its row, as the older one did with tags.
- **A shorter screen than 375 x 667** (a browser's bar showing): the grid's cards get smaller (46 x 64 px at 375 x 587) so the hand never covers the last row.
