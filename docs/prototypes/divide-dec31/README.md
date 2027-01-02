# The Divide: a playable prototype (31 December 2026)

A small page to judge the agreed new rules by thumb, before any stamped build. The agreement is in
[`races-final-dec31.md`](../../build-dec-2026/races-final-dec31.md), "The Divide". Nothing in the app imports this folder, no
check was changed and today's game is untouched.

![One made-up player's round on Normal](round.jpg)

- `index.html`, `game.js`, `sound.js`: the page. Open `index.html` in a browser.
- `sim.js`: the rules, used by the page and by the made-up players. It uses decimals, so a real build needs its own integer
  sim, stamp and checks.
- `players.js`: the made-up players (`node docs/prototypes/divide-dec31/players.js 60`, under a minute).
- `shots.mjs`: plays a round through the page and saves pictures.

## The rules as built

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Sparks: bouncers + hunters | 3 + 1 | 4 + 2 | 5 + 3 | 6 + 4 |
| Spark speed at the start, cells a second | 5.0 | 5.8 | 6.5 | 7.2 |
| Faster by three quarters claimed | 75% | 90% | 95% | 100% |
| Patrol, cells a second | 5 | 6 | 7 | 8 |
| A touched wire smoulders for | 0.43 s | 0.35 s | 0.3 s | 0.27 s |
| Then burns at, cells a second | 18 | 23 | 27 | 31 |
| Biggest cage, cells (of about 650) | 40 | 34 | 30 | 28 |
| Solid blocks | 3 | 4 | 4 | 5 |

You run at 7 cells a second on the wire and 11 on your own land (today: 10 for both).

- **Bouncers** (red) go straight and bounce. **Hunters** (violet darts) flare and curve towards the nearest bit of an open
  wire. Both have their real path drawn ahead of them, bounces included. Only sparks in the same open area as the wire react.
- **Fire:** a touch lights the wire there. It smoulders, then runs towards you. Sparks bounce off the wire, so one that lights
  it from inside a loop can still be caged.
- **While you are out** the page shows what you would take by carrying straight on: the share of the board, or "Cage".
- **Cage** a spark with the wire and you are charged. The next trip is lightning, straight across; a dashed line shows what it
  would take first.
- **Score, 200 in all:** cuts 110 (size squared: twice the land, four times the points), beacons 24, cages 30 (the first
  three), time 24 (full at 20 seconds), lives left 12. Time and lives only count once three quarters is claimed.

## Where it differs from the brief, and why

1. **The fire smoulders before it runs.** Without that, over half the deaths by fire on Normal came within 0.15 seconds of the
   touch: an instant cut in all but name. Now 7% do on Normal (none on Easy, 6% on Hard and Expert).
2. **Lightning puts out bigger pockets than a wire can,** three times the size. With many sparks there is nearly always one on
   each side of a straight line, and the prize for a cage was often a cut worth 2%. A cage made by lightning does not charge
   you again, so it cannot run on for ever.
3. **A wire that reaches a solid block is home,** and the block becomes yours. As a dead stop, blocks left you stranded in the
   open. As stepping stones they make each deal play differently, and they still wall a cage.
4. **The patrol runs along the line between your land and the open ground,** so a cell or more inside your own land is safe from
   it. It moves on as that line moves, and never drops on top of you.
5. **Lives left count for a few points,** because 200 was reachable with two lives lost.

## Made-up players

60 rounds each a level. They are computer players: they show how the rules pay, not how it feels. Average score out of 200, and
how often they claimed three quarters.

| Player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 107, 60% | 47, 15% | 36, 5% | 25, 0% |
| Middling | 151, 92% | 118, 65% | 87, 37% | 66, 15% |
| Strong | 171, 97% | 147, 95% | 133, 85% | 112, 70% |
| Strong, never cages | 127, 95% | 90, 85% | 63, 57% | 43, 22% |
| Strong, only shaves strips | 74, 93% | 59, 82% | 40, 37% | 25, 2% |

- **Brave wins:** the same strong player scores 2.3 to 4.5 times as much playing big as shaving strips. One quarter-board cut is
  worth 37; three strips of the same land are worth 12.
- **The end is the hardest part:** per second out on the wire, the three main players lose lives faster in the last stretch
  than in the first at every level.
- **Fire is a race:** the strong player beats it 4.5 times a round on Normal and loses 0.7 lives to it.
- **The patrol costs few lives** (0 to 0.4 a round for the three main players). Mostly it moves you on: stand still at the
  start and it reaches you in 6 to 11 seconds.

## Still open

- **Rounds may be short.** The strong player's average round is 18 to 30 seconds of the 75. People will be slower, but if yours end
  early the levers are your speed on the wire and the number of sparks.
- On Easy the strong player puts out every spark in 30% of rounds, and the last cut is then free.
- Nothing has been tried on a phone. Touch steering, sizes from 375 px wide and sound off were checked in a desktop browser
  pretending to be one. The sounds are placeholders made by the page and have not been listened to.
