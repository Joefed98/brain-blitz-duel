# Games audit, Dec 2026: every live game at every level (report only)

**Main commit:** `754c5240fa832fd5e1697bfcc157b411a342cb4d` (Merge pull request #572).
**Live games:** 83 (`PUZZLE_TYPES` less `RETIRED_TYPES` in `src/lib/duel/catalogue.ts`), every one offering Easy,
Normal, Hard and Expert (`GAME_LEVELS`, `src/lib/levels/gameLevels.ts`): 23 in group A, 51 in group B, 9 in group C.

Nothing under `src/`, `supabase/` or `public/` was changed, and no existing script or check. New files only: this
report, `screenshots/audit-dec-2026/games/` and `scripts/audit-dec-2026/games-*` (tools and raw data, none of them a
check). Everything ran on this machine: a production build of main against the server-function harness's local
PostgreSQL. **Nothing was created on joulz.uk.** Everything here was seen in headless Chromium or measured in Node:
**nothing here says anything works on a phone.**

**Reached:** all eight sections, the summary, the ranked findings, the game cards and the figures. **Not reached:**
nothing; the limits of each measurement are below and in each section.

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
- **King of the Hill.** Every game page in this local run said "We couldn't load the hill". The cause was not traced
  (most likely the local database stand-in, which serves only the query shapes the checks use); it is not judged here
  and not counted as a finding. Worth a look on the live app.
- **Earlier reports** are not repeated: speed (S-F1 to S-F20, `speed-and-smoothness.md` on `claude/hopeful-franklin-tb6z9b`),
  rooms and TV (R-F1 to R-F25, `rooms-and-tv.md` on `claude/inspiring-fermat-gsah18`), motion (M1 to M23, `motion.md` on
  `claude/serene-curie-va869b`), journeys (B1 to B26, `journeys-and-bugs.md` on `claude/dreamy-brown-t1ebcc`).

## Summary: every game, a verdict per section

"fine": nothing found; "minor": nice-to-have findings only; "should fix": at least one should-fix finding; "–": not
measured for this game (group C has section 1 only; section 6 is group A only; section 8 is a sample of 12). "see S-F5":
the speed report measured it. Nothing reached "blocker".

| Game | Group | 1 Works | 2 Levels | 3 Figures | 4 Screen | 5 Intro and reveal | 6 First seconds | 7 Sound | 8 Rooms |
|---|---|---|---|---|---|---|---|---|---|
| Roundabout | A | fine | fine | fine | should fix | minor | fine | fine | fine |
| Strikeout | A | fine | fine | fine | fine | minor | fine | fine | fine |
| Swapword | A | fine | fine | fine | fine | minor | fine | fine | – |
| Exact | A | fine | should fix | minor | should fix | minor | fine | fine | fine |
| Ballpark | A | fine | should fix | fine | should fix | minor | fine | fine | – |
| Ascend | A | fine | fine | fine | should fix | minor | fine | fine | fine |
| Bonk | A | fine | fine | fine | fine | minor | fine | fine | fine |
| Tessellate | A | fine | fine | fine | should fix | minor | fine | fine | fine |
| Pipeline | A | fine | fine | fine | should fix | minor | fine | fine | – |
| Colour Flood | A | fine | should fix | fine | fine | minor | fine | fine | – |
| Shikaku | A | fine | fine | fine | should fix | minor | fine | fine | fine |
| Hover | A | fine | fine | fine | should fix | should fix | see S-F5 | minor | – |
| Breaker | A | fine | fine | should fix | should fix | minor | see S-F5 | minor | fine |
| Wavefront | A | fine | fine | fine | should fix | should fix | see S-F5 | fine | – |
| Meteor | A | fine | fine | fine | should fix | should fix | see S-F5 | minor | – |
| Pinball | A | fine | fine | fine | should fix | should fix | see S-F5 | minor | – |
| Blockzone | A | fine | fine | fine | should fix | minor | see S-F5 | fine | – |
| Cue Ball | A | fine | fine | fine | should fix | should fix | see S-F5 | fine | fine |
| Iron Wall | A | fine | fine | fine | should fix | should fix | see S-F5 | fine | fine |
| Grappler | A | fine | fine | fine | should fix | minor | see S-F5 | minor | fine |
| Moon Climb | A | fine | fine | fine | should fix | minor | see S-F5 | minor | – |
| Gemstone | A | fine | fine | fine | should fix | should fix | see S-F5 | fine | fine |
| Coral Pop | A | fine | fine | should fix | should fix | should fix | see S-F5 | minor | – |
| Nucleus | B | fine | fine | fine | should fix | minor | – | fine | – |
| Interlock | B | fine | fine | fine | should fix | minor | – | fine | – |
| Slider | B | fine | fine | fine | should fix | minor | – | fine | – |
| Counterweight | B | fine | fine | fine | should fix | minor | – | fine | – |
| Flash | B | fine | fine | fine | fine | minor | – | fine | – |
| Double Take | B | fine | fine | fine | should fix | minor | – | fine | – |
| Forage | B | fine | fine | fine | should fix | minor | – | fine | – |
| Gridlock | B | fine | fine | fine | should fix | minor | – | fine | – |
| Box Six | B | fine | should fix | fine | fine | minor | – | fine | – |
| Chroma Lines | B | fine | fine | fine | should fix | minor | – | fine | – |
| Skid | B | fine | fine | fine | should fix | minor | – | fine | – |
| Heave | B | fine | fine | fine | should fix | minor | – | fine | – |
| Lightbender | B | fine | fine | should fix | should fix | minor | – | fine | – |
| Hanoi | B | fine | should fix | fine | fine | minor | – | fine | – |
| Labyrinth | B | fine | fine | fine | should fix | minor | – | fine | – |
| Polypotions | B | fine | should fix | fine | minor | minor | – | fine | – |
| Safe Cracker | B | fine | should fix | fine | fine | minor | – | fine | – |
| Bomb Defusal | B | fine | fine | should fix | should fix | minor | – | fine | – |
| Topsy-Turvy | B | fine | fine | fine | should fix | minor | – | fine | – |
| Don’t Break the Chain | B | fine | fine | fine | fine | minor | – | fine | – |
| Mosaic | B | fine | should fix | fine | fine | minor | – | fine | – |
| Matchmaker | B | fine | fine | fine | should fix | minor | – | fine | – |
| High Rise | B | fine | fine | fine | should fix | minor | – | fine | – |
| Minefield | B | fine | should fix | minor | fine | minor | – | fine | – |
| Mahjong Solitaire | B | fine | should fix | fine | should fix | minor | – | fine | – |
| Apex | B | fine | fine | fine | should fix | minor | – | fine | – |
| Free Cell | B | fine | fine | fine | should fix | minor | – | fine | – |
| Summit | B | fine | should fix | fine | should fix | should fix | – | fine | – |
| Five Hands | B | fine | should fix | fine | should fix | minor | – | fine | – |
| Crazy Golf | B | fine | fine | fine | should fix | minor | – | fine | – |
| Curl Champ | B | fine | fine | fine | should fix | minor | – | minor | – |
| Rally | B | fine | fine | fine | should fix | minor | – | minor | – |
| Tempo | B | fine | fine | fine | should fix | should fix | – | fine | – |
| Spacewalk | B | fine | fine | fine | should fix | minor | – | fine | – |
| Tents and Trees | B | fine | fine | fine | fine | minor | – | fine | – |
| Lamplighter | B | fine | fine | fine | minor | minor | – | fine | – |
| Roofbound | B | fine | fine | fine | should fix | minor | – | minor | – |
| Rainbow Bridge | B | fine | fine | fine | should fix | should fix | – | minor | – |
| Fission | B | fine | fine | fine | should fix | minor | – | minor | – |
| Orbit | B | fine | fine | fine | should fix | should fix | – | minor | – |
| Tilt | B | fine | fine | should fix | should fix | minor | – | minor | – |
| Lookout | B | fine | fine | fine | minor | minor | – | fine | – |
| Tenfall | B | fine | fine | fine | fine | minor | – | fine | – |
| Pull! | B | fine | fine | fine | fine | minor | – | minor | – |
| Integer Pyramid | B | fine | fine | fine | should fix | minor | – | fine | – |
| Trail | B | fine | fine | fine | fine | minor | – | fine | – |
| Checkout | B | fine | should fix | should fix | should fix | minor | – | fine | – |
| Loopline | B | fine | fine | fine | fine | minor | – | fine | – |
| Regions | B | fine | fine | fine | fine | minor | – | fine | – |
| Island Link | B | fine | fine | should fix | fine | minor | – | fine | – |
| Kakuro | B | fine | fine | fine | should fix | minor | – | fine | – |
| Operator | C | fine | should fix | – | – | – | – | – | – |
| Brimful | C | fine | – | – | – | – | – | – | – |
| Eagle Eye | C | fine | – | – | – | – | – | – | – |
| Tally | C | fine | – | – | – | – | – | – | – |
| Cryptogrid | C | fine | should fix | – | – | – | – | – | – |
| Home Run | C | fine | – | – | – | – | – | – | – |
| Top Bins | C | fine | – | – | – | – | – | – | – |
| Thirteen | C | fine | – | – | – | – | – | – | – |
| Ball Tracker | C | fine | – | – | – | – | – | – | – |

## Top findings, ranked

24 findings across all games (fewer than 30 were found; nothing reached "blocker"). Ranked by severity, then by how many players see it.

**G1. The game page says the round lasts Normal's time ("Number, 75 seconds") while the round runs another (Exact Expert 120 s; Summit Expert 32 s against 60 shown). On Exact Expert the same page also says "in 120 seconds".**  
Severity: should fix. Games: Exact, Ballpark, Checkout, Colour Flood, Box Six, Hanoi, Polypotions, Safe Cracker, Mosaic, Minefield, Mahjong Solitaire, Summit, Five Hands, Operator, Cryptogrid. Level: the levels listed in section 2. Proof: Section 2's table, 24 places; `g2-exact-expert.webp`. Fix size: small. Section 2.

**G2. The intro's category line is cut with "…" ("Arcade, Prac…") on 54 games: B15's cut, found here in every category but Word, Speed and Logic.**  
Severity: should fix. Games: (all 32 arcade games), (every Number, Attention and Pattern game). Level: Normal, 375×667 (Attention at 390×844 too). Proof: `s4-iron-wall-intro-category-cut-375.webp`, `s4-bomb-intro-category-cut-390.webp`. Fix size: small. Section 4.

**G3. The goal line above the board is cut with "…" ("Use the numbers to make the tar…") because it shares its row with the progress count.**  
Severity: should fix. Games: Exact, Shikaku, Pipeline. Level: Exact and Shikaku Hard and Expert, Pipeline Expert, 375×667. Proof: `s4-exact-hard-goal-cut-375.webp`, `s4-shikaku-expert-goal-cut-375.webp`. Fix size: small. Section 4.

**G4. The reveal takes points off as "Penalties −10" (−90 in one Expert run) with no line saying which fouls they were.**  
Severity: should fix. Games: Cue Ball. Level: every level. Proof: Section 5: "Your balls 140 · Black 0 · Pots in a row 10 · Speed 20 · Penalties −90 · Total 80". Fix size: small. Section 5.

**G5. The intro's score row shows four parts that add up to less than the "Up to 200 points" above it (Orbit 177); some chips lose their names to fit (Orbit's "★ 15", "★ 12"; Iron Wall's at 375).**  
Severity: should fix. Games: Orbit, Iron Wall, Coral Pop, Summit, Tempo, Pinball, Hover, Meteor, Gemstone, Rainbow Bridge, Wavefront. Level: every level. Proof: Section 5's table; `intro-score-orbit.webp`, `intro-score-iron-wall.webp`. Fix size: small. Section 5.

**G6. Intros show a still picture instead of a demo for most games: the recorded demo runs (Word, Number, Speed, Attention, Logic, Action, Cards & Board, Strategy, Retro, Sports) wait for the manual "Save intro demos" workflow, which has never been run.**  
Severity: should fix. Games: (70 games with a still). Level: every level, live app. Proof: Section 5; 0 runs of the workflow on GitHub; fixtures under `scripts/fixtures/*-demos.json`. Fix size: small. Section 5.

**G7. No measured player cleared the reef on the 8 deals: strong 0 of 8, the perfect bot's best 180 (on Normal and Hard the perfect bot did not reach 200 either: 189 and 197).**  
Severity: should fix. Games: Coral Pop. Level: Expert. Proof: Section 3, Strategy table. Fix size: medium (to look into). Section 3.

**G8. The average player scores more on Hard (127) and Expert (151) than on Normal (76): figures out of order with their neighbours.**  
Severity: should fix. Games: Breaker. Level: Hard and Expert. Proof: Section 3, Retro table. Fix size: medium (to look into). Section 3.

**G9. The average player's median is 13 on Hard and 45 on Expert: Expert above Hard.**  
Severity: should fix. Games: Tilt. Level: Hard and Expert. Proof: Section 3, Strategy table. Fix size: medium (to look into). Section 3.

**G10. The average player's played runs score 0 often enough that the median is 0 (Island Link Hard and Expert, Lightbender Expert, Bomb Defusal Hard and Expert, Checkout Expert).**  
Severity: should fix. Games: Island Link, Lightbender, Bomb Defusal, Checkout. Level: Hard and Expert (Island Link from Easy). Proof: Section 3: zero counts per level. Fix size: medium (to look into). Section 3.

**G11. The coloured numbers in the puzzles' label-and-value pills measure 4.0–4.33:1 at 13–15 px, just under 4.5:1 (Gridlock's Undo and Reset labels too).**  
Severity: should fix. Games: Roundabout, Interlock, Slider, Forage, Nucleus, Gridlock, Skid, Pipeline, Heave, Topsy-Turvy, Lightbender, Ascend. Level: every level. Proof: `s4-gridlock-hud-390.webp`; section 4. Fix size: small (one token). Section 4.

