# Swallow the Sun as a race: the clips (31 December 2026)

**Watch them on one page:** https://claude.ai/artifact/E9zpmLSDXDdkE1gXWHjFtK (private to Joe’s account)

Prototype clips, drawn before anything is built. Nothing here is app code, no check was changed, and **nothing has been tested on a phone**. Computer players are at the controls. The direction they follow is the Swallow the Sun section of `docs/build-dec-2026/races-final-dec31.md`.

## The answer in short

- **It works as a race.** A master takes the sun in about 48 seconds, a good player in about 72, and a beginner runs out of time at 75.
- **How close you dare to fly decides nearly everything.** Close feeds you more and throws you further, so one nerve pays twice.
- **Camera A, which looks ahead, is my pick.** Camera B shows more movement but hides what is coming.
- **It cannot be memorised.** The worlds move, every race is dealt fresh, and a recorded thumb played back a tenth of a second late gets nowhere.

## The clips

390 x 844, drawn at double size, 60 frames a second, no sound.

| | |
|---|---|
| The whole system, three routes and their times | [clip](1-map.mp4), [picture](map.jpg) |
| The skim, brave | [clip](2-skim-brave.mp4) |
| The skim, timid (same world, same moment) | [clip](2-skim-timid.mp4) |
| The slingshot (the pale ring flies straight there) | [clip](3-slingshot.mp4) |
| The moon shot (slowed in the middle) | [clip](4-moon-shot.mp4) |
| Being swallowed | [clip](5-swallowed.mp4) |
| Camera A, looks ahead | [clip](6-camera-a.mp4) |
| Camera B, steps from world to world | [clip](6-camera-b.mp4) |
| The controls on a phone | [clip](7-controls.mp4), [sheet](7-controls-sheet.jpg) |
| A master beside a beginner, 25 seconds | [clip](8-master-and-beginner.mp4) |
| The finish | [clip](9-the-sun.mp4) |

The page itself is [index.html](index.html).

## The rules drawn here

- **The race.** 75 seconds. Swallowing the sun is 150, plus up to 50 for time (full marks at 45 seconds). Without the sun you score on size, below 150.
- **Wells.** Each world’s pull has an edge, shown by rings. A world with no rings is small enough to eat. Close in, the pull is about 1.45 times as strong as the thumb.
- **The skim.** It pays for how far round the rim you fly, more the closer you are. The rim has 24 parts and a used part pays under a fifth. Strip a world until it is smaller than you and it falls in.
- **The swing.** You gain speed while you are close, and the world holds you tighter the faster you go. Lean out and you keep the speed: from 270 to about 585 pixels a second in one good swing.
- **The moon shot.** Only giants have moons. Match a moon’s speed to catch it, carry up to three, tap to throw. A giant that is hit breaks into nine pieces that fall to you and feed double. Nothing breaks the sun.
- **Swallowed.** Held for 0.5 seconds the first time, up to 1.5 later. You lose a quarter of your area and your moons, and are thrown clear. The run never ends early.
- **The camera** pulls back more slowly than you grow, so your radius on screen goes from 12 pixels to 78. The old one kept you the same size in the middle, which is why it hardly seemed to move.
- **Controls.** One thumb anywhere, 36 pixels to full lean, and the stick follows the thumb. Lift to coast. Tap with any other finger to throw; one-handed, lift and tap.

## What in the brief would not work as written

1. **Real gravity gives no slingshot past a world that is hardly moving.** You lose the speed again climbing away. In the first version a slingshot made the master slower, because the speed threw them off their meal. The tighter hold fixes that.
2. **Feeding by the second rewards parking**, which is the slow grind again. It pays by how far round you fly.
3. **Every world pulling from any distance is mush.** Wells have an edge you can see.
4. **The moon shot did not pay at first.** Over 20 deals a master was no quicker with it. Now the pieces fall to you and feed double, and it is worth about 3 seconds a run.
5. **Moons everywhere would make the skim pointless**, so only giants have them.
6. **Being swallowed cannot end a race.** It costs time and size.
7. **A camera that pulls back in step with you hides your growth**, so it pulls back more slowly.

## What was measured

Computer players, final rules. Times are the middle run in seconds. The size is the radius at 75 seconds; the sun is 170.

| Player | Deals | Middle time | Fastest tenth / slowest tenth | Inside 75 s | Swallowed a run |
|---|---|---|---|---|---|
| Master | 60 | 48.5 | 40.2 / 61.4 | 58 | 1.0 |
| Master, no moon shot | 60 | 51.9 | 44.8 / 66.2 | 58 | 0.9 |
| Master, no speed from a swing | 20 | 62.5 | 48.7 / 82.7 | 17 | 0.2 |
| Master, skims at 30 pixels instead of 7 | 20 | 88.4 | 66.5 / 117.8 | 5 | 0.7 |
| Good player | 20 | 72.1 | 57.8 / 86.4 | 13 | 1.5 |
| Beginner | 20 | not reached (size 50) | | 0 | 6.2 |

**Cameras**, over one whole master’s run:

| | A, looks ahead | B, steps |
|---|---|---|
| How fast you cross the screen, pixels a second | 81 | 314 |
| How far ahead you can see, usually | 302 | 269 |
| How far ahead at the worst tenth of moments | 220 | 119 |

**Memorising.** A master’s thumb recorded on deal 10 and played back: exactly on time it wins again; a tenth of a second late it ends at size 7, the size it began, and is swallowed 6 times. The same thumb on deals 11 to 18 ends at size 7 every time.

**How far to trust this.** The prototype uses ordinary decimals and real trigonometry, so the numbers are a guide to the design and not to a built game. The good player and the beginner are guesses at people. The clips all use deal 10. For the master and the beginner I drew a try close to that player’s middle result, so they are typical and not the best. The skim, slingshot and controls clips are single scenes set up to show one thing.

## For Joe to decide

- Camera A or B.
- 75 seconds, or longer so more people see the sun go in.
- The score: 150 plus 50 for time, full marks at 45 seconds.

## Drawing them again

From `source/`, with `SWALLOW_WORK` set to an empty folder outside the repo:

```bash
node bake.cjs "$SWALLOW_WORK/art" && bun record.ts "$SWALLOW_WORK/rec"
```

```bash
node render.mjs "$SWALLOW_WORK/clips" 1-map 4-moon-shot
```

`play.ts` is the rules, `players.ts` the computer players, `look.ts` and `clips.ts` the picture, `measure.ts` and `learn.ts` the numbers above. None of it is imported by the app.
