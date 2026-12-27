# Swallow the Sun (`swallow`), a Retro game

`swallowRev` 1, born on the arcade scoring standard (27 Dec 2026). Built from pitch and mockup 4 of the December idea rounds
(#986, `docs/design/new-games-dec26/stage-2/`). 75 seconds.

You are a small black hole. Eat the worlds that are smaller than you and grow. Fly close past a bigger one without touching it
and you peel it down until you can eat it. The sun comes last.

Files: sim `src/lib/arcade/swallow.ts`; art `src/lib/arcade/swallow.renderer.ts`, the finish box
`swallowBox.renderer.ts`, images `public/retro/swallow/` (built by `docs/design/new-games-dec27/`); round plumbing
`src/lib/duel/swallow.ts`, the deal `swallowDeal.server.ts` (built by `scripts/swallow-deal.ts`) and `swallow.server.ts`; stage
`src/puzzles/swallow.tsx`; oracle `scripts/swallow-oracle.ts`, scripted players `scripts/swallow-bots.ts` and
`swallow-skill.ts`; check `scripts/swallow-check.ts`; standard entry `scripts/arcade-standard/swallow.ts`.

## The rules as built

- **The system** is a disc 1,150 px in radius round the sun, seen through a camera that pulls back as you grow. The seed lays 37
  worlds along a spiral in to the sun: eight big ones, each a step up on the last (the ladder), and small ones between them,
  with dust to feed on. Every world circles its own place.
- **Steering**: drag from anywhere. The stick is where your thumb is from where it went down (46 px at most, and it follows a
  longer drag); further is faster. The bigger you are, the faster you cross the map and the slower you seem to turn.
- **Eating**: a world smaller than you is drawn in and goes. You gain 35% of its area.
- **Torn**: touch one that is bigger and you lose a share of yourself and are thrown clear, with a moment's cover.
- **Skimming**: with a gap smaller than the band between your edge and a bigger world's, area flows from it to you. Closer peels
  no faster, so the skill is holding the line round a moving world. Eat what you peeled and the skim counts.
- **Fading**: from your first move you lose a little all the time, more the bigger you are, so nobody can wait.
- **The sun** gives a third of the share a world its size would, and nothing gives more a tick than you are big enough to
  take in. Touch it while it is bigger and the run is over.
- **The end**: the sun eaten, burned in it, torn or faded away to nothing, or 75 seconds.

**Input**: kind 7 (drag), `a` and `b` the stick in whole px, each −46 to 46; one event a tick at most, only on a change.

## Levels

Each level adds something to learn, not only speed.

| Level | Skim band | The big worlds | Worlds move | A bump leaves | What is new |
| --- | --- | --- | --- | --- | --- |
| Easy | 70% of your radius | 0.92 of the ladder | 0.6 | 64% | red rings round what is too big |
| Normal | 48% | 1.03 | 1.05 | 52% | you judge sizes yourself |
| Hard | 45% | 1.03 | 1.2 | 48% | big worlds in pairs, swinging round each other |
| Expert | 39% | 1.04 | 1.3 | 50% | three pairs, and two flares that sweep out from the sun |

## Scoring

Worlds 80 (a straight line, all 37), Skims 40 (a straight line, full at six), The sun 50, Speed 30 (full when the sun is eaten in
52 s, 0 at 72 s; only for eating it). A played run scores at least 1, a round never touched 0.

Medians of scripted players over 16 deals (`scripts/swallow-skill.ts`; not people):

| | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Careless | 113 | 67 | 56 | 56 |
| Good | 190 | 179 | 106 | 108 |
| Great | 175 | 193 | 184 | 169 |

On Easy the great player waits for skims it doesn't need, so it is a little behind the good one.

## The deal and the proof

120 seeds a level, each with a stored log (`scripts/fixtures/swallow-deal-witness.json.gz`) that scores exactly 200 through
`replaySwallowRun`, unflagged. swallow-check replays all 480 every run.
