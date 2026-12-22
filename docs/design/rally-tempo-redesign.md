# Rally and Tempo redesign build (18 Dec 2026)

The build of the signed Retro gallery (`docs/mockups/retro-redesign/README.md`, signed off by Joe 14 Dec 2026) for
Rally and Tempo, on new stamps: **rallyRev 16** (`RALLY_REV_PLACE`) and **beatRev 15** (`BEAT_REV_STREAK25`). Scoring
and stamps: `docs/arcade-standard/rally.md` and `beat.md`; the history entry is in `docs/history/arcade.md`.

Which round is signed: the README's sign-off line approves every Retro game "as shown in round 5", with **Rally as
round 4** (the far corners as target pads) and **Tempo as round 3**. The task asked for "round 2"; round 2 is the
direction that rounds 3 to 5 then corrected, so the build follows the signed pictures in `round-5/` (Rally round 4,
Tempo round 3), the closest to the signed mockup.

## Sheets

`screenshots/rally-tempo-redesign/` (made with `scripts/shots/rally-tempo-redesign-shots.ts`, then
`scripts/shots/rally-tempo-redesign-sheet.py`; tools, not checks):

- `rally-390x844.png`, `rally-375x667.png`: the signed mockup (round 5's `05-rally-upgrade`, `05-rally-win`,
  `05-rally-loss`) beside the build in 3D and the 2D fallback: play, the win finish, the loss finish, the bank.
- `tempo-390x844.png`, `tempo-375x667.png`: the same for Tempo (`06-tempo-upgrade`, `06-tempo-win`, `06-tempo-loss`).

The build frames are real rounds in the dev app (a dealt rallyRev 16 / beatRev 15 deal, the witness log of
`scripts/fixtures/rally-redesign-deal-witness.json.gz` for Rally's win, the bot's flawless log for Tempo's win, no input for
Rally's loss, input stopped at 30 s for Tempo's loss). The 3D frames are taken with the 3D switch on
(`window.__DUELZ_3D__`): 3D is built and off by default (see Decisions).

## Rally: every difference from the signed mockup

Compared at 390 × 844 and 375 × 667 (the two sizes give the same list; 375 × 667 only scales the court down to fit
the shorter slot).

Play frame

1. The chip row reads `POINTS n · STREAK n` with today's shared chip style (dark fill, neutral border); the mockup
   draws `GOLD 9 · POINTS 23 · STREAK 5` in small gold-bordered chips. There is no GOLD chip: gold-ball returns no
   longer score on rallyRev 16, and a gold target's +5 is counted in POINTS (Joe's review of #761, 18 Dec 2026: the
   HUD shows only what scores).
2. The app's own header (game icon, name, score, menu, progress bar) sits above the world; the mockup's frame draws a
   simplified header (`◆ Rally`). Same for every frame below.
