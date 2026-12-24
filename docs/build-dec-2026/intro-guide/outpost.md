# Outpost (`outpost`)

Strategy · 120 s clock · Easy, Normal, Hard, Expert · written for `outpostRev` 2 and the signed December look

## 1. How to play

**Goal:** Hold the outpost through every wave.

**Intro line:** Tap a socket, then pick a tower.

**Controls**
- Tap a socket with a hammer, then a tower at the bottom. Towers shoot by themselves.
- Tap a glowing tower to fire its special.
- From wave 2, hold a tower to pick one of two upgrades. The choice is for good.

**Score well**
- Bolt is quick and reaches far, Frost slows, Mortar blasts groups but cannot hit flyers.
- Build where the two roads meet, so one tower covers both.
- The top left shows what is coming. Pick towers and upgrades for it.
- Tap Send early while a good part of the last wave is still on the road, then beat the new wave.

**Scoring:** Enemies up to 120 for every one destroyed, more for the tougher kinds. Hearts 40, 10 for each one you keep. Early waves 40, 10 each for up to four waves sent early and beaten.

**Levels**
- Easy: 6 waves, one road at a time.
- Normal: 8 waves on both roads, some in armour.
- Hard: 10 waves, with flyers that cut across.
- Expert: 12 waves, with shields and a road that misses the junction.

**On a computer:** click a socket and press 1 to 3 for a tower. Hold a tower with the mouse, then 1 or 2 for an upgrade. Space or Enter sends early, Escape cancels.

**Lines that change in the app** (`src/lib/duel/instructions.ts`, `src/lib/levels/levelNotes.ts`)

1. Out of date: the Send early button no longer says what it gives.
   - Old: "Send early calls the next wave now for 20 coins. It scores only if a good part of the last wave is still on the road (the button says so) and you then destroy every enemy in the wave you called. Four such waves score; you don’t have to call them all."
   - New: "Send early calls the next wave now and gives you 20 coins. It scores only if at least 35 % of the last wave is still on the road and you then destroy every enemy in the wave you called. Four such waves score, one gem each at the top right; you don’t have to call them all."
2. Out of date: the coming waves are small panels at the top left.
   - Old: "The wave strip shows the next three waves, so you can choose towers and paths for what’s coming."
   - New: "The top left shows the next three waves, so you can choose towers and upgrades for what’s coming."
3. Upgrades: the bubble shows no price, so the text gives it.
   - Old: "Hold a tower from wave 2 to pick one of its two upgrade paths; it’s for good."
   - New: "Hold a tower from wave 2 to pick one of its two upgrades, for good. Bolt’s cost 80 coins, Frost’s 90, Mortar’s 100."
4. Out of date: Expert's level note calls the enemies orbs. They are raiders now.
   - Old: "Expert: twelve faster waves, shielded orbs, and a branch that misses the junction."
   - New: "Expert: twelve faster waves, shielded raiders, and a branch that misses the junction."

**Checked against:** `src/lib/arcade/outpost.ts`, `src/lib/arcade/outpostCrossing.ts`, `src/puzzles/outpost.tsx`; the look branch's `outpostTray.tsx` and `outpostValley.renderer.ts`. The game deals the rules page's Stage 1 today: The Crossing only, with all six upgrades.

## 2. Intro demo

Normal deal, about 20 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Build | A socket by the junction is tapped, then Bolt. The tower goes up and shoots the first raiders | Tap a socket, then a tower | 5 |
| 2. Special | The tower's ring is full and it glows. It is tapped, and Chain jumps through a group | Tap a glowing tower | 4 |
| 3. Upgrade | A thumb holds the tower. Two upgrades show above it, Arc and Lance. Arc is tapped | Hold a tower to upgrade it | 5 |
| 4. Send early | Raiders are still on the road. Send early is tapped, the next wave comes and falls, and a gem at the top right lights | Send early and beat it to score | 6 |

Hard and Expert add: flyers, which a Mortar cannot hit until it has Skyburst, and shields. They need no stage of their own.

**Needs:** a new recording on `outpostRev` 2, in clips from waves 1, 2 and 3 or later, because a special takes 18 s or more to fill. Show a thumb mark that stays down for the hold.

## 3. Rules page lines (`docs/gameplay/games/outpost.md`)

None.

## For Joe

Nothing.
