# Charge & Bank: playable prototype (31 December 2026)

A rough page for Joe's thumb, from the section agreed in `docs/build-dec-2026/races-final-dec31.md`. Nothing in the app imports it and
no app code or check changed. Not tested on a phone.

Serve the repo's root with any local web server and open `docs/prototypes/chargebank-dec31/index.html` (its recordings are the app's own, in `public/sounds/`), or the private page Joe was sent.

| File | What it is |
| --- | --- |
| `core.js` | The rules, the deal and the best possible run. Every figure to tune is at the top |
| `game.js`, `draw.js`, `sound.js`, `index.html` | The page, its picture, its sound |
| `look.js` | The app's own signed drawing, built by `build-look.ts` (it only reads the app) |
| `bots.mjs` | The made-up players: `node bots.mjs beats`, `spread 300 normal`, `catch 300` |

## The rules as built

- **Beat.** The first tap starts it. On Normal it runs from 0.80 s at ×1 to 0.46 s at ×6. Two good beats make a step. A tap counts within
  20% of a beat either side at ×1, narrowing to 15% at ×6 (about 70 ms). A perfect tap (within 34 ms) charges 50, any other good one 40, times
  the multiplier.
- **Miss.** The multiplier drops one step. The dial keeps what it holds.
- **Dial.** Tapping fills it to 8,000. Only a catch takes it further, to 16,000 at most.
- **Surge.** Three lights with arrows, then the beat stops and two bolts run round the dial to a gold gate at its foot. One press in the last
  0.4 s is the catch. Normal allows 55 ms either side. Any earlier press as the beat stops costs nothing.
- **Catch.** Doubles the dial, keeps the multiplier, and the beat picks up from that press. It is still at risk until banked.
- **Bank.** All or nothing, back to ×1. The game's own 25% for banking while the bolts run is kept.
- **Deal.** Fresh each press of Play: number of warnings, which are real, the calm between, the gap between lights and the length of the run.
  The last surge is always real and meets between 57.0 and 58.3 s, so there is time to bank a catch.
- **Result.** Energy secured as a share of the best line on that deal: every beat perfect and the best choice at every surge.

## The beat versions tried

Beats hit by three made-up players on Normal. In brackets, for a hand and phone that together run 70 ms late.

| Version | Beginner | Good | Master |
| --- | --- | --- | --- |
| Metronome, pace jumps at each step | 79% (74%) | 89% (79%) | 96% (82%) |
| Metronome, pace glides | 78% (72%) | 89% (78%) | 96% (82%) |
| **Follows your thumb (the page's default)** | 81% (79%) | 95% (92%) | 100% (100%) |
| Follows, wider window | 85% (83%) | 98% (96%) | 100% (100%) |
| Tight | 73% (71%) | 86% (84%) | 98% (96%) |
| Close to the app's beat today | 89% (85%) | 98% (97%) | 100% (100%) |

Learning the thumb is what helps: it shifts the window by up to 70 ms to where that player taps. Leaning the next beat 30% towards the
last tap adds little. The page's hidden switch (three taps on the "rough prototype" line) offers Follows, Metronome, Tight and today's.

## The gamble

300 deals a cell. Middle run as a share of the best possible, with the lowest and highest tenth.

| Normal | Banks at the first light | Banks as the bolts run | Catches, then banks | Catches, carries on |
| --- | --- | --- | --- | --- |
| Beginner (lands 36%) | 11 (7 to 16) | **16 (10 to 24)** | 9 (2 to 21) | 2 (0 to 26) |
| Good (lands 60%) | 23 (17 to 29) | 37 (27 to 46) | 35 (14 to 56) | **37 (6 to 68)** |
| Master (lands 88%) | 29 (24 to 35) | 46 (41 to 53) | 65 (46 to 81) | **75 (49 to 91)** |

A catch has to land about 4 times in 10 to beat banking at the first light, and about 6 in 10 to beat banking as the bolts run.

| Best style for each | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Beginner | 23 | 16 | 13 | 10 |
| Good | 58 | 37 to 39 | 31 | 26 |
| Master | 86 | 75 | 67 | 58 |

The players' steadiness is an assumption taken from how tapping is usually described, not measured on anyone. Where a real thumb lands on
the catch decides which row it is on; the result page prints each catch in milliseconds for that reason.

Hammering Charge secures about 5% or less.

## For the build, if it goes ahead

- The learning window has to run in the sim on ticks, from the input log, so the server replays it the same.
- The page times a tap to the millisecond. The app records it on a 60 a second tick, which adds up to 17 ms of blur against a 55 ms catch.
- Shares of the best possible run low, so 200 needs a target below the perfect run, as today's rounds already have.
