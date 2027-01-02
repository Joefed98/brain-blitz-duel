# Circuit Duel prototype (31 December 2026)

A rough, playable page for judging the reworked Circuit Duel by hand. It is not app code: nothing in the app imports it,
no check covers it and it changes no round. What was agreed is in `docs/build-dec-2026/races-final-dec31.md`. **Not
tested on a phone until Joe plays it.**

Run it from any web server (the page uses modules, so opening the file directly does not work):
`python3 -m http.server` in this folder, then open the address it prints.

| File | What it is |
|---|---|
| `index.html`, `main.js` | The page: touches, sound, the start, pause and result sheets |
| `sim.js` | The rules, the deal and every number worth tuning (`LEVELS`, `PAY`, `SURGE`) |
| `art.js` | The drawing, redrawn by hand from the signed look |
| `bots.mjs` | The made-up players. Not part of the published page |
| `public/sounds/` | The game's own `circuit.*.mp3` files (serve the repo's root to hear them; the copies were taken out on 1 Jan 2027) |

## The rules

- 6 × 8 board, 75 seconds, three sparks. Tiles, three gold terminals and two to five dead squares are dealt fresh on every Play.
- **Terminals** take the pulse from any side, straight through, for 3 points. A taken one is dealt again somewhere else.
- **Splitting:** tap a crossing when it is the next tile (or in the first half of it). The halves go left and right. The loop
  closes when they meet, or when one touches the other's wire. Every tile on it and in it is banked and dealt again, and the
  pulse waits a moment on an arrow you can turn.
- **Loop pay:** 0.6 for a tile on the loop, 2.4 for one inside, 6 for a terminal in or on it, 0.9 more for each tile put right after the split.
- **The race:** the halves run 6% faster for every tile they have run, up to 72%.
- **Losing a half** costs one spark and the loop. The other half runs on.
- **Overdrive:** 1.9 times the speed. A tile of wire pays 0.15, and ×2, ×3 then ×4 as one hold goes on.
- **Speed:** tiles a second at the start, at 55 seconds and at the buzzer. Easy 0.8, 1.15, 1.6. Normal 0.9, 1.4, 2.2.
  Hard 1.2, 1.8, 2.75. Expert 1.45, 2.15, 3.25.
- Each spark left at the buzzer pays 4. The score stops at 200.
- There is always a way on: squares on the rim and beside a dead square are always bends.

## Made-up players

100 deals a level. Low and high are the 10th and 90th of every hundred runs. `bun bots.mjs 100 all`

| Level | Beginner low / middle / high | Good | Master | Master runs reaching 200 |
|---|---|---|---|---|
| Easy | 16 / 37 / 51 | 110 / 130 / 161 | 148 / 190 / 200 | 37 |
| Normal | 8 / 23 / 42 | 97 / 129 / 158 | 132 / 185 / 200 | 30 |
| Hard | 1 / 12 / 27 | 55 / 110 / 148 | 116 / 172 / 200 | 21 |
| Expert | 1 / 4 / 13 | 20 / 66 / 115 | 57 / 153 / 198 | 8 |

A beginner lasts 65, 48, 27 and 14 seconds on average on the four levels.

One move taken away, Normal, 50 deals, middle score (`bun bots.mjs 50 normal styles`):

| | All moves | No loops | No Overdrive | Small loops only | Big loops only | No loops or Overdrive |
|---|---|---|---|---|---|---|
| Master | 189 | 148 | 109 | 133 | 185 | 59 |
| Good | 130 | 121 | 80 | 111 | 135 | not run |

Fairness and choice, 20 deals a level (`bun bots.mjs 20 all look`):

- A player with no human limits burns out 0, 0.05, 0.25 and 0.45 times a run on the four levels.
- The good player has two or more terminals or crossings within six tiles on 93%, 88%, 78% and 70% of tiles.
- It loses 0 to 2% of the loops it wired before splitting, and 6%, 22%, 35% and 39% of the ones it finished on the run.

These players are guesses at people. They show the shape of the game, not what a real player will score.

## Where it differs from the brief

- A loop wired in full before the split is nearly safe at any size, so a big loop's difficulty is mostly in wiring it in time.
  The speeding halves and the extra for tiles wired on the run were added to push against that.
- Added: a loop that is ready shows in gold with what it pays, the breather after a loop, losing one half is not fatal,
  gold in a loop pays double, Overdrive pay climbs with the hold, and the speed control can sit on either side.
