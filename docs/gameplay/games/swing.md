# Grappler

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `swing` | Arcade · Action | `puzzleScoreRev=3` `speedPar=1` `swingRev=20` |

> **Replaced 2 January 2027 (swingRev 24, the race through the forest).** Joe played the prototype
> ([`grappler-jan1`](../../prototypes/grappler-jan1/)) and passed it, more zoomed out. The brief is the Grappler section and “the rule for
> every race” of [`races-final-dec31.md`](../../build-dec-2026/races-final-dec31.md). **Everything below this box is the race of swingRev 21
> to 23 and before, kept for its stored rounds.** The game, as built:
>
> - A race through a forest of three heights against a 90 second clock: the treetops are fastest, the middle is steady, the floor is safe and
>   slow. 150 for reaching the flag and up to 50 for time against the course’s proved best run; short of the flag, the way gone, below 150.
> - One thumb: hold to catch the lit ring, drag down to pull the rope in, lift to let go, tap to kick off a trunk or leap off a branch.
> - The speed comes from the pump: a pull through the bottom of the swing turns into speed, one made early or late only shortens the rope.
> - A brass wheel can be gone right round, up to three times. Part of the circle turns gold, with a chime and a tap in the hand: a lift
>   anywhere in the gold throws him on, further for each turn.
> - Only the river costs time outright: all his speed and half a second on the far bank, a little longer each time, up to a second and a half.
> - Every course is made from the room’s seed, and the controls are the same on all four levels.
>
> Numbers, levels and computer players: [`swing.md`](../../arcade-standard/swing.md) “swingRev 24”.

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Arcade · Action**  
**Agreed** · 21 December 2026 · gameplay decision

## Objective

**Agreed** · Race through the jungle by carrying momentum from swing to swing. Joe reported too many rings, little need to plan and a distracting rightward skip after swings since the redesign. Prioritise smooth tracking and deliberate swings on ordinary vines. Test elastic vines only after the basic movement feels right.

## Keep

**Agreed** · **Features.** Keep sliding anchors, tree platforms, narrow gaps, the river and pterodactyl chase. Remove floating speed gates, artificial darkness and hidden stall penalties. Use swing streaks as feedback only.

## Cut

**Agreed** · Remove the rightward camera jump after release and redundant rings before judging swing depth or testing elastic vines.

## Change

**Agreed** · **Agreed camera fix · implementation outstanding** — Track forward movement smoothly through release, flight, grab and changes of section. Keep Captain Joulz generally in the left third of the screen with room to plan the next two swings. No sudden repositioning on a catch. Show the next landing and catch before commitment. Keep platforms steady when planning a launch. Do not jerk the view backwards on the return arc. Keep physics, reach, scoring and the course unchanged for this comparison. Review a continuous recording across several catches, a section boundary, a ledge and a restart before assessing spacing.

**Agreed** · Substantially reduce the number of actual catch points. Vary horizontal and vertical spacing. Keep catch targets generous. Carry momentum between swings and make shortening and lengthening the rope useful for changing the arc. Each swing should present a decision. Avoid widening every gap uniformly.

**Agreed** · Mix short rhythm sections with a high catch above a rock, a low fast release under a fallen trunk, and an occasional choice between a safe intermediate ring and a long flight to a faster landing. Reveal both options before take-off. Grabbing early takes the safe ring. Waiting until past it lets the player attempt the direct catch without an extra button.

**Agreed** · Make the release set up the next swing. Check that the direct route saves time, a mistimed swing can often recover via a lower catch, and repeated identical releases cannot clear every challenge. Compare ordinary vines first to isolate the effect of course design. Test visibly distinct elastic vines separately if they add meaningful choices.

**Agreed** · Every compulsory gap must remain achievable from its restart point, including without stored momentum. Check that the grab rule can select the intended ring and a skipped ring cannot prevent course progress. Verify a route to 200 on each deal.

## Add

