# Mahjong Solitaire (`mahjong`)

Cards & Board · 120 s clock (110 s on Expert) · Easy, Normal, Hard, Expert · written for `mahjongRev` 6 and the signed December look

> **Since 26 Dec 2026 rooms deal `mahjongRev` 7** (two bridges, 48 tiles, 75 s) and the demo was recorded again on it: match,
> tap under a bridge, lift the one whose tiles match, hold to look, undo. What follows is mahjongRev 6's plan.

## 1. How to play

**Goal:** Release the bridges and clear every matching pair.

**Intro line:** Tap two matching tiles to take them away.

**Controls**
- Tap two tiles with the same face to take them away.
- A tile is free if nothing is on top and its left or right side is open. Tap a stuck one to see why.
- Hold the second tile of a pair to see what it would free. Undo and Reset cost no points.

**Score well**
- Find the two gold-capped tiles first. Taking them lifts the gold bridge off the tiles under it.
- Four of the same face? Take the two that free the most tiles.
- If no pair is free, undo a few moves and try another way.

**Scoring:** Pairs 160, all worth the same. Speed up to 40 for a cleared board, all of it within 65 s on Normal. Not finished: points for the pairs you took.

**Levels**
- Easy: 56 tiles and one short bridge, its gold-capped tiles free from the start. Hints are free.
- Normal: 72 tiles and one bridge.
- Hard: 80 tiles and three bridges. The last one's gold-capped tiles are under the other two.
- Expert: 88 tiles, 110 s and four bridges, each hiding a gold-capped tile of the next.

**On a computer:** Z undoes. R asks to reset: Enter for yes, Escape for no. H is the hint on Easy.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: how line 4. The letters are gone: keystones have a gold cap and a small mark.
   - Old: "A bridge holds down the tiles under it. Take the two keystones with its letter to lift it; each pair lifts one bridge."
   - New: "A gold bridge holds down the tiles under it. Take the two gold-capped tiles with its mark to lift it; each pair lifts one bridge."
2. Out of date: help line "Keystones", for the same reason. A buried one shows no cap.
   - Old: "Keystones carry the letters of the bridges they lift, and match only each other. Once a bridge is up, the tiles under it are ordinary tiles."
   - New: "Gold-capped tiles carry the mark of the bridge they lift, and match only each other. The cap shows once nothing is on top of the tile. Once a bridge is up, the tiles under it are ordinary tiles."
3. Out of date: help line "Undo a keystone pair", to use the same name.
   - Old: "Undo a keystone pair and its bridges come back down."
   - New: "Undo a gold-capped pair and its bridge comes back down."
4. Out of date: help line "Free pairs". The new screen shows no count.
   - Old: "Free pairs at the top counts the matching pairs you can take right now; at 0, undo and try another way."
   - New: "No free pair left? Undo and try another way."
5. Out of date: help line "Levels", to use the same name.
   - Old: "Easy has 56 tiles, one short bridge with its keystones open from the start, and free hints. Normal has 72 tiles and one bridge. Hard has 80 tiles and three bridges, the last one’s keystones under the other two. Expert has 88 tiles in 110 seconds and four bridges, each hiding a keystone of the next."
   - New: "Easy has 56 tiles, one short bridge with its gold-capped tiles free from the start, and free hints. Normal has 72 tiles and one bridge. Hard has 80 tiles and three bridges, the last one’s gold-capped tiles under the other two. Expert has 88 tiles in 110 seconds and four bridges, each hiding a gold-capped tile of the next."

The levels' own lines in `src/lib/levels/cardLevelText.data.ts` (written by `scripts/cards-level-text.ts`) say "keystones" too: change them to "gold-capped tiles" with the lines above.

**Checked against:** `src/lib/arcade/mahjong.ts` (the `mahjongRev` 6 part: bridges, keystones, levels, score); the look branch's `src/puzzles/mahjong.tsx`, `mahjongSignedInput.ts` and `mahjongSigned.renderer.ts` (caps, marks, buttons, no counts).

## 2. Intro demo

Normal deal, about 19 s, then loops. It uses the saved demo's own stack (seed 20250), where the fifth pair taken is the gold-capped one.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Match | A thumb taps a free tile, then its twin. They fly off together, and it does one more pair | Tap two matching free tiles | 4 |
| 2. Stuck tile | It taps a tile with others on both sides. The tile shakes and the ones in its way flash | One side must be open | 3 |
| 3. Bridge | Cut to just before the fifth pair. It taps the two gold-capped tiles. The gold bridge rises away and the tiles under it brighten | Gold caps lift the bridge | 5 |
| 4. Look first | It picks a tile and holds its twin: the tiles that pair would free light up. It slides off, and nothing is taken | Hold to see what comes free | 4 |
| 5. Go back | It taps Undo. The gold-capped pair and its bridge drop back into place | Undo is free | 3 |

**Needs:** one new recording on `mahjongRev` 6, played in clips (a cut before stage 3). The saved demo (`scripts/fixtures/cards-demos.json`) is on `mahjongRev` 6 but only takes pairs: it has no stuck tile, hold or undo. Hard and Expert add: more bridges, told apart by the mark on the caps and clasps. Give them one stage showing two marks.

## 3. Rules page lines (`docs/gameplay/games/mahjong.md`)

None.

## For Joe

Nothing.
