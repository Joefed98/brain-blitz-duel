# Games audit, Dec 2026: every live game at every level (report only)

**Main commit:** `754c5240fa832fd5e1697bfcc157b411a342cb4d` (Merge pull request #572).
**Live games:** 83 (`PUZZLE_TYPES` less `RETIRED_TYPES` in `src/lib/duel/catalogue.ts`), every one offering Easy,
Normal, Hard and Expert (`GAME_LEVELS`, `src/lib/levels/gameLevels.ts`): 23 in group A, 51 in group B, 9 in group C.

Nothing under `src/`, `supabase/` or `public/` was changed, and no existing script or check. New files only: this
report, `screenshots/audit-dec-2026/games/` and `scripts/audit-dec-2026/games-*` (tools and raw data, none of them a
check). Everything ran on this machine: a production build of main against the server-function harness's local
PostgreSQL. **Nothing was created on joulz.uk.** Everything here was seen in headless Chromium or measured in Node:
**nothing here says anything works on a phone.**

<!-- REACHED -->

## How it was measured, and the limits

- **Build and environment.** `NITRO_PRESET=node-server bunx vite build` with `VITE_SUPABASE_URL=http://127.0.0.1:4494`
  and the harness's anon key, served by `scripts/audit-dec-2026/games-env.ts` (copied from the speed lane): the local
  PostgreSQL with all 136 migrations, its PostgREST / GoTrue stand-in, the built server and a proxy. Google Fonts and
  Sentry are blocked by the audit (so every page logs two "Failed to load resource" lines of the audit's own; they are
  left out of every count), Turnstile is stood in.
- **Live games, names, groups and levels** come from main's code (`scripts/audit-dec-2026/games-list.ts`), never from
  memory.
- **Section 1** has two halves. *In the browser* (`games-browse.ts`, 390×844): for every game and level, the game's
  page, its "How to play", the full intro, Ready, 6 s of real taps and swipes on the board (scripted, not a bot), then
  the page clock fast-forwarded to the buzzer (as `scripts/shots/capture.ts` does), the server's grade read off the wire,
  and the reveal. *On the server* (`games-figures.ts`): 8 real deals per level (the room path, `level-tune.ts`'s
  `dealAt`), each played by the existing players and graded by the server's own code; for arcade games the phone-side
  sim score is compared with the server replay's. Bots and kits are played on the server, not fed into the browser: the
  audit hook that feeds a bot's log into the stage exists only in development builds
  (`src/lib/arcade/auditInput.ts`).
- **The fast-forwarded clock** jumps the page's own clock, so a server call made during the jump can hit its client
  timeout while the server is still answering; where that happened the round was played again (said where it matters).
- **Section 3's players** are the existing ones, unchanged: arcade games the skill-band bots (`scripts/arcade-skill-bands`)
  at Average ("average"), Elite held to the human limits (`HUMAN_LIMITS`, "strong") and Perfect; puzzles the
  puzzle-fairness kits at Average and Near-perfect plus a flawless kit player (no slips, quickest pace) defined in
  `games-play.ts`; Ascend and Don't Break the Chain speed-levels-tune's level-aware players; the Number family
  `scripts/number-human-tune.ts` (its average and elite people, held to the human limits), because the generic Exact kit
  plays only the first of a Hard or Expert round's targets. Samples are modest: 8 deals a level (perfect runs 2–3).
  Figures, never targets: **this report gives no verdict on whether any level is too easy or too hard.**
- **Section 4** is a DOM scan of every frame (text under 11 px, ellipses, text off the screen's edge, controls within 12 px
  of the bottom, overlapping controls, contrast under 4.5:1) plus a look at every contact sheet. Canvas art is not read
  by the scan; text drawn on a canvas was judged by eye from the frames.
- **Intro demos.** The demos live in the live database; this local one has none, so every intro here showed its still.
  Which demos would play live is worked out from the repository (section 5).
- **Earlier reports** are not repeated: speed (`S-F…`, `speed-and-smoothness.md` on `claude/hopeful-franklin-tb6z9b`),
  rooms and TV (`R-F…`, `rooms-and-tv.md` on `claude/inspiring-fermat-gsah18`), motion (`M…`, `motion.md` on
  `claude/serene-curie-va869b`), journeys (`B…`, `journeys-and-bugs.md` on `claude/dreamy-brown-t1ebcc`).
