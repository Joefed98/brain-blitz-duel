# Swerve

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `swerve` | Arcade · Action | `puzzleScoreRev=3` `speedPar=1` `swerveRev=3` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Arcade · Action**  
**Agreed** · 21 December 2026 · gameplay decision

> **Replaced 31 December 2026 (swerveRev 6, the space race).** Joe: “Swerve does not work as designed. It becomes a race, and the gun
> goes.” The brief is [`races-final-dec31.md`](../../build-dec-2026/races-final-dec31.md), the drawings are in
> [`mockups-dec-2026/races/swerve/`](../../design/mockups-dec-2026/races/swerve/). **Everything below this box is the shooter of
> swerveRev 2 to 5, kept for its stored rounds.** The race, as built:
>
> - A third-person race through deep space against a 90 second clock. No gun, no pickups, no shields. 150 for finishing and up to 50 for
>   time against the course’s proved best run; short of the finish ring, the way flown, below 150.
> - The left thumb points the nose. The right thumb is the engine: hold it to fly, lift it to drift. A flick of the right thumb sideways
>   rolls, up flips and down boosts.
> - Engine on, the ship comes round to its nose slowly. Engine off, it keeps its way and speed and the nose swings free. Lift, swing and
>   press again is the flip and burn, the tightest way round a corner.
> - A roll goes through a gap too thin for the wings and a flip goes over a ridge. Close to rock they pay speed; in the open they cost it.
>   Close passes fill the boost.
> - A hit takes all the speed and holds the ship for half a second, a quarter more each time, up to a second and a half.
> - Every course is made from the room’s seed: arcs, needles, switchbacks, ridges, wells, forks and more, in a new order and shape, with
>   more than one way through. Nothing but rock stops the ship.
>
> Numbers, levels and computer players: [`swerve.md`](../../arcade-standard/swerve.md) “swerveRev 6”.

> **Trial** · 2 January 2027 · Levels that really differ (swerveRev 8), after the ranked review found the level changed little. The same race; Easy is more
> open, and Hard and Expert are longer courses with eight and nine formations, so a harder level leaves less time to spare. Numbers:
> [`swerve.md`](../../arcade-standard/swerve.md) “swerveRev 8”.

> **Changed 26 December 2026 (swerveRev 5, the next gameplay batch).** The gun now fires by itself from the first tick, four shots a
> second, straight ahead, and there is no Fire button. **This replaces the “Hold Fire” agreement below** (Change: Lance change;
> Controls: Fire; the two buttons in Controls: Lance). The second thumb has one button, the Lance: larger, where Fire was. What stays:
> only the player’s own press spends the charge. New rules: a beam pays for what it cuts at once (1, 3, 6 or 10 for one, two, three,
> four or more teal rocks), touching a rock empties the charge as well as costing a shield, and the parts are Shards 80, Near
> misses 50, Lance breaks 50 and Untouched 20. Numbers and bot figures: [`swerve.md`](../../arcade-standard/swerve.md) “swerveRev 5”.
> The rest of this page still stands.

## Objective

