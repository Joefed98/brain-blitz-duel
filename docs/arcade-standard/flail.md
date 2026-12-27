# Flail (`flail`), a Retro game

`flailRev` 1, born on the arcade scoring standard (27 Dec 2026). Built from pitch and mockup 7 of the December idea rounds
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
- **Drones** flock at you and break to any real swing. **Armour** breaks only to a burning ball. **Mines** take everything within
  92 px with them, you too. **Chargers** (Hard) take aim, fix their line, then dash. **Guards** (Hard) carry a plate that turns to
  face you: hit them from behind it. **Twins** (Expert) get up again unless both go down within 45 ticks. **The boss** takes
  several burning hits; from Hard it carries a turning plate.
- **Your own ball** costs a shield from Normal up, but only while it burns.
- **A big swing** is four or more ships in one swing: each wreck keeps the swing open for 40 ticks.
- **The waves** are the seed's: which ships, from which side, when, and where the mines float. The next comes as soon as the last
  is wrecked, or after nine seconds, so slow play piles up. The boss's wave has no limit.
- **The end**: the last wave wrecked, the last shield gone, or 75 seconds.

**Input**: kind 7 (drag), `a` and `b` the ship's target in whole arena px; one event a tick at most, only on a change.

## Levels

Each level adds something to learn, not only speed.

| Level | Shields | The ball burns at | Boss | What is new |
| --- | --- | --- | --- | --- |
| Easy | 5 | 8 px a tick | 3 hits | your own ball is harmless |
| Normal | 4 | 9.5 | 5 hits | more armour, and your own ball bites |
| Hard | 4 | 10.25 | 5 hits, a plate | chargers and guards |
| Expert | 3 | 11 | 6 hits, a quicker plate | twins as well |

## Scoring

Wrecked 130 (a straight line, every ship but the mines), Big swings 30 (5 each, six of them), and with the last wave cleared
Shields 20 (by the share left) and Speed 20 (full at 52 s, 0 at 75 s). A played run scores at least 1, a round never touched 0.

Medians of scripted players over 24 deals (`scripts/flail-skill.ts`; not people):

| | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Careless | 136 | 62 | 83 | 76 |
| Good | 184 | 152 | 144 | 138 |
| Great | 189 | 190 | 175 | 163 |

## The deal and the proof

120 seeds a level, each with a stored log (`scripts/fixtures/flail-deal-witness.json.gz`) that scores exactly 200 through
`replayFlailRun`, unflagged. flail-check replays all 480 every run.
