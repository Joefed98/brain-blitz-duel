# Overcharge on Pull! and Bonk (stage 12 O4, 4 Dec 2026)

Pull! and Bonk are engine games (their sims score to 200 on their own parts, not on the arcade scoring standard), so their
Overcharge stamps are written up here rather than in `docs/arcade-standard/`. Both follow Joe's rule for Overcharge (a new
stamp per game, older rounds replay exactly, no score-band tuning), built by the shared wrapper `withOvercharge(game,
units)` (`src/lib/arcade/overcharge.ts`), and both are dealt by D3's layer (`dealD3Speed` in `src/lib/duel/d3Normal.ts`)
right after its own step, so the deal-layer list is unchanged.

## Pull! clayRev 12

Rooms, practice, rated play and the Daily deal **`clayRev 12`** (`CLAY_REV_OC`) at every level: clayRev 11's play,
schedule, birds, doubles, streak and parts exactly, with one **Overcharge** window a run:

- **The window:** 8 seconds from the puzzle's seed (`ocWindow`), inside 25 %–65 % of the run, the same for every player
  and every level.
- **Scoring:** every clay hit inside the window counts twice towards the hits total the base part reads (`ocExtra`, in
  clay points: 5 an orange clay, 10 a gold one; `clayOcUnits`). The base takes the total + those, capped at 150 as before
  (a level on its own scale, `clayLevelTotal(state, extra)`); the doubles and the streak read the plain total. The
  stored parts (`extra.depth.ocExtra`) keep the reveal's rows adding up (engineBreakdown.ts); the line reads
  "22 / 25 clays (15 clay points more in Overcharge)".
- **On screen:** the shared game-feel layer (presentation only; since O1 for every game whose state has a window): the gold
  edge building in the last 1.5 s before it, the steady edge, the "2× OVERCHARGE" pill and `shared.overchargeStart` during
  it, three slow end pulses (three gentle steps under reduced motion), then the power-down haptic and
  `shared.overchargeEnd`; the game header's "Double points · Ns". The "?" help has a help-only Overcharge line.
- **States** add `oc` and `ocExtra`, last in the checksum. The pin `clayPreOvercharge` deals clayRev 11. `clayHasBirds`,
  `clayChargesEmptyShots` and `clayWorldHFor` take clayRev 12 as 11.
- **Intro demo:** a demo recorded on clayRev 10 or 12 plays.
- No score simulations or tuning: Joe tunes the numbers later. overcharge-o4-check proves it.

## Bonk whackRev 6

Rooms, practice, rated play and the Daily deal **`whackRev 6`** (`WHACK_REV_OC`) at every level: whackRev 5's play,
lawns, schedule, diamonds and parts exactly, with one **Overcharge** window a run:

- **The window:** 8 seconds from the puzzle's seed (`ocWindow`), inside 25 %–65 % of the run, the same for every player
  and every level.
- **Scoring:** every right hit inside the window counts twice towards the hits (`ocExtra`; the hits part takes the
  counted hits + those, capped at all the targets). The gold combo and the diamonds are as before. The stored parts
  (`extra.depth.ocExtra`) keep the reveal's rows adding up; the line reads "40 / 64 hits (6 more in Overcharge)".
- **On screen:** the shared game-feel layer (presentation only; since O1 for every game whose state has a window): the gold
  edge building in the last 1.5 s before it, the steady edge, the "2× OVERCHARGE" pill and `shared.overchargeStart` during
  it, three slow end pulses (three gentle steps under reduced motion), then the power-down haptic and
  `shared.overchargeEnd`; the game header's "Double points · Ns". The "?" help has a help-only Overcharge line.
- **States** add `oc` and `ocExtra`, last in the checksum. The pin `whackPreOvercharge` deals whackRev 5.
- **Intro demo:** a demo recorded on whackRev 4 or 6 plays.
- No score simulations or tuning: Joe tunes the numbers later. overcharge-o4-check proves it.

