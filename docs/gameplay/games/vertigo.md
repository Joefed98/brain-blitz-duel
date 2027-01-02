# Vertigo

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `vertigo` | Arcade · Action | `puzzleScoreRev=3` `speedPar=1` `vertigoRev=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Arcade · Action**  
**Agreed** · 21 December 2026 · gameplay decision

> **Superseded for new rounds, 31 December 2026.** Vertigo is now the rolling race Joe agreed in
> [races-final-dec31.md](../../build-dec-2026/races-final-dec31.md) (`vertigoRev` 4; `vertigoRev` 5 since 2 January 2027, with levels that
> really differ): a 90 second clock, weight and drift, kerb shots,
> spin in the air, the slab's underside, three heights. No boost, gems, crumbling tiles or moving platforms. Its rules and numbers are
> in [the scoring page](../../arcade-standard/vertigo.md#vertigorev-4-the-rolling-race-31-dec-2026). What follows is `vertigoRev` 1 to 3,
> kept for their stored rounds.

## Objective

**Agreed** · Race a metal ball along a suspended track in a green setting (the hero and the setting: Joe, 22 December 2026). The ball rolls forward, its rotation matching its speed, leans into bends, and hops with a squash on take-off and landing, its shadow staying on the track beneath it (Joe, 23 December 2026). First through the finish gate wins. Keep the 45-second limit. The skill is holding a fast line through bends and choosing when to risk the edge for a boost or a shortcut.

## Keep

**Agreed** · **Handling** — Keep the steering-only launch, increasing forward speed and outward drift through bends. Steer into turns. Keep narrow glass bridges, sweeping bends, crumbling tiles, moving platforms and gaps. Time a hop from solid ground to clear a gap, escape a weak tile or jump over a moving platform. Riding the platform is also possible.

## Cut

**Agreed** · No contact or rival interference with boosts, branches or landing surfaces.

## Change

**Agreed** · **Route choice** — Split and rejoin the course. Offer a wider, longer route and a shorter narrow route with collapsing sections. Occasionally offer an elevated shortcut that needs a precisely timed boosted jump. Keep an accessible route for a racer without a boost. Use gems as visible guides to racing lines and shortcuts. Remove gem collection from the scoring and perfect-run requirements.

**Agreed** · **Example** — A rival takes the wide bend. With one cell left you can boost on the approach and hop onto the high bridge to pass them, or take the longer bend and keep the cell for the finish. A missed jump can cost the lead, with time left to recover.

## Add

**Agreed** · **Boosts** — Start with one cell and store up to three. Ride an amber edge strip on the ground for 0.6 seconds to earn a cell, once per strip. Spend a cell for 1.5× speed for 1.6 seconds. Boosts cannot overlap. Preserve the choice between spending now and saving a cell for a boosted jump.

## Controls

**Agreed** · **Steering** — The ball rolls forward automatically. Drag left or right anywhere on the play area to steer relative to the thumb. Tap to hop and flick up to boost. A thumb still held down can flick again without lifting, and a second thumb can tap to hop or flick to boost while the first keeps steering. There is no control strip (Joe, 23 December 2026). On desktop use left and right arrows or A and D, Space or up arrow to hop, and Shift or W to boost.

**Trial** · **Drag numbers** (Joe, 23 December 2026) — The ball follows the thumb at the old strip’s rate, about 128 px from centre to edge on Normal. A boost needs a flick of 26 px up within 150 ms, more up than across. A tap is under 10 px and 260 ms. They sit together as `VG_DRAG` in `src/lib/arcade/vertigoSteer.ts`.

**Agreed** · **Tilt** (Joe, 22 December 2026) — On a phone, tilt left or right to steer, with drag kept as a choice. With tilt on, tap anywhere on the play area to hop and swipe up to boost. The boost cells stay visible, small. The first run on a phone asks once, Tilt or Drag, and remembers the answer. The game menu and Settings change it. The angle the phone is held at when the player taps is straight. If the phone gives no motion, steering falls back to drag and says so. Tilt sends the same steering input as the drag, so no rule, score or stamp changes. Desktop is unchanged.

**Trial** · **Tilt mapping** — Nothing inside 2° of straight, then in a straight line to full steering at 22°. A full tilt moves the steering target 96 sim units a tick, the hero’s own fastest sideways step. Level holds the line. Joe tunes these on his phone.

## Levels

**Agreed** · Keep the existing difficulty progression as the starting point. Branch layouts and the exact frequency of elevated shortcuts still need testing.

| Status | Level | Current baseline |
|---|---|---|
| **Trial** | Easy | Wider decks, at least two gaps, glass and a few weak tiles. Gentle bends, two splits and no moving platform. |
| **Trial** | Normal | Glass on a bend, a moving platform, tiles and a gap. |
| **Trial** | Hard | Two moving platforms, glass and tiles on bends, stronger drift and narrower decks. |
| **Trial** | Expert | Fastest course, tightest turns, narrowest glass, two moving platforms, more weak tiles, the longest gap and three splits (two at every other level). |

## Scoring

| Status | Decision | Rule |
|---|---|---|
| **Agreed** | Race placing | First verified crossing wins. Finishers place in time order. Rank unfinished racers by progress at the 45-second buzzer. A finisher leaves rivals free to continue. |
| **Agreed** | Completion | 150 points for reaching the gate. Scale unfinished progress below 150. |
| **Agreed** | Speed | Up to 50 points for finishing quickly. No speed points on an unfinished run. |
| **Agreed** | Perfect run | Finish at or faster than the validated full-speed score target for that deal. Maximum 200. Race times determine places even if several players score 200. |
| **Agreed** | Superseded | Retire the previous 120 for distance, 40 for gems and 40 for pace. Retain the old rules for historical replays. |

## At time or failure

**Agreed** · **Recovery** — A fall returns the racer to the last checkpoint after a two-second recovery penalty. The race clock keeps running. Remove immediate elimination on falling. Count the recovery time once. A fall during the final two seconds may leave no time to resume.

## Open details

**Trial** · **Starting physics for testing** — The development version has a 40-tick launch, a 48-tick hop and eight ticks of grace on weak tiles at 60 ticks per second. Forward speed rises 20% by the gate. Check the handling on the new routes and touch controls before final tuning.

**Agreed** · **Stamp and courses** (Joe, 23 December 2026) — Drag from anywhere is `vertigoRev` 3. The recorded input, the track, the speeds and the scoring are `vertigoRev` 2’s, and rounds dealt on 1 or 2 keep the strip and their scores. A course is dealt only if 200 is proved on it through the server replay both by drag and at tilt’s steering pace: 258 courses on Easy, 259 on Normal, 253 on Hard and 219 on Expert.

**Agreed** · **Later stamp** (Joe, 23 December 2026) — The ball’s weight and momentum are not built. They wait until Joe has played this version.

**Agreed** · **Open for testing** — Compare progress at equivalent points between each split and rejoin so the longer road cannot inflate a racer’s position. Set the exact progress and speed curves, checkpoint spacing, first recovery point, whether recovery resets active boost or stored cells, and how to stop a recovered player earning the same strip twice. Decide how to treat falls in progress at expiry, equal progress, simultaneous gate crossings and contact with the gate on the final tick.

**Trial** · **Validation** — The [development report](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/docs/arcade-standard/vertigo.md) found that staying in the centre and timing jumps never achieved 200 on the tested original courses. Repeat that test under the new scoring. Compare immediate boosts, saved boosts and alternative lines. Test whether a clean shortcut earns meaningful time, whether one fall leaves a realistic comeback and whether the fastest route is readable before committing. Use a fresh gameplay stamp. Prove a human-feasible 200 for every new deal through server replay.

## Mode fit

**Trial** · **Ranked** · Strong candidate  /  **Best fit** · Knockout  /  Branching aerial race with later ghosts.

**Agreed** · **Ghosts** — Everyone starts together on the same seeded course, with identical branches, weak tile locations, strips, platform timings and hazards. When supported, rival ghosts race in real time. They cannot collide, consume another player’s boosts or change another player’s track. Check that they leave landing points, splits and edge strips visible on a phone.

**Trial** · Exceptional for Rooms and Knockout, excellent for Score Attack and a strong Ranked candidate. Final selection remains open. Use non-contact racing throughout.