3. The far corners are square sim-sized pads (the sim's corner zone: 22 % of the width, the far quarter of the court),
   drawn as hatched panels with a `+3 CORNER` plate; the mockup's are slightly narrower with rounded, softer edges.
   A lit corner turns gold with the plate gold; the mockup lights it white-cyan with rings.
4. The pink `+2` pads are the sim's pads (44 px square, at the far wall); the mockup draws them a little smaller and
   rounder.
5. The gold target is drawn at the sim's size (radius 12 px, the bounds rule) with a `+5` above it; the mockup draws
   a ring about 50 px across. The bigger ring would break the 2 px bounds rule.
6. The landing word (`CORNER +3`, `TARGET +5`, `PAD +2`) appears where the ball scored; the mockup puts it under the
   corner as a fixed caption.
7. The ball is today's orange ball at rallyRev 16's bigger size (radius 12) with no spin swirl or ring; the mockup
   draws a ring round the ball as it lands.
8. The paddle is the sim's width for the level (Normal 84 px); the mockup's is narrower.
9. Two life pips (bottom left) show the lives left; the mockup shows none.
10. The side bulbs are round, in one column each side; the mockup draws square dots.
11. The court's service lines sit at 36 % and 66 % of the court; the mockup's at about 34 % and 60 %.
12. The sim's bumpers (purple pills, where the level deals them) and gold balls show when in play; the mockup's frame
    has neither.
13. In 3D the court is a lit 3D table seen down the length from behind the paddle (the shared tilt-shift camera);
    the 2D fallback draws the same court flat with the same perspective. The mockup is flat art in the 3D look.
    Joe's review of #761 (18 Dec 2026) asked for more depth and light in 3D, display only: the corner zones are lit
    cyan at rest (breathing slowly) with a cyan lamp washing the court round each, and flare white-cyan on a corner
    return; each live gold target has a gold lamp over it that pools light on the court round it, and its disc
    glows brighter, breathing. The lit planes and discs stay the sim's boxes and circle (bounds rule); the lamps are
    light only. The 2D fallback is unchanged, so the two read differently.

Win finish (the minute played with a ball still in play)

14. A gold burst (rays and ring) on the last scoring spot with `TARGET +5` (or `CORNER +3`), then `MINUTE PLAYED`;
    the mockup tints the whole court gold and bursts on the gold target.
15. The run's bank (`RUN BANKED · POINTS · BEST STREAK`) slides over the court before the reveal; the mockup's win
    frame does not show a bank.

Loss finish (the last ball missed)

16. The court dims and the missed ball sinks past the paddle line with a red edge flash; the mockup dims the court
    and shows the ball below the paddle in orange with the red line at the foot. Same idea; the build adds the
    `RUN BANKED` panel.

Reveal

17. The reveal's rows are rallyRev 16's: Corners and pads, Gold targets, Best streak (three, as retro-summary-check
    asks), and the timeline legend
    `gold target · corner or pad · missed ball`. The mockup has no reveal frame.

## Tempo: every difference from the signed mockup

Play frame

1. The chip row uses the shared chip style: `COMBO n` left, `BONUS +n` right (`BONUS ×2` during fever, as the
   mockup's win frame); the mockup's chips are smaller with gold borders.
2. During fever a blinking `TAP FEVER!` sits between the chips when fever is ready; the mockup has no such word.
3. The highway's lanes are each lane's own neon outside fever (cyan, gold, violet, blue, pink) and all gold in fever;
   the mockup's play frame shows fever (all gold).
4. Notes are flat bars on the highway (3D: thin lit boxes lying on the floor); the mockup draws white-gold bars with a
   brighter top edge. Hold notes are a lit beam from the bar; swipe notes keep today's arrow.
5. The hit line is white outside fever, gold in fever; the mockup's is gold (fever).
6. The keys are ring keys under the hit line, one per lane, lit in the lane's colour when pressed; the mockup draws
   rings inside dark square keys with a sparkle when hit.
7. The judgement word (`PERFECT`) appears in the lane that scored, above the hit line; the mockup puts it at the
   right edge.
8. `PERFECT STREAK n` sits under the keys centred, label 11 px and number 22 px; the mockup's is smaller.
9. The fever meter is a thin bar up the right edge; the mockup's is a thicker gold bar.
10. Two soft spotlights fall from the top of the highway; the mockup's background has lit wedges at the top corners.
11. Side bulbs are small dots in one column each side (violet, gold in fever); the mockup's are sparse gold dots.
12. The song starts on four lanes (Normal) and opens the fifth lane later, as the sim deals; the mockup shows five.

Win finish (a full combo: every note hit, no miss)

13. A gold chord: the hit line flares, the five keys burst in gold and `PERFECT ×5` shows over the hit line; the mockup
    also turns the whole highway bright gold with rays. The build's highway stays fever gold (less bright).
14. The bank `RUN BANKED · NOTES · PERFECT · BEST STREAK · FULL COMBO` shows before the reveal.

Loss finish (the song ended with a miss)

15. The highway and keys dim and a wavy pitch line sinks from a fifth of the way down the highway to a third (above
    the bank panel), as the mockup's wavy line across a dark highway; the build's bank (`RUN BANKED · NOTES · PERFECT ·
    BEST STREAK`) then counts its numbers up over the court. The mockup has no bank.

Notes on the sheets

- The reveal page's big number in any captured reveal is the screenshot harness's stand-in grade
  (`H.verdict.score` in `scripts/safe-area-harness.tsx`), not the run's score; the server replay of the same logs is
  proved in rally-tempo-redesign-check (200 on every witness).
- The 2D frames are taken on their own page, whose run can sit a moment behind the 3D page's at the same clock time;
  captions name what each frame shows.

## Decisions taken without Joe (he was travelling; the option closest to the mockup each time)

1. The signed pictures are round 5's (Rally round 4, Tempo round 3), not round 2's.
2. 3D is built on the shared engine (`src/lib/three/games/rally3d.ts`, `beat3d.ts`) and registered in
   `THREE_VIEWS`, but **off by default**: `THREE_ENGINE_GAMES` stays empty, as for every other 3D game, so phones
   play the 2D fallback until Joe turns 3D on after his device test. The 2D fallback draws the same court and
   highway with the same camera.
3. Rally's gold target, pads and corners are drawn at the sim's sizes (bounds rule), so they are smaller than the
   mockup's.
4. Rally's ball is the orange ball (today's), at rallyRev 16's bigger size; the help says "orange ball".
5. Rally's chips: POINTS (the placement points, a gold target's +5 included) and STREAK (the current run); no GOLD
   chip (Joe's review of #761, 18 Dec 2026).
6. Rally keeps the two lives, with pips.
7. Older Rally intro demos (rallyRev 14 and 15) stop playing: rallyRev 16's ball is bigger, so an older demo would
   not look like the game. Tempo's older demos (beatRev 13, 14) keep playing.
8. Tempo's win is a full combo (no miss) at the song's end; any miss is the loss finish.
9. Tempo's fever chip reads `BONUS ×2` (the mockup's win frame); `TAP FEVER!` blinks when fever is ready.
10. Rally's score parts: **Points** (key `core`, 150: corner 3, pink pad 2, anywhere else 1, gold target +5 more) and
    **Best streak** (50). Gold-ball returns and spin shots no longer score; the first gold target never comes on the
    first hit (it is placed from the second return on).
11. Tempo's parts: Accuracy 120 (was 130), Fever 25, Golden notes 15, Double taps 15, Perfect streak 25 (was 15).
12. Every level's lines come from the deal proofs (`scripts/rally-redesign-deal.ts`, Tempo's ladder deal): every dealt
    deal at every level reaches 200 through the server replay.
