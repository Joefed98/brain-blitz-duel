# Roofbound and High Rise: clips and playable prototypes, 31 December 2026

## Play them

Two rough prototypes to judge with your thumbs, from "After the clips" in `docs/build-dec-2026/races-final-dec31.md`. Both are private pages. They are not the game: no app code uses them, and nothing has been tested on a phone.

- [Roofbound prototype](https://claude.ai/artifact/UQ5jNhTRYkPKofsivHMpnc) (source: `roofbound/playable/`)
- [High Rise prototype](https://claude.ai/artifact/9gVUMe7feg2WNkFDyGGuTq) (source: `high-rise/playable/`; `look.js` is made by `bun bundle.ts` from `look.ts` and the app's own painters, which it only reads)

`node tune.mjs` in either folder replays the made-up players. The numbers below are theirs, so they are a guide only.

### Roofbound, 20 caves of 2,300 metres, 90 seconds allowed

| Player | Gets home | Middle time | Stumbles |
| --- | --- | --- | --- |
| Master | 20 of 20 | 71.8 s | 0.1 |
| Good | 19 of 20 | 81.7 s | 1.6 |
| Beginner | 2 of 20, usually 90% of the way | | 0.9 |

What each skill is worth to the master: the late leap about 6.5 s, breaking walls with the charge about 8.5 s, the slide about 6 s.

Still to settle: about half of all full charges are spent on an ordinary leap, because the next leap is always the dash. If that annoys, keep the charge until he leaps at a wall.

### High Rise, 60 towers, 60 seconds

| Player | Lowest | Middle | Highest | Roof at the end |
| --- | --- | --- | --- | --- |
| Master | 22 | 34 | 42 | 5.8 windows |
| Good | 17 | 22 | 27 | 5.2 windows |
| Beginner | 10 | 11 | 12 | 7.8 windows |

The master takes 0.9 s a floor for the first ten and 2.6 s above thirty.

- **Sway matters.** A master who ignores it misses 1.7 floors a round instead of 0.2, and in 14 rounds of 60 the third miss stops the crane.
- **The wind matters less.** Ignoring it moves the middle score by only a floor, though misses go from 0.2 to 0.7.
- **Leaning on purpose is worth about one floor.** A master who never leans builds 33. The clips' notes said 42 against 28, which was too generous to leaning: that made-up player also waited far too long for a perfect throw. With that put right the old rules give about 43 against 38.

## The clips

Drawings and clips only, made outside the app at 390 x 844 from the direction in `docs/build-dec-2026/races-final-dec31.md`. No game code and no check was changed.

The runs are played by made-up players on a rough copy of the rules, so the numbers are a guide, not a promise. The short High Rise clips are set-up moments under the same rules. The white dots show taps and would not be in the game. Nothing here has been tested on a phone.

One drawing fault left in: as a flood drains away in Roofbound, the lava's back edge looks ragged for a moment.

## Roofbound clips

A sprint through a lava cave. Six surfaces, you tap one and he leaps to it. Blue crystal is fast, grey rubble is slow, plain rock is safe, bright orange hurts.

### A master beside a beginner

- [master-beside-beginner.mp4](roofbound/master-beside-beginner.mp4) ([still](roofbound/master-beside-beginner.jpg)): 25 seconds of the same cave from the start. The lines under the phones are speed. The master never gets hit and is pulling clear by 10 seconds. The beginner hits spikes at 11 seconds and boulders at 20 and 23, and has to build up again from a jog each time.
- [run-master.mp4](roofbound/run-master.mp4) ([still](roofbound/run-master.jpg)): The master alone, full size.
- [run-beginner.mp4](roofbound/run-beginner.mp4) ([still](roofbound/run-beginner.jpg)): The beginner alone, full size.

### Two ways to draw the tunnel

- [two-ways.mp4](roofbound/two-ways.mp4) ([still](roofbound/two-ways.jpg)): The same run drawn both ways, with dashed lines round what you tap. **I would choose three a side.** Each thumb has its own floor, wall and roof, no lane sits in the middle, and the roof is an easier reach. The flat floor looks more like a corridor, but its roof is one small panel at the very top. On a rough estimate of thumb accuracy, the hardest surface is missed a little over half as often with three a side.

### The leap

- [leap-next-door.mp4](roofbound/leap-next-door.mp4) ([still](roofbound/leap-next-door.jpg)): To the next surface: about a quarter of a second in the air. At speed first, then slowed down.
- [leap-right-across.mp4](roofbound/leap-right-across.mp4) ([still](roofbound/leap-right-across.jpg)): Right across: nearly half a second. He swings round below the middle, so he never covers what is coming.

### A hit

- [hit-and-stumble.mp4](roofbound/hit-and-stumble.mp4) ([still](roofbound/hit-and-stumble.jpg)): He tumbles for half a second and comes up at a jog. Each stumble in a run lasts a little longer. For the next second nothing else can hit him.

### The five stretches

- [stretch-open.mp4](roofbound/stretch-open.mp4) ([still](roofbound/stretch-open.jpg)): Open running. Few dangers, so it is about finding the crystal.
- [stretch-spikes.mp4](roofbound/stretch-spikes.mp4) ([still](roofbound/stretch-spikes.jpg)): Spikes. Rows across several surfaces, close together.
- [stretch-flood.mp4](roofbound/stretch-flood.mp4) ([still](roofbound/stretch-flood.jpg)): Rising lava. The two floors go under, then waves climb the walls. Two floods, the second one faster.
- [stretch-rockfall.mp4](roofbound/stretch-rockfall.mp4) ([still](roofbound/stretch-rockfall.jpg)): Rockfall. Boulders drop late, so this one is reactions, not planning.
- [stretch-narrow.mp4](roofbound/stretch-narrow.mp4) ([still](roofbound/stretch-narrow.jpg)): Narrow. One surface open at a time, stepping round the tunnel.

### Sheets

- [The controls](roofbound/sheet-controls.jpg)

### What works

- The straight view with a glowing far end. Spikes show as black teeth against the light, so you can read three or four rows ahead.
- Crystal burns brighter the longer you stay on it, so the last stride before the spikes is the most valuable one. That gives a master a reason to be brave.
- No speed is built in the air, so the fewest, shortest leaps win.
- Speed itself makes it harder. Nothing has to be turned up for good players.

### What does not, and what I drew instead

- **A leap straight through the middle** hides what is coming. I drew him swinging round it.
- **Warnings that shorten with speed.** Going faster already shortens them. Shortening them again punishes speed twice, so the glow starts at a fixed distance.
- **Lava rising past half way** puts you under it and you see nothing. It stops below the middle, then comes as waves up the walls.
- **Planning is worth less than I wanted.** In the simulated runs, clean hands and leaving late are worth far more than choosing the crystal, which saves only about 3 seconds in 75. If you like the game, crystal should be made to matter more.
- **It is hard as drawn.** Over 12 caves the master got home every time, in about 75 of the 90 seconds. The good player got home 5 times and the beginner never did. The cave or the hits need easing.
- **The roof is still the hardest tap** for a small hand. That is the first thing to try on a real phone.

Is it fun to read at speed? From the clips, yes up to about 35 metres a second. Above 40, with four or five surfaces shut, it gets busy. I would build one playable stretch next and judge it with your thumbs, before anything else.

## High Rise clips

The floor keeps the crane's swing when you let go. It flies, lands, slides and stops. It has the signed look, drawn with the game's own pictures.

### A master beside a good player

- [master-beside-good.mp4](high-rise/master-beside-good.mp4) ([still](high-rise/master-beside-good.jpg)): 25 seconds of the same dealt floors. The lines are floors built, the big numbers are how many windows wide the roof is. The master throws on the first swing and leans on purpose to widen the roof. The good player waits more and narrows.
- [run-master.mp4](high-rise/run-master.mp4) ([still](high-rise/run-master.jpg)): The master alone, full size.
- [run-good.mp4](high-rise/run-good.mp4) ([still](high-rise/run-good.jpg)): The good player alone, full size.

### A throw beside a safe one

- [throw-beside-safe.mp4](high-rise/throw-beside-safe.mp4) ([still](high-rise/throw-beside-safe.jpg)): Left lets go far out at full swing, right waits for the slower swing back. In seven seconds one builds nine floors and the other two, with a third on its way.

### The slide

- [slide-flush-and-over.mp4](high-rise/slide-flush-and-over.mp4) ([still](high-rise/slide-flush-and-over.jpg)): The same floor, let go a tenth of a second apart. One stops level with the edge, the other slides over it. Then slowed down.

### Overhangs

- [balanced-pair.mp4](high-rise/balanced-pair.mp4) ([still](high-rise/balanced-pair.jpg)): One hangs over the right, so the tower tips. The next hangs over the left, the pair settles level and the roof is wider than it was.
- [overhang-snaps.mp4](high-rise/overhang-snaps.mp4) ([still](high-rise/overhang-snaps.jpg)): Nobody balances it. The join cracks and sparks, then it breaks off and takes the same width out of the roof.

### Weight

- [weights.mp4](high-rise/weights.mp4) ([still](high-rise/weights.jpg)): A light floor and a heavy one thrown at the same speed. Glass slides on, stone stops short.

### High up

- [setback-and-wind.mp4](high-rise/setback-and-wind.mp4) ([still](high-rise/setback-and-wind.jpg)): The building steps in and to one side, with a planted terrace. Then the wind gets up: the sock shows it before you let go.

### Sheets

- [The controls](high-rise/sheet-controls.jpg)
- [How weight and the next floors are shown](high-rise/sheet-weights.jpg)

### What works

- **Leaning on purpose pays.** In 60 simulated runs each, a master who leans built 42 floors in the minute. The same master never leaning built 28.
- **The early throw pays.** The same master always waiting for the second swing built 24. A good player built 22, a beginner 10.
- A floor wider than the roof can hang over both sides at once and settle by itself, so a bad patch can be won back.
- Weight reads without numbers: glass or stone, thin or thick cables, and the crane dips under a heavy one.

### What does not, and what I drew instead

- **The wind hardly matters as drawn.** A master who ignores it loses one floor in 42. It needs to be stronger, or it is only decoration.
- **The three lamps hardly matter either.** A bad throw nearly always costs roof, not a lamp.
- **The crane has to follow the tower.** With a fixed crane, after a setback one side could not be reached with an early throw, and the game stalled.
- **Floors must keep their own widths.** If they grow with the roof, a wider roof is no easier to hit and leaning is pointless.
- **A wide tower turned all orange** with steel. Two floors down, the steel is now walled in with lit rooms, which keeps the signed look.
- **At the end of a swing part of the floor is off the screen.** You can still read its middle, but the crane may need to swing a little less far.

This one is ready to be tried as a game. The lean gives it the choice the old version never had.

## How they were made

Each game folder has a `prototype/` folder with the source: the rules and the made-up players (`sim.js`, `tune.mjs` prints the tables behind the numbers above), and the drawing. They are not part of the app: nothing imports them. Roofbound is flat drawing (one shader for the six surfaces, painted pieces over it, and the Captain from pictures of the app's own model). High Rise calls the app's own painters in `src/lib/arcade/skyline15Look.renderer.ts` without changing them.

`prototype/shoot.mjs` draws the clips from a job list (`jobs-*.json`). The TypeScript pages were bundled with Bun, with `@/` pointing at `src/`.
