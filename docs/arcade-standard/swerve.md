# Swerve (`swerve`) on the arcade scoring standard — swerveRev 4

## swerveRev 4, the Lance's own input and the final storm (22 Dec 2026)

The agreed gameplay changes (`docs/gameplay/games/swerve.md`). Rooms deal swerveRev 4 at every level from its own proved
deal (`src/lib/duel/swerveDealV4.server.ts`, `bun scripts/swerve4-deal.ts`: 260 of 260 candidates on Easy, Normal and
Hard and 235 on Expert reach exactly 200 through the server's grade, unflagged). Rev 2 and 3 rounds replay, score and
draw as before. Every trial value is in one object, `SV4` in `src/lib/arcade/swerve2.ts`.

- **The Lance has its own press** (input k2; a second button beside Fire, Shift or L on a keyboard). Fire never spends
  the charge. A press before the charge is full does nothing. The beam's own breaks are decided first; orange rocks it
  hits go off after it, and what they break isn't a Lance break. From Normal up an iron rock crosses in front of each
  Lance column, so the beam has to wait for it.
- **Orange rocks** (radius 14, a star mark as well as the colour) explode when shot: every teal rock within 46 u of the
  blast (132 u along the track) shatters whole and spills its shards, other orange rocks in reach go off on the same
  tick, iron and the ship are untouched. Touching one costs a shield. The blast itself pays nothing.
- **The final storm** from 45 s to the end: more decoys, more drifting rocks and longer Lance columns, harder level by
  level. The safe way through is always kept: `scripts/swerve4-escape.ts` searches every ship position a tick at a time
  for a path that never fires, on every dealt seed.
- Same four parts and weights, new targets, so the storm still has points to give: the reference run has about two
  thirds of each target at 45 s.

| Part         | Max | How it pays                                             |
| ------------ | --: | ------------------------------------------------------- |
| Shards       | 100 | a straight line on shards collected, full at 150        |
| Near misses  |  40 | a straight line, full at 30                             |
| Lance breaks |  30 | a straight line on rocks the beam itself breaks, to 24  |
| Untouched    |  30 | 10 for each shield still up when you fly out the field  |

Check: `swerve4-check` (rooms, a sample of the proved deal and its escape paths, the Lance, blasts and chains, the storm;
every seed with `CHECKS_FULL=1`); `swerve2-check` keeps rev 2 and 3 with the deal pin `swervePreLance`.

## swerveRev 3, the busy field (19 Dec 2026)

Joe's review of PR 765 (round 2): the field was too thin (one or two big rocks in view, an iron rock filling half the
screen) beside the gallery's busy belt. Rooms deal swerveRev 3 at every level from its own proved deal
(`src/lib/duel/swerveDealV3.server.ts`, `bun scripts/swerve2-deal.ts --rev=3`: 260 of 260 candidates at every level reach
exactly 200 through the server's grade). Rev 3 is rev 2's waves, line, rules and parts with a new field (`svField` in
`swerve2.ts`):

| | rev 2 | rev 3 |
|---|---|---|
| Big teal rock (u) | 26 | 16 |
| Small teal rock, split halves, Lance column, cluster (u) | 14 | 9 |
| Iron near-miss rock; decoy iron (u) | 22; 22 to 30 | 13; 13 to 17 |
| Canyon wall (u) | 30 | 20 |
| Decoys a wave (Easy / Normal / Hard / Expert) | 1 / 2 / 2 / 2 | 7 / 10 / 10 / 10 |
| Decoys that may be iron (of four) | the level's (0 Easy, 2 others) | at most 1 |

So two seconds of field (two waves) hold twenty to thirty rocks, mostly teal, instead of five or six. Decoys stay clear
of the line's near-miss band (as on rev 2), so the line and the perfect run are unchanged in kind. The art draws every
rock at its sim radius (rule 3; swerve2-check measures each rev 3 radius within 2 px at the ship, both views). Rev 2
rounds (never dealt to a room) replay, score and draw on rev 2's field exactly as before: `svInit`, `svSetup`,
`swerveGame2` and `replaySwerve2Run` take the round's stamp and default to 2; rev 2's deal file is kept and still proved.
The spec's `rev` is the dealt stamp (3) with `from` 2 on the standard's entry, so rev 2 rounds keep their part labels.

## Swerve's comeback (swerveRev 2, 18 Dec 2026)

Swerve came back to rooms on 18 Dec 2026 as a flight through a rock field (comebacks build 1, Joe's signed gallery
round 2, `docs/mockups/retired-return-dec-2026/swerve/` on draft PR 754), born on the standard. Rooms deal swerveRev 2 at
every level; unstamped rounds (the five-lane coin runner, never on the standard, 150 at most) replay, score and draw
exactly as before (`comebacks-legacy-check`). Sim `src/lib/arcade/swerve2.ts`, camera `swerveLayout.ts`, 2D art
`swerve2.renderer.ts`, 3D view `src/lib/three/games/swerve3d.ts` (behind the 3D switch), stage `Swerve2Stage`
(`src/puzzles/swerve.tsx`), replay `replaySwerve2Run(seed, raw, level)` (`src/lib/duel/swerve2.ts`), proved deal
`src/lib/duel/swerveDealV2.server.ts` (`bun scripts/swerve2-deal.ts`), oracle `scripts/swerve2-oracle.ts`, check
`swerve2-check`.

- 60 s. The ship flies itself forward at 12 u a tick through a seeded field; the player steers it inside a fixed box
  (±110 × ±70 u). One input kind (k1): the steer target `a`/`b` (u) and Fire held `c` (0 or 1), sent on the tick it
  changes. The ship moves toward its target at most 4 u a tick.
- Bolts every 15 ticks while Fire is held, straight ahead, 2400 u reach. A bolt breaks a teal rock: a big one (r 26)
  splits into two small ones (r 14) drifting apart on seeded lines (Easy: it shatters), a small one shatters. A broken
  rock leaves a cloud of shards (3 from a big, 2 from a small); the ship collects a cloud it flies through. Iron rocks
  (r 22, Hard's canyon walls r 30) never break and stop bolts and the Lance.
- Touching a rock costs a shield (3); the third ends the run. A rock passed inside the level's band round it (Easy 14 u,
  Normal 10, Hard 8, Expert 6) without touching is a near miss: it fills one of the meter's five segments. With the meter
  full, Fire fires the Lance: one beam (r 6, 720 u reach) that breaks every teal rock on its line and empties the meter.
- Easy's bolts lock onto the rock under the gold sight ring (28 u). Normal adds splits and iron; Hard turning clusters
  (iron in the ring) and iron canyons; Expert drifting rocks (arrows as they enter), a debris storm hiding the far field
  for a stretch, and the thinnest band.
- The field: 56 waves 720 u apart from 1440 u, each on a seeded waypoint line that wanders at most 30 u a wave. The
  block repeats near-miss and big-rock waves with a Lance column every tenth wave, so every dealt field holds at least 60 shards,
  20 near misses and 10 Lance breaks for a run that flies it clean.

| Part         | Max | How it pays                                            |
| ------------ | --: | ------------------------------------------------------ |
| Shards       | 100 | a straight line on shards collected, full at 60        |
| Near misses  |  40 | 2 for each rock passed close without touching, to 20   |
| Lance breaks |  30 | 3 for each teal rock a Lance breaks, to 10             |
| Untouched    |  30 | 10 for each shield still up when you fly out the field |

Untouched pays only on flying out of the field (a run whose shields go keeps none). No input scores 0; a run that
played and earned nothing scores 1.

**Proved deal**: for each level, the seeds of the 260 candidates on which the oracle (it flies the field's line, shoots
each big rock and fires the Lance at each column) scores exactly 200 through the server's grade of the dealt puzzle,
unflagged: 260 of 260 at every level (`swerve2-check` replays a sample, all of them with `CHECKS_FULL=1`).

**Skill bot** (`scripts/arcade-skill-bands/bots/swerve.ts`): the perfect tier is the oracle; the others fly the safe
line (the band plus 4 u from the near rock), move to each wave a human reaction late, fire ahead unless the big rock is
within 300 u, dodge whole rocks within 300 u, and plan a column wave without charge beside the column; a slip costs a
move or a shot. `--rev=now`, Normal, 20 seeds, median (p10 to p90): Average 132 (105 to 150), Good 174 (105 to 190),
Great 200 (175 to 200), Near-perfect 200 (200 to 200).

**Art bounds** (CLAUDE.md rule 3, `swerve2-check` section 5): the 2D rock outline swings between 0.995 and 1 of the
sim's radius (32 points; at most 1.3 px off at the ship on a 430 px phone); the 3D rock is an icosphere of detail 5
whose faces sit within ±0.4 % of the radius (about 1 px). The ship's wing tips are 9.88 u out (2D) and 9.98 u with the
bevel (3D) of the sim's 10 u ship. The rocks are squashed in depth (×0.3) in both views so a rock reads as its circle at
the ship. Display-only scenery rocks fly well outside the box (never within reach of the ship).
