# Grappler (`swing`)

Action · 90 s clock · Easy, Normal, Hard, Expert · written for `swingRev` 21 and the signed December look

## 1. How to play

**Goal:** First through the jungle wins.

**Intro line:** Hold to grab, let go to fly.

**Controls**
- Hold to catch the brightest gold ring. Let go to fly.
- While you hold, swipe up for a shorter vine or down for a longer one.

**Score well**
- Let go early for a low, flat flight. Let go late, on the way up, for a high one.
- You keep your speed when you catch. Before a long gap, swing back and forth to build more.
- A low ring is the safe way. Wait until you are past it to fly straight to the next one.
- A fall puts you back on the last vine you held. The clock keeps running.

**Scoring:** Course 150 over the line. Speed up to 50, all of it at 50 s or quicker on Normal. Not finished: up to 149 for how far you got.

**Levels**
- Easy: a long reach, wide platforms, no rocks, trunks or pterodactyl.
- Normal: every challenge, and a pterodactyl over the last quarter.
- Hard: more moving vines, narrower platforms, a pterodactyl from the start.
- Expert: the shortest reach, the longest gaps, the fastest pterodactyl.

**On a computer:** hold Space to catch, let go to fly, Up and Down for the vine.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: The ring round a vine: the white ring is gone. The gold ring you would catch glows brighter.
   - Old: "The ring round a vine marks the one you would catch now. That is the nearest in front of you, or the nearest behind when nothing in front is in reach."
   - New: "The brightest gold ring is the one you would catch now. That is the nearest in front of you, or the nearest behind when nothing in front is in reach."
2. Out of date: The streak: it is no longer on the play screen, only in the result.
   - Old: "The streak counts new vines caught without a fall. It is only there to cheer you on."
   - New: "The streak counts new vines caught without a fall. You see your best one at the end. It scores nothing."
3. Out of date: Levels: Easy also has no rocks, trunks or moving vines.
   - Old: "Levels: Easy has a long reach, wide platforms and no pterodactyl. Normal has every challenge and a pterodactyl over the last quarter. Hard has more moving vines, narrower platforms and the pterodactyl from the start. Expert has a shorter reach, longer crossings and a faster pterodactyl."
   - New: "Levels: Easy has a long reach, wide platforms, and no rocks, trunks, moving vines or pterodactyl. Normal has every challenge and a pterodactyl over the last quarter. Hard has more moving vines, narrower platforms and the pterodactyl from the start. Expert has a shorter reach, longer crossings and a faster pterodactyl."
4. Controls line 3: say what the choice is.
   - Old: "Low vine or long flight: straight is faster."
   - New: "Low ring or long flight: the low one is safe, flying past it is faster."
5. Keys: missing today.
   - Old: none
   - New: "On a computer: hold Space to catch and let go to fly. Up and Down shorten and lengthen the vine."

**Checked against:** `src/lib/arcade/swingRace.ts` (catches, vine length, falls, pterodactyl, levels, points), `src/puzzles/swing.tsx` (hold, swipe, keys, result); the look branch's `swing21Look.renderer.ts` (gold rings).

## 2. Intro demo

Normal deal, about 21 s, then loops. This demo is the only place the controls are taught: the play screen shows no buttons and no words. Show a thumb mark while it holds, lift it when it lets go, and a trail for the swipe.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Hold and let go | A thumb presses, he catches the bright ring, swings down and up, the thumb lifts and he flies to the next | Hold to grab, let go to fly | 5 |
| 2. Low or high | He lets go early and flies flat under a trunk, then lets go late and flies high over a rock | Early flies low, late flies high | 5 |
| 3. Vine length | While he hangs, a thumb swipes up, the vine shortens and he swings quicker | Swipe up for a shorter vine | 4 |
| 4. Shortcut | A low ring waits below a long gap. He flies past it and catches the far one | Skip the low ring to save time | 4 |
| 5. Fall | He lets go too soon, drops in the river and is back on the last vine | Fall, back to your last vine | 3 |

Hard and Expert add: rings that slide along a rail and the pterodactyl behind him from the start.

**Needs:** one new recording on `swingRev` 21, played in clips. The demo draws the thumb marks; play does not.

## 3. Rules page lines (`docs/gameplay/games/swing.md`)

None.

## For Joe

Nothing.