**G12. Average-player medians out of order by more than 5 points (Nucleus Hard 72 over Normal 54; Forage Expert 95 over Hard 67; Pinball Hard 66 over Normal 38; Tessellate Normal 73 over Easy 48).**  
Severity: nice. Games: Nucleus, Slider, Forage, Tessellate, Heave, Double Take, Pinball. Level: see section 3. Proof: Section 3 flags. Fix size: none (for Joe's tuning). Section 3.

**G13. Strong-player medians out of order by more than 5 points (Rally Expert 192 over Hard 156; Gemstone Hard 195 over Normal 164).**  
Severity: nice. Games: Ascend, Blockzone, Rally, Tempo, Spacewalk, Apex, Crazy Golf, Gemstone, Five Hands, Nucleus, Forage. Level: see section 3. Proof: Section 3 flags. Fix size: none (for Joe's tuning). Section 3.

**G14. The strong player finished none of 8 runs (the perfect player did, at 200).**  
Severity: nice. Games: Trail, Hover, Fission. Level: Expert. Proof: Section 3. Fix size: none (for Joe's tuning). Section 3.

**G15. No fair measuring tool: its skill-band bot plays Normal's plan at every level, so its Easy, Hard and Expert figures are not a measure of the level.**  
Severity: nice. Games: Minefield. Level: Easy, Hard, Expert. Proof: Section 3. Fix size: medium (a level-aware bot). Section 3.

**G16. The generic Exact kit plays only the first target of a Hard or Expert round (best 65 and 43); figures taken from the Number tool instead.**  
Severity: nice. Games: Exact. Level: Hard, Expert. Proof: Section 3. Fix size: small (a level-aware kit). Section 3.

**G17. The intro's demo plays Normal's board while the round deals a bigger or tighter one (the cards and Strategy games show their still at a level instead).**  
Severity: nice. Games: Tessellate, Pipeline, Chroma Lines, Skid, Topsy-Turvy, Gridlock, Lightbender, Box Six, Colour Flood, Hanoi, Mosaic, Polypotions, Safe Cracker. Level: Hard and Expert. Proof: Section 5. Fix size: small. Section 5.

**G18. Text under 11 px: Lookout's intro picture letters 9 px, Lamplighter's intro "Before" and "After" 10 px, the bundled demos' "Demo" label 10 px, Polypotions' reveal line and Matchmaker's "Best streak" 10 px.**  
Severity: nice. Games: Lookout, Lamplighter, Polypotions, Matchmaker, Tessellate. Level: every level. Proof: `s4-lookout-intro-letters-390.webp`, `s4-tessellate-demo-label-390.webp`. Fix size: small. Section 4.

**G19. Some numbered discs touch or overlap their neighbour by up to 13 × 12 px; every number stays readable.**  
Severity: nice. Games: Ascend. Level: Easy, Hard, Expert. Proof: `s4-ascend-discs-touch-390.webp`. Fix size: small. Section 4.

**G20. The "Pick a weight first" note covers the middle HUD pill while it shows.**  
Severity: nice. Games: Counterweight. Level: every level. Proof: `s4-counterweight-toast-over-pills-390.webp`. Fix size: small. Section 4.

**G21. Sound slots with no file beyond the Stage 12 pair (Moon Climb 5, Grappler 4, Breaker 3, Roofbound 3, the others 2): silent unless code plays a shared sound there.**  
Severity: nice. Games: Moon Climb, Breaker, Roofbound, Grappler, Coral Pop, Rainbow Bridge, Fission, Orbit, Tilt, Pull!, Curl Champ. Level: every level. Proof: Section 7 table. Fix size: small each (recordings). Section 7.

**G22. Meteor is the only arcade game without its own music bed (it plays the borrowed `music_eatgrow`).**  
Severity: nice. Games: Meteor. Level: every level. Proof: Section 7. Fix size: small (a recording). Section 7.

**G23. The puzzle's board and controls sit at the bottom with a large empty band above (Gridlock: about 250 px). By design (phone-gap-check); listed because the brief asks about large gaps.**  
Severity: nice. Games: (Pattern, Logic, Attention, Number puzzles). Level: every level. Proof: `s4-gridlock-gap-390.webp`. Fix size: none. Section 4.

**G24. The perfect bots reached under 200 on some deals (Gemstone Hard 190, Expert 164; Cue Ball Easy 195; Orbit Expert 194; Tenfall 193–197; Pipeline 196–199; Strikeout 190–196; Checkout 193–198). The bots are not oracles; each game's own check proves 200.**  
Severity: nice. Games: (every game). Level: Normal and the levels tried. Proof: Section 3. Fix size: none. Section 3.


## The games, one card each

**Roundabout** (Word, group A). Section 1 passed at every level. Findings: G6 intro shows a still, demo waits for the workflow (should fix); G11 HUD pill numbers just under 4.5:1 (should fix).

**Strikeout** (Word, group A). Section 1 passed at every level. Findings: G6 intro shows a still, demo waits for the workflow (should fix).

**Swapword** (Word, group A). Section 1 passed at every level. Findings: G6 intro shows a still, demo waits for the workflow (should fix).

**Exact** (Number, group A). Section 1 passed at every level. Findings: G1 game page shows the wrong seconds (should fix); G2 intro category line cut with … (should fix); G3 goal line cut with … at 375 px (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G16 kit plays one target (nice); G23 board low with an empty band above (by design) (nice).

**Ballpark** (Number, group A). Section 1 passed at every level. Findings: G1 game page shows the wrong seconds (should fix); G2 intro category line cut with … (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G23 board low with an empty band above (by design) (nice).

**Ascend** (Speed, group A). Section 1 passed at every level. Findings: G6 intro shows a still, demo waits for the workflow (should fix); G11 HUD pill numbers just under 4.5:1 (should fix); G13 strong medians out of order (nice); G19 discs touch (nice).

**Bonk** (Speed, group A). Section 1 passed at every level. Findings: G6 intro shows a still, demo waits for the workflow (should fix).

**Tessellate** (Pattern, group A). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G12 average medians out of order (nice); G17 intro demo shows Normal's board at a level (nice); G18 text under 11 px (nice); G23 board low with an empty band above (by design) (nice).

**Pipeline** (Pattern, group A). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G3 goal line cut with … at 375 px (should fix); G11 HUD pill numbers just under 4.5:1 (should fix); G17 intro demo shows Normal's board at a level (nice); G23 board low with an empty band above (by design) (nice).

**Colour Flood** (Logic, group A). Section 1 passed at every level. Findings: G1 game page shows the wrong seconds (should fix); G17 intro demo shows Normal's board at a level (nice); G23 board low with an empty band above (by design) (nice).

**Shikaku** (Logic, group A). Section 1 passed at every level. Findings: G3 goal line cut with … at 375 px (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G23 board low with an empty band above (by design) (nice).

**Hover** (Arcade, group A). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G5 intro score row adds up to under 200 (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G14 strong player finished none at Expert (nice). Overcharge window not seen in the browser (the scripted run ended first).

**Breaker** (Arcade, group A). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G8 average player scores more on Hard and Expert (should fix); G21 silent sound slots (nice).

**Wavefront** (Arcade, group A). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G5 intro score row adds up to under 200 (should fix); G6 intro shows a still, demo waits for the workflow (should fix).

**Meteor** (Arcade, group A). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G5 intro score row adds up to under 200 (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G22 no music bed of its own (nice).

**Pinball** (Arcade, group A). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G5 intro score row adds up to under 200 (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G12 average medians out of order (nice). Overcharge window not seen in the browser (the scripted run ended first).

**Blockzone** (Arcade, group A). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G13 strong medians out of order (nice).

**Cue Ball** (Arcade, group A). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G4 fouls not named in the reveal (should fix); G6 intro shows a still, demo waits for the workflow (should fix).

**Iron Wall** (Arcade, group A). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G5 intro score row adds up to under 200 (should fix); G6 intro shows a still, demo waits for the workflow (should fix).

**Grappler** (Arcade, group A). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G21 silent sound slots (nice).

**Moon Climb** (Arcade, group A). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G21 silent sound slots (nice).

**Gemstone** (Arcade, group A). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G5 intro score row adds up to under 200 (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G13 strong medians out of order (nice).

**Coral Pop** (Arcade, group A). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G5 intro score row adds up to under 200 (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G7 Expert reef never cleared in the sample (should fix); G21 silent sound slots (nice).

**Nucleus** (Word, group B). Section 1 passed at every level. Findings: G6 intro shows a still, demo waits for the workflow (should fix); G11 HUD pill numbers just under 4.5:1 (should fix); G12 average medians out of order (nice); G13 strong medians out of order (nice).

**Interlock** (Word, group B). Section 1 passed at every level. Findings: G6 intro shows a still, demo waits for the workflow (should fix); G11 HUD pill numbers just under 4.5:1 (should fix).

**Slider** (Word, group B). Section 1 passed at every level. Findings: G6 intro shows a still, demo waits for the workflow (should fix); G11 HUD pill numbers just under 4.5:1 (should fix); G12 average medians out of order (nice).

**Counterweight** (Number, group B). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G20 note covers a HUD pill (nice); G23 board low with an empty band above (by design) (nice).

**Flash** (Speed, group B). Section 1 passed at every level. Findings: G6 intro shows a still, demo waits for the workflow (should fix).

**Double Take** (Attention, group B). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G12 average medians out of order (nice); G23 board low with an empty band above (by design) (nice).

**Forage** (Word, group B). Section 1 passed at every level. Findings: G6 intro shows a still, demo waits for the workflow (should fix); G11 HUD pill numbers just under 4.5:1 (should fix); G12 average medians out of order (nice); G13 strong medians out of order (nice).

**Gridlock** (Pattern, group B). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G11 HUD pill numbers just under 4.5:1 (should fix); G17 intro demo shows Normal's board at a level (nice); G23 board low with an empty band above (by design) (nice).

**Box Six** (Logic, group B). Section 1 passed at every level. Findings: G1 game page shows the wrong seconds (should fix); G17 intro demo shows Normal's board at a level (nice); G23 board low with an empty band above (by design) (nice).

**Chroma Lines** (Pattern, group B). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G17 intro demo shows Normal's board at a level (nice); G23 board low with an empty band above (by design) (nice).

**Skid** (Pattern, group B). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G11 HUD pill numbers just under 4.5:1 (should fix); G17 intro demo shows Normal's board at a level (nice); G23 board low with an empty band above (by design) (nice).

**Heave** (Pattern, group B). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G11 HUD pill numbers just under 4.5:1 (should fix); G12 average medians out of order (nice); G23 board low with an empty band above (by design) (nice).

**Lightbender** (Pattern, group B). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G10 average player's median is 0 (should fix); G11 HUD pill numbers just under 4.5:1 (should fix); G17 intro demo shows Normal's board at a level (nice); G23 board low with an empty band above (by design) (nice).

**Hanoi** (Logic, group B). Section 1 passed at every level. Findings: G1 game page shows the wrong seconds (should fix); G17 intro demo shows Normal's board at a level (nice); G23 board low with an empty band above (by design) (nice).

**Labyrinth** (Attention, group B). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G23 board low with an empty band above (by design) (nice).

**Polypotions** (Logic, group B). Section 1 passed at every level. Findings: G1 game page shows the wrong seconds (should fix); G17 intro demo shows Normal's board at a level (nice); G18 text under 11 px (nice); G23 board low with an empty band above (by design) (nice).

**Safe Cracker** (Logic, group B). Section 1 passed at every level. Findings: G1 game page shows the wrong seconds (should fix); G17 intro demo shows Normal's board at a level (nice); G23 board low with an empty band above (by design) (nice).

**Bomb Defusal** (Attention, group B). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G10 average player's median is 0 (should fix); G23 board low with an empty band above (by design) (nice).

**Topsy-Turvy** (Pattern, group B). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G11 HUD pill numbers just under 4.5:1 (should fix); G17 intro demo shows Normal's board at a level (nice); G23 board low with an empty band above (by design) (nice).

**Don’t Break the Chain** (Speed, group B). Section 1 passed at every level. Findings: G6 intro shows a still, demo waits for the workflow (should fix).

**Mosaic** (Logic, group B). Section 1 passed at every level. Findings: G1 game page shows the wrong seconds (should fix); G17 intro demo shows Normal's board at a level (nice); G23 board low with an empty band above (by design) (nice).

**Matchmaker** (Attention, group B). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G18 text under 11 px (nice); G23 board low with an empty band above (by design) (nice).

**High Rise** (Arcade, group B). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G6 intro shows a still, demo waits for the workflow (should fix).

**Minefield** (Logic, group B). Section 1 passed at every level. Findings: G1 game page shows the wrong seconds (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G15 no level-aware bot (nice); G23 board low with an empty band above (by design) (nice).

**Mahjong Solitaire** (Arcade, group B). Section 1 passed at every level. Findings: G1 game page shows the wrong seconds (should fix); G2 intro category line cut with … (should fix); G6 intro shows a still, demo waits for the workflow (should fix).

**Apex** (Arcade, group B). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G13 strong medians out of order (nice).

**Free Cell** (Arcade, group B). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G6 intro shows a still, demo waits for the workflow (should fix).

**Summit** (Arcade, group B). Section 1 passed at every level. Findings: G1 game page shows the wrong seconds (should fix); G2 intro category line cut with … (should fix); G5 intro score row adds up to under 200 (should fix); G6 intro shows a still, demo waits for the workflow (should fix).

**Five Hands** (Arcade, group B). Section 1 passed at every level. Findings: G1 game page shows the wrong seconds (should fix); G2 intro category line cut with … (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G13 strong medians out of order (nice).

**Crazy Golf** (Arcade, group B). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G13 strong medians out of order (nice).

**Curl Champ** (Arcade, group B). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G21 silent sound slots (nice).

**Rally** (Arcade, group B). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G13 strong medians out of order (nice). Overcharge window not seen in the browser (the scripted run ended first).

**Tempo** (Arcade, group B). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G5 intro score row adds up to under 200 (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G13 strong medians out of order (nice).

**Spacewalk** (Arcade, group B). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G13 strong medians out of order (nice).

**Tents and Trees** (Logic, group B). Section 1 passed at every level. Findings: G6 intro shows a still, demo waits for the workflow (should fix); G23 board low with an empty band above (by design) (nice).

**Lamplighter** (Logic, group B). Section 1 passed at every level. Findings: G6 intro shows a still, demo waits for the workflow (should fix); G18 text under 11 px (nice); G23 board low with an empty band above (by design) (nice).

**Roofbound** (Arcade, group B). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G21 silent sound slots (nice).

**Rainbow Bridge** (Arcade, group B). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G5 intro score row adds up to under 200 (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G21 silent sound slots (nice).

**Fission** (Arcade, group B). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G14 strong player finished none at Expert (nice); G21 silent sound slots (nice).

**Orbit** (Arcade, group B). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G5 intro score row adds up to under 200 (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G21 silent sound slots (nice).

**Tilt** (Arcade, group B). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G9 average player's Expert above Hard (should fix); G21 silent sound slots (nice).

**Lookout** (Word, group B). Section 1 passed at every level. Findings: G6 intro shows a still, demo waits for the workflow (should fix); G18 text under 11 px (nice).

**Tenfall** (Speed, group B). Section 1 passed at every level. Findings: G6 intro shows a still, demo waits for the workflow (should fix).

**Pull!** (Speed, group B). Section 1 passed at every level. Findings: G6 intro shows a still, demo waits for the workflow (should fix); G21 silent sound slots (nice).

**Integer Pyramid** (Number, group B). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G23 board low with an empty band above (by design) (nice).

**Trail** (Logic, group B). Section 1 passed at every level. Findings: G6 intro shows a still, demo waits for the workflow (should fix); G14 strong player finished none at Expert (nice); G23 board low with an empty band above (by design) (nice).

**Checkout** (Number, group B). Section 1 passed at every level. Findings: G1 game page shows the wrong seconds (should fix); G2 intro category line cut with … (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G10 average player's median is 0 (should fix); G23 board low with an empty band above (by design) (nice).

**Loopline** (Logic, group B). Section 1 passed at every level. Findings: G6 intro shows a still, demo waits for the workflow (should fix); G23 board low with an empty band above (by design) (nice).

**Regions** (Logic, group B). Section 1 passed at every level. Findings: G6 intro shows a still, demo waits for the workflow (should fix); G23 board low with an empty band above (by design) (nice).

**Island Link** (Logic, group B). Section 1 passed at every level. Findings: G6 intro shows a still, demo waits for the workflow (should fix); G10 average player's median is 0 (should fix); G23 board low with an empty band above (by design) (nice).

**Kakuro** (Number, group B). Section 1 passed at every level. Findings: G2 intro category line cut with … (should fix); G6 intro shows a still, demo waits for the workflow (should fix); G23 board low with an empty band above (by design) (nice).

**Operator** (Number, group C). Group C (to retire): section 1 only, at Normal. Deals, plays and grades without an error. The game page shows the wrong seconds at Hard and Expert (G1).

**Brimful** (Number, group C). Group C (to retire): section 1 only, at Normal. Deals, plays and grades without an error.

**Eagle Eye** (Attention, group C). Group C (to retire): section 1 only, at Normal. Deals, plays and grades without an error.

**Tally** (Attention, group C). Group C (to retire): section 1 only, at Normal. Deals, plays and grades without an error.

**Cryptogrid** (Word, group C). Group C (to retire): section 1 only, at Normal. Deals, plays and grades without an error. The game page shows the wrong seconds at Hard and Expert (G1).

**Home Run** (Arcade, group C). Group C (to retire): section 1 only, at Normal. Deals, plays and grades without an error.

**Top Bins** (Arcade, group C). Group C (to retire): section 1 only, at Normal. Deals, plays and grades without an error.

**Thirteen** (Arcade, group C). Group C (to retire): section 1 only, at Normal. Deals, plays and grades without an error.

**Ball Tracker** (Arcade, group C). Group C (to retire): section 1 only, at Normal. Deals, plays and grades without an error.

## The sections in detail

### Section 1: Does it work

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

### Section 2: Levels tell the truth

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

### Section 3: The figures per level

**How.** `games-figures.ts` dealt 8 rounds a level through the room path (`level-tune.ts`'s `dealAt`) and played each with
the existing players, graded by the server's own code: arcade games the skill-band bots at Average and at Elite held to
the human limits ("strong", 0.25 s to react and 0.15 s to move), plus the Perfect bot on 2–3 deals; puzzles the
puzzle-fairness kits at Average and Near-perfect ("strong") plus a flawless kit player; Ascend and Don't Break the Chain
the level-aware players of `speed-levels-tune.ts`; the Number family `scripts/number-human-tune.ts`. The whole tables are
in the last section, "Figures for Joe's tuning". This report gives no verdict on any level's difficulty and no target.

**Flags (only the kinds asked for).**

- **A level the strong player never finishes** (0 of 8): Coral Pop Expert (the reef never cleared; the perfect bot's
  best 180, so on these deals no measured player finished it), Trail Expert, Hover Expert and Fission Expert (in these
  three the perfect player did finish, at 200). No level was found that cannot be finished at all, except as the Coral
  Pop sample shows. Eight games have no finish at all
  (the run always lasts to the buzzer: Forage, Gemstone, High Rise, Meteor, Pinball, Rally, Spacewalk, Tempo); they are
  marked "no finish" and not flagged.
- **Played runs scoring 0** (the average player, 8 runs a level): Island Link Easy 1, Normal 2, Hard 5, Expert 6 (median
  0 at Hard and Expert); Lightbender Normal 1, Hard 3, Expert 5 (median 0 at Expert); Bomb Defusal Easy 1, Hard 4,
  Expert 4 (median 0 at Hard and Expert); Checkout Expert (the Number tool's average person: median 0; the kit: 3 of 8);
  Safe Cracker Normal 2, Hard 3; Gridlock Normal, Hard and Expert 1 each; Tents and Trees Expert 1. These are puzzles
  whose unfinished credit is 0 when nothing correct is in place; a played run at 0 is what the kit's average player
  produced, not a fault proved in the grader.
- **Levels out of order with their neighbours** (a median more than 5 points above the easier level's):
  - Average player: Nucleus Hard 72 above Normal 54; Slider Expert 194 above Hard 186; Forage Hard 67 above Normal 53 and
    Expert 95 above Hard 67; Tessellate Normal 73 above Easy 48; Heave Expert 34 above Hard 25; Double Take Expert 65
    above Hard 54; Breaker Hard 127 above Normal 76 and Expert 151 above Hard 127; Pinball Hard 66 above Normal 38; Tilt
    Expert 45 above Hard 13.
  - Strong player: Nucleus Expert 200 above Hard 180; Forage Expert 200 above Hard 176; Ascend Expert 200 above Hard
    191; Blockzone Hard 197 above Normal 182; Rally Expert 192 above Hard 156; Tempo Hard 198 above Normal 189; Spacewalk
    Hard 197 above Normal 190; Apex Expert 199 above Hard 186; Crazy Golf Expert 199 above Hard 188; Gemstone Hard 195
    above Normal 164; Five Hands Expert 173 above Hard 160.
  - With 8 runs a level a gap of 5–15 points can be noise; the Breaker, Tilt and Forage gaps are larger than that.
- **A perfect run under 200.** The perfect bots (2–3 deals) did not reach 200 on Gemstone Hard (190) and Expert (164),
  Coral Pop Normal (189), Hard (197) and Expert (180), Cue Ball Easy (195), Orbit Expert (194), Tenfall Normal and Hard
  (193) and Expert (197), Pipeline at every level (196–199), Strikeout Normal (196) and Hard (190), Checkout Hard (198)
  and Expert (193). The bots are not oracles: each game's own check proves 200 with its oracle where one exists (for
  example the Strategy and Cards & Board level checks), so this is a measure of the bots, not a proof that 200 cannot be
  reached.
- **A game with no tool to measure it properly.**
  - *Minefield* (Logic): its skill-band bot is written for the Normal world (its spec has no level-aware game), so at
    Easy, Hard and Expert it plays Normal's plan against another board; its figures at those levels (191 / 133 / 85
    average) are not a fair measure.
  - *Exact* Hard and Expert: the generic Exact kit plays only the first of a Hard or Expert round's targets (65 and 43 at
    best); the Number tool's figures are used instead.
  - The group C games were not measured (section 1 only, as asked).

**No figure differed between the phone and the server, and no deal or run failed** (section 1).

### Section 4: The screen at 375×667 and 390×844

**How.** Every browser round of sections 1 and 4 was scanned in the page (`games-browse.ts`: text under 11 px, text cut
with "…" by CSS or typed, text off the screen's edge, controls within 12 px of the bottom, overlapping controls, contrast
under 4.5:1) on the game page, the intro, the live round and the reveal, and every frame went into a contact sheet that
was looked at. Canvas art is not read by the scan, so canvas text was judged by eye. 390×844 is the iPhone 14's
viewport; 375×667 the iPhone SE's. The home bar and notch were not emulated in this pass (the safe-area and
bottom-clearance checks do that), so "near the bottom" means the layout viewport's bottom.

**At 390×844 (every game, every level).** The scan found nothing cut off the screen's edge, no control within 12 px of
the bottom or under the home bar on any game screen, and no HUD number shown twice. What it and the frames did find:

- **The intro's category line is cut with "…"** on Bomb Defusal ("Attention, Practi…", picture
  `s4-bomb-intro-category-cut-390.webp`): the longest category name beside a level badge. The same cut as journeys B15
  (Pattern at 375 px), at 390 px; at 375 px it reaches far more games (below).
- **HUD pill numbers just under 4.5:1.** The coloured value in the puzzles' label-and-value pills measures 4.29–4.33:1
  (Gridlock, Skid, Pipeline, Heave, Topsy-Turvy, Roundabout's "0 / 14", Interlock, Slider, Forage, Nucleus) and 4.01:1
  (Lightbender, Ascend), at 13–15 px. Picture: `s4-gridlock-hud-390.webp` ("Par 15"). Gridlock's Undo and Reset labels
  4.29:1 at 14 px.
- **Text under 11 px in intro pictures and reveals:** Lookout's intro picture letters 9 px
  (`s4-lookout-intro-letters-390.webp`), Lamplighter's intro "Before" and "After" 10 px, the "Demo" label on the 13
  bundled demos 10 px (`s4-tessellate-demo-label-390.webp`), Polypotions' reveal line "13 for progress · 10 % of the way"
  10 px.
- **Ascend's discs touch.** At Easy, Hard and Expert some numbered discs touch or overlap their neighbour by up to
  13 × 12 px (Easy's 6 and 13: `s4-ascend-discs-touch-390.webp`); every number stays readable and tappable in the frames.
- **Counterweight's "Pick a weight first" note sits over the HUD pills** for as long as it shows, hiding the middle
  pill (`s4-counterweight-toast-over-pills-390.webp`).
- **Puzzle boards sit low with a large empty band above them** (Gridlock's play screen: about 250 px of empty
  background between the goal line and the board, `s4-gridlock-gap-390.webp`). This is the games foundation's phone
  layout (board and controls together at the bottom, proved by phone-gap-check), listed because the brief asks about
  large gaps; not counted as a finding.
- **Checked and not findings:** the gold buttons (Ready, Play again) measure about 1:1 because their gold face is drawn
  on `::before`, which a DOM scan cannot see; the dark text on them is clear in every frame. Arcade reveals whose
  breakdown runs under the Back / Challenge / Play again footer scroll clear of it (the footer is fixed). "Wait…" in
  Flash's intro is the game's own word, not cut text.

**At 375×667 (every game at Normal, and every level of the 32 games whose board or HUD changes size with the level).**
179 rounds. Nothing was found off the screen's edge, under the home bar or within 12 px of the bottom on any game screen,
and no HUD number shown twice. New at this size:

- **The intro's category line is cut with "…" on 54 games' intros**: all 32 arcade games ("Arcade, Prac…") and every
  Number (8), Attention (6) and Pattern (8) game, beside the level badge (group C included). Journeys B15 found this for "Pattern, Practice" from the Home
  tab's intro; it is the same cut in every category but Word, Speed and Logic at this width. Picture:
  `s4-iron-wall-intro-category-cut-375.webp`.
- **The goal line is cut with "…" during play** where the line shares its row with a progress count: Exact Hard and
  Expert ("Use the numbers to make the tar…" beside "Stage 1 of 2", `s4-exact-hard-goal-cut-375.webp`), Shikaku Hard and
  Expert ("Cut rectangles, one number e…" beside "1 / 150 covered", `s4-shikaku-expert-goal-cut-375.webp`) and Pipeline
  Expert ("Connect every pipe to the sou…"). Normal fits on every one of them.
- **The intro's score chips lose their names** where four chips don't fit: Iron Wall shows "Armour 110, ★ 30, ⏱ 20,
  ★ 30" (same picture), as Orbit does at 390 (section 5).
- **Text under 11 px:** Matchmaker's reveal label "Best streak" 10 px at every level; the 390 list (Lookout's and
  Lamplighter's intro pictures, the "Demo" label, Polypotions' reveal line) holds here too.
- **Three rounds were played again** because the fast-forwarded clock aborted their grade request (Gridlock Expert,
  Chroma Lines Easy) or the machine stopped the runner (Mahjong Easy); the second runs passed.
- **Boards at their largest level fit**: Shikaku's 10 × 15 Expert grid, Lookout's 10 × 12, Roundabout's 9 × 12, Ascend's
  Expert discs and the cards and Mahjong layouts all stay inside the screen with their controls clear of the bottom.

**Contact sheets**, one per category or arcade group, Normal at both sizes (intro, play and reveal for every game):
`screenshots/audit-dec-2026/games/sheet-<category>-390x844.webp` and `sheet-<category>-375x667.webp`.

### Section 5: Intro and reveal

**How.** From the 305 browser rounds of section 1 (intro text, `[data-intro-demo]`, `[data-intro-still]`, the reveal's
text, breakdown rows and picture), `games-breakdown.ts` (each server grade's stored breakdown lines added up against
the stored score, 24 runs a game: 3 deals × 4 levels × average and strong), and the repository for demos the local
database cannot hold.

**Intro demos.**

- **13 games play a demo** in the browser: the bundled demos (`src/lib/duel/bundledDemos/`) of Tessellate, Pipeline,
  Chroma Lines, Skid, Topsy-Turvy, Gridlock and Lightbender (Pattern) and Box Six, Colour Flood, Hanoi, Mosaic,
  Polypotions and Safe Cracker (Logic). Each was recorded on today's stamp and its own check proves it against today's
  deal. They play at every level, so at Hard and Expert the intro shows Normal's board in action while the round deals a
  bigger or tighter one (the cards and Strategy games show their still at a level instead).
- **The other 70 games show a still** (every intro had its picture; none showed nothing). Demo runs for most of them are
  recorded in the repository and wait for the manual "Save intro demos" workflow, which has never been run (0 runs on
  GitHub): Word (`word-demos.json`), Number, Speed, Attention, the second Logic set, Action, Cards & Board, Strategy,
  Retro, Crazy Golf and the Sports sets. Until it runs, the live app plays only what the live database already holds,
  and the demo-stop rules refuse demos recorded on older stamps for every overhauled game, so these show their still
  (worked out from the code, not seen live).

**Goal, how and score lines.** Every intro's goal and how lines were read against the game's rules for group A and
matched. The "?" help's score list adds up to 200 in every game. **The intro's score row does not**: it shows at most
four parts, so where a game has five or six, the row's numbers add up to less than the "Up to 200 points" above it, and
some chips lose their names to fit. At Normal, 390×844:

| Game | The intro's chips add up to | Left out |
| --- | --- | --- |
| Orbit | 177 (Planets 130, Speed 20, ★ 15, ★ 12) | 23; the two star chips have no name |
| Coral Pop | 180 | 20 |
| Summit | 180 | 20 |
| Tempo | 185 | 15 |
| Pinball | 185 | 15 |
| Iron Wall | 190 (Armour, Weak spots, Fast reloads, Drones) | Base intact 10 |
| Hover, Meteor, Gemstone, Rainbow Bridge, Wavefront | 190 | 10 |

Flash's row shows Reactions 200 and Steady hand 15 (215); the help explains the total is capped at 200. Pictures:
`intro-score-orbit.webp`, `intro-score-iron-wall.webp`.

**Reveal breakdowns.** In all 74 games of groups A and B the stored breakdown adds up to the stored score, every level,
every run graded (1,776 runs). One game shows a deduction with no reason: **Cue Ball's fouls** are stored only as a total, so the reveal
reads "Penalties −10" (−90 in one Expert run) with no line saying which fouls they were; every other penalty in the
arcade games is named in its row (Minefield's "1 mine hit (−5)", Mahjong's "1 shuffle (−2)") as well as in the
Penalties line. Example, Cue Ball Expert, strong player: "Your balls 140 · Black 0 · Pots in a row 10 · Speed 20 ·
Penalties −90 · Total 80".

**Run picture or solution.** Shown in every one of the 305 reveals (the run picture for arcade games, the solution or the
final board for puzzles).

### Section 6: First seconds (group A)

**How.** The speed report already measured Play → playable at 4× CPU for every game and the arcade games' frame rate in
their first seconds at 1× and 4× (S-F5: 24 of 32 arcade games under 30 fps at 4×, among them Hover, Breaker, Meteor,
Grappler and Gemstone). Not measured there: the group A puzzles and Bonk frame by frame, and Play → playable at normal
speed. `games-first-seconds.ts` did that on the local production build: a fresh browser each run, 390×844 at pixel
ratio 3, the game's page settled, then Play; Play → playable is the tap to the live stage after the 3-2-1; frames are
counted by `requestAnimationFrame` over the live round's first 5 s; 3 runs each at CPU 1× and 4×, medians. Headless
Chromium draws in software, so 4× is harsher than a phone's GPU; nothing here was measured on a phone.

**Result: no finding.** Every one held 59–60 frames a second in its first 5 s at both speeds, with no frame later than
67 ms and at most one long task. Play → playable is 3.4–3.9 s, almost all of it the intro's own 3-2-1.

| Game | Play → playable 1× | 4× | fps 1× | fps 4× | Slowest frame 4× | Long tasks 4× |
| --- | --- | --- | --- | --- | --- | --- |
| Roundabout | 3,467 ms | 3,552 ms | 60 | 59 | 33 ms | 0 |
| Strikeout | 3,433 ms | 3,446 ms | 60 | 60 | 33 ms | 0 |
| Swapword | 3,418 ms | 3,674 ms | 60 | 59 | 67 ms | 1 |
| Exact | 3,388 ms | 3,762 ms | 60 | 60 | 33 ms | 0 |
| Ballpark | 3,430 ms | 3,746 ms | 60 | 60 | 33 ms | 0 |
| Ascend | 3,430 ms | 3,477 ms | 60 | 60 | 33 ms | 0 |
| Bonk | 3,419 ms | 3,876 ms | 60 | 59 | 33 ms | 0 |
| Tessellate | 3,440 ms | 3,669 ms | 60 | 60 | 33 ms | 0 |
| Pipeline | 3,445 ms | 3,652 ms | 60 | 59 | 67 ms | 0 |
| Colour Flood | 3,430 ms | 3,480 ms | 60 | 60 | 33 ms | 0 |
| Shikaku | 3,420 ms | 3,528 ms | 60 | 59 | 50 ms | 0 |

The 12 group A arcade games are covered by S-F5 and not measured again here.

### Section 7: Sound and feel

**How.** `games-sounds.ts` reads the sound manifest as the app does (with the new-game set applied) and counts each live
game's slots (`<game>.<event>`): "own file" a recording of its own, "new-game set file" one of the stand-in files made
for Joe's recordings (`NEW_GAME_SOUND_FILES`: a library sound in the slot until the recording arrives), "silent" no file
at all. The music bed is the one the round really plays, from the app's own `roundMusicFor`. The Overcharge window was
watched in the browser (`games-overcharge.ts`: the page clock stepped every 250 ms through a Normal round, the header read
for "Double points"). Counts only: nothing here says how anything sounds, and a silent slot may still make a sound if the
game's code plays a shared sound in its place (not traced).

**Findings.**

- **Every game has a music bed.** 31 arcade games have their own; Meteor plays the borrowed `music_eatgrow`; Tempo's own
  track is tick-locked to its chart; every puzzle plays its category's bed.
- **The two Stage 12 slots, `<game>.signature` and `<game>.finish`, are silent in every game** (by design until Joe's
  recordings: `docs/sound-cues/stage12-elevenlabs.md`). The Word games have only `signature`.
- **Silent beyond those two** (no file, so nothing plays there unless code plays a shared sound): Moon Climb 5
  (fallWhistle, flowBreak, scuff, scrollTally, lanternSway), Breaker 3 (ballLost, brickHit, paddle), Roofbound 3,
  Grappler 4, Coral Pop 2 (load, pop), Rainbow Bridge 2, Fission 2, Orbit 2, Tilt 2, Pull! 2, Curl Champ 2, and one each
  in High Rise, Gemstone, Pinball, Spacewalk, Lightbender, Tenfall and Ballpark.
- **The Word games run almost entirely on the new-game set**: 6 to 13 of each game's slots are stand-in files, one slot
  its own.
- **Overcharge** (every game that has a window): shown as "Double points · 8s" in 19 of 22 games at the expected moment.
  Hover, Pinball and Rally were not seen because the scripted run ended before the window opened (it opens between a
  quarter and two thirds of the way through); a run that tapped every half second ended sooner still. The window itself
  is proved in the sim by `overcharge-o1-check` and `overcharge-o2-check` (not re-run here); seeing it on screen in
  these three needs a played-through run, which only a development build's bot hook can give.

| Game | Group | Slots | Own file | New-game set file | Silent | Silent beyond signature and finish | Music bed | Overcharge window |
|---|---|---|---|---|---|---|---|---|
| Roundabout | A | 15 | 1 | 13 | 1 | – | shared: music_word_1 | none in the game |
| Strikeout | A | 8 | 1 | 6 | 1 | – | shared: music_word_1 | none in the game |
| Swapword | A | 9 | 1 | 7 | 1 | – | shared: music_word_3 | none in the game |
| Exact | A | 9 | 7 | 0 | 2 | – | shared: music_number_1 | none in the game |
| Ballpark | A | 12 | 8 | 1 | 3 | line | shared: music_number_3 | none in the game |
| Ascend | A | 10 | 8 | 0 | 2 | – | shared: music_speed_2 | none in the game |
| Bonk | A | 18 | 16 | 0 | 2 | – | shared: music_speed_3 | shown (16.75–24.25 s) |
| Tessellate | A | 10 | 8 | 0 | 2 | – | shared: music_pattern_1 | none in the game |
| Pipeline | A | 8 | 5 | 1 | 2 | – | shared: music_logic_2 | none in the game |
| Colour Flood | A | 8 | 5 | 1 | 2 | – | shared: music_logic_2 | none in the game |
| Shikaku | A | 8 | 4 | 2 | 2 | – | shared: music_logic_1 | none in the game |
| Hover | A | 26 | 24 | 0 | 2 | – | own | not seen (the scripted run ended at 5.25 s) |
| Breaker | A | 32 | 27 | 0 | 5 | ballLost, brickHit, paddle | own | shown (23–30.5 s) |
| Wavefront | A | 34 | 27 | 5 | 2 | – | own | shown (28.5–35.75 s) |
| Meteor | A | 25 | 19 | 4 | 2 | – | shared: music_eatgrow | shown (20.25–27.75 s) |
| Pinball | A | 24 | 21 | 0 | 3 | gameOver | own | not seen (the scripted run ended at 36.5 s) |
| Blockzone | A | 19 | 16 | 1 | 2 | – | own | shown (36.75–44 s) |
| Cue Ball | A | 19 | 17 | 0 | 2 | – | own | none in the game |
| Iron Wall | A | 31 | 27 | 1 | 2 | – | own | shown (24.25–29.75 s) |
| Grappler | A | 62 | 55 | 2 | 5 | crash, grapple, rockShake, rockLand | own | none in the game |
| Moon Climb | A | 20 | 13 | 0 | 7 | fallWhistle, flowBreak, scuff, scrollTally, lanternSway | own | shown (27.5–35 s) |
| Gemstone | A | 22 | 19 | 0 | 3 | chestHome | own | shown (25.75–33 s) |
| Coral Pop | A | 29 | 24 | 1 | 4 | load, pop | own | shown (46.5–53.75 s) |
| Nucleus | B | 13 | 1 | 11 | 1 | – | shared: music_word_1 | none in the game |
| Interlock | B | 13 | 1 | 11 | 1 | – | shared: music_word_3 | none in the game |
| Slider | B | 9 | 1 | 7 | 1 | – | shared: music_word_3 | none in the game |
| Counterweight | B | 12 | 8 | 2 | 2 | – | shared: music_number_2 | none in the game |
| Flash | B | 8 | 6 | 0 | 2 | – | shared: music_speed_1 | none in the game |
| Double Take | B | 8 | 5 | 1 | 2 | – | shared: music_attention_1 | none in the game |
| Forage | B | 15 | 1 | 13 | 1 | – | shared: music_word_2 | none in the game |
| Gridlock | B | 7 | 5 | 0 | 2 | – | shared: music_pattern_2 | none in the game |
| Box Six | B | 10 | 3 | 5 | 2 | – | shared: music_logic_1 | none in the game |
| Chroma Lines | B | 7 | 5 | 0 | 2 | – | shared: music_logic_2 | none in the game |
| Skid | B | 11 | 8 | 1 | 2 | – | shared: music_pattern_2 | none in the game |
| Heave | B | 8 | 4 | 2 | 2 | – | shared: music_logic_3 | none in the game |
| Lightbender | B | 10 | 4 | 3 | 3 | gem | shared: music_pattern_3 | none in the game |
| Hanoi | B | 11 | 8 | 1 | 2 | – | shared: music_logic_3 | none in the game |
| Labyrinth | B | 7 | 5 | 0 | 2 | – | shared: music_attention_3 | none in the game |
| Polypotions | B | 13 | 7 | 4 | 2 | – | shared: music_logic_3 | none in the game |
| Safe Cracker | B | 6 | 3 | 1 | 2 | – | shared: music_logic_2 | none in the game |
| Bomb Defusal | B | 8 | 5 | 1 | 2 | – | shared: music_logic_3 | none in the game |
| Topsy-Turvy | B | 9 | 7 | 0 | 2 | – | shared: music_pattern_3 | none in the game |
| Don’t Break the Chain | B | 9 | 7 | 0 | 2 | – | shared: music_speed_2 | none in the game |
| Mosaic | B | 10 | 3 | 5 | 2 | – | shared: music_logic_1 | none in the game |
| Matchmaker | B | 7 | 5 | 0 | 2 | – | shared: music_attention_2 | none in the game |
| High Rise | B | 22 | 17 | 2 | 3 | drop | own | shown (20–27.5 s) |
| Minefield | B | 12 | 7 | 3 | 2 | – | own | none in the game |
| Mahjong Solitaire | B | 17 | 15 | 0 | 2 | – | own | shown (38.5–46 s) |
| Apex | B | 20 | 17 | 2 | 1 | – | own | none in the game |
| Free Cell | B | 15 | 13 | 0 | 2 | – | own | none in the game |
| Summit | B | 15 | 13 | 0 | 2 | – | own | shown (16.25–23.75 s) |
| Five Hands | B | 14 | 12 | 0 | 2 | – | own | none in the game |
| Crazy Golf | B | 24 | 22 | 0 | 2 | – | own | none in the game |
| Curl Champ | B | 19 | 15 | 0 | 4 | clack, countTick | own | none in the game |
| Rally | B | 23 | 20 | 1 | 2 | – | own | not seen (the scripted run ended at 23.25 s) |
| Tempo | B | 18 | 16 | 0 | 2 | – | own track (tick-locked | shown (29.25–36.5 s) |
| Spacewalk | B | 23 | 20 | 0 | 3 | traffic | own | shown (23.5–31 s) |
| Tents and Trees | B | 9 | 5 | 2 | 2 | – | shared: music_logic_1 | none in the game |
| Lamplighter | B | 9 | 5 | 2 | 2 | – | shared: music_logic_1 | none in the game |
| Roofbound | B | 42 | 35 | 1 | 5 | crash, flipUp, flipDown | own | none in the game |
| Rainbow Bridge | B | 29 | 24 | 1 | 4 | pot, bump | own | none in the game |
| Fission | B | 28 | 23 | 1 | 4 | gameOver, lifeLost | own | shown (46.75–49.25 s) |
| Orbit | B | 22 | 16 | 2 | 4 | launch, crash | own | shown (44.75–51.75 s) |
| Tilt | B | 20 | 12 | 4 | 4 | cup, gate | own | none in the game |
| Lookout | B | 12 | 1 | 10 | 1 | – | shared: music_word_2 | none in the game |
| Tenfall | B | 15 | 12 | 0 | 3 | refused | shared: music_number_3 | none in the game |
| Pull! | B | 19 | 15 | 0 | 4 | goldSparkle, shatter | shared: music_speed_3 | shown (16.25–23.75 s) |
| Integer Pyramid | B | 13 | 10 | 1 | 2 | – | shared: music_number_2 | none in the game |
| Trail | B | 8 | 5 | 1 | 2 | – | shared: music_logic_3 | none in the game |
| Checkout | B | 16 | 14 | 0 | 2 | – | shared: music_number_2 | none in the game |
| Loopline | B | 11 | 9 | 0 | 2 | – | shared: music_logic_2 | none in the game |
| Regions | B | 11 | 9 | 0 | 2 | – | shared: music_logic_1 | none in the game |
| Island Link | B | 10 | 8 | 0 | 2 | – | shared: music_logic_3 | none in the game |
| Kakuro | B | 10 | 8 | 0 | 2 | – | shared: music_number_2 | none in the game |


### Section 8: Rooms

**How.** `games-rooms.ts` runs the app's real room server functions on the server-function harness's local PostgreSQL
(all migrations applied; the method of `server-functions-check`), with two signed-in guests in each room. Nine rooms,
71 rounds, were dealt with Room settings picks chosen so that 12 group A games came up, one per category where group A
has one (group A has no Attention and no Cards & Board game, so Speed, Action and Retro gave two or one extra). For each
target round both players sent the same answer (a kit's answer for puzzles, a bot's input log for arcade games), and the
same answer was graded through practice's own grading on the same deal.

**Result: no finding.** In all 71 rounds both players read identical released rounds (the same deal, byte for byte).
For all 12 targets the room score equals practice's score for the same input, and both players' stored scores are equal:

| Category | Game | Room (player 1, player 2) | Practice |
| --- | --- | --- | --- |
| Word | Roundabout | 162, 162 | 162 |
| Word | Strikeout | 186, 186 | 186 |
| Number | Exact | 200, 200 | 200 |
| Speed | Bonk | 195, 195 | 195 |
| Speed | Ascend | 167, 167 | 167 |
| Pattern | Tessellate | 196, 196 | 196 |
| Logic | Shikaku | 176, 176 | 176 |
| Retro | Breaker | 162, 162 | 162 |
| Action | Grappler | 123, 123 | 123 |
| Action | Iron Wall | 194, 194 | 194 |
| Strategy | Gemstone | 173, 173 | 173 |
| Sports | Cue Ball | 143, 143 | 143 |

**Limits.** Server side only: no phone drew these rounds, so this proves grading and dealing, not the room screens
(the rooms report covers those). Rooms deal Normal only, so no other level was tried.


## Figures for Joe's tuning

Section 3's figures, one table per family: medians of 8 deals a level ("strong" finished: of 8; "perfect best": the best
of the perfect player's 2–3 runs). "no finish": the run always lasts to the buzzer. Flags are only those listed in
section 3. No recommendations.

#### Word

| Game | Level | Average median | Strong median | Strong finished | Perfect best | Flags |
|---|---|---|---|---|---|---|
| Roundabout | Easy | 100 | 181 | 8/8 | 200 |  |
| Roundabout | Normal | 61 | 181 | 8/8 | 200 |  |
| Roundabout | Hard | 48 | 177 | 8/8 | 200 |  |
| Roundabout | Expert | 37 | 166 | 6/8 | 200 |  |
| Strikeout | Easy | 188 | 196 | 8/8 | 196 |  |
| Strikeout | Normal | 105 | 196 | 8/8 | 196 |  |
| Strikeout | Hard | 39 | 185 | 8/8 | 190 |  |
| Strikeout | Expert | 36 | 183 | 6/8 | 200 |  |
| Swapword | Easy | 195 | 200 | 8/8 | 200 |  |
| Swapword | Normal | 173 | 200 | 8/8 | 200 |  |
| Swapword | Hard | 56 | 200 | 8/8 | 200 |  |
| Swapword | Expert | 33 | 192 | 8/8 | 200 |  |
| Nucleus | Easy | 155 | 180 | 3/8 | 200 |  |
| Nucleus | Normal | 54 | 180 | 6/8 | 200 |  |
| Nucleus | Hard | 72 | 180 | 4/8 | 200 | average median above Normal (72 > 54) |
| Nucleus | Expert | 72 | 200 | 5/8 | 200 | strong median above Hard (200 > 180) |
| Interlock | Easy | 189 | 200 | 8/8 | 200 |  |
| Interlock | Normal | 116 | 200 | 8/8 | 200 |  |
| Interlock | Hard | 84 | 197 | 8/8 | 200 |  |
| Interlock | Expert | 41 | 189 | 8/8 | 200 |  |
| Slider | Easy | 190 | 200 | 8/8 | 200 |  |
| Slider | Normal | 189 | 200 | 8/8 | 200 |  |
| Slider | Hard | 186 | 200 | 8/8 | 200 |  |
| Slider | Expert | 194 | 200 | 8/8 | 200 | average median above Hard (194 > 186) |
| Forage | Easy | 135 | 200 | no finish | 200 |  |
| Forage | Normal | 53 | 182 | no finish | 200 |  |
| Forage | Hard | 67 | 176 | no finish | 200 | average median above Normal (67 > 53) |
| Forage | Expert | 95 | 200 | no finish | 200 | average median above Hard (95 > 67); strong median above Hard (200 > 176) |
| Lookout | Easy | 168 | 200 | 8/8 | 200 |  |
| Lookout | Normal | 154 | 200 | 8/8 | 200 |  |
| Lookout | Hard | 63 | 169 | 8/8 | 200 |  |
| Lookout | Expert | 26 | 170 | 8/8 | 200 |  |

#### Number

From `scripts/number-human-tune.ts` (its average and elite people under the human limits), the level-aware Number tool; "Perfect best (kit)" from the flawless kit player.

| Game | Level | Average median | Strong median | Strong finished | Strong runs at 200 | Perfect best (kit) | Flags |
|---|---|---|---|---|---|---|---|
| Exact | Easy | 200 | 200 | 8/8 | 8/8 | 200 |  |
| Exact | Normal | 171 | 200 | 8/8 | 8/8 | 200 |  |
| Exact | Hard | 65 | 200 | 8/8 | 5/8 | – (the kit plays one target) |  |
| Exact | Expert | 33 | 168 | 6/8 | 1/8 | – (the kit plays one target) |  |
| Ballpark | Easy | 147 | 200 | 8/8 | 6/8 | 200 |  |
| Ballpark | Normal | 87 | 200 | 8/8 | 8/8 | 200 |  |
| Ballpark | Hard | 60 | 199 | 8/8 | 4/8 | 200 |  |
| Ballpark | Expert | 47 | 197 | 8/8 | 3/8 | 200 |  |
| Counterweight | Easy | 196 | 200 | 8/8 | 8/8 | 200 |  |
| Counterweight | Normal | 95 | 200 | 8/8 | 7/8 | 200 |  |
| Counterweight | Hard | 62 | 196 | 8/8 | 2/8 | 200 |  |
| Counterweight | Expert | 31 | 198 | 8/8 | 3/8 | 200 |  |
| Integer Pyramid | Easy | 196 | 200 | 8/8 | 8/8 | 200 |  |
| Integer Pyramid | Normal | 50 | 195 | 8/8 | 2/8 | 200 |  |
| Integer Pyramid | Hard | 34 | 199 | 8/8 | 4/8 | 200 |  |
| Integer Pyramid | Expert | 31 | 178 | 6/8 | 2/8 | 200 |  |
| Checkout | Easy | 198 | 200 | 8/8 | 8/8 | 200 |  |
| Checkout | Normal | 50 | 200 | 8/8 | 8/8 | 200 |  |
| Checkout | Hard | 53 | 200 | 8/8 | 7/8 | 198 |  |
| Checkout | Expert | 0 | 197 | 8/8 | 2/8 | 193 | average median 0 |
| Kakuro | Easy | 180 | 200 | 8/8 | 8/8 | 200 |  |
| Kakuro | Normal | 80 | 200 | 8/8 | 8/8 | 200 |  |
| Kakuro | Hard | 65 | 198 | 8/8 | 3/8 | 200 |  |
| Kakuro | Expert | 53 | 184 | 7/8 | 1/8 | 200 |  |

#### Speed

| Game | Level | Average median | Strong median | Strong finished | Perfect best | Flags |
|---|---|---|---|---|---|---|
| Ascend | Easy | 174 | 200 | 8/8 | 200 |  |
| Ascend | Normal | 157 | 200 | 8/8 | 200 |  |
| Ascend | Hard | 65 | 191 | 8/8 | 200 |  |
| Ascend | Expert | 46 | 200 | 8/8 | 200 | strong median above Hard (200 > 191) |
| Bonk | Easy | 113 | 200 | 2/8 | 200 |  |
| Bonk | Normal | 102 | 198 | 2/8 | 200 |  |
| Bonk | Hard | 86 | 198 | 4/8 | 200 |  |
| Bonk | Expert | 51 | 197 | 2/8 | 200 |  |
| Flash | Easy | 175 | 200 | 8/8 | 200 |  |
| Flash | Normal | 134 | 200 | 8/8 | 200 |  |
| Flash | Hard | 64 | 200 | 8/8 | 200 |  |
| Flash | Expert | 16 | 200 | 8/8 | 200 |  |
| Don’t Break the Chain | Easy | 16 | 200 | 5/8 | 200 |  |
| Don’t Break the Chain | Normal | 10 | 70 | 2/8 | 200 |  |
| Don’t Break the Chain | Hard | 8 | 59 | 1/8 | 200 |  |
| Don’t Break the Chain | Expert | 7 | 51 | 2/8 | 200 |  |
| Tenfall | Easy | 180 | 190 | 8/8 | 200 |  |
| Tenfall | Normal | 99 | 186 | 8/8 | 193 |  |
| Tenfall | Hard | 65 | 186 | 8/8 | 193 |  |
| Tenfall | Expert | 61 | 176 | 8/8 | 197 |  |
| Pull! | Easy | 106 | 200 | 8/8 | 200 |  |
| Pull! | Normal | 79 | 200 | 8/8 | 200 |  |
| Pull! | Hard | 64 | 200 | 8/8 | 200 |  |
| Pull! | Expert | 46 | 200 | 6/8 | 200 |  |

#### Pattern

| Game | Level | Average median | Strong median | Strong finished | Perfect best | Flags |
|---|---|---|---|---|---|---|
| Tessellate | Easy | 48 | 200 | 8/8 | 200 |  |
| Tessellate | Normal | 73 | 200 | 8/8 | 200 | average median above Easy (73 > 48) |
| Tessellate | Hard | 44 | 189 | 8/8 | 200 |  |
| Tessellate | Expert | 43 | 178 | 7/8 | 200 |  |
| Pipeline | Easy | 189 | 195 | 8/8 | 199 |  |
| Pipeline | Normal | 75 | 192 | 8/8 | 197 |  |
| Pipeline | Hard | 59 | 186 | 8/8 | 196 |  |
| Pipeline | Expert | 43 | 168 | 8/8 | 197 |  |
| Gridlock | Easy | 200 | 200 | 8/8 | 200 |  |
| Gridlock | Normal | 41 | 200 | 8/8 | 200 | 1 played run(s) at 0 |
| Gridlock | Hard | 37 | 194 | 8/8 | 200 | 1 played run(s) at 0 |
| Gridlock | Expert | 29 | 189 | 8/8 | 200 | 1 played run(s) at 0 |
| Chroma Lines | Easy | 176 | 200 | 8/8 | 200 |  |
| Chroma Lines | Normal | 74 | 199 | 8/8 | 200 |  |
| Chroma Lines | Hard | 52 | 191 | 8/8 | 200 |  |
| Chroma Lines | Expert | 45 | 170 | 8/8 | 200 |  |
| Skid | Easy | 188 | 200 | 8/8 | 200 |  |
| Skid | Normal | 63 | 197 | 8/8 | 200 |  |
| Skid | Hard | 50 | 193 | 8/8 | 200 |  |
| Skid | Expert | 36 | 190 | 8/8 | 200 |  |
| Heave | Easy | 184 | 200 | 8/8 | 200 |  |
| Heave | Normal | 60 | 199 | 8/8 | 200 |  |
| Heave | Hard | 25 | 196 | 8/8 | 200 |  |
| Heave | Expert | 34 | 187 | 7/8 | 200 | average median above Hard (34 > 25) |
| Lightbender | Easy | 170 | 200 | 8/8 | 200 |  |
| Lightbender | Normal | 40 | 200 | 8/8 | 200 | 1 played run(s) at 0 |
| Lightbender | Hard | 20 | 187 | 8/8 | 200 | 3 played run(s) at 0 |
| Lightbender | Expert | 0 | 184 | 8/8 | 200 | 5 played run(s) at 0 |
| Topsy-Turvy | Easy | 192 | 200 | 8/8 | 200 |  |
| Topsy-Turvy | Normal | 83 | 200 | 8/8 | 200 |  |
| Topsy-Turvy | Hard | 41 | 198 | 8/8 | 200 |  |
| Topsy-Turvy | Expert | 35 | 198 | 8/8 | 200 |  |

#### Logic

| Game | Level | Average median | Strong median | Strong finished | Perfect best | Flags |
|---|---|---|---|---|---|---|
| Colour Flood | Easy | 195 | 200 | 8/8 | 200 |  |
| Colour Flood | Normal | 107 | 200 | 8/8 | 200 |  |
| Colour Flood | Hard | 69 | 198 | 8/8 | 200 |  |
| Colour Flood | Expert | 31 | 197 | 8/8 | 200 |  |
| Shikaku | Easy | 167 | 200 | 8/8 | 200 |  |
| Shikaku | Normal | 62 | 200 | 8/8 | 200 |  |
| Shikaku | Hard | 34 | 185 | 8/8 | 200 |  |
| Shikaku | Expert | 28 | 168 | 8/8 | 200 |  |
| Box Six | Easy | 168 | 200 | 8/8 | 200 |  |
| Box Six | Normal | 68 | 200 | 8/8 | 200 |  |
| Box Six | Hard | 55 | 191 | 8/8 | 200 |  |
| Box Six | Expert | 37 | 173 | 8/8 | 200 |  |
| Hanoi | Easy | 173 | 200 | 8/8 | 200 |  |
| Hanoi | Normal | 79 | 200 | 8/8 | 200 |  |
| Hanoi | Hard | 45 | 192 | 8/8 | 200 |  |
| Hanoi | Expert | 32 | 184 | 8/8 | 200 |  |
| Polypotions | Easy | 179 | 200 | 8/8 | 200 |  |
| Polypotions | Normal | 65 | 200 | 8/8 | 200 |  |
| Polypotions | Hard | 42 | 191 | 8/8 | 200 |  |
| Polypotions | Expert | 35 | 186 | 8/8 | 200 |  |
| Safe Cracker | Easy | 184 | 200 | 8/8 | 200 |  |
| Safe Cracker | Normal | 123 | 200 | 8/8 | 200 | 2 played run(s) at 0 |
| Safe Cracker | Hard | 31 | 195 | 8/8 | 200 | 3 played run(s) at 0 |
| Safe Cracker | Expert | 25 | 189 | 8/8 | 200 |  |
| Mosaic | Easy | 103 | 200 | 8/8 | 200 |  |
| Mosaic | Normal | 82 | 198 | 8/8 | 200 |  |
| Mosaic | Hard | 41 | 187 | 8/8 | 200 |  |
| Mosaic | Expert | 30 | 181 | 8/8 | 200 |  |
| Minefield | Easy | 191 | 200 | 8/8 | 200 |  |
| Minefield | Normal | 188 | 200 | 8/8 | 200 |  |
| Minefield | Hard | 133 | 200 | 8/8 | 200 |  |
| Minefield | Expert | 85 | 199 | 7/8 | 200 |  |
| Tents and Trees | Easy | 157 | 200 | 8/8 | 200 |  |
| Tents and Trees | Normal | 72 | 200 | 8/8 | 200 |  |
| Tents and Trees | Hard | 31 | 190 | 8/8 | 200 |  |
| Tents and Trees | Expert | 21 | 175 | 5/8 | 200 | 1 played run(s) at 0 |
| Lamplighter | Easy | 163 | 200 | 8/8 | 200 |  |
| Lamplighter | Normal | 49 | 198 | 8/8 | 200 |  |
| Lamplighter | Hard | 34 | 185 | 8/8 | 200 |  |
| Lamplighter | Expert | 27 | 177 | 7/8 | 200 |  |
| Trail | Easy | 176 | 200 | 8/8 | 200 |  |
| Trail | Normal | 76 | 200 | 8/8 | 200 |  |
| Trail | Hard | 23 | 102 | 1/8 | 200 |  |
| Trail | Expert | 18 | 96 | 0/8 | 200 |  |
| Loopline | Easy | 158 | 200 | 8/8 | 200 |  |
| Loopline | Normal | 76 | 200 | 8/8 | 200 |  |
| Loopline | Hard | 43 | 192 | 8/8 | 200 |  |
| Loopline | Expert | 29 | 169 | 8/8 | 200 |  |
| Regions | Easy | 177 | 200 | 8/8 | 200 |  |
| Regions | Normal | 95 | 198 | 8/8 | 200 |  |
| Regions | Hard | 36 | 185 | 8/8 | 200 |  |
| Regions | Expert | 31 | 165 | 5/8 | 200 |  |
| Island Link | Easy | 111 | 200 | 8/8 | 200 | 1 played run(s) at 0 |
| Island Link | Normal | 14 | 200 | 8/8 | 200 | 2 played run(s) at 0 |
| Island Link | Hard | 0 | 188 | 8/8 | 200 | 5 played run(s) at 0 |
| Island Link | Expert | 0 | 159 | 5/8 | 200 | 6 played run(s) at 0 |

#### Arcade: Retro

| Game | Level | Average median | Strong median | Strong finished | Perfect best | Flags |
|---|---|---|---|---|---|---|
| Hover | Easy | 138 | 200 | 8/8 | 200 |  |
| Hover | Normal | 45 | 200 | 6/8 | 200 |  |
| Hover | Hard | 25 | 193 | 2/8 | 200 |  |
| Hover | Expert | 18 | 190 | 0/8 | 200 |  |
| Breaker | Easy | 72 | 200 | 6/8 | 200 |  |
| Breaker | Normal | 76 | 170 | 4/8 | 200 |  |
| Breaker | Hard | 127 | 170 | 2/8 | 200 | average median above Normal (127 > 76) |
| Breaker | Expert | 151 | 155 | 2/8 | 200 | average median above Hard (151 > 127) |
| Wavefront | Easy | 183 | 200 | 8/8 | 200 |  |
| Wavefront | Normal | 169 | 195 | 8/8 | 200 |  |
| Wavefront | Hard | 147 | 195 | 7/8 | 200 |  |
| Wavefront | Expert | 152 | 190 | 5/8 | 200 |  |
| Meteor | Easy | 160 | 200 | no finish | 200 |  |
| Meteor | Normal | 122 | 196 | no finish | 200 |  |
| Meteor | Hard | 92 | 191 | no finish | 200 |  |
| Meteor | Expert | 37 | 185 | no finish | 200 |  |
| Pinball | Easy | 148 | 200 | no finish | 200 |  |
| Pinball | Normal | 38 | 193 | no finish | 200 |  |
| Pinball | Hard | 66 | 185 | no finish | 200 | average median above Normal (66 > 38) |
| Pinball | Expert | 25 | 127 | no finish | 200 |  |
| Blockzone | Easy | 166 | 200 | 8/8 | 200 |  |
| Blockzone | Normal | 89 | 182 | 7/8 | 200 |  |
| Blockzone | Hard | 54 | 197 | 5/8 | 200 | strong median above Normal (197 > 182) |
| Blockzone | Expert | 32 | 90 | 1/8 | 200 |  |
| Rally | Easy | 190 | 200 | no finish | 200 |  |
| Rally | Normal | 160 | 193 | no finish | 200 |  |
| Rally | Hard | 149 | 156 | no finish | 200 |  |
| Rally | Expert | 97 | 192 | no finish | 200 | strong median above Hard (192 > 156) |
| Tempo | Easy | 139 | 200 | no finish | 200 |  |
| Tempo | Normal | 115 | 189 | no finish | 200 |  |
| Tempo | Hard | 96 | 198 | no finish | 200 | strong median above Normal (198 > 189) |
| Tempo | Expert | 94 | 198 | no finish | 200 |  |
| Spacewalk | Easy | 137 | 200 | no finish | 200 |  |
| Spacewalk | Normal | 132 | 190 | no finish | 200 |  |
| Spacewalk | Hard | 80 | 197 | no finish | 200 | strong median above Normal (197 > 190) |
| Spacewalk | Expert | 64 | 164 | no finish | 200 |  |
| Fission | Easy | 185 | 195 | 7/8 | 200 |  |
| Fission | Normal | 149 | 195 | 6/8 | 200 |  |
| Fission | Hard | 76 | 195 | 3/8 | 200 |  |
| Fission | Expert | 17 | 187 | 0/8 | 200 |  |

#### Arcade: Sports

| Game | Level | Average median | Strong median | Strong finished | Perfect best | Flags |
|---|---|---|---|---|---|---|
| Cue Ball | Easy | 107 | 180 | 8/8 | 195 |  |
| Cue Ball | Normal | 79 | 165 | 7/8 | 200 |  |
| Cue Ball | Hard | 46 | 170 | 8/8 | 200 |  |
| Cue Ball | Expert | 39 | 145 | 7/8 | 200 |  |
| Apex | Easy | 141 | 200 | 7/8 | 200 |  |
| Apex | Normal | 128 | 196 | 7/8 | 200 |  |
| Apex | Hard | 72 | 186 | 7/8 | 200 |  |
| Apex | Expert | 51 | 199 | 7/8 | 200 | strong median above Hard (199 > 186) |
| Crazy Golf | Easy | 160 | 198 | 8/8 | 200 |  |
| Crazy Golf | Normal | 147 | 192 | 7/8 | 200 |  |
| Crazy Golf | Hard | 128 | 188 | 7/8 | 200 |  |
| Crazy Golf | Expert | 116 | 199 | 5/8 | 200 | strong median above Hard (199 > 188) |
| Curl Champ | Easy | 102 | 195 | 8/8 | 200 |  |
| Curl Champ | Normal | 80 | 190 | 8/8 | 200 |  |
| Curl Champ | Hard | 85 | 195 | 8/8 | 200 |  |
| Curl Champ | Expert | 52 | 133 | 8/8 | 200 |  |

#### Arcade: Action

| Game | Level | Average median | Strong median | Strong finished | Perfect best | Flags |
|---|---|---|---|---|---|---|
| Iron Wall | Easy | 172 | 200 | 8/8 | 200 |  |
| Iron Wall | Normal | 156 | 200 | 8/8 | 200 |  |
| Iron Wall | Hard | 131 | 197 | 7/8 | 200 |  |
| Iron Wall | Expert | 106 | 194 | 5/8 | 200 |  |
| Grappler | Easy | 158 | 200 | 8/8 | 200 |  |
| Grappler | Normal | 81 | 198 | 8/8 | 200 |  |
| Grappler | Hard | 77 | 200 | 8/8 | 200 |  |
| Grappler | Expert | 44 | 199 | 8/8 | 200 |  |
| Moon Climb | Easy | 182 | 200 | 8/8 | 200 |  |
| Moon Climb | Normal | 135 | 200 | 8/8 | 200 |  |
| Moon Climb | Hard | 86 | 200 | 8/8 | 200 |  |
| Moon Climb | Expert | 57 | 192 | 8/8 | 200 |  |
| High Rise | Easy | 173 | 200 | no finish | 200 |  |
| High Rise | Normal | 74 | 200 | no finish | 200 |  |
| High Rise | Hard | 42 | 200 | no finish | 200 |  |
| High Rise | Expert | 26 | 188 | no finish | 200 |  |
| Roofbound | Easy | 161 | 200 | 8/8 | 200 |  |
| Roofbound | Normal | 122 | 200 | 8/8 | 200 |  |
| Roofbound | Hard | 62 | 188 | 8/8 | 200 |  |
| Roofbound | Expert | 13 | 188 | 8/8 | 200 |  |
| Orbit | Easy | 136 | 199 | 8/8 | 200 |  |
| Orbit | Normal | 91 | 199 | 8/8 | 200 |  |
| Orbit | Hard | 78 | 173 | 4/8 | 200 |  |
| Orbit | Expert | 67 | 176 | 3/8 | 194 |  |

#### Arcade: Strategy

| Game | Level | Average median | Strong median | Strong finished | Perfect best | Flags |
|---|---|---|---|---|---|---|
| Gemstone | Easy | 161 | 200 | no finish | 200 |  |
| Gemstone | Normal | 120 | 164 | no finish | 200 |  |
| Gemstone | Hard | 79 | 195 | no finish | 190 | strong median above Normal (195 > 164) |
| Gemstone | Expert | 77 | 164 | no finish | 164 |  |
| Coral Pop | Easy | 171 | 195 | 6/8 | 200 |  |
| Coral Pop | Normal | 78 | 176 | 4/8 | 189 |  |
| Coral Pop | Hard | 47 | 177 | 3/8 | 197 |  |
| Coral Pop | Expert | 20 | 96 | 0/8 | 180 | no strong or perfect run finished |
| Rainbow Bridge | Easy | 167 | 200 | 8/8 | 200 |  |
| Rainbow Bridge | Normal | 88 | 190 | 8/8 | 200 |  |
| Rainbow Bridge | Hard | 76 | 188 | 8/8 | 200 |  |
| Rainbow Bridge | Expert | 63 | 185 | 8/8 | 200 |  |
| Tilt | Easy | 134 | 200 | 8/8 | 200 |  |
| Tilt | Normal | 126 | 199 | 8/8 | 200 |  |
| Tilt | Hard | 13 | 194 | 5/8 | 200 |  |
| Tilt | Expert | 45 | 127 | 1/8 | 200 | average median above Hard (45 > 13) |

#### Attention

| Game | Level | Average median | Strong median | Strong finished | Perfect best | Flags |
|---|---|---|---|---|---|---|
| Double Take | Easy | 169 | 200 | 8/8 | 200 |  |
| Double Take | Normal | 75 | 200 | 8/8 | 200 |  |
| Double Take | Hard | 54 | 190 | 8/8 | 200 |  |
| Double Take | Expert | 65 | 180 | 8/8 | 200 | average median above Hard (65 > 54) |
| Labyrinth | Easy | 173 | 200 | 8/8 | 200 |  |
| Labyrinth | Normal | 60 | 197 | 8/8 | 200 |  |
| Labyrinth | Hard | 43 | 198 | 8/8 | 200 |  |
| Labyrinth | Expert | 37 | 193 | 8/8 | 200 |  |
| Bomb Defusal | Easy | 182 | 200 | 8/8 | 200 | 1 played run(s) at 0 |
| Bomb Defusal | Normal | 81 | 200 | 8/8 | 200 |  |
| Bomb Defusal | Hard | 0 | 200 | 8/8 | 200 | 4 played run(s) at 0 |
| Bomb Defusal | Expert | 0 | 199 | 8/8 | 200 | 4 played run(s) at 0 |
| Matchmaker | Easy | 178 | 200 | 8/8 | 200 |  |
| Matchmaker | Normal | 62 | 199 | 8/8 | 200 |  |
| Matchmaker | Hard | 27 | 196 | 8/8 | 200 |  |
| Matchmaker | Expert | 22 | 193 | 8/8 | 200 |  |

#### Arcade: Cards & Board

| Game | Level | Average median | Strong median | Strong finished | Perfect best | Flags |
|---|---|---|---|---|---|---|
| Mahjong Solitaire | Easy | 175 | 200 | 8/8 | 200 |  |
| Mahjong Solitaire | Normal | 140 | 200 | 8/8 | 200 |  |
| Mahjong Solitaire | Hard | 99 | 199 | 8/8 | 200 |  |
| Mahjong Solitaire | Expert | 78 | 144 | 7/8 | 200 |  |
| Free Cell | Easy | 189 | 200 | 8/8 | 200 |  |
| Free Cell | Normal | 105 | 198 | 8/8 | 200 |  |
| Free Cell | Hard | 52 | 196 | 8/8 | 200 |  |
| Free Cell | Expert | 13 | 191 | 8/8 | 200 |  |
| Summit | Easy | 135 | 197 | 8/8 | 200 |  |
| Summit | Normal | 135 | 198 | 8/8 | 200 |  |
| Summit | Hard | 70 | 198 | 8/8 | 200 |  |
| Summit | Expert | 60 | 191 | 8/8 | 200 |  |
| Five Hands | Easy | 170 | 200 | 8/8 | 200 |  |
| Five Hands | Normal | 169 | 187 | 8/8 | 200 |  |
| Five Hands | Hard | 60 | 160 | 8/8 | 200 |  |
| Five Hands | Expert | 19 | 173 | 8/8 | 200 | strong median above Hard (173 > 160) |
