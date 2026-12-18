# Crazy Golf: the signed Sports redesign (gallery #715 round 3), built Dec 2026

Branch `claude/affectionate-davinci-bqok2k` (after Curl Champ). Rules, parts and proofs in full:
`docs/arcade-standard/minigolf.md` "golfRev 5". Check lines held for Joe: `docs/sports-build-dec-2026/check-lines.md`
"Crazy Golf (golfRev 5)".

## What was built

- **Sim stamp golfRev 5** (`src/lib/arcade/minigolf.ts`, holes `src/lib/arcade/minigolfHolesV5.ts`): **landing
  surfaces** a chip can land on (absorb: stops dead; spring: a high hop along its heading that clears the low walls,
  the windmill and the castle, the **shortcut**; deflect: a kick along the plate's arrow), drawn as exactly their sim
  circles; a putt rolls over them unchanged. The redundant obstacles cut (`V5_CUTS`). Integer, seeded, fixed-tick as
  before. golfRev 1–4 replay and score exactly as before (40 golfRev 4 runs, ten a level, recorded on main bf811eed:
  `scripts/fixtures/minigolf-v4-legacy.json`).
- **Par from strong play**: `scripts/minigolf-holes-bank-v5.ts` proves every hole at every level with the shot oracle
  (pads included) and plays each hole 5 times a level with the skill-band elite held to `HUMAN_LIMITS`; par = the
  elite's median, never below the proven best, at most 6. 358 of 360 holes kept (`minigolfHolesBankV5.server.ts`,
  witnesses `scripts/fixtures/minigolf-holes-witness-v5.json`, elite runs `scripts/fixtures/minigolf-elite-pars-v5.json`).
  Average par Easy 3.26, Normal 3.22, Hard 3.29, Expert 3.44 (best routes 2.35–2.41).
- **Deal**: rooms and practice deal golfRev 5 at every level (`pickMinigolfHolesV5`); a new era pin `minigolfPreSig`
  (and `minigolfPreD6`, `d6PreLevels`) deals golfRev 4 / 3 exactly as before.
- **3D view** (`src/lib/three/games/minigolf3d.ts`, cameras `minigolf3dLayout.ts`, registered in `THREE_VIEWS`): a
  procedural port of the mockup's evening course (sun low behind the course, violet fill, lamp posts and party bulbs,
  red and white windmill sweeping its doorway, castle with gate, torches and blue roofs, trees, the landing pads), the
  low strike camera behind the ball with the gold putter, the high follow camera while rolling, the plan camera high
  behind the tee squared to the hole, the win camera low by the cup. Off by default like every 3D view (`?3d=minigolf`
  in development, `THREE_ENGINE_GAMES` to switch on). The 2D renderer (`minigolfV5.renderer.ts`, golfRev 3's art
  under its fixed camera with the pads, the preview and the same HUD) is the fallback.
- **Signed HUD in both views** (`drawMinigolfHudV5`): HOLE n OF 5 · PAR p chip top left, STROKE n of N top right, the
  44 px MAP button under it (a live mini-map; tapped, the plan opens across the width over the dimmed view, the button a
  cross, "TAP OUTSIDE TO CLOSE"), the plan alone for 2 s at each hole start then shrinking into the button, stroke 1's
  line and a pulsing ring on the ball in the plan, the POWER meter on the right (green to red, % and a white tick at the
  last putt's power), the aim preview (putt dots to the first bounce with a gold ring; chip arc with its gold landing
  ring; Hard and Expert a share and no ring), "DRAG BACK · LET GO TO PUTT / CHIP", the Putt / Chip switch at the bottom
  (in the world, shown only while aiming), juice words on props (BANK!, THROUGH!, LOOP!, SHORTCUT!, STUCK!, KICK!), the score card
  between holes (par and strokes, birdies gold, bogeys ringed red, to par).
- **Finishes in-world** (both views): win, the ball rolls in and drops, "IN!", the flag waves, the last hole's
  "HOLE 5 · EAGLE · 4"-style chip, then the small RUN BANKED pill ("5 of 5 holed · −5"; no score); loss, the last stroke
  stops, the ball greys (matte), the STROKE chip turns red, "STROKE LIMIT", RUN BANKED. Hold 3.4 s.
