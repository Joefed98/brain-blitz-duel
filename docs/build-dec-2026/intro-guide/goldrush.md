# Gold Rush (`goldrush`)

Arcade · Retro · 90 s clock · Easy, Normal, Hard, Expert · written for `goldrushRev` 3 and the signed December look

## 1. How to play

**Goal:** Dig out gems and bring them back to the depot.

**Intro line:** Flick and hold to dig; tap TNT to blast rock.

**Controls**
- Flick anywhere to dig that way. Keep your finger down to keep digging.
- Tap the dynamite button, bottom right, to leave TNT where you are. Move away: it blows in 3 s.
- Stuck? Hold the blue arrow, bottom left, for 2 s to go back to the depot. You lose your load.

**Score well**
- Gems score only when you drive them back to the depot. Your load shows above the digger.
- Green is worth 2, blue 6, pink 15 and gold 30. The best lie deepest.
- Your own tunnels are quicker than fresh soil, so go home the way you came.
- Leave time for the drive home. Anything still aboard at the end is lost.

**Scoring:** One part: a point for every point of gem value brought back to the depot, up to 200.

**Levels**
- Easy: 60 rows deep, three open routes, 5 TNT.
- Normal: 80 rows, two routes, two walled pockets of gold, 3 TNT.
- Hard: 90 rows, one route, three walled pockets, one with a double wall, 3 TNT.
- Expert: 100 rows, one route, three walled pockets, the most rock, 2 TNT.

**On a computer:** arrows or WASD to dig, Space for TNT, hold R to go back to the depot.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

None: today's lines are right.

**Checked against:** `src/lib/arcade/goldrush2.ts`, `goldrushSwipe.ts`; the look branch's `goldrush2.tsx`, `goldrushDeep.renderer.ts` and build sheets (Depth text top left, dynamite button with a dot for each charge, blue arrow button).

## 2. Intro demo

Normal deal, about 17 s, then loops. Joe settled the controls: flicks, with TNT bottom right.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Dig | A thumb flicks down from the depot and stays down. The digger cuts through the first layer, then the thumb slides sideways and it turns | Flick and hold to dig | 4 |
| 2. Bank a gem | It drives over a green gem and the 2 shows above it. It goes back up its tunnel to the depot and the score goes up by 2 | Gems score at the depot | 5 |
| 3. Use TNT | Beside a rock, the thumb taps the dynamite button. The digger backs off, the fuse runs 3 s and the rock is gone | Tap TNT, then move away | 5 |
| 4. Falling rock | A rock above the tunnel shakes. The digger moves out from under it and the rock drops | A shaking rock will fall | 3 |

Hard and Expert add: a pocket with a double wall, which takes two blasts. The demo leaves it out.

**Needs:** one new recording on `goldrushRev` 3, cut together from clips of one Normal run. There is no bundled demo today; the intro shows a still. The demo draws the thumb mark and swipe trail; play does not.

## 3. Rules page lines (`docs/gameplay/games/goldrush.md`)

None.

## For Joe

Nothing.
