# Slipstream gallery (mockups only, December 2026)

One gallery round for Slipstream, on the same rules as the Sports redesign gallery (draft PR #715,
`docs/mockups/sports-gallery/`). **Mockups only**: nothing under `src/`, `scripts/` or `supabase/` changes, the sim is
untouched, no stamp is dealt, and this branch is never merged. The game itself is on its own first-half branch
(draft PR #709). None of the mechanics below are built until Joe has picked from this gallery.

`slipstream.html?s=<state>` is one phone screen per state (`&t=<seconds>` freezes it). It uses three.js 0.170 and the
shared kit (`src/kit.js`, the Sports gallery's), bundled and inlined into the page by `src/build.mjs`; the font comes
from `assets/`. Nothing loads from the network. The velodrome is today's geometry (`src/lib/arcade/slipstreamView.ts`:
the 250 m oval, the 24 m bends, banked 13° on the straights and 42° in the bends, the lanes and lines) rebuilt in
three.js (`src/slipstreamScene.js`).

Pictures are in `screenshots/slipstream-gallery/` at 375×667 and 390×844 (2×). Frame strips (`*-strip.png`) show a
mechanic as five or six frames, with each frame's time under it. `today/` holds today's first-half screens (from #709).
**The contact sheet is `screenshots/slipstream-gallery/slipstream-sheet.png`**. TODAY is on the left of every row, with
the mockup's still and strip beside it, 390×844 first, then 375×667. The sprint's row puts version A beside version B.

## The art standard, as met here

- **Your bike is 8–10 % of the screen's width.** Today's rider is about a quarter of it. Measured with
  `src/measure.mjs` (bike and rider, `window.__riderShare`):

  | Moment (still) | 375×667 | 390×844 |
  |---|---|---|
  | Race (play, 1.4 s) | 9.1 % | 9.4 % |
  | Swoop, the dive (3.95 s) | 8.8 % | 9.5 % |
  | Cover (1.1 s) | 9.2 % | 9.5 % |
  | Missed cover (1.4 s) | 9.1 % | 9.4 % |
  | Sprint A (1.3 s) | 9.6 % | 10.4 % |
  | Sprint B (1.45 s) | 8.6 % | 9.4 % |
  | Fade (2.1 s) | 8.3 % | 9.0 % |
  | Win (2.6 s) | 8.6 % | 9.8 % |
  | Loss (2.2 s) | 8.8 % | 9.9 % |

  Sprint A at 390×844 is 0.4 points over the band. In the strips a few frames sit outside it: the swoop's first frame
  (0.3 s, high on the banking) 10.4 % / 11.1 %, the win's 1.0 s frame 9.7 % / 11.1 % and its last frame (3.8 s, RUN
  BANKED, arms up) 13.5 % / 15.4 %.

  The camera pulls back a little on the banking and in the sprints, where the bike leans or rocks and so reads wider.
- **The world fills the screen** under the 52 px header, down to the controls and behind them. The two controls are
  slim and see-through.
- **A lit, layered background:** the wooden track with its lines, the fence boards, the stands' crowd (drawn seat by
  seat), the wall's lamps, the roof's light rows and team banners, and the hanging four-sided scoreboard.
- **No big banners over play.** There are small juice words only (IN #3'S SLIPSTREAM, PERFECT SWOOP, #4 KICKS, ON HIS
  WHEEL, CLEAN BURST), kept inside the screen.
- **A slim HUD:** one strip of pills (place, lap, speed), a slim energy bar under it, and SWING OUT and SPRINT as slim
  controls at the bottom (today's big buttons, slimmed down).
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
| `slipstream-4-cover`, `slipstream-5-cover-frames` (strip) | **Cover the attack.** #4 kicks in the outside lane (#4 KICKS). A gold ring on the track behind his wheel closes as the window runs out, and SWING OUT lights gold. A tap inside it swings you onto his wheel: ON HIS WHEEL, in his slipstream. |
| `slipstream-6-miss-frames` (strip) | The same attack with no tap. The ring closes (GONE) and he rides clear. |
| `slipstream-7-sprint-a`, `slipstream-8-sprint-a-frames` (strip) | **Sprint, version A (today's):** hold SPRINT. Your energy drains, your speed rises, and you pass riders. |
| `slipstream-9-sprint-b`, `slipstream-10-sprint-b-frames` (strip) | **Sprint, version B (the red line):** holding SPRINT builds speed and heats your legs (the LEGS gauge beside the button: blue, then the gold zone, then red). Let go in the gold for a CLEAN BURST. |
| `slipstream-11-fade-frames` (strip) | Version B held into the red: LEGS GONE · FADE. You sit up and the riders ahead ride away. |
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
- A SWING OUT tap inside the window puts you on his wheel in his lane, so it is the existing input with a timing rule.
- No new part: covering pays through Slipstream (seconds in his draft) and Rivals beaten.

**The sprint**
- **A, today's:** unchanged, with no new rule.
- **B, the red line:**
  - Heat is an integer that rises each tick SPRINT is held and cools after release.
  - Letting go with the heat in the gold zone (per-level data, for example 660–860 of 1,000) gives a burst for a set
    number of ticks.
  - Past 1,000 the legs go, and your top speed is cut for a set number of ticks.
  - No new part: it pays through Rivals beaten and Speed.

**The deal, for all three**
- The oracle plans swoops, covers and (for B) the release, and plays every dealt seed to exactly 200 through the
  server replay. Seeds it can't are dropped and the deal file is rebuilt (`--check` byte for byte), as today.
- slipstream-check gains the new rules:
  - no climb on a straight;
  - the dive window;
  - a cover only inside its window;
  - B's gold zone and fade;
  - the rivals identical whatever the player does;
  - the readability of the dive zone, the cover ring and the legs gauge under the human limits (0.25 s react, 0.15 s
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