- Help text (`instructions.ts`), the game guide and practice stamps regenerated; live bands on golfRev 5's spec; the
  skill-band bot plays golfRev 5 (chips onto pads); a self-replay entry `minigolf/v5` and one replay-runs fixture run
  appended; the arcade-standard entry moved to golfRev 5.

## The stamp, parts and proofs

| Part | Max | Server count |
| --- | --- | --- |
| Holes (core) | 120 | 24 a hole holed; an unfinished hole up to 20 by closeness |
| Par | 40 | 8 a hole at par or better (par = the strong player's score), falling to 0 at the stroke limit |
| Under par | 20 | full at `underFull` holes under par: Easy 2, Normal 3, Hard 2, Expert 1 |
| Speed | 20 | all five holed: full by Easy 60 s, Normal 55 s, Hard 50 s, Expert 40 s, 0 at the buzzer |

Proofs: `crazy-golf-v5-check` (6753 checks: legacy identity of the 40 golfRev 4 runs; every bank witness and the par
rule; **every dealt course scores exactly 200 through the server replay**, 120 seeded deals a level at every level
plus the fallback draw; parts sum to 200; pad unit tests; the cuts; determinism), `three-minigolf-check` (26688 checks:
the ball within 2 px of its collision circle through the 3D cameras at 375×667 and 390×844, worst 0.18 px over 5143
placements; walls worst 0.00 px over 19122; observe-only; no `three` outside `src/lib/three`), arcade-standard-check's
golfRev 5 entry, self-replay `minigolf/v5`.

### Keep / cut / change (every golfRev 4 extra)

Kept: the chip (now also the way onto the pads), windmills, castles, tunnels, loops, water and sand, the levels, Under
par, **Speed** (Joe's 18 Dec message names only the redundant obstacles). Changed: Par is the strong player's score (so
it and the stroke limit par + over move); Hard and Expert keep their two extra hazards. Added (the signature): landing
surfaces and the spring shortcut. Cut: the redundant boulders, bunkers and swells in `V5_CUTS` (ten templates).

## Sheets (`screenshots/sports-build-dec-2026/minigolf/`)

Each sheet has the signed round-3 mockup frame at the left and the build (3D, then the 2D fallback) beside it, at
390×844 and 375×667: `minigolf-hole-start-*` (plan alone), `minigolf-shrink-*` (plan shrinking into the button),
`minigolf-start-strip-*` (mockup strip, 3D and 2D under it), `minigolf-aim-*`, `minigolf-chip-*`, `minigolf-map-*`,
`minigolf-win-*` and `minigolf-loss-*` (finish, then RUN BANKED), `minigolf-signature-*` (the score card and a pad
landing; no round-3 frame), `minigolf-levels-*` (Easy..Expert, 3D aim). Taken with
`bun scripts/shots/minigolf-v5-shots.ts` on the dev server (headless Chromium, software GL); the start strip on
Playwright's virtual clock, the rest in real time from a dev warp (`devWarp`, development only) into proven runs. The
header is today's shared header: the signed header (#739 B) and reveal (#745 B) are PR #760's.

Re-shot after Joe's review of #764 (every sheet, both sizes): aim, chip, hole start, shrink, start strip, map, win,
loss, signature and levels. The loss runs are now the witness's strokes with the holing putt played short. Each frame
comes from a fresh practice deal, so the holes and numbers differ between sizes and between 3D and 2D; in the
signature sheet the 3D "score card" and "chip onto a landing pad" frames caught the next hole's plan rather than the card
and the landing (the burst's frame picker, unchanged).

## Joe's review of #764 (Crazy Golf notes 4–7; display and layout only)

The sim, scoring, stamp (golfRev 5) and every check line are unchanged; the bounds rule still holds (three-minigolf-check).

4. **The ball is never hidden.** The tip and the Putt / Chip switch stay where the mockup has them (the tip
   `MG5_TIP_FOOT` = 106 world px above the view's foot, the switch 16 css px above the world box's foot); the cameras
   keep the ball clear above them while aiming (Putt and Chip aim from the same camera):
   - 3D: the aim camera keeps the gallery's place (1.9 m behind, 0.95 m up) and is pitched down only as far as needed so
     the drawn ball's foot stands `MG5_TIP_GAP` (8 world px) above the tip's top on the canvas it is drawn on
     (`mg3dAimPitch`, solved on the sphere's own screen box; the view passes where the world box lies in its canvas).
     The roll starts from that same view.
   - 2D: golfRev 5's own 2D camera (`mg5Camera2D`) fits the hole into the view above the tip's band, so the ball anywhere
     on the fairway is above the tip and the switch (golfRev 3/4 keep `minigolfCamera`).
   - Proof: three-minigolf-check part 4, on every aiming state of the proven runs (four levels, two courses each) at
     375×667 and 390×844 as the stage lays them out (measured in Chromium: the 3D canvas over the arena slot, 375×599 and
     390×776; the world box 324×599 at x 25 and 390×720 at the top; the switch 108×52): the ball's screen box overlaps
     neither the tip's box (taken across the full width) nor the switch's, in 3D and in 2D. Worst: 8.0 px clear (3D),
     35.8 px (2D). With the pitch switched off the same assertion fails (195 states at 390×844).
5. **The lit night course** (3D plan, hole start and every 3D frame; ported from golfScene.js `buildCourse`): a night
   sky (navy to a violet horizon, stars; no sun disc or orange band), dark lawn round the course (no brown margin), a
   path along each long side, lamp posts (3 m, glowing globes with halos, a warm pool of light on the ground under each)
   between the fence and the paths, strings of gold, pink, cyan and green bulbs sagging from post to post, the
   neighbouring holes beyond the paths, and a wood of 52 trees along both sides and behind the cup. Posts, globes,
   pools, bulbs, trunks and crowns are instanced (one draw call each), the strings one line set; the lights are unlit
   materials, so they glow in the software tier too. The key light is a warm floodlight from beyond the course.
6. **Win**: the gallery's big numbered flag (a 1.5 m pin, a 0.55 × 0.36 m gold cloth with the hole's number) at every
   hole, its cloth turned to the camera each frame (read square on at the win, never mirrored); the win camera at
   2.5 m, a little higher, aimed just to the right of the pin so the whole flag is in the frame. **RUN BANKED pill**:
   it now comes at 1.9 s (win) / 1.3 s (loss) and fades in over 120 ms with its words, so it is whole for most of the
   3.4 s hold even when a slow frame starts the finish's clock late (the 3D win had been caught mid-fade, a blank-looking
   outline). Every finish (2D and 3D, win and loss) ends on the filled pill; nothing else draws a pill there.
7. **Loss**: the camera stands high behind the ball (at least 4.6 m up, the gallery's 5.9 m pose) on the line from the
   ball to the cup and draws back until the ball, the cup, the flag's top and the bunker nearest the cup (within 3 m)
   are all inside the frame (three-minigolf-check part 4 proves it on runs lost on the last hole at every level). The
   sheets' loss run is now the mockup's: the witness's strokes on the last hole with its holing putt played short (the
   power cut that leaves the ball nearest the cup), not feather putts from the tee.

## Every difference from the mockup (after the review fixes)

1. **Header**: today's shared header, not #739 B (PR #760's job).
2. **Below the world**: at 390×844 a ~25 px strip of the 2D scene's brick shows under the 3D canvas; at 375×667 about
   30 px. The mockup's 3D scene runs to the screen's bottom.
3. **Putt / Chip and the tip** sit in the world box, about 70 px higher at 390×844 than the mockup's (the mockup's are at
   the screen's foot); at 375×667 about where the mockup has them. The switch is the design-system Segmented control
   (navy, blue ring), not the mockup's own pill.
4. **Aim camera**: pitched a little further down than the mockup's (more felt, the horizon and props higher in the
   frame) so the ball clears the tip; the ball is smaller on screen than the mockup's and sits a little higher. The
   putter is a slimmer navy shaft whose gold head hides under the ball (the mockup's head shows big below the ball).
5. **2D fallback**: the hole is fitted above the tip's band, so it is drawn a little smaller than before and leaves an
   empty band of terrace at its foot (the mockup has no 2D frame).
6. **Night course**: the props round the hole are the mockup's, but the hole's own box is wider and shorter than the
   mockup's long lane, so the lamps stand at its corners and middles (three or four a side), not along a long avenue;
   the wood is denser close behind the castle in the low view than the mockup's; no moon or sun.
7. **Neighbouring holes**: plain felt lanes with a striped tunnel each, cut by the frame's edges; the mockup's have
   walls and more props.
8. **Plan at hole start (3D)**: no pulsing ring on the ball (the 2D plan has it); the plan is squared to the hole's box
   and seen from a little lower and nearer, so the hole fills more of the frame and the trees show only at the top.
9. **Map (open)**: stroke 1's line is missing in the warped shots (the trail is kept by the stage as it plays; a warp
   skips it); in play it is drawn.
