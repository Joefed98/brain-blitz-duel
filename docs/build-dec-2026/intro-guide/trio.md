# Trio (`trio`)

Pattern · 90 s clock · Easy, Normal, Hard, Expert · written for `trioRev` 2 and the signed December look

## 1. How to play

**Goal:** Find three tiles that make a trio.

**Intro line:** Each feature all the same, or all different.

**Controls**
- Each tile has a shape, a colour, a fill and one, two or three marks.
- Tap three tiles. In a trio, each of those is the same on all three or different on all three.
- Tap a tile again to put it back before you pick the third.

**Score well**
- Pick two tiles, then work out the only tile that completes them.
- Two the same and one different is never a trio.
- A wrong pick costs no points, but holds the table for a second. The top line says what was wrong.
- Keep going after the goal. Extra trios score too.

**Scoring:** Finish 150 for 10 trios on Normal. Speed up to 30, all of it when you reach the goal by 40 s on Normal. Extra trios up to 20, all of it at 6 more on Normal. Not finished: up to 130 for trios found.

**Levels**
- Easy: 6 trios. Every tile has one mark, so there are three things to check.
- Normal: 10 trios, with one, two or three marks on a tile.
- Hard: 12 trios, with more near misses.
- Expert: 10 trios from only 9 tiles, so fewer to choose from.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: Goal: the game shows tiles, not cards, and the first line of help explains the rest.
   - Old: "Find trios: three cards where each feature is all the same or all different."
   - New: "Find trios: three tiles where each feature is all the same or all different."
2. Out of date: How line 1: tiles.
   - Old: "Each card has a shape, a colour, a fill and a count (one, two or three marks; Easy always shows one)."
   - New: "Each tile has a shape, a colour, a fill and a count (one, two or three marks; Easy always shows one)."
3. Out of date: How line 2: tiles.
   - Old: "Pick three cards. For a trio, each feature must be the same on all three, or different on all three."
   - New: "Tap three tiles. For a trio, each feature must be the same on all three, or different on all three."
4. Out of date: How line 4: tiles.
   - Old: "A found trio is replaced with new cards. Keep going after the goal for extra points."
   - New: "A found trio is replaced with new tiles. Keep going after the goal for extra points."
5. Out of date: Help line "Hard": tiles.
   - Old: "Hard asks for more trios; Expert puts only nine cards on the table."
   - New: "Hard asks for more trios; Expert puts only nine tiles on the table."
6. Help line: missing, the two new corner buttons.
   - Old: none
   - New: "Undo puts back the last tile you picked. Reset puts them all back. Both are free."

**Checked against:** `src/lib/duel/trio.ts`, `standard/trioRules.ts`; the look branch's `src/puzzles/trio.tsx` and `TrioTable.tsx`. No game keys exist.

## 2. Intro demo

Normal deal, about 18 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Pick | A thumb taps three tiles: same shape, same fill, three colours, one, two and three marks. They are replaced | Tap three to make a trio | 5 |
| 2. The rule | The next trio is lifted out. Shape, colour, fill and number are named in turn: same, or all different | All the same or all different | 6 |
| 3. A miss | Two solid tiles and one striped are tapped. They go red and the top line says "Two solid, one striped" | Two and one is never a trio | 4 |
| 4. More | The count reaches 10 of 10, then an extra trio fills the first diamond | Extra trios score too | 3 |

Hard and Expert add: nothing new to learn.

**Needs:** a new recording on `trioRev` 2, played in clips (stage 4 is near the end of a round). There is no bundled demo today. The lifted tiles and the four words in stage 2 are drawn over the demo only.

## 3. Rules page lines (`docs/gameplay/games/trio.md`)

1. Controls: the signed look has tiles, and two buttons the page doesn't mention.
   - Old: "**Trial** · 90 seconds. Tap or click three cards. Deselect before the third card to revise the choice."
   - New: "**Trial** · 90 seconds. Tap or click three tiles. Deselect before the third tile to revise the choice. Undo puts back the last tile picked and Reset puts back all of them. Both are free."

## For Joe

Nothing.