**Agreed** · Keep the 60-second spaceship shooter from [the comeback build](https://github.com/Joefed98/brain-blitz-duel/pull/765), included in [the combined draft](https://github.com/Joefed98/brain-blitz-duel/pull/769). Fly close to danger to charge the Lance, aim shots to clear a route and fly through the resulting shards. The old five-lane coin game is retired. The motorbike proposal was dropped.

## Keep

**Agreed** · **Teal asteroids** — Ordinary bolts destroy small rocks. Large ones split into two drifting pieces from Normal up. On Easy they shatter immediately. A Lance destroys a large teal rock without creating two new hazards.

**Agreed** · **Iron** — Unbreakable. Iron blocks shots and stops a Lance beam. Steer around it. A pass close enough to a rock without touching it earns a near miss and fills one charge segment. A collision costs one of three shields. Losing the third ends that run. Earned points remain.

## Cut

**Agreed** · Remove automatic Lance spending and the old lane-collection format.

## Change

**Agreed** · **Lance change** — Five near misses fully charge one beam. Give the Lance its own deliberate input on mobile and desktop. Holding ordinary Fire must let the player keep shooting while saving a full charge. Only the player’s Lance input spends it. Break every teal rock in line within reach until iron blocks the beam. The older rule automatically spent the charge on the next shot.

## Add

**Agreed** · **Explosive asteroids** — Add occasional orange rocks. Shoot one at the right moment to trigger a chain reaction among nearby targets. Keep the colour and shape distinct from teal and iron. Agree the blast radius, how it affects other orange rocks, the ship and shards, and which breaks count towards the Lance award after testing.

**Agreed** · **Final storm** — From **Trial** 45 seconds until the buzzer, combine dense formations, moving asteroids and opportunities to line up several targets with one Lance. Keep the threats readable and leave meaningful points available for a late comeback. Scale the pressure by difficulty. Preserve an escape path.

**Agreed** · **Example** — With a full charge, keep firing at a single teal rock and steer towards its shards. Wait until a column of rocks clears the iron before tapping Lance. A well-timed shot at an orange asteroid offers a second way to open a route.

## Controls

**Agreed** · **Flight** — The ship flies forward automatically. Drag anywhere to steer horizontally and vertically. The ship follows the thumb’s relative movement within the flight area. Desktop arrow keys move the steering target. Keep the same seeded field, timing and scoring opportunities for every player.

**Agreed, replaced on 26 December 2026 by the gun that fires by itself (see the top)** · **Fire** — Hold Fire with the other thumb or hold Space on desktop. Keep the ordinary straight shots at four per second. Collect shards by flying through the cloud after a rock breaks. The current build gives three shards for a large rock and two for a small one.

**Agreed** · **Lance** — Tap the blue button, or press Space, Shift or L on desktop. The ring round it shows the charge, one part for each near miss. A press before it is full does nothing.

## Levels

| Status | Level | **Trial** · starting behaviour from revision 3 |
|---|---|---|
| **Trial** | Easy | Aim assistance, large rocks shatter and the widest near-miss allowance of 14 simulation units. |
| **Trial** | Normal | Aim manually. Large rocks split, iron blocks shots and near misses allow ten units. |
| **Trial** | Hard | Rotating clusters, iron canyons and eight units for near misses. |
| **Trial** | Expert | Drifting rocks with direction warnings, rotating clusters, debris obscuring the far field and a six-unit near-miss allowance. |

## Scoring

| Status | Component | Maximum | **Trial** · revision 3 targets before recalibration |
|---|---|---:|---|
| **Agreed** | Shards collected | 100 | **Trial** Scale proportionally to 150 shards flown through. |
| **Agreed** | Near misses | 40 | **Trial** Scale proportionally to 30 close passes. |
| **Agreed** | Lance destruction | 30 | **Trial** Scale proportionally to 24 teal asteroids broken directly by a beam. |
| **Agreed** | Remaining shields | 30 | **Trial** Ten per remaining shield, paid only when the ship flies out at 60 seconds. |
| **Agreed** | **Total** | **200** | **Trial** Meet all three action targets and finish with three shields. |

**Agreed** · **Keep the four weights. Retune the targets.** No new points category for explosions. Preserve the existing zero for no input and minimum one for a played run. Compare individual scores in parallel. Other players continue if a ship loses its last shield. Two perfect runs awarded at the buzzer tie. Measure that frequency before selecting this for Ranked.

## At time or failure

**Agreed** · Losing the last shield ends that run with earned points. Award remaining shields only on flying out at the buzzer.

## Open details

**Agreed** · **Why the controls change** — In the [revision 3 simulation](https://github.com/Joefed98/brain-blitz-duel/blob/8b4fba8aa63985c8c986169c7b3a31e3671ec3ab/src/lib/arcade/swerve2.ts), steering followed the same planned perfect route on each of the 260 Normal deals. Holding Fire continuously produced a median of 160. Pausing fire to save charged shots for planned opportunities produced 194. Precisely timed shooting produced 200. Continuous fire spent 1,195 of 1,239 beams without breaking a rock. These are controlled simulations of the previous controls, not scores from human players or tests of the new design.

**Agreed** · **Why the targets change** — The reference runs filled all three non-shield scoring components after 40.13 seconds. Test that the final storm rewards skilled decisions even for players who flew the first 45 seconds exceptionally well. Check that always shooting orange rocks cannot dominate the game. Compare touch and keyboard use while steering, firing and activating the Lance. Decide the exact control placement and key binding, simultaneous impacts and final-tick collection. Use a new gameplay stamp and preserve earlier replays. Prove 200 on each updated deal and test human feasibility.

**Agreed** · **Visual follow-up** — Compare the [play frames](https://github.com/Joefed98/brain-blitz-duel/blob/27c477cbbc4c6d94730605deb90c0267f3ab813d/docs/mockups/comebacks-build-1/swerve/sheet-390x844-a.png) and [level frames](https://github.com/Joefed98/brain-blitz-duel/blob/27c477cbbc4c6d94730605deb90c0267f3ab813d/docs/mockups/comebacks-build-1/swerve/sheet-390x844-levels.png) with the signed gallery. Give asteroids a rugged, irregular appearance while keeping collision edges honest. Brighten the engine trails and extend the distant belt with layers of smaller rocks so the ship looks immersed in a deep field. Keep approaching threats clear. Review new screenshots before visual sign-off.

## Mode fit

**Trial** · **Ranked** · Strong shooter candidate  /  **Best fit** · Score Attack  /  Parallel asteroid fields.

**Trial** · Strong Ranked shooter candidate alongside Iron Wall. Final selection remains open. Use identical independent fields. No live attacks or shared pickups agreed. Test Score Attack and simultaneous Rooms with major rival events in the feed.
