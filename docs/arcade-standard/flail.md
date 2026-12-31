# Flail (`flail`), a Retro game

`flailRev` 2 (30 Dec 2026, "Rev 2" below); rev 1 was born on the arcade scoring standard (27 Dec 2026). Built from pitch and mockup 7 of the December idea rounds
(#986, `docs/design/new-games-dec26/stage-2/`). 75 seconds.

Your ship has no guns, only a spiked ball on a chain. Circle to build speed, turn hard to whip it, and wreck six waves.

Files: sim `src/lib/arcade/flail.ts`; art `src/lib/arcade/flail.renderer.ts`, images `public/retro/flail/` (Blender sources in
`docs/design/new-games-dec27/blender/`); round plumbing `src/lib/duel/flail.ts`, the deal `flailDeal.server.ts` (built by
`scripts/flail-deal.ts`) and `flail.server.ts`; stage `src/puzzles/flail.tsx`; oracle `scripts/flail-oracle.ts`, scripted players
`scripts/flail-bots.ts` and `flail-skill.ts`; check `scripts/flail-check.ts`; standard entry `scripts/arcade-standard/flail.ts`.

## The rules as built

- **The arena** is 390 × 730 px. The ship (13 px radius) flies straight at your thumb's target, 11.5 px a tick at most, held
  inside the arena.
- **The ball** (17 px radius) has its own weight. The chain is 96 px and only pulls when taut. Its top speed is 19 px a tick; past
  the level's own speed it **burns**.
- **Going cold**: the ball may go round one way only so many whole turns (6 on Easy, 4, 3, 3). Then it is cold: it shoves and never
  breaks (a mine still goes off), until it is swung back the other way for a third of a turn, or left to hang. A ring round the ball
  runs down from halfway; cold, it is an arrow the other way. Being knocked back by a hit is not swinging back.
- **Drones** flock at you and break to any real swing. While your ball has been fast for half a second and is warm they (and twins)
  hang back 250 px from where you have been flying, so you go to them; when it is slow or cold they rush in. The last three of a wave always come. **Armour** breaks only to a burning ball. **Mines** take everything within
  92 px with them, you too. **Chargers** (Hard) take aim, fix their line, then dash. **Guards** (Hard) carry a plate that turns to
  face you: hit them from behind it. **Twins** (Expert) get up again unless both go down within 45 ticks. **The boss** takes
  several burning hits; from Hard it carries a turning plate.
- **Your own ball** costs a shield from Normal up, but only while it burns.
- **A big swing** is every fourth ship in one swing: each wreck keeps the swing open for 40 ticks, and a run of eight is two. So a
  long run never pays less than the same ships with a pause in it.
- **The waves** are the seed's: which ships, from which side, when, and where the mines float. The next comes as soon as the last
  is wrecked, or after nine seconds, so slow play piles up. The boss's wave has no limit.
- **The end**: the last wave wrecked, the last shield gone, or 75 seconds.

**Input**: kind 7 (drag), `a` and `b` the ship's target in whole arena px; one event a tick at most, only on a change.

## Levels

Each level adds something to learn, not only speed.

| Level | Shields | The ball burns at | Cold after | Boss | What is new |
| --- | --- | --- | --- | --- | --- |
| Easy | 5 | 8 px a tick | 6 turns | 3 hits | your own ball is harmless |
| Normal | 4 | 9.5 | 4 | 5 hits | more armour, and your own ball bites |
| Hard | 4 | 10.25 | 3 | 4 hits, a plate | chargers and guards |
| Expert | 4 | 11 | 3 | 5 hits, a quicker plate | twins as well |

## Scoring

Wrecked 130 (a straight line, every ship but the mines), Big swings 30 (6 each, five of them), and with the last wave cleared
Shields 20 (by the share left, full with one lost) and Speed 20 (full at 55 s, 0 at 75 s). A played run scores at least 1, a round never touched 0.

Medians of scripted players over 40 deals (`scripts/flail-skill.ts`; not people):

| | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Careless | 119 | 45 | 43 | 33 |
| Good | 188 | 180 | 145 | 145 |
| Great | 187 | 186 | 157 | 157 |

None of them plans. Great looks five times a second and aims with a shaky hand: it reaches 200 on 11 of 120 Normal runs and clears 86
of them, so a 200 is there for a real thumb. Swinging a fixed circle, the best radius and rate of 25 tried, averages under 60 on
every level (flail-check holds it there); before the ball could go cold it averaged 184 on Normal.

## The deal and the proof

120 seeds a level, each with a stored log (`scripts/fixtures/flail-deal-witness.json.gz`) that scores exactly 200 through
`replayFlailRun`, unflagged. flail-check replays all 480 every run.

## Rev 2 (30 Dec 2026)

Fairer hurts, and a fire that holds. The waves, the flying, the ball's weight, the levels and the score are rev 1's.

- **The fire holds 8 ticks** after the ball drops under the level's heat (`FLAIL_EMBER`): armour and the boss still break a moment late. A
  clang or going cold puts it out. The ball is drawn burning exactly while it would break armour; rev 1 drew it lit a little early.
- **A touch costs its shield 6 ticks later** (`FLAIL_BRUSH`), and nothing if the ball wrecks what touched you by then ("Saved"). A mine
  still costs at once.
- **Your own ball bites only when it is coming at you**, closing at 4 px a tick or more: not when it brushes past, not on its way out.
- **The ship is hit from 11 px**, 2 px inside its drawn 13. **Cover after a hit is 100 ticks**, from 80.

The picture, on both stamps: the lava is banked down to charcoal under the fight and glows at the sides; every body wears a pale rim (1.3 px,
inside the 2 px the bounds rule allows) and the dark iron is lifted; fires are drawn under the ship and the ball; the ball's rim goes red
as it comes at you burning; a wreck has a white beat and knocks the picture 3 px the way the ball was going; four studs over the
ball count to a big swing and run down with it, and the big swing says which of the five it is; a mine shows its danger ring as you near it;
a lost shield says what took it. Every word keeps inside the screen and off the ship and its ball.

Rev 1 rounds are read, replayed and scored as before: every function called without a rev is rev 1's, and twelve runs kept from main
(`scripts/fixtures/flail-rev1.json`) replay to the same score, parts and state.

**Proof:** the deal is unchanged. Of the 480 first proofs 373 score 200 on rev 2 as they stand (85, 77, 104 and 107 a level); the oracle found the
other 107 anew on the new rules (`scripts/flail-rev2-witness.ts`, `scripts/fixtures/flail-rev2-witness.json.gz`; the first witness is never
rewritten). The best fixed circle averages 22, 48, 28 and 25 of 200. Check: flail-polish-check.

Medians over the same 40 deals on rev 2 (`bun scripts/flail-skill.ts 40 <level> 2`):

| | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Careless | 122 | 59 | 52 | 44 |
| Good | 188 | 186 | 145 | 151 |
| Great | 187 | 191 | 157 | 157 |
