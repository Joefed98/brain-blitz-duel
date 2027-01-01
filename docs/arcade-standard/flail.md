# Flail (`flail`), a Retro game

`flailRev` 3 (1 Jan 2027); rev 2 (30 Dec 2026, "Rev 2" below) and rev 1 (27 Dec 2026) were the swing. Born on the arcade scoring standard. Built from
pitch and mockup 7 of the December idea rounds (#986, `docs/design/new-games-dec26/stage-2/`). 75 seconds.

Your ship has no guns, only a spiked ball on a chain. Hold and circle to swing it, let go to throw it, touch to call it home through the
ships. `flailRev` 3 (1 Jan 2027, next section) is what is dealt; everything from "The rules as built" down is the swing, `flailRev` 1 and 2, whose
stored rounds still play, replay and score by it.

Files: sim `src/lib/arcade/flail.ts`; art `src/lib/arcade/flail.renderer.ts`, images `public/retro/flail/` (Blender sources in
`docs/design/new-games-dec27/blender/`); round plumbing `src/lib/duel/flail.ts`, the deal `flailDeal.server.ts` (built by
`scripts/flail-deal.ts`) and `flail.server.ts`; stage `src/puzzles/flail.tsx`; oracle `scripts/flail-oracle.ts`, scripted players
`scripts/flail-bots.ts` and `flail-skill.ts`; check `scripts/flail-check.ts`; standard entry `scripts/arcade-standard/flail.ts`.

## flailRev 3: the ball is thrown

From the prototype Joe played and passed (`docs/prototypes/flail-dec31/`), on the engine's rules. Sim `src/lib/arcade/flailThrow.ts`; art
`flailThrow.renderer.ts` with the pieces both stamps share in `flailKit.renderer.ts`; `flailGame.ts` picks the rules by the stamp; the deal
`src/lib/duel/flailDealV3.server.ts`, built by `scripts/flail-throw-deal.ts`; the computer players `scripts/flail-throw-bots.ts` and
`flail-throw-skill.ts`; the check `scripts/flail-throw-check.ts`.

**Thumb down, the ball is yours. Thumb up, it is away.**

- **Swing.** Any steady turn of the ship winds the ball up, about a second to full speed. On the chain it needs 9 px a tick to break a ship, and
  each ship takes nearly all its speed, so circling alone is slow.
- **Let go** and it flies the way it was travelling, at six fifths of the swing. Twice the swing goes four times as far. At the level's full speed it goes
  through everything; below it each ship costs it 5 px a tick, so a lazy throw stops at the first; armour and the boss turn it away. Under 4.5 px a
  tick it does not leave the chain. The ship stops where it is.
- **The aim's help** turns a throw a little towards the better cut; the line drawn is the line it flies.
- **Touch** and it starts home, slowly (3 px a tick, gaining), pulled round towards the ship wherever it goes: 24 to 60 ticks of flying with nothing to hit
  with. It breaks what it meets, comes in past the ship's side and goes straight into the next swing. A lazy ball glances off armour on the way.
- **A hit holds the picture**: 2 ticks a ship, 5 armour, 6 the boss, 5 a lost shield. The hold is in the sim, and the wave's clock stops with it.
- **The waves** are six, from the seed: lines, rings and clusters that come on slowly, turn from Normal up, hurry when two or three are left and close ranks over their
  losses. The next comes when the last is wrecked, or after 12.5 s. **Mines** (Hard) take everything within 92 px, and the ship within 62. **Chargers**
  (Expert) take aim, fix their line, dash. **The boss** takes a hit on the way out and another on the way home.
- **Gone:** the cold ball, the fire, guards, twins, and your own ball hurting you.

**Input**: kind 7 (drag), `a` and `b` the ship's target in whole arena px, `c` 1 with the thumb down and 0 with it up; one event a tick at most, only on a change.
A touch the phone takes away (a call, a system swipe) leaves the ball on its chain. On a computer Space throws and calls.

| Level | Full speed | Aim's help | Waves come on at | Shields | Boss | Armour | What is new |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Easy | 12 px a tick | 14° | 0.16 px a tick | 5 | 2 hits | 2 | waves stand square |
| Normal | 13 | 9° | 0.24 | 4 | 4 | 4 | they turn |
| Hard | 14 | 6° | 0.33 | 4 | 5 | 7 | mines, bigger waves |
| Expert | 15 | 3° | 0.38 | 4 | 6 | 9 | chargers |

**Score:** Wrecked 30 (a straight line, every ship but the mines), Big cuts 40 (4 for each throw that wrecks five or more, out and home together, ten of
them), Few throws 50 and Speed 60 (each wave pays its sixth as it is cleared: in full at its par, nothing at its late mark, up to double under the par to make up
for another), Shields 20 (the last wave cleared; full with one lost). A ship broken on the chain counts as a throw. The pars are `FLAIL_PAR` and
`FLAIL_GOES`.

Computer players over 360 deals a level (`scripts/flail-throw-skill.ts 360`; not people), the middle score and the range of the middle 80%:

| | Only circles | Careless throws | Good | Sharp |
| --- | --- | --- | --- | --- |
| Easy | 51 (50 to 57) | 105 (73 to 144) | 176 (133 to 193) | 190 (165 to 196) |
| Normal | 50 (50 to 54) | 83 (47 to 123) | 157 (115 to 196) | 187 (151 to 200) |
| Hard | 50 (50 to 56) | 82 (37 to 126) | 147 (104 to 186) | 177 (140 to 199) |
| Expert | 50 (43 to 52) | 46 (16 to 89) | 133 (77 to 174) | 164 (109 to 193) |

The careless player clears all six waves in 99, 76, 61 and 16 rounds of a hundred. The prototype's weakest two scored 115 and 141 on Normal: Few throws, and a speed that is
paid wave by wave, brought them to 50 and 83 with the hazards as they were.

**The deal and the proof:** 120 seeds a level, each with a stored log (`scripts/fixtures/flail-rev3-witness.json.gz`) that scores exactly 200 through
`replayFlailRun`, unflagged; flail-throw-check replays all 480. Twelve rounds of flailRev 1 and twelve of flailRev 2, kept from before, replay to the same
score, parts, tick and state.

**The picture:** the signed arena, ships, ball and finishes. New: the dotted throw line with the ships it will break ringed, the ring round the ball that closes at full
speed, the loop it flies left glowing on the floor (hot out, and home), cyan dots for the way home that move as you fly, the loose chain behind the
ship, the count riding the ball, a slash of light and the sparks thrown along the ball's way on a full-speed hit.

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
