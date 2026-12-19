# Curl Champ: the signed Sports redesign (gallery #715 round 3), built Dec 2026

Branch `claude/affectionate-davinci-bqok2k`. Rules, parts and proofs in full: `docs/arcade-standard/curling.md`
"curlRev 5". Check lines held for Joe: `docs/sports-build-dec-2026/check-lines.md` "Curl Champ".

## What was built

- **Sim stamp curlRev 5** (`src/lib/arcade/curling.ts`): the red team throws seeded reds between your stones (the
  signature mechanic: its whole path is shown for 1 s, then it slides through the same physics); sweeping is taps on the
  ice (input kind 3, carry and straighten; side brushing is gone); parts Stones 150 + Takeouts 50 (Red ring and Holding
  shot cut). Integer, seeded, fixed-tick as before. curlRev 1–4 replay and score exactly as before (36 curlRev 4 runs
  recorded on main bf811eed, `scripts/fixtures/curling-v4-legacy.json`).
- **Deal**: rooms and practice deal curlRev 5 from new proven banks at every level (`curlingBankV5.server.ts`, Normal
  60 of 70; `curlingLevelBanksV5.server.ts`, Easy, Hard and Expert 30 of 34 each); every witness scores exactly 200
  through `replayCurlingRun` at its level.
- **3D view** (`src/lib/three/games/curling3d.ts`, layout `curling3dLayout.ts`, registered in `THREE_VIEWS`): a
  procedural port of the mockup's scene: the throw camera low behind the stone, the stands lit beyond the house with a
  crowd drawn seat by seat from a seed per stand, the cut to the overhead house camera, counting stones ringed gold,
  Captain Joulz (jointed, black lacquer with gold piping, cloth-sim cape pinned at the shoulders, gold gloves and boots,
  cyan visor) sliding out with the stone, broom out, letting go. Off by default like every 3D view (`?3d=curling` in
  development, `THREE_ENGINE_GAMES` to switch on). The 2D renderer stays the fallback.
- **Signed HUD in both views** (`drawCurlingHudV5`): STONE n/8 chip, house inset top left (tap to aim), the POWER bar
  down the right with its gold HOUSE zone and mark, the short dotted aim line, In / Out / Throw along the bottom (only
  while aiming), the red's path and a red "RED TO THROW / RED THROWS, n LEFT" chip on the red team's turn, tap ripples,
  "TAP FAST AHEAD OF THE STONE" and a green CARRY chip while sweeping.
- **Finishes in-world** (`drawCurlingFinishV5`, `drawCurlingEndV5`, both views): win, the house lit gold under your
  counting stones, a gold pool under each, "SHOT!" and "END n COUNTING"; loss, red rings glow round the reds holding
  shot, your stones dim and grey, "END RED HOLDS SHOT"; an empty house "END HOUSE EMPTY"; each ends on the small RUN
  BANKED pill (no score in it) 1.5 s into the 2.8 s hold. No banner over play (the old "SHOT STONE!" final is dropped on
  curlRev 5; the small TAKEOUT! and ON THE BUTTON! words stay, under the top row).
