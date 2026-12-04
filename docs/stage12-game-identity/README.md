# Stage 12: each game's own identity, and the final art pass (plan)

> **Status (4 Dec 2026, slim plan)**
> - **Done:** version 1 (plan and gallery, reviewed by Joe; his 20 answers recorded in `questions.md`); the slim plan:
>   step 1, `games.md` with what each game already has and only the gaps; step 2, `plan.md` cut to 20 PRs (all before the
>   beta), `art-pass.md` cut to what isn't yet rendered plus the withdrawn items, this README; step 3, the gallery's plan,
>   art and questions sections updated at the same link (https://claude.ai/artifact/Bm6Sj9KLuJs9ndLYtCNTvp).
> - **S3 started (3 Dec, from main 0ef76c11):** N2 built as draft PR #564 (https://github.com/Joefed98/brain-blitz-duel/pull/564):
>   belts drawn at the camera's x, OUT OF REACH and AT THE CROSSING in the hold, the lost rocket drifting off, the crossing
>   marked, orbit-crash-check; display only, no stamp; every local check passed. Frames in `n2-diagnosis/` and `after/`.
> - **#564 approved (4 Dec)** and handed to the captain.
> - **O1 (4 Dec, from main 0ef76c11):** draft #569 (https://github.com/Joefed98/brain-blitz-duel/pull/569): Overcharge on
>   snakeRev 17, blockfallRev 4, hoverRev 13, burstRev 15, wavRev 17 (each the stamp before's play exactly, one seeded 8 s
>   window, `withOvercharge`), overcharge-o1-check, screenshots. Its check-line and fixture consequences are in a separate
>   draft for Joe's approval, #570 (https://github.com/Joefed98/brain-blitz-duel/pull/570; every line's before and after in
>   its `docs/stage12/o1-check-lines.md`); with them all 62 affected checks pass.
> - **#570 approved (4 Dec)**, merged into #569 (head af74cfbe) and closed; #569 goes to the captain for the full suite.
> - **O2 (4 Dec, from main 0ef76c11, main 3d8ab2d1 merged in):** draft #573 (https://github.com/Joefed98/brain-blitz-duel/pull/573):
>   Overcharge on pinRev 10, rallyRev 15, beatRev 14, crossRev 15, overcharge-o2-check, screenshots. 165 checks pass; 26 fail
>   only on old-stamp check lines and fixtures, which wait for Joe's word (a proposal draft like #570 if he wants it).
> - **Stacked (4 Dec):** #573 is on #569 (main 3d8ab2d1 merged into #569 at ef18d83a; #569's branch merged into #573 at
>   e8780115; #573's base is #569's branch). Both stay drafts until the next full-suite batch. O2's check-line proposal is draft
>   #575 (https://github.com/Joefed98/brain-blitz-duel/pull/575, based on #573's branch; `docs/stage12/o2-check-lines.md`):
>   on the stacked tree 25 of the 26 fail, with it all 26 and overcharge-o2-check pass.
> - **Header PR (4 Dec, Joe's idea, from main 3d8ab2d1):** draft #578 (https://github.com/Joefed98/brain-blitz-duel/pull/578):
>   "Double points" on the header's round line, the race strip hidden through the window; display only, quick side.
> - **Next:** Joe's word on #575 and #578; then O3, O4. S1, S2 and S4 wait.
> - **Head:** see `git log -1 claude/trusting-turing-fbuu3a`.
> - Plan only: no app code, no PR to main.

## What stage 12 is

Every one of the **83 active games** (main's registry, `catalogue.data.ts` less `RETIRED_TYPES`, 21 retired) gets its own
identity, built **family by family from one template per family** with each game's own touches, reusing what the
November overhauls built.
Then the **art pass** brings every piece of identity art (card arts, frames, avatars and finishes, pins, tier emblems,
trophies, Captain Joulz, nameplates, the podium) to one premium level before the beta.

| Family | Games | Count |
|---|---|---|
| Word | Nucleus, Interlock, Slider, Forage, Lookout, Roundabout, Strikeout, Cryptogrid, Swapword | 9 |
| Number | Counterweight, Exact, Operator, Integer Pyramid, Brimful, Checkout, Ballpark, Kakuro | 8 |
| Speed | Flash, Ascend, Don’t Break the Chain, Bonk, Tenfall, Pull! | 6 |
| Attention | Eagle Eye, Double Take, Tally, Labyrinth, Bomb Defusal, Matchmaker | 6 |
| Pattern | Gridlock, Tessellate, Pipeline, Chroma Lines, Skid, Heave, Lightbender, Topsy-Turvy | 8 |
| Logic | Box Six, Hanoi, Polypotions, Safe Cracker, Mosaic, Colour Flood, Minefield, Tents and Trees, Shikaku, Lamplighter, Trail, Loopline, Regions, Island Link | 14 |
| Retro | Hover, Breaker, Pinball, Blockzone, Rally, Tempo, Meteor, Spacewalk, Wavefront, Fission | 10 |
| Action | High Rise, Moon Climb, Iron Wall, Roofbound, Orbit, Grappler | 6 |
| Cards & Board | Mahjong Solitaire, Free Cell, Summit, Five Hands, Thirteen | 5 |
| Sports | Home Run, Top Bins, Apex, Crazy Golf, Cue Ball, Curl Champ | 6 |
| Strategy | Gemstone, Coral Pop, Rainbow Bridge, Tilt, Ball Tracker | 5 |

The motif mock-ups (branch `claude/game-icon-mockups`) were drawn when the count was 83 too, but one of their twelve,
Mixed Signals (`stroop`), was retired on 13 Nov 2026: it is dropped, and its slot goes to a live game.

## The six parts of a game's identity

1. **Motif**: one solid icon (set B), 24 px grid, 16–24 px in the family colour; see "Motif" below.
2. **A designed finish**: the round ends on what the player achieved, drawn after the score is locked; never "Game over".
3. **A signature sound**: placeholder slots only (`<game>.signature`, `<game>.finish`, `url: null`); Joe records them.
4. **Game feel**: named perfect moments, the run-end hit-stop, particles and combos, through the existing kit only
   (`src/lib/fx/kit.ts` `gameFx`, `src/lib/feel/*`, the arcade observers); the feel pilot (`FEEL_PILOT_GAMES`, five games)
   widens to every game.
5. **Overcharge where it fits**: one seeded 8 s window a run, the same for everyone, 2× core units, capped at 200, on a
   new stamp, through the shared `src/lib/arcade/overcharge.ts` (Breaker, Gemstone and High Rise already have it; 19 more
   in the slim plan, Minefield out).
6. **The v5 tile**: the approved v5 brief (`docs/design/game-tile-mockups-v3/README.md` on `claude/game-tile-mockups-v3`),
   for every game, from one pipeline.

`games.md` has every game's line: what it already has (finish, moments, feel), the gap, and its Overcharge fit. `plan.md` is the PR list.
`art-pass.md` is part 2. `questions.md` holds the questions for Joe, each with one recommendation.

## The slim plan (Joe, 3 Dec 2026)

Version 1's 43 PRs did not fit before the beta (checkpoint 14 Dec, beta about 22–23 Dec). The slim plan is **20 PRs,
about 52.5 session-days on four sessions, done by 18 Dec**: one PR for all 83 motifs and the identity slot; six family
PRs that mostly wire what the November overhauls already built (`games.md`) and fill the gaps; two tile PRs from one
Blender script; four Overcharge PRs (19 games, about five each, new stamps, no band tuning); three PRs of Joe's game
notes; four art PRs for what isn't yet rendered and the withdrawn items. Only the Overcharge PRs, a possible Orbit
stamp and the restore migration take the full suite; everything else goes through the captain's quick side. The
"first 20" ordering of version 1 is gone: each family PR covers all of its games.

## Motif

- **Style B, solid** (Joe's recommended set): filled shapes on a 24 px grid, no outline; one silhouette a game, read at
  16 px; no letters or digits (the name is always beside it); fills only, so the share card can draw it with `Path2D`
  (the mock-ups' thick-stroke parts of Ascend, Pipeline and Minefield are converted to outlines by the build).
- **Colour**: the family's colour (`--category-*`, `--group-*`). On dark every family is 6.1:1 or better on `--jz-bg`.
  **On the light page (`#F3F4F8`) all eleven fall under 3:1** (Word 2.93, Pattern 2.97, Action 2.98, Strategy 2.86,
  Cards 2.65, Attention 2.29, Speed 2.13, Sports 2.09, Logic 1.72, Number 1.62, Retro 1.43; measured 3 Dec 2026), not
  five as first noted: on white panels Word, Pattern, Action and Strategy just pass (3.1–3.3). So the light theme gets
  one deeper ink per family, `--jz-motif-<family>` under `:root[data-theme="light"]`, each at least 3.4:1 on both
  `#F3F4F8` and white and the same hue (proposals: Word `#367DFF`, Number `#1B9552`, Speed `#E05900`, Attention `#F700B3`,
  Pattern `#A959FF`, Logic `#1F937F`, Retro `#08909F`, Action `#FF2929`, Sports `#349532`, Cards `#FF1A67`, Strategy
  `#7E6EFF`; tuned by eye in PR 1, game-motifs-check holds the 3:1). Game screens stay dark in every theme, so the score
  bug, round title and intro always use the bright colour.
- **Where**: the score bug (the header's existing 14 px motif slot, `src/lib/gameFrame/motif.ts` `MOTIFS`, sized 16),
  the round title, the intro, the reveal header, standings and round results (the round's game), the game page, share
  cards, the Daily strip and Home's featured game. No placement grows a box: each takes an existing icon slot or sits
  inside a line's height; nothing touches a board.

## The designed finish: one template a family

After the run's score is final (the sim's end state; for puzzles, the verdict), the play area shows what the player
achieved, drawn with the game's own art, then hands over to the reveal exactly when it does today. Rules:

- **Never longer than the time it hides.** Arcade: inside the submit hold the stage already has (`endHoldMs`,
  `RETRO_PAYOFF_MS`, Orbit's sun moment), at most 1.6 s; the answer is sent before it starts, so no room window, grade
  or clock moves. Puzzles: between the verdict and the reveal, inside the signature beat's existing time. A tap skips.
- **Words**: what was achieved, in the game's own terms ("Wall cleared", "312 m climbed", "Solved in 1:12", "14 words"),
  never "Game over", "You died", "Failed" or "Time's up" as a headline. game-identity-check scans every player string.
- Reduced motion: the finished picture at once. Battery saver: no particles. Never in a demo, replay or reveal.

| Family | Template | The picture |
|---|---|---|
| Word | Word wall | The round's words drop in as tiles, the best one lifted in gold |
| Number | The sum closes | The finished working set in one line, the result struck in gold |
| Speed | The trace | A spark line of the run's times, the best stamped |
| Attention | The found | Each found thing ringed in turn on the final board, the count |
| Pattern | The path lit | The solved board lights along its own route |
| Logic | The grid closes | The grid's rules draw in gold round the solved board, the time |
| Retro | Run banked | A pixel marquee over the world, three numbers counting up (no "GAME OVER") |
| Action | The plaque | The run's peak moment held under a brushed-metal plaque with its measure |
| Cards & Board | The table squared | The cards sweep home or fan out, the tally |
| Sports | The scoreboard | A stadium board with the run's stats and its best moment |
| Strategy | Board at rest | The board settles, the key number rises from it |

## Rules this stage keeps

- Classy, clean, elegant, orderly, beautiful, magnificent; premium, never cheap. No sparkles, glitter, rainbow or confetti.
- **Nothing may make a game's board smaller** (answer-board-size-check, board-size probes, arena-world-check stay green).
- Any gameplay or scoring change goes on a new version stamp; older rounds replay and score exactly (CLAUDE.md rules 1, 2).
- Every gold use follows DESIGN.md hard rule 4; gradients only on metal; every animation ends visible.
- The words for perfect moments live in one file (`src/lib/words/moments.ts`, beside `tiers.ts`), never typed twice.
