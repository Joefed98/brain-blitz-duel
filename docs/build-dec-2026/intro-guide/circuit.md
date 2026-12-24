# Circuit Duel (`circuit`)

Joulz · 75 s clock · Easy, Normal, Hard, Expert · written for `circuitRev` 2 and the signed December look

## 1. How to play

**Goal:** Keep the pulse running through fresh wire.

**Intro line:** Tap a tile to turn it.

**Controls**
- Tap a tile to turn it a quarter. The tile the pulse is in is locked.
- Hold the Overdrive bar under the board to run the pulse nearly twice as fast.

**Score well**
- The pulse goes into the gold tile next and the two blue ones after it. Turn those first.
- A red spark marks where the route breaks. Fix it before the pulse gets there.
- Only fresh wire scores. Used wire is swapped for a new tile after a few seconds.
- Use Overdrive only when the way ahead is ready.

**Scoring:** Fresh wire 150, all of it at 120 tiles on Normal. Best streak 30, all of it at 24 in a row. Sparks kept 20, 10 after one burn-out, none after two.

**Levels**
- Easy: the slowest pulse, 4 sparks, more crossings.
- Normal: 3 sparks and a pulse that doubles its speed over the run.
- Hard: a faster pulse, fewer crossings, used wire swapped sooner.
- Expert: the fastest pulse, the fewest crossings, the shortest countdown.

**On a computer:** the arrows pick a tile, Space turns it, hold Shift or O for Overdrive, or click.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: The next two tiles: they have blue outlines now.
   - Old: "The next two tiles on the pulse’s route show faintly, with a red mark where it would burn out."
   - New: "The next two tiles on the pulse’s route are outlined in blue, with a red spark where it would burn out."
2. Out of date: Controls line 2: the bar reads Overdrive, with no capitals. Say where it is.
   - Old: "Hold OVERDRIVE to run the pulse nearly twice as fast. It scores nothing itself: it fits more fresh wire into the time."
   - New: "Hold the Overdrive bar under the board to run the pulse nearly twice as fast. It scores nothing itself: it fits more fresh wire into the time."
3. Out of date: Keys: the same name.
   - Old: "On a keyboard: the arrows pick a tile, Space turns it, and Shift or O holds OVERDRIVE."
   - New: "On a computer: the arrows pick a tile, Space turns it, and Shift or O holds Overdrive."
4. Out of date: Score: 120 is Normal’s figure, shown at every level. It is 101 on Easy, 139 on Hard and 158 on Expert.
   - Old: "Fresh wire: a straight line, all of it at 120 fresh tiles, up to 150."
   - New: "Fresh wire: the same for every fresh tile, all of it at your level’s number of tiles, up to 150."
5. Goal: too long for one line.
   - Old: "Keep the live pulse running through fresh wire for 75 seconds."
   - New: "Keep the pulse running through fresh wire."
6. Intro goal: use the same goal line in both places.
   - Old: "Keep the pulse in fresh wire for 75 seconds."
   - New: "Keep the pulse running through fresh wire."

**Checked against:** `src/lib/arcade/circuit.ts` and `circuitLevels.ts` (pulse, tiles, sparks, points), `src/puzzles/circuit.tsx` (tap, bar, keys); the look branch's `circuit2.renderer.ts` (outlines, red spark, lock, bar).

## 2. Intro demo

Normal deal, about 20 s, then loops. Show a thumb mark on each tapped tile and a held mark on the Overdrive bar.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Turn | A start on the edge counts down. A red spark shows a break, a thumb taps that tile round and the route joins | Tap a tile to turn it | 5 |
| 2. Look ahead | The pulse runs on. The thumb turns the gold tile, then the two blue ones, before it reaches them | Gold is next, then blue | 5 |
| 3. Overdrive | Four tiles are ready in a row, a thumb holds the bar, the pulse races along them and the thumb lets go | Hold Overdrive to go faster | 4 |
| 4. Burn-out | A tile is left the wrong way, the pulse hits the break, one spark goes and a new start counts down | A break costs a spark | 6 |

Hard and Expert add: a quicker pulse, so two or three tiles must be turned ahead of it at once.

**Needs:** one new recording on `circuitRev` 2, played in clips. The demo draws the thumb marks; play does not.

## 3. Rules page lines (`docs/gameplay/games/circuit.md`)

None.

## For Joe

Nothing.