- **Review fixes (Joe's review of #764, Dec 2026; display only, no sim, scoring or stamp change)**: 1. the 3D win rings
  the counting stones in solid gold (a band with a darker rim, drawn over the light pools); 2. no finish shows a blank
  or see-through pill: the END chip and RUN BANKED pill come in solid with their words, rising into place; 3. the
  Captain holds the stone to 0.9 s (the mockup's release), the throw camera aims 0.4 m past the stone during the slide
  so his trailing boot stays in, and after the release he fades out before any part of him reaches the frame's edge
  (proved by the new `three-curling-captain-check`). Re-shot: the slide, throw strip (with a release-window row,
  0.95–1.4 s), win, loss and signature sheets.
- Help text (`instructions.ts`), level lines (`levelNotes.ts`), the score row (`scoreRowParts.data.ts`), the game guide
  and practice stamps regenerated; the sound observer's "ooh" now fires only for a red leaving the house (a thrown red
  starts off the house); the skill-band bot plays curlRev 5 (taps, its own banks); a self-replay entry and one
  replay-runs fixture run appended; the arcade-standard entry rewritten for curlRev 5.

## The stamp, parts and proofs

| Part | Max | Server count |
| --- | --- | --- |
| Stones | 150 | each stone's closeness where it comes to rest, only if nearer the button than every red in the house; full at 95 closeness points (Easy 60) |
| Takeouts | 50 | every red of the end (placed and thrown) out of the house at the end, shared evenly |

Proofs: `curling-v5-check` (1065 checks: legacy identity of 36 curlRev 4 runs, all 150 bank witnesses at 200 through
the server replay at their levels, rooms deal only bank sheets on curlRev 5, the parts, taps, the red team's
determinism, counts, timing and aim), `three-curling-check` (119958 checks: every stone's drawn footprint within 2 px of
its collision circle through the throw and house cameras at the 3D canvas of 375×667 and 390×844, worst 0.42 px over
105457 placements; the view only reads the state; no `three` outside `src/lib/three`), `bun scripts/curling-bank.ts
--rev=5 --check`, arcade-standard-check's curlRev 5 entry (60 perfect runs), the self-replay entry `curling/v5`.

### Keep / cut / change (every curlRev 4 extra)

Kept: Stones by closeness and the count rule (core 150), the power bar with its HOUSE zone and mark, the start slide,
In / Out, the aim line (now short and dotted), the levels. Changed: Takeouts 20 → 50 and the thrown reds count (the
signature: answer each red); sweeping → taps on the ice; the house inset → top left, tap to aim; reds → 1–2 placed and
the rest thrown during the end. Cut (points only, nothing to do): Red ring (20) and Holding shot (10); side brushing
(replaced by taps; not in the mockup).

## Sheets (`screenshots/sports-build-dec-2026/curling/`)

Each sheet has the signed round-3 mockup frame at the left and the build (3D, then the 2D fallback) beside it:
`curling-aim-*` (mockup "upgrade"), `curling-slide-*`, `curling-throw-strip-*`, `curling-win-*`, `curling-loss-*`, plus
`curling-signature-*` (the red team's turn and tap sweeping; no round-3 frame), `curling-levels-*` (Easy..Expert, 3D
aim). Each at 390×844 and at 375×667. Taken with `bun scripts/shots/curling-v5-shots.ts` on the dev server (headless
Chromium, software GL): the slide strip on Playwright's virtual clock (each frame the moment it names), the rest in real
time from a dev warp into a proven run (a 3D shot takes about a second in software GL, so the aim/sweep frames are
picked from what landed). The header in every sheet is today's shared header: the signed header (#739 B) and reveal
(#745 B) are PR #760's, not merged here, and no throwaway merge was made for the sheets.

Re-shot after Joe's review of #764 (the three display fixes): `curling-slide-*`, `curling-throw-strip-*` (now with a row
for the release window, 3D +0.95 … +1.4 s, `--slide-ms=`), `curling-win-*`, `curling-loss-*` and `curling-signature-*`
(its 3D frames are on the throw camera, which now aims 0.4 m past the stone during the slide). `curling-aim-*` and
`curling-levels-*` are unchanged (the aim camera did not move).

## Every difference from the mockup

1. **Header**: today's shared header, not #739 B (red countdown) — PR #760's job; the game sits in the standard frame so
   it applies unchanged.
2. **Below the world (390×844)**: the 3D canvas covers the 390×720 world box only; under it the 2D scene's near house
   shows in a strip of about 60 px, and the In / Out / Throw row sits on the world's bottom edge, about 57 px higher than
   the mockup's (arcade-play-check needs a touch below the world to land on the slot, not a button). The mockup's 3D scene
   fills the screen and its row sits at the screen's bottom. At 375×667 the row is where the mockup has it.
3. **Sides at 375×667**: the world box is 333×615 there, so ~21 px strips each side show the 2D scene (crowd and sheet
   edge) next to the 3D canvas; the mockup is full width.
4. **Power bar**: shorter (512 world px; the mockup's runs nearly to the button row) and filled from the bottom to the
   set weight in a green → gold → orange gradient; the mockup draws a dark track above the set mark. Our gold HOUSE zone
   box is a faint outline on the fill; the HOUSE chip sits a little lower.
5. **House inset**: stones drawn at the inset's true scale (small dots) where the mockup draws large gold and red discs;
   our inset adds the gold target cross.
6. **Throw camera**: during the slide it aims 0.4 m past the stone (the mockup's 0.25 m), so the stone and Captain
   sit about 25 px further left than in the mockup's 0.1 / 0.5 / 0.9 s frames (room for his trailing boot); from the
   release it eases behind the stone exactly as the mockup's does.
7. **Aim line**: our dots are brighter and run a little further up the sheet.
8. **Out button**: a more transparent navy than the mockup's grey when not selected.
9. **Stone size**: stones are drawn at the sim's exact radius (bounds rule); the mockup drew them 1.35× (`STONE_SCALE`),
   so at the house camera ours look smaller.
10. **Captain after the release**: he holds the handle to 0.9 s as in the mockup strip; after it the camera easing in
    behind the stone swings him toward the right edge, so he fades out (see-through for about 0.1 s, gone by about
    1.05 s) before any part of him reaches the frame's edge. The mockup's strip has no frame between 0.9 and 1.4 s, where
    he is already gone.
11. **Travel chips**: "TAP FAST AHEAD OF THE STONE" (bottom) and the inset stay up during the throw; the mockup strip
    shows only the STONE chip.
12. **Win**: the counting stones carry solid gold rings in both views (3D: a gold band with a thin darker rim, a little
    wider than the mockup's, since our stones are smaller); our gold wash over the house is softer than the mockup's
    orange-gold button glow (in 3D the button stays plain red under white-gold pools); the score does not count up in
    the world (the header shows the score; the RUN BANKED pill carries "n counting · end won", never the score).
    The END chip and the RUN BANKED pill rise 8 px into place solid where the mockup fades them in (a half-faded dark
    pill over white ice read as an empty grey pill).
13. **Loss**: ours dims your stones and rings the reds that are nearer than all of yours, as drawn; RUN BANKED reads
    "red holds shot".
14. **The red team's turn** has no mockup frame: in 3D it plays on the house camera (the path ribbon and its end ring
    appear as the red approaches); in 2D on the long sheet.
15. **Score / STONE numbers** differ from the mockup's (96, STONE 5/8): the build's frames come from real proven runs.

## Decisions (Joe travelling; the option closest to the mockup)

1. Taps replace side brushing entirely (the mockup has no side brush); a brush stroke on curlRev 5 is dropped and the run
   flagged. Taps count anywhere on the ice (the ripple is drawn where the finger lands).
2. Tap tuning: +100 a tap to a 240 cap, full at 200 (about seven taps a second), 12 % less slowing and 40 % less curl at
   full.
3. The red team: Normal 1 red placed + 3 thrown (after your 1st, 3rd and 5th stones); Easy 1 + 2 (after 2nd, 4th, wider
   band); Hard 2 + 3; Expert 2 + 4 (after 1st, 3rd, 5th, 6th). Reds are thrown from the centre line with a broom within
   ±200 cm; a wide Easy spot can land up to ~30 cm inside where the broom limit binds (tested in curling-v5-check).
4. The red's path shows for 1 s (60 ticks), then it slides at 3× speed (about 1 s for a draw), unswept; throws sent
   meanwhile are ignored.
5. Parts Stones 150 + Takeouts 50; Red ring and Holding shot cut and folded into closeness / the count rule. A red not
   yet thrown is not counted as out.
6. 3D is a procedural port of the mockup (no .glb), off by default (`?3d=curling`), like the other 3D views.
7. The world is 390 × 720 on curlRev 5 (display only; registered as Curl Champ's play view in `ARCADE_PLAY_VIEWS`, its
   effects-layer entry left on curlRev 4's spec so the moments rows keep their event order); In / Out / Throw sit along
   the world's bottom edge, 52 px up (never in the slot below a shorter world), and show only while aiming.
8. Aim is through the inset only on curlRev 5 (the far-house drag is off: the far house is tiny on the throw camera).
9. The red team's turn and both finishes use the overhead house camera.
10. An empty house at the end reads "END HOUSE EMPTY".
11. Finish hold 2.8 s (the mockup's), RUN BANKED from 1.5 s; the score is not repeated in the world. The END chip and
    RUN BANKED come in solid with their words (rising 8 px), never as a see-through pill (Joe's review of #764, fix 2).
12. The small fx words (ON THE BUTTON!, TAKEOUT!) sit at a fixed spot under the top row on curlRev 5 (the cameras move
    the house); the "SHOT STONE!" final banner is dropped (the in-world SHOT! replaces it).
13. The Captain lets go at 0.9 s, the mockup's RELEASE (display only; the stone's run in the sim is unchanged). After
    it he falls back no further than he sat holding the stone, and fades out with time (1.0–1.35 s) and sooner as his
    outline nears the frame's edge (over his last 36 px to a 14 px margin), so he is never drawn across it; the throw
    camera aims 0.4 m past the stone during the slide (the mockup's 0.25 m) to keep his boot in at both sizes (Joe's
    review of #764, fix 3). Changing the camera was preferred to changing his slide, which is the mockup's.
14. The bot sweeps with a burst of taps while a stone runs short; no side bend. Bands not re-measured (a 4-sheet probe:
    weak 25–78, average 71–98, good 89–182, great 117–165, elite 142–184, perfect 200).
15. The arcade-standard entry is rewritten for curlRev 5 (the brief asks for it); its roster pin is held for Joe.
16. Not regenerated: the tile and poster (`tile-scenes.ts`): the tile is a hand-made state, not the play view.
17. Sheets: no throwaway merge of PR #760; they show today's header.

## Checks run locally (on this branch; "main" = /home/user/mainwt at bf811eed)

The held lines are in `check-lines.md`. New checks were run 10 times (`repeat-check`).

**Pass**: curling-v5-check (new; 10/10), three-curling-check (new; 10/10), arcade-self-replay-check (the curling,
curling/v3, curling/v4 and curling/v5 entries), arcade-fx-check, arcade-play-check (curling), standard-live-check,
skins-check, round-engine-parity-check, results-addup-check, challenge-check, daily-check, ghosts-check,
practice-progress-check, score-row-check, game-guide-check, d6-sports-levels-check, arcade-help-bands-check,
arcade-score-bands-check, level-clocks-check, design-lint-check, no-side-effect-imports-check, server-task-check,
sound-retheme-check, voice-cues-check, category-pool-check, empty-sports-runs-check, practice-switch-check,
round-max-check, sound-batch6-check, sports-sprites-check, pattern-redesign-gravity-check, ci-shards-check,
haptics-check, reveal-score-check, three-tilt-browser-check, sports-overhaul-fx-check, customise-looks-check,
theme-check and no-wrap-check (filtered to `curl`: 0 screens matched), `curling-bank.ts --rev=5 --check`, tsc.

**Fail only on a held line** (each passes with its held lines applied on a scratch copy): arcade-standard-check,
curling-check, curling-levels-check, curling-overhaul-check, three-tilt-check, skins-default-check, skins-replay-check,
sports-demos-check.

**Fail on main too (same failures)**: replay-check, room-practice-grade-check, d6-normal-stamps-check,
retro-summary-check, hud-bands-check, arcade-review-fixes-check, retro-overhaul-check, sound-review-fixes-check,
presentation-geometry-check, room-practice-parity-check, arcade-device-bottom-check (cold dev server: Ready not up in
90 s).

**bottom-clearance-check (curling)**: on its own cold dev server it timed out twice waiting for Ready (90 s) where main
passed; against a warm dev server (`--url`) it passes, as does arcade-device-bottom-check. Recorded as a cold-start
timeout, not a layout failure.

### After Joe's review of #764 (the three display fixes; run in the worktree, dev server on 5193 with `--url`)

**Pass**: curling-v5-check (1065), three-curling-check (119512; worst 0.42 px through the moved throw camera),
three-curling-captain-check (new, `scripts/three-curling-captain-check.ts`: every vertex of the Captain inside the
world box at 333×615 and 390×720 on every frame he is drawn, to 1.6 s of every throw of 25 proven runs: 9815 frames,
nearest 21 px inside; he is gone by 1.35 s; it fails, 4800 frames past the edge, with the edge fade taken out; 10/10
with repeat-check, about 48 s a run),
ci-shards-check,
arcade-play-check (curling), bottom-clearance-check (curling), arcade-fx-check, design-lint-check, tsc.
**Fail only on a held line**: curling-overhaul-check (56 of 495855 fail as before; passes, 1232035 checks, with its
held line from `check-lines.md` applied on a scratch copy, then reverted). No new held lines; no check, threshold or
fixture changed.
