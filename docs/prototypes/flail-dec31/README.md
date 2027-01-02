# Flail: the boomerang prototype (31 Dec 2026)

A rough playable page for Joe's phone, from what was agreed in `docs/build-dec-2026/races-final-dec31.md`. **Not app code:** nothing in
the app imports it, no check reads it, no stamp changes. Private page: https://claude.ai/artifact/XbNJK3u8nnsDoPjm3RfUqM

**Not tested on a phone.** It has been played in a desktop browser at 390×844, 375×667 and 375×560 with made-up touches.

| | |
| --- | --- |
| `flail.html` | the built page, everything in it |
| `sim.cjs` | the rules (the page and the made-up players run the same file) |
| `draw.js`, `page.js`, `page.html` | the picture, the thumb and sound, the sheets |
| `players.cjs`, `players.json` | the made-up players and their scores |
| `build.cjs` | puts the page together: `node players.cjs save 40 && node build.cjs` |
| `play-test.cjs` | plays the built page in a browser: `node play-test.cjs 390x844` |

![390×844](screens-390x844.jpg)
![375×667](screens-375x667.jpg)

## How it plays

**Thumb down, the ball is yours. Thumb up, it is away.**

- **Swing.** Hold and circle. Any steady turn now winds the ball up (today's needs wide, well-timed circles); about a second to full speed.
- **Let go.** It flies the way it was travelling. A lazy throw stops at the first ship; a middling one loses speed on each ship it
  breaks; a full-speed one goes through everything, armour too, and most of the way across the arena.
- **Touch.** It turns and comes home through whatever is between. It has weight, so flying off to one side bends its way home. It
  comes in past the ship's side and goes straight into the next swing, so a good catch needs little winding up.
- **On the chain** the ball needs real speed to break a drone, and each one it breaks takes nearly all of it. That is what makes circling slow.
- **Telling its speed:** a ring round the ball closes at full speed and beats white; a dotted line shows where a throw would go, as
  long as it would fly, stopping where it would stop, with the ships it would break ringed; the whirr rises with it.
- **Waves** are lines, rings and clusters, dealt from a fresh seed on each Play. Survivors close ranks, so what is left is always a
  shape to cut. Easy, Normal, Hard, Expert: faster formations, more armour, less aim help, then mines (Hard) and chargers (Expert).
- **Score, 200:** wrecked 70, speed 70 (each wave by how soon it is cleared; it was 20), big cuts 40 (eight throws of five ships or more,
  out and back together), shields 20.

## What was tried

Middle scores and ships broken on the way home a throw, Normal, 40 deals each, made-up players:

| Comes home on | Flies home | Careless | Good | Sharp | Home, good | Home, sharp |
| --- | --- | --- | --- | --- | --- | --- |
| **touch** | **bends with you (chosen)** | 141 | 177 | 191 | 1.37 | 1.94 |
| touch | dead straight | 149 | 178 | 190 | 0.98 | 0.98 |
| touch | its own wide curve | 123 | 173 | 185 | 1.30 | 1.71 |
| letting go again | bends | 134 | 169 | 181 | 1.25 | 1.60 |
| letting go again | straight | 129 | 163 | 172 | 0.94 | 1.02 |
| letting go again | curve | 98 | 159 | 172 | 1.11 | 1.35 |

Bend and straight **score** the same. Bend was chosen because it makes the way home a skill: a sharp player breaks twice as many ships
on it, where straight gives good and sharp the same. A fixed curve is harder to judge and gets careless players killed.

## Where the brief was changed

- **Flying bare before calling it.** With one thumb, touching to fly and touching to call are the same touch, so the ball cannot wait
  while you fly to the spot. The ball instead starts home slowly and follows you: about two thirds of a second of bare flying, in which
  the ship can cross most of the arena. The other answer (touch to fly, let go again to call) gives all the time you like, but it broke
  the flow and scored worse for every player who throws.
- **Lifting the thumb to put it down somewhere else** now throws the ball. A ball that is barely moving stays on its chain, so that is
  the moment to move a thumb.
- **Aim help.** A thumb a twentieth of a second late sends the ball about 20 degrees off, so a throw may turn a little towards the better
  cut: about 14 degrees on Easy, 9 on Normal, 6 on Hard, 3 on Expert. The dotted line already includes it.
- **Your own ball no longer hurts you.** It has to come home through you.
- **Guards and twins are left out**, to keep the throw in front.

## The made-up players

Not people. 40 deals a level; the middle score, with the range the middle 80% fell in, and the average time a round lasted.

| | Only circles | Careless throws | Good | Sharp |
| --- | --- | --- | --- | --- |
| Easy | 130 (124 to 134), 49 s | 154 (131 to 179), 50 s | 188 (176 to 197), 33 s | 194 (187 to 200), 29 s |
| Normal | 115 (110 to 120), 57 s | 141 (89 to 176), 49 s | 177 (165 to 191), 40 s | 191 (180 to 197), 34 s |
| Hard | 112 (106 to 117), 61 s | 145 (73 to 172), 47 s | 183 (152 to 195), 39 s | 190 (173 to 196), 35 s |
| Expert | 108 (100 to 111), 65 s | 71 (39 to 143), 38 s | 160 (117 to 182), 46 s | 179 (130 to 189), 39 s |

Open points: on Expert careless throwing loses to a clean circle (it dies in nine rounds of ten); good and sharp are close on every level
but Expert; a circler still clears all six waves, only slower; sharp players finish in half the 75 seconds, though they look and choose
faster than a person can.

## If it is built

The rules here use decimals. A real build is a new `flailRev` in whole numbers with a new deal, its own proof that every deal reaches 200,
a new input for the thumb going up and down, and the levels, intro, reveal and checks to match.
