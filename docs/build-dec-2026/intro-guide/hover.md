# Hover (`hover`)

Arcade · Retro · 90 s clock · Easy, Normal, Hard, Expert · written for `hoverRev` 16 and the signed December look

## 1. How to play

**Goal:** Build speed, reach the finish.

**Intro line:** Tap to rise; let go to fall.

**Controls**
- Each tap kicks the saucer up. Stop tapping and it falls.
- Swipe right along the bar at the bottom, when it is full, for a 2 s boost.

**Score well**
- Cross each gate the way its arrow points: up while rising, down while falling, sideways while level.
- The right way makes you faster and fills a quarter of the bar. The wrong way slows you down.
- Tap just as the lights go green for a flying start. A tap on red loses it.
- The narrow lane at a fork speeds you up three times as much as the wide one.

**Scoring:** Distance 150 for crossing the line. Speed up to 50, all of it at 58 s or sooner. Not finished: up to 149 for how far you flew.

**Levels**
- Easy: 3 shields, the widest openings.
- Normal: 2 shields, smaller openings.
- Hard: 1 shield, narrower openings, stronger currents, stricter level flight.
- Expert: no shields, the narrowest openings, the strongest currents.

**On a computer:** Space, Up or W to rise, Right or D to boost.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: Help line "Barriers": the level gate shows a sideways arrow now.
   - Old: "Barriers: arrows up mean cross while rising, arrows down while falling, two level bars while flying nearly level. The right motion makes you faster and fills a quarter of the energy bar; the wrong one slows you down."
   - New: "Barriers: an arrow up means cross while rising, down while falling, sideways while flying nearly level. The right motion makes you faster and fills a quarter of the energy bar; the wrong one slows you down."

**Checked against:** `src/lib/arcade/hoverRace.ts` (`HOVER_RACE_LEVELS`); the look branch's `hoverRace.tsx`, `hoverRace.renderer.ts` and build sheets.

## 2. Intro demo

Normal deal, about 18 s, then loops. The three red lights come first, then the 90 s race.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Start | Three red lights, then green. The thumb taps on green and the saucer jumps ahead | Tap as the lights go green | 4 |
| 2. Rise and fall | The first gate shows an up arrow: taps take it through climbing. The second shows a down arrow: the thumb lifts and it falls through | Follow the arrows | 4 |
| 3. Fly level | At a sideways arrow, small quick taps hold it level as it crosses. The bar gains a quarter | Sideways means fly level | 3 |
| 4. Boost | A fourth good gate fills the bar. The thumb swipes right along it and the saucer races ahead | Bar full? Swipe right along it | 4 |
| 5. A hit | The saucer clips a wall. One ring goes from around it and it flies on | A hit costs a shield | 3 |

Hard and Expert add: nothing new to learn. Forks and currents are on every level; the help covers them.

**Needs:** one new recording on `hoverRev` 16. Stages 1 to 4 can be one take, as the first three gates are always up, down and sideways; stage 5 is a separate clip. There is no bundled demo today; the intro shows a still. The demo draws the thumb mark and swipe trail; play does not.

## 3. Rules page lines (`docs/gameplay/games/hover.md`)

None.

## For Joe

Nothing.
