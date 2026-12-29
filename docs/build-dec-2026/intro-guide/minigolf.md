# Crazy Golf (`minigolf`)

Sports · 90 s clock · Easy, Normal, Hard, Expert · written for `golfRev` 7 and the signed December look

## 1. How to play

**Goal:** Hole all five holes in as few strokes as you can.

**Intro line:** Pull back from the ball, then let go.

**Controls**
- Pull back anywhere on the course: the ball goes the other way, and a longer pull hits harder. Let go to play.
- Tap Putt to roll the ball or Chip to lift it over water, sand and low walls.
- Tap MAP to see the whole hole. Tap anywhere to close it.

**Score well**
- PAR at the top is the hole's target. Finish in that many strokes or fewer for full points.
- Follow the dots before you let go. They show where the ball will go.
- Let go just before a windmill's gap opens. A sail knocks the ball back.
- Keep out of the water: it costs a stroke and puts the ball back.

**Scoring:** Holes up to 120: 24 for each one holed. Par up to 80: 16 a hole at par or better, 4 less for each stroke over. A hole not finished: up to 20 for how close you got.

**Levels**
- Easy: 4 strokes over par allowed, slower windmills.
- Normal: 3 strokes over par allowed.
- Hard: 3 over allowed, extra obstacles, smaller landing pads, a shorter line of dots.
- Expert: 2 over allowed, faster windmills, the smallest pads and the shortest line of dots.

**On a computer:** Left and Right to aim, Up and Down for power, Space to play, C to switch Putt and Chip.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: help line "Landing pads": the signed pads have new colours.
   - Old: "Landing pads: chip onto them. A spring bounces the ball high over walls and buildings, the shortcut; a dark rubber pad stops it dead; a gold plate kicks it the way its arrow points."
   - New: "Landing pads: chip onto them. The bright green pad bounces the ball high over walls and buildings; the patch of long dark grass stops it dead; the blue pad kicks it the way its arrow points."
2. Out of date: help line "Tunnels": every way in is now ringed in red and every way out in blue.
   - Old: "Tunnels: roll over a dark hole and the ball pops out of the outlet ringed in the same colour. Some holes have two, to different places."
   - New: "Tunnels: roll into the dark hole ringed in red and the ball pops out of the one ringed in blue. Some holes have two, to different places."
3. Out of date: help line "The power meter and the dots": the power is a ring round the ball, and Hard and Expert show only part of the dots.
   - Old: "The power meter and the dots show the power and the aim: a putt's dots run to its first bounce, ringed in gold; a chip's arc to where it lands."
   - New: "The ring round the ball fills with your power, and the dots show the way: a putt's run to its first bounce, a chip's to where it lands. On Hard and Expert only the first part shows."
4. Help line "Slopes": pale arrows are now drawn on every slope, which is simpler to read than the light.
   - Old: "Slopes: the light and the mowing stripes show the ground. A lit face rises towards the top left; the stripes bend over every bump."
   - New: "Slopes: pale arrows on the grass point the way the ground pulls the ball. The stripes bend over every bump."
5. How line 3: says what par is before asking for it.
   - Old: "Par for each hole is shown at the top; hole out in par or better for the full score."
   - New: "Par is the hole's target, shown at the top. Hole out in that many strokes or fewer for the full score."

**Checked against:** `src/lib/arcade/minigolf.ts` (`MG_V6_TRIAL`, `MG_TARGET_PTS`), `golfAim.ts`, `minigolfHolesV3.ts`; the look branch's `minigolfV5.renderer.ts` (`mg5Preview`), `minigolfPier.renderer.ts` and `src/puzzles/minigolf.tsx`.

## 2. Intro demo

Normal deal, about 19 s, then loops. Players see the hole from above, because the 3D view is off. Draw a thumb mark and its pull line.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Putt | A thumb lands, pulls back, the dots and the power ring grow, it lets go. The putter strikes and the ball drops in the cup | Pull back, let go to putt | 5 |
| 2. Too soft | A short pull on another hole: the ball stops well short, and the STROKE count goes up | A short pull is a soft shot | 4 |
| 3. Chip | A thumb taps Chip, pulls back and lets go: the ball flies over the water and rolls on | Tap Chip to fly over water | 5 |
| 4. Windmill | The thumb holds the pull while a sail crosses, then lets go just before the gap: the ball rolls through | Let go just before the gap | 5 |

Hard and Expert add: only part of the dots and more obstacles. They need no stage of their own.

**Needs:** new clips on `golfRev` 7, from holes with water and with a windmill (one normal course should hold both). The opening sweep over each hole belongs to the 3D view, so leave it out while that is off. If the 3D view is turned on, all four clips must be taken again. No bundled demo exists today.

## 3. Rules page lines (`docs/gameplay/games/minigolf.md`)

1. Controls: missing, the opening sweep Joe decided. Add under the 23 December line.
   - Old: none
   - New: "**Agreed** · In the 3D view each hole opens with a sweep over it. It is view only. The first hole's plays before the clock starts; later holes' play with the clock running. Any touch ends it."
2. Controls: missing, what players see until the 3D view is on. Add after the sweep.
   - Old: none
   - New: "**Agreed** · While the 3D view is off, the hole is seen from straight above, with the map button at the top right."

## For Joe

Nothing.
