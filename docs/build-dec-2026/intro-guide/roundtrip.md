# Round Trip (`roundtrip`)

Logic · 75 s clock (Easy 60 s, Hard and Expert 90 s) · Easy, Normal, Hard, Expert · written for `roundTripRev` 2 and the signed December look

## 1. How to play

**Goal:** Draw one loop through every town, as short as you can.

**Intro line:** Drag from Start; the pen rides above your thumb.

**Controls**
- Drag from Start, marked S, through every town and back to Start. Lift and carry on when you like.
- The pen rides above your thumb. A town joins when the pen reaches it.
- Loop closed? Press Finish, or Undo and find a shorter one.

**Score well**
- Don't always go to the nearest town. Return shows how far the way home is from here.
- A red ring marks legs that cross. Look there for a shorter way.
- Trust the km on each leg. The map is stretched, so a long line can be a short leg.
- Undo on a closed loop loses your speed time until you close it again.

**Scoring:** Loop closed 150. Length up to 25, all of it only for the shortest loop, none at 10% longer. Speed up to 25, all of it if your last close is by 30 s. Not closed: up to 120 for the share of legs drawn.

**Levels**
- Easy: 8 towns, 60 s.
- Normal: 11 towns, 75 s.
- Hard: 14 towns in groups, 90 s. Always going to the nearest town won't win.
- Expert: 14 towns and a river, 90 s. Each crossing adds 20 km, but the ferry's dotted route crosses free.

**On a computer:** Drag with the mouse. Z or Backspace to undo, R to clear, F to finish.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: help line "Way home". The count at the top calls it Return.
   - Old: "Way home is what closing the loop from here would add, tolls included; the dashed line shows it."
   - New: "Return is what closing the loop from here would add, tolls included; the dashed line shows it."
2. Out of date: help line on crossed legs. The ring marks the spot where they cross.
   - Old: "Legs that cross ring red. It is a hint to look again, never a rule."
   - New: "A red ring shows where two legs cross. It is a hint to look again, never a rule."
3. Help line on the map: missing, and the map now fills the screen, stretched more up and down than across.
   - Old: none
   - New: "Trust the km on each leg: the map is stretched to fill the screen, so lines can look longer or shorter than they are."
4. Help line on Undo and Clear: a closed loop needs a second press, and this says so.
   - Old: "Undo and Clear are free while the loop is open. On a closed loop they open it again, and the speed bonus counts from your next close."
   - New: "Undo and Clear are free while the loop is open. On a closed loop, press twice to open it again; the speed bonus then counts from your next close."

**Checked against:** `src/lib/duel/agreed/roundTrip.ts` (`replayRoundTripAgreed`), `roundTrip.ts` (`scoreRoundTrip`, `ROUND_TRIP_LEVEL_RULES`); the look branch's `src/puzzles/roundTrip.tsx`, and its sheets of the built screen.

## 2. Intro demo

Normal deal, about 18 s, then loops. Show a thumb mark while dragging, so the player sees the pen riding above it.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Draw | A thumb drags from S. The pen above it reaches three towns, and each gets its number and its km | Drag from S to every town | 5 |
| 2. Way home | The thumb lifts. The dashed line runs back to S and Return shows its km. The thumb drags on from the open end | Lift and carry on any time | 4 |
| 3. Crossing | A leg crosses an earlier one and a red ring marks the spot. Undo is pressed and another town is taken first | Legs cross? Look again | 5 |
| 4. Finish | Cut to the last leg. The pen reaches S, the loop closes, Finish lights up and is pressed | Close the loop, press Finish | 4 |

Hard and Expert add: the river on Expert, which needs its own stage there (4 s): one leg crosses the water and its km jumps by 20, then the ferry's dotted route crosses with nothing added, caption "+20 to cross, the ferry is free".

**Needs:** one new recording on `roundTripRev` 2, played in clips (the cut skips the middle of the loop). The thumb mark is drawn over the demo only. There is no bundled demo today.

## 3. Rules page lines (`docs/gameplay/games/roundtrip.md`)

1. Keep: the map is no longer drawn to one scale, as signed.
   - Old: "**Agreed** · Keep real map distances, the offset pen, crossing warnings and Expert’s visible river charges. Any complete tour is valid. Keep Round Trip in Logic."
   - New: "**Agreed** · Keep real distances in km on every leg, the offset pen, crossing warnings and Expert’s visible river charges. The map is stretched to fill the screen, so the km decide and a line's drawn length does not. Any complete tour is valid. Keep Round Trip in Logic."

## For Joe

Nothing.