10. **Landing pads**: not in the mockup at all (the signature is new): absorb as dark violet rings, spring as orange and
    white rings, deflect as a gold plate with its arrow.
11. **Chip**: the arc's dots are cream, and in 3D its gold landing ring can sit behind a wall from the low camera.
12. **Win**: the camera is low by the cup from the side the ball came (the first side clear of walls), so the
    background differs hole to hole (a castle wall, the fence, trees); the RUN BANKED pill carries "n of 5 holed · to
    par", not a score.
13. **Loss**: when the last stroke stops far from the cup the frame draws back to hold the ball and the cup, so the
    flag and the bunker are smaller than the mockup's close frame; where the hole has no bunker within 3 m of the cup
    none is framed. The mockup's loss is a wider plan of the whole hole (both walls and the castle wall at the tee); the
    build's is closer and angled along the ball-to-cup line.
14. **Score card and pad frames**: no mockup frame (round 1's card was the reference).
15. **2D loss**: the 2D fallback has no finish camera; it shows the whole hole from above with the ball near the cup,
    not the mockup's close frame (the mockup has no 2D frame).
16. **Frame time of the night course**: not measured against the old scene on this machine (see the checks below);
    the dressing is instanced (about 10 extra draw calls plus one halo per lamp and two point lights outside the
    software tier).
17. **Numbers** (score, par, strokes, holes) differ: the build's frames come from real proven runs on random practice
    deals.

## Decisions (Joe travelling; the option closest to the mockup)

1. One new stamp golfRev 5 for par, pads, shortcuts and cuts.
2. Par = the elite's median over 5 runs, never below the proven best, at most 6; stroke limit stays par + the level's
   over (Easy 4, Normal 3, Hard 3, Expert 2).
3. Figures `MG_V5_FIGURES`: underFull Easy 2, Normal 3, Hard 2, Expert 1; fullBy 60/55/50/40 s.
4. Speed kept (see above).
5. Pads: absorb by the cup, spring before the first splitting wall (the shortcut), deflect between tee and opening; a
   spring hop clears everything but the outer fence.
6. Hard and Expert keep their extra hazards; the preview shows Hard 45 %, Expert 25 % of the line and no ring.
7. The 3D view is a procedural port (no .glb), off by default (`?3d=minigolf`), like the other 3D views.
8. The intro demo stays a golfRev 4 run (its demo rule plays golfRev 3 / 4); the check's line is held (alternative noted).
9. `d6PreLevels` also implies the pre-signature deal (older eras deal as before).
10. Card shows through the hole's pause + 1.4 s, then the plan 2 s and a 0.7 s shrink.
11. Putt / Chip sits in the world over the view and shows only while aiming; on the turned desktop board it stays in
    the footer (landscape-check).
12. The tip stays up while the shot is drawn back (the mockup's aim frame shows it with the meter at 63 %).
13. The plan camera is squared to the hole's box; the win camera searches the first angle whose eye stands clear of
    every wall; the loss camera looks from the ball along the way on.
14. The open map panel is shortened so "TAP OUTSIDE TO CLOSE" sits clear above the switch; the dim covers past the
    world box.
15. `devWarp` reads its warp lazily at the stage's start (development only) for the sheets.
16. The 2D hole picture cache keeps three paintings and the plan paints at a fixed scale (display only), so the plan
    no longer repaints the course every frame (it had dropped the 2D frame time to ~400 ms: arcade-play-check).
17. Live bands moved to golfRev 5's spec; bands not re-measured beyond the bot's probe.
18. Not regenerated: the tile and poster (the tile is a hand-made state).
19. Sheets: no throwaway merge of PR #760.
20. (Review of #764) The ball is kept clear by the cameras, not by moving the tip and switch: the mockup has them at
    the screen's foot, and moving them below the world box would cross the bottom-clearance rules; the 3D aim camera is
    pitched only as far as needed, the 2D camera fits the hole above the tip.
21. (Review) The big flag stands at every hole (the mockup's pin is 1.5 m in every frame), its cloth always turned to
    the camera, so the number is never read mirrored.
22. (Review) The RUN BANKED pill comes earlier (1.9 s win, 1.3 s loss) with a 120 ms fade, the hold unchanged at 3.4 s.
23. (Review) The loss camera holds at least 4.6 m up (above the lamps' strings of bulbs, which it otherwise passed
    through) and frames the nearest bunker within 3 m of the cup.
24. (Review) The night look keeps the felt as bright as before (the floodlight and the sky fill), so the hole reads as
    the mockup's lit course rather than a dark one.

## Checks run locally (on this branch; "main" = /home/user/mainwt at bf811eed)

**After Joe's review of #764** (notes 4–7, on this tree): **pass**: crazy-golf-v5-check (6753), three-minigolf-check
(27871, with the new ball-clear and loss-framing assertions; `repeat-check` 10/10), minigolf-check (1534),
arcade-play-check (minigolf, warm dev server: frame 17.2 ms, the default 2D view), bottom-clearance-check (minigolf),
arcade-device-bottom-check (minigolf, all 6 configurations), arcade-fx-check (203385), design-lint-check, tsc. No check
line, threshold or fixture changed. 3D frame time: the play check drives the default (2D) view; a hand probe of the 3D
view under software GL (SwiftShader, DPR 2, the full tier) read about 300–365 ms a frame, which is the software
rasteriser, not a phone; an A/B against the old scene could not be completed (the shared dev servers were killed for
memory mid-run), so the 3D frame cost on a phone is for Joe's device test.

Before the review:

The held lines are in `check-lines.md`. New checks were run 10 times (`repeat-check`: crazy-golf-v5-check 10/10,
three-minigolf-check 10/10).

**Pass**: crazy-golf-v5-check, three-minigolf-check, minigolf-check, minigolf-sync-check, crazy-golf-v3-check,
arcade-self-replay-check (minigolf, minigolf/v3, minigolf/v4, minigolf/v5 entries), arcade-fx-check, arcade-play-check
(minigolf, against a warm dev server), arcade-device-bottom-check (minigolf), bottom-clearance-check (minigolf),
landscape-check, standard-live-check, skins-check, results-addup-check, game-guide-check, arcade-help-bands-check,
arcade-score-bands-check, level-clocks-check, design-lint-check, no-side-effect-imports-check, server-task-check,
category-pool-check, empty-sports-runs-check, round-max-check, sound-manifest-check, cosmetic-redraws-check,
sports-sprites-check, public-ids-check, practice-switch-check, sound-retheme-check, reveal-score-check,
three-tilt-browser-check, sports-overhaul-fx-check, theme-check and no-wrap-check (filtered to `golf`), tsc.

**Fail only on a held line** (each passes with its held lines applied on a scratch copy): arcade-standard-check
(Curl's and Crazy Golf's roster lines), three-tilt-check (the six-view line), d6-sports-levels-check (52 of 154),
crazy-golf-demos-check (1 of 15).

**Fail on main too (same failures)**: d6-normal-stamps-check, deal-identity-check (main 81 of 202; branch 86 of 204,
the extra lines are the new era pin), hud-bands-check, arcade-review-fixes-check, arcade-phone-notes-check,
retro-summary-check, replay-check, room-practice-grade-check.

**Fail from Curl Champ** (held in its section): skins-replay-check, skins-default-check.

arcade-play-check (minigolf) failed first at ~400 ms a frame: the 2D plan picture repainted the whole course every
frame (the hole cache held one painting and the plan's scale evicted the view's). Fixed (decision 16): 16.7 ms.
