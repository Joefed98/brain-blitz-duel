# Downhill gallery (mockups only, December 2026)

One gallery round for Downhill, on the same rules as the Sports redesign gallery (draft PR #715,
`docs/mockups/sports-gallery/`). **Mockups only**: nothing under `src/`, `scripts/` or `supabase/` changes, the sim is
untouched, no stamp is dealt, and this branch is never merged. The game itself is on its own first-half branch
(draft PR #707); none of the mechanics below are built until Joe has picked from this gallery.

`downhill.html?s=<state>` is one phone screen per state (`&t=<seconds>` freezes it). It uses three.js 0.170 and the
shared kit (`src/kit.js`, the Sports gallery's), bundled and inlined into the page by `src/build.mjs`; the font comes
from `assets/`. Nothing loads from the network.

Pictures are in `screenshots/downhill-gallery/` at 375×667 and 390×844 (2×). Frame strips (`*-strip.png`) show a
mechanic as five or six frames with each frame's time under it. `today/` holds today's first-half screens (from #707).
**The contact sheet is `screenshots/downhill-gallery/downhill-sheet.png`**: TODAY on the left of every row, the mockup
(still and strip) beside it, 390×844 first, then 375×667.

## The art standard, as met here

- **Captain Joulz much bigger**: 8–10 % of the screen's width is the floor; he is drawn bigger than today on every
  play screen (measured with `src/measure.mjs`, poles included):

  | Picture | 375×667 | 390×844 |
  |---|---|---|
  | Play (lean) | 12.4 % | 13.7 % |
  | Gold flag | 12.7 % | 14.0 % |
  | Pole push | 10.4 % | 11.4 % |
  | Tuck | 8.8 % | 9.8 % |
  | Loss | 13.1 % | 14.3 % |

  The camera comes in on the push and the tuck, where he stands straight or folds up and so reads narrower.
- **The world fills the screen** under the 52 px header down to the bottom: the night piste, floodlights, fir trees,
  the ridges and a moon. There are no controls on screen to stop at (every control is a gesture).
- **A lit, layered background**: snow under floodlight pools, trees and fences at the sides, ridges and sky behind.
- **No big banners over play**: small juice words only (CLEAN, GOLD +3, PERFECT PUSH, TUCK), placed above his head.
- **A slim HUD**: one strip of pills (gates, gold, speed, the TILT option) and today's slim lean bar.
- **Designed in-world finishes** before RUN BANKED: the WIN under the finish arch (a hockey stop, gold confetti, the
  timing board under par, the arch's bulbs gold); the LOSS at the 60 s buzzer (the floodlights go out bank by bank, he
  snowploughs to a stop, the board shows TIME in red).
- **A reveal with a picture of the run**: the course from above the start, his line in gold, a green mark at every gate
  passed, over the parts (Gates 130, Gold flags 30, Speed 40) and Back / Play again.
- **No text cut with "…"**: `src/shoot.mjs` fails a page on any console error, any text under 10 px and any ellipsis.

## The pictures

| Picture | What it shows |
|---|---|
| `downhill-1-play`, `downhill-3-lean` (strip) | Lean, unchanged: today's sideways drag, the finger drawn, the lean bar, through two gates. |
| `downhill-2-gold` | Passing a gold flag: its glow and GOLD +3. |
| `downhill-4-push`, `downhill-5-push-frames` (strip) | **Pole push.** While the skis run flat a ring closes on the snow round his boots on the skier's rhythm. A quick swipe DOWN as it meets the gold ring plants the poles: PERFECT PUSH (full push). The strip shows a perfect push, a late one (LATE · HALF PUSH) and a swipe once the carve has started (CARVING · NO PUSH: no ring, nothing happens). |
| `downhill-6-tuck`, `downhill-7-tuck-frames` (strip) | **Tuck.** A finger held down and still (no lean) folds him into a tuck after a short hold ring: more speed (speed streaks, a wider view), and the turn preview on the snow shows the tucked arc (gold, wide) beside the standing one (faint, tight). Sliding the finger leans and ends the tuck. |
| `downhill-8-win`, `downhill-9-win-frames` (strip) | **Win.** Through the arch, the hockey stop, confetti, UNDER PAR, RUN BANKED. |
| `downhill-10-loss`, `downhill-11-loss-frames` (strip) | **Loss.** The buzzer: TIME, the lights going out, the snowplough stop, RUN BANKED. |
| `downhill-12-reveal` | The reveal: the picture of the run over the parts. |

Lean stays as today's drag, tilt stays an option, and there are no on-screen buttons: push and tuck are gestures.

## How the new mechanics would score, and how the deal would be proved

Neither is built. If Joe picks them:

**Pole push**
- A new input kind, the swipe DOWN, logged on its tick like the lean; the sim keeps an integer rhythm beat.
- A push only counts while the skis run flat (the carve under a set integer threshold); mid-carve it does nothing.
- Its size from how far the swipe's tick is from the beat: full within a few ticks, half a little further, none beyond.
- No new part: the parts stay Gates 130 + Gold flags 30 + Speed 40 = 200. A push pays through time (Speed) and through
  reaching flags; the choice is speed now versus setting up the next gate.
- Par re-set from the oracle's line with pushes (today's par has none).

**Tuck**
- A finger held still (no lean change) for a short hold sends a tuck input; moving the finger ends it.
- Tucked: less drag (a higher top speed), a lower turn rate, all integer level data (Easy … Expert).
- No new part: it pays through Speed.

**The deal, for both**
- The oracle planner plans the pushes and tucks too, and plays every dealt seed to exactly 200 through the server
  replay; seeds it can't are dropped and the deal file rebuilt (`--check` byte for byte), as today.
- downhill-check gains the push and tuck rules (no push mid-carve, half push off the beat, the tuck's turn rate) and
  the readability check for the push ring under the human limits (0.25 s react, 0.15 s move).
- The bots get push timing and tuck under those limits, and the figures are reported for each level without tuning.
- The game is not dealt yet, so this can stay `downhillRev 1` (no older runs to replay).

## Building and shooting

```bash
THREE_NODE_PATH=<folder holding three/> node docs/mockups/downhill-gallery/src/build.mjs
```

```bash
node docs/mockups/downhill-gallery/src/shoot.mjs [name filter]
```

```bash
python3 docs/mockups/downhill-gallery/src/sheet.py
```

three@0.170.0 is unpacked from `npm pack three@0.170.0` (it is not a dependency; `bun.lock` is unchanged); esbuild,
Playwright and `@napi-rs/canvas` come from the repo's `node_modules`. The sheet needs Python with Pillow.
