# Gemstone (`matchup`)

Strategy · 90 s clock · Easy, Normal, Hard, Expert · written for `matchupRev` 16 and the signed December look

## 1. How to play

**Goal:** Meet the colour goals and bring down the chests.

**Intro line:** Swap two gems to line up three of a colour.

**Controls**
- Drag a gem on to its neighbour, or tap one and then the other. The swap must line up three or more.
- The gems in the tray above the board fall in next, the lowest first.
- Clear the gems under a chest to bring it down to the bottom row.

**Score well**
- Go for the colours and chests first: each is worth up to 65.
- Look at the tray before you swap. A gem you could see there earns a point if it falls into a line.
- Line up 4 or 5, or make an L or a T, for a special gem that clears more.
- Play low on the board and more gems fall.

**Scoring:** Goals up to 65. Treasure up to 65 for chests at the bottom. Gems up to 40 for every gem cleared. Refills up to 30 for tray gems that fall into a line. A full 200 ends the run.

**Levels**
- Easy: 5 colours, 3 rows in the tray, a little ice, a hint after 3 s.
- Normal: 6 colours, 3 rows in the tray, more ice, a hint after 5 s.
- Hard: 7 colours, 2 rows in the tray, the most ice, stones, no hint.
- Expert: 8 colours, 2 rows in the tray, the most ice, more stones, no hint.

**On a computer:** click, or move with the arrows, pick a gem with Space or Enter and press an arrow to swap it that way. Escape lets go.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: a gem that earns a refill point lights up pale blue with a small tick, not a gold ring.
   - Old: "After each swap a gold ring shows every preview gem that earned one."
   - New: "Each preview gem that earns one lights up pale blue with a small tick."
2. Out of date: the score text gives Normal's figures at every level.
   - Old: "Gems: every gem cleared counts the same, all of it at 240 gems, up to 40."
   - New: "Gems: every gem cleared counts the same, up to 40. All of it at 260 gems on Easy, 240 Normal, 200 Hard, 180 Expert."
   - Old: "Goals: an equal share for each colour goal met, all of it at 5 goals, up to 65."
   - New: "Goals: an equal share for each colour goal met, up to 65. All of it at 5 goals, or 4 on Hard and Expert."
   - Old: "Refills: every preview gem that falls in and makes a line, all of it at 24 gems, up to 30."
   - New: "Refills: every preview gem that falls in and makes a line, up to 30. All of it at 32 gems on Easy, 24 Normal, 12 Hard, 8 Expert."
3. Goal: says what the goals are.
   - Old: "Match gems to meet each goal."
   - New: "Meet the colour goals and bring down the chests."
4. How line 3: a chest swap has to make a line too.
   - Old: "Bring chests down: clear below, or swap."
   - New: "Bring chests down: clear the gems below, or swap one aside if that makes a line."

**Checked against:** `src/lib/arcade/matchup.ts`, `src/puzzles/matchup.tsx`; the look branch's `matchupCut.renderer.ts`. The game deals the rules page's Stage 1 today: swapping two special gems together has no effect of its own yet.

## 2. Intro demo

Normal deal, about 19 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Swap | A thumb drags a gem on to its neighbour. Three line up and clear, and a colour goal under the board counts down | Line up three of a colour | 4 |
| 2. Tray | Light rests on the lowest gems in the tray. A swap clears a gap, they fall in and make a line of their own | These gems fall in next | 5 |
| 3. Special | A swap lines up four and leaves a bomb. The bomb is matched and clears the gems round it | Four in a line makes a bomb | 5 |
| 4. Chest | The gem under a chest is cleared. The chest drops to the bottom row and one of the chests by the goals lights | Clear below a chest | 5 |

Hard and Expert add: stones, broken by a line right beside them. One extra stage of 3 s at those levels. Caption: "Clear beside a stone to break it".

**Needs:** a new recording on `matchupRev` 16, in clips, because each swap must settle before the next. A thumb mark. The light on the tray in stage 2 is drawn over the demo only.

## 3. Rules page lines (`docs/gameplay/games/matchup.md`)

1. Open details: today's targets in place of the old gallery ones.
   - Old: "**Trial** · **Tuning** — The earlier gallery trial for Normal used five of six goals, two chests, 320 cleared gems and 60 refill gems. Those figures predate the restored specials and tighter refill eligibility. Recalibrate all levels. Check the impact of Jackpot + Bomb and test deliberate queue reading against rapid swaps on identical deals. Verify that every level has a human-feasible route to 200 without Overcharge and that the preview remains readable on small phones."
   - New: "**Trial** · **Tuning** — Full marks on Easy, Normal, Hard and Expert take 5, 5, 4 and 4 colour goals, two chests on every level, 260, 240, 200 and 180 cleared gems, and 32, 24, 12 and 8 refill gems. Check the impact of Jackpot + Bomb when Stage 2 is built and test deliberate queue reading against rapid swaps on identical deals. Verify that every level has a human-feasible route to 200 without Overcharge and that the preview remains readable on small phones."

## For Joe

1. The tray shows 3 rows on Easy and Normal (rules page and game), 2 in the signed picture. Recommend 3, as built.
