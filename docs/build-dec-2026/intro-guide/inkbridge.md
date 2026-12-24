# Rainbow Bridge (`inkbridge`)

Strategy · 120 s clock · Easy, Normal, Hard, Expert · written for `inkRev` 19 and the signed December look

## 1. How to play

**Goal:** Draw a bridge that rolls the coin into the pot.

**Intro line:** Draw a line, then drop the coin.

**Controls**
- Draw a line with your finger, then tap the gold button at the bottom right to drop the coin.
- A long line bends and bounces the coin. Cross an anchor to hold the line stiff there.
- The round arrows at the bottom left take back a line or clear them all.

**Score well**
- White dashes show where your line will bend. No dashes, no bounce.
- Keep the ink bar above its gold notch for all the ink points.
- A drop that misses clears your lines, but you can try again as often as you like.
- Pot moving? Watch it, then drop the coin so that they meet.

**Scoring:** Coins 120, 12 for each of the ten levels. Ink up to 50, 5 for each coin potted within its ink target. Speed up to 30, only when all ten coins are potted.

**Levels**
- Easy: a wide pot that never moves and plenty of ink.
- Normal: a smaller pot that moves on some levels. On levels 9 and 10 you draw while the coin falls.
- Hard: a narrower pot, more birds and less ink. You draw while the coin falls on levels 8 to 10.
- Expert: birds that sway and the least ink. You draw while the coin falls on levels 7 to 10.

**On a computer:** draw with the mouse. Space or Enter drops the coin, Z takes back a line, R clears them all and D drops again.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: how line 1. The button is a gold coin with an arrow, with no word on it.
   - Old: "Draw a line, then tap RELEASE to drop."
   - New: "Draw a line, then tap the gold button to drop the coin."
2. Out of date: the top of the screen shows a bar with a gold notch, and no figures.
   - Old: "Ink par: the top of the screen shows the ink this level has taken and its par (“Ink 18 · par 54”). Pot the coin using no more ink than the par for the level’s full ink points; a little over still pays some, twice the par nothing. Undo and Reset give the ink back."
   - New: "Ink target: the rainbow bar at the top is the ink you have left. Pot the coin with the bar still at or above its gold notch for the level’s full ink points; a little under still pays some. The two round arrows give the ink back."
3. Out of date: levels where you draw as the coin falls. Same button, and no word on the screen says live.
   - Old: "Live levels: draw one short line, RELEASE, then keep drawing as the coin falls. Faded ink turns solid when you lift your finger; you can’t draw near the coin."
   - New: "On the last few levels: draw one short line, drop the coin, then keep drawing as it falls. Faded ink turns solid when you lift your finger; you can’t draw near the coin."
4. Out of date: Easy's first bridge is no longer marked with a dashed line.
   - Old: "Easy has a wide 110 px pot that never moves, plenty of ink, no live levels and a first bridge marked out between two anchors"
   - New: "Easy has a wide pot that never moves, plenty of ink, no drawing as the coin falls and two anchors to bridge on the first level"
5. Out of date: the score text gives Easy and Normal's time at every level, and says par.
   - Old: "Completion speed: pot all ten with 40 s left for all of it, falling to 0 at the buzzer, up to 30."
   - New: "Completion speed: pot all ten with 40 s left for all of it (Hard 35 s, Expert 30 s), falling to 0 at the buzzer, up to 30."
   - Old: "Ink efficiency: 5 for each coin potted within its ink par, less for more ink, up to 50."
   - New: "Ink efficiency: 5 for each coin potted within its ink target, less for more ink, up to 50."

**Checked against:** `src/lib/arcade/inkFlex.ts`, `src/puzzles/inkBridge.tsx`; the look branch's `inkRainbow.renderer.ts` and round buttons. The game deals the rules page's Stage 1 today: no paddles, gates or moving platforms.

## 2. Intro demo

Normal deal, about 20 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Draw | A thumb draws a short sloping rail from under the coin towards the pot. The ink bar goes down | Draw a line to the pot | 4 |
| 2. Drop | The gold button is tapped. The coin falls, rolls down the rail and lands in the pot | Tap the gold button to drop | 5 |
| 3. Bend | A long line is drawn. White dashes show under it. The coin drops, the line bends and springs it into the pot | A long line bounces the coin | 6 |
| 4. Anchor | A line is drawn across an anchor. The anchor lights and the dashes there go. The coin rolls across | An anchor holds the line stiff | 5 |

Levels where you draw as the coin falls (7 or later) need their own stage of 4 s, shown on Hard and Expert: one short line, the drop, then a second line drawn ahead of the coin. Caption: "Keep drawing as it falls".

**Needs:** a new recording on `inkRev` 19, in clips from the intro's own courses. The demo in the app today is on `inkRev` 18: old look, old buttons, no bending ink. Show a thumb mark, because the buttons have no words.

## 3. Rules page lines (`docs/gameplay/games/inkbridge.md`)

None.

## For Joe

1. The rules page gives Hard rotating obstacles and Expert chained launches; the game has neither yet. Recommend keeping both for Stage 2 and leaving them out of the game's text until then.
2. The differences file says the Hard and Expert pots are 48 and 42 wide; the game's own figure is 58 on both. Recommend 58, as the game plays.
