# Night Shift (`nightshift`)

Action · 105 s clock on Normal · Easy, Normal, Hard, Expert · written for `shiftRev` 2 and the signed December look

## 1. How to play

**Goal:** Take the gold from three floors and reach the van.

**Intro line:** Tap a tile to walk there; keep out of the light.

**Controls**
- Tap a tile to walk there. You go round walls and crates.
- Tap another tile to change your mind, or tap yourself to stop.
- Step on the gold to take it, then walk to the exit.

**Score well**
- Stay off the lit floor. If you are seen, you go back to the entrance without that floor’s gold.
- Hatched floor is where a light turns next. Watch a turn before you cross.
- Plan the way out first. Taking the gold moves the shutters and turns on more lights.
- Wait behind a crate: light does not pass it.

**Scoring:** Gold and escapes 90, 10 a bar and 20 a floor. Speed 60, only with all three floors done. Unseen 50, 15 a floor and 5 more for all three.

**Levels**
- Easy: 120 seconds, one guard a floor, plenty of cover.
- Normal: 105 seconds, with sliding doors, conveyors and a second way out.
- Hard: 100 seconds, up to three guards a floor, less cover.
- Expert: 90 seconds, the most guards and the longest lights.

**On a computer:** click a tile, or step with the arrows or W, A, S and D.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: Plan the way out first: shutters now show a red or blue lamp, with no dashes and no green.
   - Old: "Plan the way out first: a dashed shutter moves when the gold is taken (green opens, red closes), and a dashed outline shows where a security light will point. The lights take just under a second to come on."
   - New: "Plan the way out first: steel shutters move when the gold is taken. One with a red lamp is shut and will open; one with a blue lamp is open and will shut. Hatched floor shows where a security light will point. The lights take just under a second to come on."
2. Out of date: The view follows you: the arrows are gone. The edge glows gold for the gold and blue for the open exit. Guards out of view are not shown.
   - Old: "The view follows you; arrows at the edge point to guards, the gold and the exit out of view."
   - New: "The view follows you. A gold glow at the edge shows which way the gold is, and a blue one the open exit."
3. Out of date: Guards, cameras and lights: the next place is hatched now.
   - Old: "Guards, cameras and lights keep fixed patterns, so watch them and pick your moment. A dashed outline also shows where a turning light goes next. The entrance is always safe."
   - New: "Guards, cameras and lights keep fixed patterns, so watch them and pick your moment. Hatched floor also shows where a turning light goes next. The entrance is always safe."
4. Goal: too long for one line.
   - Old: "Steal the gold from three floors of the bank and reach the van unseen."
   - New: "Take the gold from three floors and reach the van."
5. Intro goal: use the same goal line in both places.
   - Old: "Steal the gold from three floors unseen."
   - New: "Take the gold from three floors and reach the van."
6. Keys: missing today.
   - Old: none
   - New: "On a computer: click a tile, or step with the arrow keys or W, A, S and D."

**Checked against:** `src/lib/arcade/nightshift.ts` (walking, sight, gold, doors, levels, points), `src/puzzles/nightshift.tsx` (tap, keys); the look branch's `nightshift2Look.renderer.ts` (shutters, hatching, edge glow).

## 2. Intro demo

Normal deal, about 21 s, then loops. The dotted path is on screen in play, but no words are, so show a thumb mark on each tapped tile.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Walk | A thumb taps a tile, a dotted path appears round a crate and he walks it | Tap a tile to walk there | 4 |
| 2. Wait | He stops short of lit floor, a guard’s light turns away to the hatched tiles, and he crosses | Keep out of the light | 5 |
| 3. Gold | He steps on the gold: the exit opens, a red lamp shutter rolls up and a security light comes on | Step on the gold to take it | 4 |
| 4. Escape | He waits behind a crate for the new light to pass and walks out of the exit | Then get to the exit | 4 |
| 5. Seen | On the next floor he walks into a light, the floor flashes red and he is back at the entrance | Seen? Back to the entrance | 4 |

Hard and Expert add: lights that cross each other and fewer crates to wait behind.

**Needs:** one new recording on `shiftRev` 2, played in clips. The demo draws the thumb marks; play does not.

## 3. Rules page lines (`docs/gameplay/games/nightshift.md`)

None.

## For Joe

Nothing.
