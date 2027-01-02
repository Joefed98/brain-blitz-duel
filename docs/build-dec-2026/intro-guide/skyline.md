# High Rise (`skyline`)

Action · 60 s clock · Easy, Normal, Hard, Expert · written for `skylineRev` 15 and the signed December look

> **1 Jan 2027:** rooms deal `skylineRev` 16, the thrown floor. Its words are in `src/lib/duel/instructions.ts` and its demo
> is `scripts/staged-demos/games/skyline.ts`: let a floor go (3.3 s), hang one over and the tower tips (2.3 s), hang the next
> the other way (3.9 s), a miss puts a lamp out (5.2 s). Everything below is the record for `skylineRev` 15.

## 1. How to play

**Goal:** Stack 40 floors in 60 seconds.

**Intro line:** Tap to drop the floor.

**Controls**
- Tap anywhere to drop the sliding floor on the tower.

**Score well**
- A narrow floor has folded orange steel on one side. Drop it at the opposite edge of the roof.
- The steel opens over the bare roof, so the wide floor after it can keep its full width.
- What hangs over breaks off. Line a floor up on both sides to win some width back.
- Three misses end the run. Each one puts out a red lamp on the crane.

**Scoring:** Floors 200, 5 for each floor that lands, whole or cut. All of it at 40 floors.

**Levels**
- Easy: a wide, slow start, few narrow floors, no wind.
- Normal: a narrower tower, narrow floors more often, wind from floor 12.
- Hard: narrower again, pairs closer together, wind from floor 8.
- Expert: the thinnest tower, the fastest floors, strong gusts from floor 2.

**On a computer:** Space, Down or S to drop, or click.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: NEXT: the word is gone, and two small floors hang from the crane where there were three.
   - Old: "NEXT shows the three floors to come: narrow ones with the side their steel is on, and wide ones."
   - New: "Next floors: the two to come hang small under the left end of the crane. A narrow one shows which side its steel is on."
2. Out of date: Wind: the words are gone, the windsock on the crane gives the warning. Floor 12 is only true on Normal.
   - Old: "Wind from floor 12: WIND SOON names the side a second before each gust. While it blows, it pushes the sliding floor that way."
   - New: "Wind: the windsock on the crane fills and points the way a second before each gust. While it blows, it pushes the sliding floor that way."
3. Out of date: Pairs of floors: the dashed line on the roof is no longer drawn.
   - Old: "Pairs of floors: a narrow floor carries folded steel supports on one side, and a wide floor always follows it. The dashed line on the roof shows how far the steel can reach. The sides take turns."
   - New: "Pairs of floors: a narrow floor carries folded orange steel on one side, and a wide floor always follows it. The sides take turns."
4. Lives: say where they are shown.
   - Old: "Lives: you have 3 at every level. A floor that misses falls away and costs a life; the tower and its steel stay, and the same floor comes again. Losing the last life ends the run. A tap just after a lost life is ignored, so a double tap can’t cost two."
   - New: "Lives: you have 3 at every level, shown as the red lamps on the crane. A floor that misses falls away and costs a life; the tower and its steel stay, and the same floor comes again. Losing the last life ends the run. A tap just after a lost life is ignored, so a double tap can’t cost two."
5. Keys: missing today.
   - Old: none
   - New: "On a computer: Space, Down or S drops the floor."

**Checked against:** `src/lib/arcade/skyline.ts` (floors, steel, lives, wind, levels), `src/puzzles/skyline.tsx` (tap and keys); the look branch's `skyline15Look.renderer.ts` (crane lamps, windsock, two next floors).

## 2. Intro demo

Normal deal, about 18 s, then loops. The play screen has no words on it, so show a thumb mark on every tap.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Drop | A floor slides over the tower, a thumb taps, it lands with a little hanging over and the overhang breaks off | Tap to drop the floor | 4 |
| 2. Narrow floor | A narrow floor with steel on its left slides in. The tap lands it flush with the right edge of the roof | Land away from the steel | 5 |
| 3. Steel | The steel opens to the left over the bare roof, the wide floor lands on it and keeps its full width | Steel holds the next floor | 4 |
| 4. Miss | A tap comes too soon, the floor falls past the tower, one red lamp goes out and the same floor comes again | Miss and a lamp goes out | 5 |

Hard and Expert add: pairs come closer together and gusts start sooner. The windsock fills first.

**Needs:** one new recording on `skylineRev` 15 with a steel-on-the-left pair, in one take or two clips. The demo draws the thumb mark; play does not.

## 3. Rules page lines (`docs/gameplay/games/skyline.md`)

1. Controls: say how lives, the next floors and wind are shown, and name every key.
   - Old: "**Agreed** · Tap or click once to drop, or press Space. Start with three lives. Floors slide faster as the tower grows. Preview upcoming floors and forecast wind. Trim unsupported overhangs. Pull the camera back for the final tower reveal."
   - New: "**Agreed** · Tap or click once to drop, or press Space, Down or S. Start with three lives, shown as the crane’s three red lamps. Floors slide faster as the tower grows. The next two floors hang small under the crane, and its windsock fills a second before each gust. Trim unsupported overhangs. Pull the camera back for the final tower reveal."

## For Joe

Nothing.
