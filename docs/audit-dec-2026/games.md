# Games audit, Dec 2026: every live game at every level (report only)

**Main commit:** `754c5240fa832fd5e1697bfcc157b411a342cb4d` (Merge pull request #572).
**Live games:** 83 (`PUZZLE_TYPES` less `RETIRED_TYPES` in `src/lib/duel/catalogue.ts`), every one offering Easy,
Normal, Hard and Expert (`GAME_LEVELS`, `src/lib/levels/gameLevels.ts`): 23 in group A, 51 in group B, 9 in group C.

Nothing under `src/`, `supabase/` or `public/` was changed, and no existing script or check. New files only: this
report, `screenshots/audit-dec-2026/games/` and `scripts/audit-dec-2026/games-*` (tools and raw data, none of them a
check). Everything ran on this machine: a production build of main against the server-function harness's local
PostgreSQL. **Nothing was created on joulz.uk.** Everything here was seen in headless Chromium or measured in Node:
**nothing here says anything works on a phone.**

**Reached so far:** sections 1 and 2. **Not reached yet:** sections 3 to 8, the summary table, the top 30, the game cards
and the figures (in progress; this line is updated with each section).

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

## Section 1: Does it work

**Result: every live game works at every level it offers. No blocker, and no failure.** 305 browser rounds (74 games
in groups A and B at all four levels, and the 9 group C games at Normal) and 5,655 server-side rounds (8 deals a
level, every player) were played:

- **In the browser (390×844, production build):** every round dealt, its intro showed, Ready started it, the clock ran
  (the timer's label moved by 2–3 seconds over the 6 s of play in every round), it ended at the buzzer, the server graded
  it with a 200 reply, and the reveal's score equalled the server's stored score. Where the phone sends its own count
  (arcade games), the phone's score equalled the server's in every round. Not one page error, console error or failed
  request in any round (the only lines were the audit's own blocked font and error-reporting requests, left out).
- **On the server:** every deal built without an error at every level, every run graded without an error, and in no
  arcade run did the phone-side sim's score differ from the server replay's.
- **Two rounds were played again** because the audit's fast-forwarded clock, not the game, broke them: Slider at Normal
  (the first run's grade request timed out on the jumped clock and the reveal said "Score pending"; the second run
  passed, `wordslide-normal-first-run.json` kept in the raw data) and Mosaic at Easy (cut short when the machine
  restarted). Neither is a finding.
- **Limits.** The browser rounds were played with scripted taps and swipes, not a bot, so most scored low (many 0): this
  proves the round runs end to end, not how well it plays; section 3 has the bots' and kits' scores. Nothing was tested
  on a phone.

| Game | Group | Easy | Normal | Hard | Expert |
|---|---|---|---|---|---|
| Roundabout | A | pass | pass | pass | pass |
| Strikeout | A | pass | pass | pass | pass |
| Swapword | A | pass | pass | pass | pass |
| Exact | A | pass | pass | pass | pass |
| Ballpark | A | pass | pass | pass | pass |
| Ascend | A | pass | pass | pass | pass |
| Bonk | A | pass | pass | pass | pass |
| Tessellate | A | pass | pass | pass | pass |
| Pipeline | A | pass | pass | pass | pass |
| Colour Flood | A | pass | pass | pass | pass |
| Shikaku | A | pass | pass | pass | pass |
| Hover | A | pass | pass | pass | pass |
| Breaker | A | pass | pass | pass | pass |
| Wavefront | A | pass | pass | pass | pass |
| Meteor | A | pass | pass | pass | pass |
| Pinball | A | pass | pass | pass | pass |
| Blockzone | A | pass | pass | pass | pass |
| Cue Ball | A | pass | pass | pass | pass |
| Iron Wall | A | pass | pass | pass | pass |
| Grappler | A | pass | pass | pass | pass |
| Moon Climb | A | pass | pass | pass | pass |
| Gemstone | A | pass | pass | pass | pass |
| Coral Pop | A | pass | pass | pass | pass |
| Nucleus | B | pass | pass | pass | pass |
| Interlock | B | pass | pass | pass | pass |
| Slider | B | pass | pass | pass | pass |
| Counterweight | B | pass | pass | pass | pass |
| Flash | B | pass | pass | pass | pass |
| Double Take | B | pass | pass | pass | pass |
| Forage | B | pass | pass | pass | pass |
| Gridlock | B | pass | pass | pass | pass |
| Box Six | B | pass | pass | pass | pass |
| Chroma Lines | B | pass | pass | pass | pass |
| Skid | B | pass | pass | pass | pass |
| Heave | B | pass | pass | pass | pass |
| Lightbender | B | pass | pass | pass | pass |
| Hanoi | B | pass | pass | pass | pass |
| Labyrinth | B | pass | pass | pass | pass |
| Polypotions | B | pass | pass | pass | pass |
| Safe Cracker | B | pass | pass | pass | pass |
| Bomb Defusal | B | pass | pass | pass | pass |
| Topsy-Turvy | B | pass | pass | pass | pass |
| Don’t Break the Chain | B | pass | pass | pass | pass |
| Mosaic | B | pass | pass | pass | pass |
| Matchmaker | B | pass | pass | pass | pass |
| High Rise | B | pass | pass | pass | pass |
| Minefield | B | pass | pass | pass | pass |
| Mahjong Solitaire | B | pass | pass | pass | pass |
| Apex | B | pass | pass | pass | pass |
| Free Cell | B | pass | pass | pass | pass |
| Summit | B | pass | pass | pass | pass |
| Five Hands | B | pass | pass | pass | pass |
| Crazy Golf | B | pass | pass | pass | pass |
| Curl Champ | B | pass | pass | pass | pass |
| Rally | B | pass | pass | pass | pass |
| Tempo | B | pass | pass | pass | pass |
| Spacewalk | B | pass | pass | pass | pass |
| Tents and Trees | B | pass | pass | pass | pass |
| Lamplighter | B | pass | pass | pass | pass |
| Roofbound | B | pass | pass | pass | pass |
| Rainbow Bridge | B | pass | pass | pass | pass |
| Fission | B | pass | pass | pass | pass |
| Orbit | B | pass | pass | pass | pass |
| Tilt | B | pass | pass | pass | pass |
| Lookout | B | pass | pass | pass | pass |
| Tenfall | B | pass | pass | pass | pass |
| Pull! | B | pass | pass | pass | pass |
| Integer Pyramid | B | pass | pass | pass | pass |
| Trail | B | pass | pass | pass | pass |
| Checkout | B | pass | pass | pass | pass |
| Loopline | B | pass | pass | pass | pass |
| Regions | B | pass | pass | pass | pass |
| Island Link | B | pass | pass | pass | pass |
| Kakuro | B | pass | pass | pass | pass |
| Operator | C | – | pass | – | – |
| Brimful | C | – | pass | – | – |
| Eagle Eye | C | – | pass | – | – |
| Tally | C | – | pass | – | – |
| Cryptogrid | C | – | pass | – | – |
| Home Run | C | – | pass | – | – |
| Top Bins | C | – | pass | – | – |
| Thirteen | C | – | pass | – | – |
| Ball Tracker | C | – | pass | – | – |

## Section 2: Levels tell the truth

**How.** `games-level-texts.ts` dealt 4 rounds of every game at every level through the room path and compared the
clock in each deal (`timeLimitMs`, or the run length for arcade games) with three texts: the game page's "N seconds"
(`[data-game-seconds]`), the level line shown on the intro and the game page (`levelAbout`, `speedLevelLine`,
`levelNote` and the cards' level text) and the "?" help's "Levels:" line. Counts and sizes named in those lines (rows,
colours, starting letters, lives, lanes) were checked by hand against each level's settings for group A and for every
line flagged. The browser pass then confirmed each finding on screen (game page, intro, timer).

**What is right.** Every intro level line and every help "Levels:" line that names a clock or a count matches the deal,
for every game at every level. The few automatic flags on Ascend, Pinball, Meteor and Roofbound were false: the "10" or
"20" they caught is a per-step or per-crash figure, not the round's clock, and it is correct.

**What is wrong: the game page's seconds.** The game page reads its "N seconds" from the level's settings only
(`settings.timeLimitMs`). Where a level's clock is carried by the deal instead (a level deal that stamps its own
`timeLimitMs`, or a cards level's own run length), the page shows Normal's clock while the round runs another. 24 places
in 15 games:

| Game | Level | Game page says | Round really runs |
| --- | --- | --- | --- |
| Exact | Hard / Expert | 75 s / 75 s | 100 s / 120 s |
| Ballpark | Expert | 90 s | 75 s |
| Checkout | Easy | 90 s | 120 s |
| Colour Flood | Expert | 60 s | 75 s |
| Box Six | Expert | 90 s | 75 s |
| Hanoi | Expert | 90 s | 120 s |
| Polypotions | Expert | 90 s | 120 s |
| Safe Cracker | Hard / Expert | 75 s / 75 s | 90 s / 105 s |
| Mosaic | Easy / Expert | 120 s / 120 s | 90 s / 100 s |
| Minefield | Expert | 90 s | 105 s |
| Mahjong Solitaire | Expert | 120 s | 110 s |
| Summit | Easy / Hard / Expert | 60 s / 60 s / 60 s | 90 s / 45 s / 32 s |
| Five Hands | Easy / Hard / Expert | 60 s / 60 s / 60 s | 90 s / 42 s / 30 s |
| Operator (C) | Hard / Expert | 90 s / 90 s | 85 s / 78 s |
| Cryptogrid (C) | Hard / Expert | 120 s / 120 s | 110 s / 80 s |

The intro and the timer are right in every one of these; only the game page's seconds are wrong. On Exact Expert the
page even contradicts itself: "Number, 75 seconds" under the art, then "Three targets in a row in 120 seconds" in the
level line; the intro says 120 s and the timer read "119 seconds remaining". Picture (game page left, intro right):
`screenshots/audit-dec-2026/games/g2-exact-expert.webp`.

**Levels with no level line.** Most games' intros and game pages carry a level line; these show the level only in the
"?" help's "Levels:" line and the game page's lever picture: Tessellate, Pipeline, Colour Flood, Shikaku and most
Retro and Action games (their level change is in the help, which is correct). Not a mismatch; listed for completeness.
