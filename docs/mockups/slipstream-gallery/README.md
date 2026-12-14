# Slipstream gallery (mockups only, December 2026)

One gallery round for Slipstream, on the same rules as the Sports redesign gallery (draft PR #715,
`docs/mockups/sports-gallery/`). **Mockups only**: nothing under `src/`, `scripts/` or `supabase/` changes, the sim is
untouched, no stamp is dealt, and this branch is never merged. The game itself is on its own first-half branch
(draft PR #709). None of the mechanics below are built until Joe has picked from this gallery.

**Round 2 (Joe, 14 Dec 02:55):** the swoop and the finishes are signed off. There are no buttons now: SWING OUT and
SPRINT are gone and every control is a gesture. Covering an attack is a sideways swipe inside the window, and the
sprint is mocked up two ways side by side (A: press and hold anywhere in the lower half; B: fast alternate taps). The
red-line sprint, its legs gauge and the fade are dropped. A slim energy bar stays, and a small gesture hint shows the
first time only.

**Round 3 (Joe, 14 Dec): the look, pushed the way Downhill's round 3 was.** The camera, the swipe to cover, the swoop
and the finishes are kept. Sprint A (press and hold anywhere in the lower half, energy draining) is the pick; Sprint B
(fast taps) is dropped from the gallery. The sprint keeps the cover frame's camera distance (round 2 pulled back to
20 m), so the riders keep their size. What is new:
- **Captain Joulz on the bike:** a black suit with a gold rim light (a fresnel edge glow, as Downhill's Captain), gold
  helmet, gloves and shoes, a glowing cyan visor, a tri-spoke front wheel and a gold-rimmed disc, and a gold cape with
  the bolt pinned at his shoulders, lying along his back and streaming off it behind the saddle at speed. Nobody else
  in the pack has gold, a cape or a visor.
- **Rivals:** five team kits, each its own colours, name and number plate (ROSSO, AZUR, VERDE, NOVA, BLANC), helmets,
  and real bikes: a disc rear wheel with the team's mark, a 24-spoke or tri-spoke front wheel, chainring, chain,
  cranks and pedals turning.
- **Track:** varnished boards (fine grain, a clear coat that mirrors the roof's lights, `MeshPhysicalMaterial`
  clearcoat on a hall reflection map), the banking shading darker as it climbs so it reads as a slope, and the black,
  red and blue lines as crisp painted strips of their own.
- **Crowd:** five stepped concrete tiers with real figures near the rail (bodies, heads, arms; about one in six standing
  with arms up), waving flags on poles and 900 twinkling phone lights further up.
- **Infield:** a polished resin floor with a warm-up lane and a gold JOULZ, six team pods (mat, light pool, named back
  wall, canopy, two bikes, two coaches with a board, a rider on rollers) and a big two-sided screen showing the lap and
  the order.
- **Speed:** a radial motion blur on the boards at pace (kept off the rider and the upper screen), wind streaks in each
  draft, a bell-lap moment (the bell swings and rings, DING, the lap board turns to a gold 1, BELL LAP) and a lit finish
  line (a white band glowing on the boards, a gantry with lamps, the FINISH sign, the photo-finish post).

`slipstream.html?s=<state>` is one phone screen per state (`&t=<seconds>` freezes it). It uses three.js 0.170 and the
shared kit (`src/kit.js`, the Sports gallery's), bundled and inlined into the page by `src/build.mjs`; the font comes
from `assets/`. Nothing loads from the network. The velodrome is today's geometry (`src/lib/arcade/slipstreamView.ts`:
the 250 m oval, the 24 m bends, banked 13° on the straights and 42° in the bends, the lanes and lines) rebuilt in
three.js (`src/slipstreamScene.js`).

Pictures are in `screenshots/slipstream-gallery/` at 375×667 and 390×844 (2×). Frame strips (`*-strip.png`) show a
mechanic as five or six frames, with each frame's time under it. `today/` holds today's first-half screens (from #709).
**The contact sheet is `screenshots/slipstream-gallery/slipstream-sheet.png`**: TODAY on the left of every row, then
round 2's still (from `round2/`, the round-2 pictures as they were), then round 3's still and strip; 390×844 first, then
375×667. The bell lap is new in round 3, so its row has no round-2 picture.

## The art standard, as met here

- **Your bike is 8–10 % of the screen's width.** Today's rider is about a quarter of it. Measured with
  `src/measure.mjs` (bike and rider, `window.__riderShare`):

  | Moment (still) | 375×667 | 390×844 |
  |---|---|---|
  | Race (play, 1.4 s) | 9.2 % | 9.5 % |
  | Swoop, the dive (3.95 s) | 8.8 % | 9.4 % |
  | Cover (1.1 s) | 9.2 % | 9.5 % |
  | Missed cover (1.4 s) | 9.2 % | 9.5 % |
  | Sprint A (1.3 s) | 12.7 % | 13.7 % |
  | Bell lap (1.3 s) | 10.6 % | 11.3 % |
  | Win (2.6 s) | 8.6 % | 9.8 % |
  | Loss (2.2 s) | 8.9 % | 9.9 % |

  Round 3: the sprint now keeps the cover frame's camera distance (round 2 drew it from 20 m: 9.6 % / 10.4 %). He
  is drawn the same size as in the cover frame, but the sprint and the bell are in the last bend, where the camera
  trailing round the curve sees his bike three-quarter on, so its length adds to the width measured: Sprint A
  12.7 % / 13.7 %, the bell 10.6 % / 11.3 %. A longer distance barely helps on the bend (22 m: 10.9 %), and a camera
  straight behind him leaves the boards. Round 2's strip figures are in its own pictures under `round2/`.

  The camera pulls back a little on the banking and in the sprints, where the bike leans or rocks and so reads wider.
- **The world fills the screen** under the 52 px header, down to the controls and behind them. The two controls are
  are gestures, so nothing covers the track but the first-time hints.
- **A lit, layered background:** the wooden track with its lines, the fence boards, the stands' crowd (drawn seat by
  seat), the wall's lamps, the roof's light rows and team banners, and the hanging four-sided scoreboard.
- **No big banners over play.** There are small juice words only (IN #3'S SLIPSTREAM, PERFECT SWOOP, #4 KICKS, ON HIS
  WHEEL, SPRINT, DING, BELL LAP), kept inside the screen.
- **A slim HUD:** one strip of pills (place, lap, speed) and a slim energy bar under it. No buttons. A small gesture
  hint (one line, with the finger drawn) shows the first time each gesture is needed, and never again.
- **Designed in-world finishes before RUN BANKED.**
  - WIN: first over the line, arms up, the scoreboard 1ST, the roof's lights gold, confetti.
  - LOSS: fourth over the line, the winner's arms up ahead, you sit up head down, the scoreboard 4TH, the lights dim
    blue.
- **A reveal with a picture of the race:** the oval from above, your line cyan where you drafted and gold where you
  swooped or sprinted, a white dot for each pass. Below it are the parts (Rivals beaten 100, Slipstream 40,
  Slingshots 30, Speed 30) and Back / Play again.
- **No text cut with "…":** `src/shoot.mjs` fails a page on any console error, any text under 10 px and any ellipsis.

## The pictures

| Picture | What it shows |
|---|---|
| `slipstream-1-play` | The chase camera behind your bike in the pack. You are in #3's slipstream: the cyan draft behind his wheel is lit, with air flowing back through it. |
| `slipstream-2-swoop`, `slipstream-3-swoop-frames` (strip) | **Swoop off the banking.** In the bend, a swipe UP climbs the banking. You ride high, a little slower. Gold chevrons are painted high on the banking at the bend's exit and glow brightest at the perfect moment. A swipe DOWN as you leave the bend dives for a burst: PERFECT SWOOP, then a pass (+ SLINGSHOT). |
| `slipstream-4-cover`, `slipstream-5-cover-frames` (strip) | **Cover the attack.** #4 kicks in the outside lane (#4 KICKS). A gold ring on the track behind his wheel closes as the window runs out. A sideways swipe inside it (right here, to his side; left or right picks the side) swings you onto his wheel: ON HIS WHEEL, in his slipstream. First time: "SWIPE TO HIS SIDE BEFORE THE RING CLOSES". |
| `slipstream-6-miss-frames` (strip) | The same attack with no swipe. The ring closes (GONE) and he rides clear. |
| `slipstream-7-sprint-a`, `slipstream-8-sprint-a-frames` (strip) | **Sprint A: press and hold anywhere in the lower half.** The lower half is outlined the first time (HOLD ANYWHERE HERE, "HOLD BELOW TO SPRINT · ENERGY DRAINS"). Holding: speed rises, the energy bar drains. Let go: the sprint stops. |
| `slipstream-9-bell`, `slipstream-10-bell-frames` (strip) | **The bell lap** (round 3). The leader crosses the line: the bell swings and rings (DING), the lap board turns to a gold 1, the big screen and the scoreboard read BELL LAP, and the hint says ONE LAP TO GO · CHOOSE YOUR JUMP. |
| `slipstream-12-win`, `slipstream-13-win-frames` (strip) | **Win.** The camera ahead of you looking back at the line, then your arms up, then RUN BANKED. |
| `slipstream-14-loss`, `slipstream-15-loss-frames` (strip) | **Loss.** 4TH, the lights dimming, then RUN BANKED. |
| `slipstream-16-reveal` | The reveal: the picture of the race over the parts. |

## How the new mechanics would score, and how the deal would be proved

None is built. If Joe picks them:

**Swoop off the banking**
- Two new swipe inputs, CLIMB (only in a bend) and DIVE, each logged on its tick. Your height on the banking is an
  integer in the sim. Riding high costs a little speed.
- A dive gives a burst whose size comes from how close its tick is to the bend's exit window (integer, per-level data).
- No new part. A rival passed straight out of a swoop counts as a Slingshot (6 each, 30 max), as a pass out of a
  slipstream does today. The time gained pays through Rivals beaten and Speed. Parts stay 100 + 40 + 30 + 30 = 200.

**Cover the attacks**
- Each rival's kicks (tick and lane) are already scripted from the room seed, so they are the same for every player and
  never react to you.
- The window runs from the kick's tick for a per-level number of ticks. Each level's window is longer than the human
  limits' 0.4 s (24 ticks) plus the reach.
- A sideways swipe inside the window puts you on his wheel. The swipe is logged on its tick with its side (left or
  right); a swipe to the attacker's side covers, one to the other side or outside the window is only a lane change.
  It replaces today's SWING OUT tap, so the input count is the same.
- No new part: covering pays through Slipstream (seconds in his draft) and Rivals beaten.

**The sprint (A, Joe's pick)**
- Hold anywhere below: today's sprint rule exactly; only the input moves from a button to a press-and-hold in the
  lower half (press and release logged on their ticks). Energy drains while held, as today.
- No new part: it pays through Rivals beaten and Speed. (B, fast taps, is dropped.)

**The deal, for all three mechanics**
- The oracle plans swoops, covers and the sprint's release, and plays every dealt seed to exactly 200 through the
  server replay. Seeds it can't are dropped and the deal file is rebuilt (`--check` byte for byte), as today.
- slipstream-check gains the new rules:
  - no climb on a straight;
  - the dive window;
  - a cover only inside its window;
  - the cover swipe's side and window;
  - the rivals identical whatever the player does;
  - the readability of the dive zone and the cover ring under the human limits (0.25 s react, 0.15 s
    move).
- The bots get the new timings under those limits. Their figures are reported for each level without tuning.
- The game is not dealt yet, so this can stay `slipstreamRev 1` (there are no older runs to replay).

## Building and shooting

```bash
THREE_NODE_PATH=<folder holding three/> node docs/mockups/slipstream-gallery/src/build.mjs
```

```bash
node docs/mockups/slipstream-gallery/src/shoot.mjs [name filter]
```

```bash
python3 docs/mockups/slipstream-gallery/src/sheet.py
```

three@0.170.0 is unpacked from `npm pack three@0.170.0`. It is not a dependency, and `bun.lock` is unchanged. esbuild,
Playwright and `@napi-rs/canvas` come from the repo's `node_modules`. The sheet needs Python with Pillow.
