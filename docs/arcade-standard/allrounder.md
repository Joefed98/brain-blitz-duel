# All-Rounder (`allrounder`, `rounderRev` 1), Sports

Born on the standard, 2 Jan 2027. An athletics meeting of five events in one round. Joe's picks from the December drawings (draft PR 988):
the meeting as the setting, and the hammer. **Practice only for now** (`docs/roster-moves-dec26.md`). Hundred Metres (`sprint`) is unchanged.
Sim `src/lib/arcade/allrounder.ts`, levels `allrounderLevels.ts`, art `allrounder.renderer.ts` and `src/lib/three/`, stage `src/puzzles/allrounder.tsx`.

## The run

- **About 75 seconds**, and never cut off: played as slowly as it can be, a meeting ends inside the 90 s of the run.
- **Five events**, 40 points each, your best try in each. The **pole vault is always last**; the other four come in the order dealt.
- **One thumb, one verb an event**, each unlike the other four:

| Event | The thumb | What takes skill | Tries |
|---|---|---|---|
| Sprint | **Tap** as each boot lands on its light; tap once more on the line to lean | the beat opens up, settles, then kicks somewhere down the track; two taps to a stride trip him, so tapping fast is the slowest way to run | 1 |
| Long jump | **Hold** while he runs on gold, let go off it, then one last hold that ends on the red line | the length of that hold is how high he goes, the wind says how high is best, and past the line is a foul | 2 |
| High jump | **Slide** with the light: round the bend, up at the plant, over the bar | the bar goes 6 cm under where he got to, so each jump has to match the one before | 3 |
| Hammer | **Circle** ahead of the ball, let go as it crosses the gold | each turn is faster and its gold shorter; hold on past 6.3 s and he is dizzy | 2 |
| Pole vault | **Pull**: slide up to raise the bar, pull down to plant at the box, let go as the pole springs straight | how high he dares, then two moments close together | 3 |

- Every moment is judged two ticks late (`AR_LAG`), the time a picture takes to reach the eye and a touch to come back.
- The sprint falls into the player's own beat: a runner who always taps a little early or late is allowed for it, up to three ticks.

## The controls

`src/lib/arcade/allrounderThumb.ts` turns touches into the sim's inputs. The thumb works anywhere on the screen. Presses and lifts go in order, one a
tick; a slide sends only where the thumb is now. In the sprint a second finger takes over from the first, for two thumbs in turn. The mouse does the
same. Keys: Space taps and holds (sprint, long jump) and lets the hammer go; the arrows drive a thumb of their own, no quicker than a real one.

## The picture

`src/lib/arcade/allrounder.picture.ts` is the one reading of the sim, in metres: where he stands, how he is posed, the lights, the gold, the bars, the
ball, the pole and the camera. The 3D view (`src/lib/three/games/allrounder3d.ts`, with `allrounderStadium.ts` and `allrounderKit.ts`) and the flat
one (`allrounder.renderer.ts`: reduced motion, Battery saver, a slow phone, no WebGL) both draw from it, and the words and controls over either are
`allrounder.hud.ts`. Every camera is fitted from the foot of the screen up, so a taller phone shows more sky and nothing the thumb aims at moves.
The ground is drawn on into the strip under the play canvas (`ActionEdge`, `rounderStrip`), so no black band shows at the screen's end.
The stadium is built in code; the only picture file is the scoreboard's steel (`public/sports/allrounder/board.webp`). He is the gold Captain for
everyone for now.

## Score

| Part | Max | How |
|---|---|---|
| Sprint (core) | 40 | 100 m: full at 10.00 s, a point for each tenth, nothing from 14.00 s |
| Long jump | 40 | the best of two: full at 8.40 m, a point for each 10 cm past 4.40 m |
| High jump | 40 | the best bar of three jumps: full at 2.40 m, a point for each 2 cm past 1.60 m |
| Hammer | 40 | the best of two: full at 84 m, a point for each metre past 44 m |
| Pole vault | 40 | the best bar of three vaults: full at 6.00 m, a point for each 5 cm past 4.00 m |

A meeting of 120 or more is a win (`ROUNDER_WIN`, an average of 24 an event). Any touch is worth at least 1; none is 0.

## Levels: the same five controls, asked for more exactly

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Sprint: ticks a stride, and off them in the kick | 21, 2 | 20, 3 | 19, 3 | 18, 4 |
| Long jump: most wind, stretches of gold | 0.8 m/s, 3 | 1.8 m/s, 3 | 2.6 m/s, 4 | 3.4 m/s, 4 |
| High jump: px from the light that cost nothing | 14 | 9 | 7 | 6 |
| Hammer: the gold's width | 120 % | 100 % | 88 % | 82 % |
| Pole vault: what a tick off costs | 75 % | 110 % | 125 % | 135 % |

## The deal and the proof

Each seed deals the order of the first four events; the gun's wait and the sprint's beats (where it settles, kicks and takes a breath); the
wind, both run-ups' gold and so the best angle; the side, the bend and the first bar of the high jump; the way round, the gold and the heavy side
of the hammer; the three run-ups, the pole's spring, the first bar and the step of the vault. Nothing in a round can be learned by heart.

120 seeds a level (`allrounderDeal.server.ts`, built by `bun scripts/allrounder-deal.ts`), every one taken to exactly 200 through the phone's
encode and the server replay by a hand with no error, none dropped. The winning logs are in `scripts/fixtures/allrounder-deal-witness.json.gz`,
and allrounder-check replays all 480. A proved run takes 74 to 78 s; the slowest meeting of 3,000 a level takes 89.7 s.

**Computer players** (`scripts/allrounder-players.ts`; medians of 720 rounds a level, six hands on each dealt seed; not people). They read the
picture as an eye does, and their thumbs are out by a seeded amount: on average about 75 ms for the beginner, 33 ms for the good hand, 11 ms
for the master.

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Never touching | 0 | 0 | 0 | 0 |
| Tapping as fast as a thumb can, or never letting go | 3 at most | 3 at most | 3 at most | 3 at most |
| Beginner | 96 | 70 | 61 | 59 |
| Good | 177 | 163 | 157 | 153 |
| Master | 198 | 198 | 198 | 198 |
| No error | 200 | 200 | 200 | 200 |

Normal by event (sprint, long jump, high jump, hammer, vault): beginner 15, 23, 9, 10, 15; good 33, 36, 32, 31, 34; master 39, 39, 40, 40, 40.
The master loses only a point or two at any level: the last of them are in the sprint and the long jump.

**No event is won with another's gesture** (`scripts/allrounder-gestures.ts`): each of the five gestures, done blind all the way through, has a median
of 2 points or fewer in every event but its own, and never reaches 40 there.

Checks: allrounder-check (this page), allrounder-3d-check (the picture within 2 px of the sim), arcade-standard-check, arcade-self-replay-check
(four entries at the end of its list).