| Status | Challenge | Skill to reward |
|---|---|---|
| **Agreed** | Long crossing | Build momentum before releasing. |
| **Agreed** | High catch | Release late on the upward arc. |
| **Agreed** | Low tunnel | Release early for a flatter flight. |
| **Agreed** | Rising sequence | Chain swings to reach progressively higher grips. |
| **Agreed** | Moving anchor | Predict the position of the vine at the catch. |
| **Agreed** | Narrow landing | Control speed and release precisely. |
| **Agreed** | Shortcut | Skip an intermediate vine with a well-timed swing. |

**Agreed** · **Worked example** — At a wide river crossing, the safer line takes three shorter swings. A fast line starts higher and can clear the river in one powerful swing. Mistime the launch and the player risks falling in and losing time. Show both lines early enough for the player to choose.

**Trial** · **Vines and routes.** Ordinary pendulum swings and possible elastic launches. Holding through the bottom stretches an elastic vine. Time the release for distance, height or a skip. Possible routes include high canopy launches, conventional mid-height swings, low river runs and narrow passages between ancient ruins. Rejoin at common milestones.

## Controls

**Agreed** · **Swing controls.** Hold to catch the nearest eligible vine, release to fly and swipe up or down to shorten or lengthen the rope. Desktop uses Space and up or down arrows. No extra buttons.

## Levels

**Trial** · Easy has generous reach and no chase. Normal introduces the full set of chosen mechanics and a final-quarter chase. Hard adds more moving anchors, narrower gaps and a continuous chase. Expert links demanding swings under faster pursuit.

## Scoring

**Trial** · **Race and score.** 90 seconds on identical courses with the progress strip first, then visible non-contact ghosts that never hide the next grip. First across the line wins. If nobody finishes, compare furthest progress at equivalent milestones on each path. Trial 0–149 for unfinished progress, replaced by 150 on completion plus up to 50 for speed.

## At time or failure

**Agreed** · **Recovery.** A river fall returns the player to the last successfully held vine. A failed platform section returns them to its start. The chase uses the same restart rule. Brief protection, clock running, no elimination or separate deduction.

## Open details

**Trial** · The [Action redesign](https://github.com/Joefed98/brain-blitz-duel/pull/738) introduced a separate camera for the jungle view. In the [renderer](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/src/lib/arcade/swing.renderer.ts), the view can hold still until a grab beyond 48% of the screen width, then place Captain Joulz at 20% in a single frame. A section change can reset him to 18%. Platform framing has its own rules.

**Agreed** · An isolated test of the camera function with a four-unit forward movement in a 420-unit view produced no camera shift without a catch, a 135.6-unit shift on a catch and 144 units at a section change. That is about a third of the screen in one frame in these examples. This reproduces a camera jump in code. The exact frequency on Joe’s device remains unverified.

**Trial** · The [course generator](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/src/lib/arcade/swing.ts) builds ordinary swinging stretches with three to five hooks. A press selects the nearest eligible hook in reach. A row of close rings can therefore reward repeating the same input. Removing an icon alone would leave the underlying grab point in place.

**Trial** · **Mastery test** — Aim for a section an expert can clear in three well-planned swings while a beginner needs six or seven. Treat this as a playtest example, not a mandatory ring count. Compare routes, time saved, failed catches and recovery from rest before introducing elastic vines.

**Agreed** · The race, continuous camera and tactical swinging are agreed. The following details carry forward the earlier proposal for testing. Exact timing, scoring calibration, route themes, ghost presentation and Ranked selection remain open.

## Mode fit

**Trial** · **Ranked** · Strong candidate  /  **Best fit** · Rooms  /  Momentum race with later non-contact ghosts.

**Trial** · **Mode assessment.** Strong Ranked candidate and excellent fit for Rooms, Score Attack, Weekend Cup and Knockout, subject to testing. Consider overall race representation before the final Ranked shortlist.
