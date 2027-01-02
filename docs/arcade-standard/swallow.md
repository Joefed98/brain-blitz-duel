# Swallow the Sun (`swallow`), a Retro game

**Retired on 31 Dec 2026** (Joe, `docs/roster-moves-dec26.md` section 8), with nine others: in `RETIRED_TYPES`, so nothing new deals it. Its code, art,
sounds and this page stay for a possible return after a rework; its stored rounds replay and score as before, and its checks stay.

## swallowRev 2 (the thumb steers, 30 Dec 2026)

Rooms deal **`swallowRev 2`**. Joe on a phone: "you end up dragging off the screen while the black hole sits in the centre and
barely moves." The worlds, the clock, the skims and the score are swallowRev 1's (`SWALLOW_FEEL` holds what changed):

- **A short push is full speed:** 34 px of thumb, 46 before, and past that the middle of the stick follows the thumb, so a turn back
  bites at once and the thumb never has to walk off the screen.
- **It answers:** a new heading is taken in about three ticks, seven before, and the top speed is a quarter more.
- **It is seen to move:** the camera trails the hole, up to 104 px across and 150 px down the 390 px view. The camera is only for the
  picture; no rule reads it.
- **Speed reads:** motes hang still in the world and draw out into streaks as it picks up speed (picture only).
- **A quicker hole peels as much on a pass,** so the skims are worth what they were.
- **Stuck:** after a while without food, a trail of dots points to a world he can eat (picture only).

**The proof.** 120 seeds a level, built by `bun scripts/swallow2-deal.ts` with their winning logs in `scripts/fixtures/swallow2-deal-witness.json.gz`; every one is replayed through the server at exactly 200 by `action-feel-check`, and rounds on the stamps before replay to the same
run string, score and end state (`action-feel-legacy-check`). The pin `actionPreFeel` deals swallowRev 1 as before.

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
  no faster. Its rim is 24 parts, each good for one pass: flying round over fresh rim peels at the full rate, hanging still beside it
  or going back over used rim at a quarter of it. The rim is drawn on the world: fresh parts bright, used ones dark. So the skill is
  the line round a moving world. Fly over three parts or more while it is the bigger, then eat it, and the skim counts.
- **Fading**: from your first move you lose a little all the time, more the bigger you are, so nobody can wait.
- **The sun** gives a third of the share a world its size would, and nothing gives more a tick than you are big enough to
  take in. Touch it while it is bigger and the run is over.
- **The end**: the sun eaten, burned in it, torn or faded away to nothing, or 75 seconds.

**Input**: kind 7 (drag), `a` and `b` the stick in whole px, each −46 to 46; one event a tick at most, only on a change.

## Levels

Each level adds something to learn, not only speed.

| Level | Skim band | The big worlds | Worlds move | A bump leaves | What is new |
| --- | --- | --- | --- | --- | --- |
| Easy | 70% of your radius | 1.3 of the ladder | 0.6 | 64% | red rings round what is too big |
| Normal | 48% | 1.03 | 1.05 | 52% | you judge sizes yourself |
| Hard | 45% | 1.03 | 1.2 | 48% | big worlds in pairs, swinging round each other |
| Expert | 43% | 1.04 | 1.3 | 60% | three pairs, and two flares that sweep out from the sun |

## Scoring

Worlds 80 (a straight line, full at 34 of the 37: three may be left behind, and which three is the route), Skims 40 (a straight
line, full at six), The sun 50, Speed 30 (full when the sun is eaten in 52 s, 0 at 72 s; only for eating it). A played run scores at least 1, a round never touched 0.

Medians of scripted players over 40 deals (`scripts/swallow-skill.ts`; not people):

| | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Careless | 113 | 69 | 55 | 63 |
| Good | 188 | 176 | 96 | 100 |
| Great | 180 | 183 | 173 | 106 |

On Easy the great player waits for skims it doesn't need, so it is a little behind the good one. A player who stops beside every
bigger world and hangs there averages under 100 on every level and hardly ever reaches the sun (swallow-check holds it there).

## The deal and the proof

120 seeds a level, each with a stored log (`scripts/fixtures/swallow-deal-witness.json.gz`) that scores exactly 200 through
`replaySwallowRun`, unflagged. swallow-check replays all 480 every run.
