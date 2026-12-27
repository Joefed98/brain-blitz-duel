# Roofbound (`flip`)

Action · 60 s clock · Easy, Normal, Hard, Expert · written for `flipRev` 17 and the signed December look

## 1. How to play

**Goal:** Get through the cave’s 40 gates without a crash.

**Intro line:** Tap to flip across. Swipe to either side.

**Controls**
- Tap to cross to the opposite wall: floor to roof, or side to side.
- Swipe left or right to cross to the wall on that side.

**Score well**
- In the air you pass over everything. Only what you land on or run into can hurt.
- Land on the short gold stretch in a gate for extra points, then leave before it ends. It turns the next gate: harder, with a second gold landing at its end.
- Blue crystal makes your next crossing quick. Grey rough rock makes it long and slow.
- Cracked tan rock breaks soon after you land. Move again at once.

**Scoring:** Clean gates 120, 3 for each gate without a crash. Gold landings 80, 4 more in a clean gate, the first 20 count.

**Levels**
- Easy: two walls are clear at every gate, and the gold is long.
- Normal: all four kinds of rock, often one clear wall, two-row gates.
- Hard: one clear wall, up to three rows in a gate, shorter gold.
- Expert: three-row gates close together and the shortest gold.

**On a computer:** Space, Up or W to flip, the left and right arrows for the side walls.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: Rough rock: it is grey in the new look, and the tan rock is the crumbling one.
   - Old: "Rough rock (brown) keeps you in the air twice as long, enough to pass over a bed of spikes on every wall."
   - New: "Rough rock (grey) keeps you in the air twice as long, enough to pass over a bed of spikes on every wall."
2. Crumbling rock: name its colour, so it is not taken for rough rock.
   - Old: "Crumbling rock (cracked) breaks under you after three quarters of a second."
   - New: "Crumbling rock (tan, with cracks) breaks under you after three quarters of a second."
3. Goal: too long for one line.
   - Old: "Get through the 40 gates of the cave without touching spikes or lava."
   - New: "Get through the cave’s 40 gates without a crash."
4. Intro goal: use the same goal line in both places.
   - Old: "Get through the cave’s 40 gates."
   - New: "Get through the cave’s 40 gates without a crash."
5. Levels: Easy leaves two walls clear at every gate, and Easy has no rough or crumbling rock.
   - Old: "Levels: Easy often leaves two walls clear. Higher levels leave one, change it more often inside a gate and make the gold shorter."
   - New: "Levels: Easy leaves two walls clear at every gate, with no rough or crumbling rock. Higher levels leave one, change it more often inside a gate and make the gold shorter."
6. Keys: missing today.
   - Old: none
   - New: "On a computer: Space, Up or W flips, and the left and right arrows cross to that wall."

**Checked against:** `src/lib/arcade/flipCave.ts` (crossings, rock, gates, gold, levels, points), `src/puzzles/flip.tsx` (tap, swipe, keys); the look branch's `flipCave.renderer.ts` (rock colours).

## 2. Intro demo

Normal deal, about 15 s, then loops. This demo is the only place the controls are taught: the play screen shows no buttons and no words. Show a thumb mark on each tap and a trail for each swipe.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Flip | He runs at spikes on the floor, a thumb taps, he crosses to the roof and runs through the gate | Tap to cross over | 4 |
| 2. Side wall | Roof and floor are blocked ahead, a thumb swipes left and he lands on the clear left wall | Swipe to a side wall | 4 |
| 3. Gold | A gate has gold on one wall between two rows of spikes. He lands on it and taps off before it ends | Land on gold for extra points | 4 |
| 4. The turned gate | That gold turned the gate behind it: he crosses twice more and lands on gold at its end | It turns the next gate: gold again | 2 |
| 5. Rock | From grey rough rock a tap sends him on a long slow crossing over spikes on every wall | Grey rock: a long crossing | 4 |
| 6. Crash | A late tap: he hits spikes, the gate is lost, and he is carried to a clear wall and runs on | A crash costs that gate only | 3 |

Hard and Expert add: gates of up to three rows, so the next flip follows at once.

**Needs:** one recording on `flipRev` 17, played in clips. The demo draws the thumb mark and swipe trail; play does not.

## 3. Rules page lines (`docs/gameplay/games/flip.md`)

1. Controls: name every key and say who teaches the controls.
   - Old: "**Agreed** · Tap to flip to the opposite face. Swipe left or right to move to the adjacent face in that direction. On desktop use Space to flip and the left and right arrows for adjacent faces."
   - New: "**Agreed** · Tap to flip to the opposite face. Swipe left or right to move to the adjacent face in that direction. No buttons or instructions are drawn; the intro demo teaches the controls. On desktop use Space, Up or W to flip and the left and right arrows for adjacent faces."

## For Joe

Nothing.
