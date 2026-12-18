# Home Run (`homerun`): first gallery

Sports. Coming back as a 3D night ballpark where the controls carry the game (Joe's decision, 18 Dec 2026). Proposed on a
new stamp (`homerunRev` 7); rev 1 to 6 rounds replay and score exactly as today (`docs/arcade-standard/homerun.md`).

[Contact sheet 390 × 844](sheet-390x844.png) · [Contact sheet 375 × 667](sheet-375x667.png) · [8 s clip](clip.mp4) ·
frames in [390x844/](390x844/) and [375x667/](375x667/)

## What exists today

rev 5 (rev 6 on level deals): one innings, 117 s, up to 40 seeded pitches. A swipe swings (its direction aims), leaving
a pitch takes it; balls, strikes, walks and three outs; Contact or Power locked at the release; seven fielders who shift
each pitch; singles to home runs from where the ball lands. Drawn in 2D from behind the plate (navy batter, night
ballpark). Kept: the innings and the count, the swipe to swing, Contact and Power, the shifting field, the navy batter
and the night park. New: 3D, the pitch read (seams and spin shown in a lens as it leaves the hand), lit gaps between
fielders, a shift per batter shown on a radar, and contact that places the ball.

## Rules

- One innings: three outs or 120 s. A seeded run of pitches, the same for every player in a room.
- **Read the pitch**: as the ball leaves the hand a lens beside the pitcher shows its seams turning. The seam pattern
  and spin say the kind (four-seam fastball: tight backspin, a fine blur; curveball: a red dot of topspin, tumbling;
  slider: a tilted dot; changeup: slow, open seams). Easy and Normal name it; from Hard the lens is gone and you read
  the seams on the ball itself.
- **Swing or take**: a swipe swings, its direction aims (pulled to left field, pushed to right). Leaving it alone takes
  the pitch. Ball, strike, foul and walk as today; three strikes an out, four balls a walk.
- **Contact places the ball**: the swipe's timing against the plate tick and its direction set the line; Contact gives a
  wide window and a line drive, Power a narrow window and carry to the wall. A perfect tick goes exactly where you aimed.
- **Gaps and the shift**: each batter the seven fielders shift (seeded, shown on the radar before the first pitch). The
  gaps between them are lit on the grass. A ball landing in a gap is a hit; landing in a catch area is an out.
- Runners advance by the hit's bases as today; runs score on the bases diamond in the count board.

Every rule is integer and on the sim tick (CLAUDE.md rule 1): the pitch's kind, spin and path are fixed by the plan;
the lens is drawn from the plan, never from the render.

## Controls (phone)

The controls bar holds a two-way Contact | Power switch (44 px targets) and the swipe pad beside it: "Swipe to swing".
The hint underneath reads "Swipe towards a gap to aim. Leave it alone to take." Swipe up and across the pad: its
direction is the aim, its moment the timing; no swipe is a take. Easy adds a timing ring that closes on the plate.
Computer: drag the same way; C and P switch, Space swings straight.

## Scoring (200)

| Part            |     Max | How it pays                              |
| --------------- | ------: | ---------------------------------------- |
| Runs (core)     |     100 | straight line, full at 10 runs           |
| Home runs       |      30 | 10 a home run, up to 3                   |
| Gap hits        |      30 | 6 a hit landing in a lit gap, up to 5    |
| Good eye        |      20 | 4 a taken ball outside the zone, up to 5 |
| Perfect contact |      20 | 5 a perfect-tick hit, up to 4            |
| **Total**       | **200** |                                          |

A home run or a gap hit also counts its runs in the core, so a feature never costs core. No input scores 0. To be
proved: a flawless innings (ten runs, three home runs, five gap hits, five good takes, four perfect swings) reaches 200
on every dealt deal through the server replay (Joe's standing rule), before any build is approved.

## The signature mechanic

**Reading the spin, then placing the ball in a gap.** The lens shows the seams turning as the pitch leaves the hand;
you decide swing or take from what you see, then aim the swipe at a lit gap in this batter's shift. The count is the
pressure: two strikes and you must protect, three balls and the pitcher must come to you.

## Levels

| Level  | What it adds                                                                                                        |
| ------ | ------------------------------------------------------------------------------------------------------------------- |
| Easy   | Fastballs and changeups only; the lens names every pitch; a timing ring closes on the ball; a wide perfect window   |
| Normal | Curveballs join; the fielders shift for each batter (pull, straight or oppo); the lens still names the pitch        |
| Hard   | Sliders join and pitches tunnel (the same release, then they split); no lens: you read the seams yourself           |
| Expert | A late-dropping splitter; the pitcher changes his arm slot; a deeper shift and a centre fielder who climbs the wall |

Each step adds a thing to read (a new pitch, tunnels, a changing arm slot, a deeper shift), not only a faster pitch.

## Joe's eight points

1. **Easy to learn, hard to master**: swipe or leave it; mastery is reading spin and placing a ball into a moving gap.
2. **Mechanically distinctive**: the spin lens plus gaps between shifted fielders; no other Joulz game asks you to read
   a ball's rotation.
3. **Skill not luck**: every pitch seeded and shown, every shift on the radar before the pitch; the same swipe on the
   same tick always gives the same hit.
4. **Harder levels add complexity**: new pitches, tunnels, no lens, a changing arm slot and a deeper shift.
5. **Satisfying to improve at**: laying off a slider for ball four and splitting the gap for a double feel earned.
6. **Replayable**: a new pitch run and new shifts each deal; the count makes every at-bat different.
7. **Visually distinctive yet Joulz**: a floodlit 3D park, the count board and radar in Joulz chips; gold only for the
   perfect tick, the home run and the score.
8. **Competitively engaging**: full counts, runners on, the last out; a home run with two on swings a room.

## Risks

- The swing must feel superb on a phone: the swipe-to-plate latency (6 ticks today) and the swipe's aim need Joe's
  device test before anything else.
- The lens could become a crutch that replaces watching the ball; from Hard the lens is gone, so the real ball
  stays the thing to watch.
- Round 1 drew the ball 1.8× to read on a phone, which broke the bounds rule (CLAUDE.md rule 3). Round 2 draws it at
  the sim's size; growing the sim's ball is proposed under Round 2.
- 3D on low-end phones: the 2D renderer stays as the fallback (docs/three-engine.md), with the gaps and the lens in 2D.
- Score proof: Expert's splitter, arm slot and wall-climbing fielder must still allow a 200 on every dealt deal.

## Look

Night park under four light towers, two tiers of lit fans, a padded wall marked 375, 400, 375, the "Joulz Park"
scoreboard. The batter keeps navy (#7). Gaps glow cyan on the grass; the radar shows the shift as dots in a fan. Win: a
fastball over the centre-field wall, fireworks over the stands, the scoreboard flashing gold. Loss: a called third
strike with the bases loaded, the lights dim under a red edge. The reveal is a spray chart of every ball you hit.

The pictures are three.js scenes drawn live in headless Chromium (the gallery's `source/`), not the build.

## Round 2 (Joe's notes, 18 Dec 2026)

Joe: polish only, and draw the ball at its sim size; if it is then too small to read, say so and propose growing the
sim's ball.

**The ball's sim size.** The sim's pitch is `pitchR(1) = 6.5` px at the plate (`homerun.renderer.ts`), against a strike
zone 92 px wide (`HOMERUN_ZONE_X0..X1` in `homerun.ts`), in the 390 × 720 world. It is 1.3 px at release. So the ball's
radius is 0.0707 of the zone's width. This scene's zone is 0.46 m wide, so the ball is now drawn at 0.0325 m
(`SIM_BALL_R`), 0.88× a real baseball. Round 1 drew it at 1.8× a real ball, about twice the sim. Batted balls in
flight are sized to the sim's own px (6.5 shrinking to 1.2, ×1.3 on the outfield) at the camera's distance.

**On a 390 × 844 screen** the zone projects to 48 px wide, so the ball is 3.4 px in radius (about 7 px across) as it
crosses the plate, and about 1.9 px (4 px across) halfway in. On 375 × 667 it is 2.7 px at the plate. The live game's
homerunRev 4+ view draws it at a similar size: 6.5 × HV_NEAR_K (0.59) = 3.8 px at the plate.

**Does it read?** As a moving white dot, yes. As a ball whose seams and spin you can read, no. At 4 to 7 px the seams
are below one pixel, so "read the pitch by its seams" rests entirely on the lens close-up. The lens is gone from Hard
on, which leaves only the ball's path and its break.

**Proposal (for a new homerunRev, not drawn here):** grow the sim's ball, not the art. Set `pitchR(1)` to about 11 px
(1.7×) and `pitchR(0)` to about 2.2 px. Widen the contact test's height tolerance (`HOMERUN_SWEET_PX`,
`HOMERUN_V3_SWEET`) by the same 4.5 px, so the drawn ball and the box that is hit stay within 2 px of each other
(CLAUDE.md rule 3). It is a gameplay change: it needs its own stamp, a legacy replay of older revs, and a fresh
proof of 200 on every dealt deal. Until then the gallery draws the ball at the sim's size.

What else changed (polish, no redesign):

- Each pitch leaves a short wake in its own colour (fastball white, curve red, slider cyan, changeup green, splitter
  gold). The wake is an effect behind the ball, not part of it, and it gives the eye the line the dot is on.
- A soft halo about 9 px round a batted ball in flight, so the gold trail ends somewhere. It is a glow, not the ball's
  edge.
- A cool rim light on the batter, so the navy kit lifts off the dirt.
- The lit gaps between fielders are brighter (0.4, and 0.7 for the gap the ball is going into).

Still open: the ball-size proposal above, and whether a coloured wake is fair to show on Hard and Expert, where the
pitch is meant to be read without help.

## Signed off (Joe, 18 Dec 2026)

Joe signed off this gallery after round 2. These rules apply when the game is built (in a new session):

- **Finish edges:** gold for every win, red for every loss. The family-colour win edge is dropped.
- **Reveal strip:** the score shows "of 200" under the number (stacked), so the longest tier word ("Supercharged") fits
  beside a full-size Breakdown at 375 (`reveal-strip-proof.png` in the gallery root).
- **Build fix:** grow the sim's ball on the new stamp (`pitchR(1)` to about 11 px, `pitchR(0)` to about 2.2 px) and widen the contact tolerance (`HOMERUN_SWEET_PX`, `HOMERUN_V3_SWEET`) by the same amount, so drawn ball and collision stay within 2 px (bounds rule). Older stamps replay and score exactly as before, and the new stamp needs a fresh proof that a flawless run reaches 200 on every dealt deal.
