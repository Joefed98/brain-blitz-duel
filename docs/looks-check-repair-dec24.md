# Looks check repair, 24 December 2026

The check failures left by the finished looks sessions, on `claude/looks-check-repair-dec24` (from `claude/gameplay-batch-dec22`).
Every failing line was sorted into one of three:

- **(a)** a real fault in a game or screen: the game is fixed, never the check;
- **(b)** the check still expected the look, words, list or stamp from before signed work: the line now reads what is signed, and still asserts it;
- **(c)** it would need a limit raised, an assertion removed or a game let off: not changed, listed for Joe below.

No sim, rule, score or stamp changed. No limit was raised, no assertion removed, no fixture re-recorded. `bun.lock` is unchanged.

## The points this started from

| Reported | Now |
| --- | --- |
| Pattern B: Pipeline, Trio, Heave and Gridlock | Their own checks pass. All were (b): written for older stamps, now pinned to them, or reading the old finish. |
| Number: theme-check | Passes on the Number screens. The Ballpark reveal drew marks at "not a number" for a frame: fixed. |
| Number: moments-intro-check | Box Six's line was a real fault (clashing class names): fixed. **One line still fails, Vertigo's: item 1 for Joe.** |
| Number: scoring-targets-check | Passes. |
| Number and Pattern A: desktop-buttons-check | Passes. The computer's button list lacked eight newer games. |
| Retro A: hud-bands-check | Already passed on the batch when this session started. |
| Cards: desktop-fairness-check, Free Cell's table height | Passes, with the batch's own approved line for Free Cell. |
| theme-check: an old colour name in thief.css | `--th-rail` is now `--thief-rail`; the line passes. |
| Sports B: two checks at the loading limit | `arcade-device-bottom-check` and `bottom-clearance-check`. No layout fault: whichever game came first met a cold test server. Both now load the first game's round once, unmeasured, before they start. No limit was raised. Run on all four Sports B games: both pass. |
| overcharge-o2-check near its limit | Four parts of 62 to 87 s. |

## Real faults fixed (a)

| Where | What was wrong | Fix |
| --- | --- | --- |
| Box Six, Polypotions, Hanoi, Trail, Tents and Trees, Shikaku | Their buttons lost their signed size, shape and place as soon as a Pattern game's styles were loaded too (a mixed room, or moving between games). Logic's and Pattern's look kits used the same class names (`look-actions`, `look-btn`, `look-arena`). | Logic's are now `lc-actions`, `lc-btn`, `lc-btn-face`, `lc-arena` (`src/puzzles/logicC/LookStage.tsx`, `src/polish-logic/`). Found by `moments-intro-check`'s Box Six line. |
| Puck Rush's intro | Its words took the demo box to 301 px of the 313 it needs. | Short intro words: "Score past the keeper bot." and "Slide the stick to strike the puck." |
| Swerve's intro | Its four score chips did not fit one line; the demo box was 230 px. | The short names the signed Swerve box already uses, "Near miss" and "Lance" (`scripts/score-row-build.ts`). |
| Wavefront, Breaker, Fission intros | Goals over one line (47, 36 and 40 characters against 34), first lines of Breaker and Fission from the long help. | "Beat the waves and the mothership."; "Clear the wall before time is up." with "Drag the paddle; tap to launch."; "Clear five waves of atoms." with "Hold low to move, tap high to fire." The "?" help is unchanged. |
| Ball Tracker's answer reveal | It pulled in the whole design kit through a barrel import. | Imports `Button` itself. |
| Room scoring | It could not be loaded without the rated server code. | `matchOfRoom` and `isRatedRoom` moved to `src/lib/rated/ratedRoom.server.ts`, re-exported from where they were. |
| Hover | A HUD text function nothing drew any more. | Removed. |
| Logic and Pattern level pictures | They named the counts from before 22 December. | They name the counts dealt today. |
| Lightbender's win (`light.css`) | A keyframe with no starting frame. | `from { opacity: 1; }` added. |
| Word Thief (`thief.css`) | An old colour name, `--th-rail`. | `--thief-rail`. |
| Home Run | Wrote its state for the screenshot tool straight onto the page. | Goes through `showToChecks` in `src/lib/checkOverride.ts`, which does nothing in a production build. |
| `ARCADE_PLAY_VIEWS` (read only by checks) | Behind the drawn stages for Swish, Flightpath, Ringer, Touchdown and Grappler. | The sizes drawn today. |
| Matchmaker, and every Attention game on the shared stage | The board was placed one frame after the screen settled, so its cards showed at the wrong height for a frame (133.5 px, then 111.5). | `LooksStage.tsx` places it in the same frame, as the Word and Number stages do. |
| Matchmaker's answer reveal | "Mismatches" was drawn at 10 px. | 11 px or more, as the other labels. |
| Ballpark's answer reveal | Its first frame drew marks at "not a number", before the true values arrived. | Draws them once they are there. |
| A room's "Sam finished ✓" strip | It lies over the goal line; where a signed look hides that line (Box Six, Double Take) it covered the top of the game. | It stays in the header there, as it does in arcade games (`FinishedPings.tsx`, `game-fx.css`). |
| Crowns, on a phone with a home bar | A faint line where the wallpaper fades to black at the foot. | The fade is a third longer, in Crowns only. |
| Slipstream's wind | The sound list gave the loop 1,411 ms; the file is 1,319 ms. | The list says 1,319. |
| The lists of each game's buttons (`thumbRow.ts`, `desktopButtons.ts`) | 13 newer games missing and 7 retired ones still in the first; eight newer games missing from the computer's list. | Both brought up to date. On a computer Chroma Lines, Turntable and Circuit Duel now show the key on their buttons. |
| Top Bins on a phone with a home bar | A black strip under the pitch. | The grass runs on to the screen's edge (`freekick.renderer.ts`). |
| Top Bins, Apex, Downhill, Slipstream and the round-end picture tool | Read or wrote test switches straight on the page. | Go through `checkOverride` and `showToChecks`, which do nothing in a production build. |
| The framed computer screen (`DeskFrame.tsx`) | "Don't Break the Chain" took three lines; the screen's own rule is two at most. | Fixed here on 25 December; the batch then got its own fix for the same thing, and this branch uses that one. |
| Top Bins on a computer | 95 px stood empty under the picture: its frame still left room for a row of buttons, which the signed look draws on the pitch. | The frame has the picture's own shape (`src/lib/deskFrame/frames.ts`), and the picture is drawn 12 % larger. |
| Bonk and Pull! on a computer | Both reached 16 px past the board, a phone's rule, so the frame cut the bottom of Bonk's last row of holes and a pixel of Pull!'s grass. | They end at the frame (`bonk-fair.css`, `pull-range.css`). |
| Ascend and Don't Break the Chain on a phone with a notch and a home bar | Their night sky stopped dead at both edges, where every screen meets black. | It fades to black behind the notch and the bar. A phone without either looks exactly as before. |

## Every repaired or split check

"b" lines keep their assertion; "pin" means the check now deals the older stamp it was written to prove.

| Area | Check | Before | After | 10 runs | What it was |
| --- | --- | --- | --- | --- | --- |
| Pattern | pattern-overhaul-unblock-check | FAIL | pass | 10 of 10 | b, pinned to the stamps it was written for |
| Pattern | pattern-overhaul-unblock-levels-check | FAIL (18 lines) | pass | 10 of 10 | b, pin |
| Pattern | pattern-overhaul-flow-levels-check | FAIL (27 lines) | pass | 10 of 10 | b, pin |
| Pattern | pattern-overhaul-gravity-levels-check | FAIL | pass | 10 of 10 | b, pin |
| Pattern | pattern-overhaul-push-levels-check | FAIL | pass | 10 of 10 | b, pin |
| Pattern | pattern-overhaul-iceslide-check | FAIL (3 seeds) | pass | 10 of 10 | b, pin; the help now names the arrows too |
| Pattern | pattern-overhaul-demos-check | FAIL | pass | 10 of 10 | b, the Chroma Lines demo's own rules |
| Pattern | pattern-redesign-unblock-check | FAIL (3 lines) | pass | 10 of 10 | b, the frame's finish call |
| Pattern | standard-pattern-check | FAIL | pass | 10 of 10 | b, pin |
| Pattern | pattern-logic-oct14-check | FAIL | pass | 10 of 10 | b, bombVersion 3 under its pin |
| Pattern | pattern-attention-speed-review-fixes-check | FAIL | pass | 10 of 10 | b, "Defuse" |
| Pattern | pattern-logic-pictures-check | FAIL | pass | 10 of 10 | a, level pictures; one new section |
| Number | scoring-targets-check | FAIL | pass | 10 of 10 | b, Minefield's stamp and Hanoi's posts |
| Number | scoring-bands-check | FAIL (1 line) | pass | 10 of 10 | b, pin |
| Number | scoring-rev3-check | FAIL | pass | 10 of 10 | b, pins |
| Number | number-depth-check | FAIL | pass | 10 of 10 | b, "Par bonus" and the par's words |
| Number | stage-state-reload-check | FAIL | pass | 10 of 10 | b, Exact's keypad |
| Number | puzzle-input-tuning-check | FAIL | pass | 10 of 10 | b, three signed boards |
| Logic | killer-sudoku-stage-check | FAIL (7 lines) | pass | 10 of 10 | b, the shared round end |
| Logic | logic-1-levels-check | FAIL | pass | 10 of 10 | b, pins |
| Logic | logic-levels-check@1/4 | FAIL | pass | 10 of 10 | b, Trail's own count |
| Attention | attention-overhaul-check | FAIL | pass | 10 of 10 | b, pin; art files read in sub-folders |
| Attention | attention-levels-check | FAIL | pass | 10 of 10 | b, pin |
| Attention | speed-tuning-check | FAIL | pass | 10 of 10 | b, pin |
| Retro | retro-overhaul-check | FAIL | pass | 10 of 10 | b, now the batch's own approved line |
| Retro | hud-channel-check | FAIL | pass | 10 of 10 | b, the counts are in the side panel |
| Retro | reveal-marker-check | FAIL | pass | 10 of 10 | b, Hover's crash red |
| Retro | hover-ladder-check | FAIL | pass | 10 of 10 | b, stamp |
| Retro | cross-rev11-check | FAIL | pass | 10 of 10 | b, stamp and words |
| Retro | wavefront-phone-check | FAIL | pass | 10 of 10 | b, stamp |
| Retro | wavefront-expand-check | FAIL | pass | 10 of 10 | b, stamp |
| Retro | arcade-batch1-check | FAIL | pass | 10 of 10 | b, words |
| Retro | arcade-batch3-check | FAIL | pass | 10 of 10 | a, three intros; b, words and stamp |
| Retro | arcade-review-fixes-check | FAIL | pass | 10 of 10 | a, dead code; b, HUD line |
| Arcade | arcade-tuning-e-check | FAIL (2 lines) | pass | 10 of 10 | b, stamp |
| Arcade | arcade-tuning-f2-check | FAIL (2 lines) | pass | 10 of 10 | b, stamp |
| Arcade | arcade-tuning-g3-check | FAIL (13 lines) | pass | 10 of 10 | b, stamp |
| Arcade | ink-v11-check | FAIL | pass | 10 of 10 | b, stamp |
| Arcade | bubble-levels-check | FAIL | pass | 10 of 10 | b, stamp |
| Cards | cards-check@1/8 | FAIL (22 lines) | pass | 10 of 10 | b, pins |
| Cards | cards-board-overhaul-check | FAIL | pass | 10 of 10 | b, stamp |
| Cards | desktop-fairness-check@1/2 | FAIL (7 to 9 lines whole) | pass | 10 of 10 | b, Cue Ball's flat and 3D tables; its test cue now pushes on through the white |
| Cards | desktop-fairness-check@2/2 | as above | pass | 10 of 10 | b, Free Cell is the batch's approved version |
| Cards | cards-board-check | FAIL | pass | 10 of 10 | b, pin |
| Cards | cards-nov7-check | FAIL | pass | 10 of 10 | b, pins; one new line for today's stamps |
| Cards | d6-cards-levels-check | FAIL | pass | 10 of 10 | b, pins |
| Word | depth-wordhunt-check | FAIL | pass | 10 of 10 | b, pin |
| Word | strikeout-levels-check | FAIL | pass | 10 of 10 | b, pin |
| Word | word-star-check | FAIL | pass | 10 of 10 | b, pin |
| Word | word-levels-proof-check | FAIL | pass | 10 of 10 | b, pin (with it every board reaches 200) |
| Word | wordhunt-levels-check | FAIL | pass | 10 of 10 | b, pin |
| Word | codeword-check | FAIL | pass | 10 of 10 | b, Cryptogrid is retired: no room deals it |
| Logic | minefield-logic-check | FAIL | pass | 10 of 10 | b, stamps |
| Logic | standard-logic-check | FAIL | pass | 10 of 10 | b, pin |
| Logic | logic-overhaul-1-check | FAIL | pass | 10 of 10 | b, pin, the round's start and an animation stub |
| Number | standard-number-check | FAIL | pass | 10 of 10 | b, pin |
| Attention | attention-rework-check | FAIL | pass | 10 of 10 | b, Double Take's demos |
| Attention | attention-redesign-ladder-check@1/3 | timeout | pass | 10 of 10 | b, its test player now waits at Labyrinth's gates; deals each maze once |
| Attention | attention-redesign-ladder-check@2/3 | pass | pass | 10 of 10 | shared code changed |
| Attention | attention-redesign-ladder-check@3/3 | pass | pass | 10 of 10 | shared code changed |
| Attention | d3-attention-ladder-check | timeout | pass | 10 of 10 | b, pin; about twice as fast |
| Pattern | pattern-overhaul-flow-check | FAIL | pass | 10 of 10 | b, pin |
| Arcade | arcade-tuning-a-check | FAIL | pass | 10 of 10 | b, stamps and words |
| Arcade | arcade-tuning-c-check | FAIL | pass | 10 of 10 | b, stamp and words |
| Arcade | arcade-tuning-g1-check | FAIL | pass | 10 of 10 | b, demo rule |
| Arcade | arcade-tuning-g2-check | FAIL | pass | 10 of 10 | b, stamps, demo rules |
| Arcade | burst-small-check | FAIL | pass | 10 of 10 | b, stamp and pin |
| Arcade | cross-ladder-check | FAIL | pass | 10 of 10 | b, stamp |
| Arcade | d6-strategy-levels-check | FAIL | pass | 10 of 10 | b, pin; today's stamp added |
| Arcade | expansion-e2-check | FAIL | pass | 10 of 10 | b, stamps |
| Arcade | overcharge-o3-check | FAIL | pass | 10 of 10 | b, stamps |
| Arcade | overcharge-o4-check | FAIL | pass | 10 of 10 | b, stamp |
| Arcade | scoring-audit-arcade-check | FAIL | pass | 10 of 10 | b, stamps and High Rise's words |
| Arcade | wavefront-wide-check | FAIL | pass | 10 of 10 | b, stamps, demo rule |
| Arcade | skyline-overhaul-check | FAIL | pass | 10 of 10 | b, the Room view needs somebody beside you; one new line |
| Arcade | outpost-check@1/4 | timeout whole | pass | 10 of 10 | split |
| Arcade | outpost-check@2/4 | as above | pass | 10 of 10 | split |
| Arcade | outpost-check@3/4 | as above | pass | 10 of 10 | split |
| Arcade | outpost-check@4/4 | as above | pass | 10 of 10 | split |
| Screens | moments-decisions-check | FAIL | pass | 10 of 10 | b, a renamed value |
| Screens | journeys-fixes-check | FAIL | pass | 10 of 10 | b, the offline page asks the server first (the line is now the offline session's, approved 25 December) |
| Screens | shop-tryon-check | FAIL | pass | 10 of 10 | b, the closing sheet's copy is not counted |
| Screens | thumb-row-check | FAIL (20 lines) | pass | 10 of 10 | a, the button table lacked 13 games and listed 7 retired ones; b, the signed looks' buttons are read |
| Sound | mp3-gapless-check | FAIL | pass | 10 of 10 | a, Slipstream's wind was listed at 1411 ms; its file is 1319 |
| Sound | sound-on-demand-check | FAIL | pass | 10 of 10 | b, Ready's two holds |
| Sound | replay-sound-check | FAIL | pass | 10 of 10 | b, an animation stub |
| Shared | standard-live-check@1/3 | timeout whole | pass | 10 of 10 | split |
| Shared | standard-live-check@2/3 | as above | pass | 10 of 10 | split |
| Shared | standard-live-check@3/3 | as above | pass | 10 of 10 | split |
| Shared | presentation-geometry-check | FAIL | pass | 10 of 10 | b, nine arena scenes |
| Shared | room-practice-parity-check | FAIL | pass | 10 of 10 | b, controls drawn in the picture, Top Bins' and Apex's among them |
| Shared | reduced-motion-end-check | FAIL | pass | 10 of 10 | b, now the batch's own approved list |
| Shared | hills-ui-check | FAIL | pass | 10 of 10 | b, Five Hands' "same deal" button (and again for #932's extra condition on it) |
| Shared | replay-access-check | FAIL (4 lines) | pass | 10 of 10 | b, a real room id; one new line |
| Shared | small-text-check | FAIL | pass | 10 of 10 | a, a 10 px label; b, Matchmaker's words |
| Shared | hud-contrast-check | FAIL | pass | 10 of 10 | b, the counts of the signed looks are read too |
| Shared | goal-line-check@1/3 | FAIL (3 lines) | pass | 10 of 10 | b, Lamplighter's own count; its parts now split the work |
| Shared | goal-line-check@2/3 | FAIL (3 lines) | pass | 10 of 10 | as above |
| Shared | goal-line-check@3/3 | FAIL (3 lines) | pass | 10 of 10 | as above |
| Shared | first-paint-check@1/2 | FAIL | pass | 10 of 10 | b, Flash is retired (the batch now has Snap in its place, which this branch takes); new split |
| Shared | first-paint-check@2/2 | FAIL | pass | 9 of 10 | a, Matchmaker's cards settled one frame late |
| Shared | overcharge-o2-check@1/4 | about 4.5 min whole, 390 s on a busy machine | pass | 10 of 10 | split in four |
| Shared | overcharge-o2-check@2/4 | as above | pass | 10 of 10 | split |
| Shared | overcharge-o2-check@3/4 | as above | pass | 10 of 10 | split |
| Shared | overcharge-o2-check@4/4 | as above | pass | 10 of 10 | split |
| Shared | puzzle-frame-check | FAIL (28 lines) | pass | 10 of 10 | b, five games play their own signed finish, so each is now won and lost for real in signed-finish-check; Tents and Trees is held to its signed height |
| Shared | signed-finish-check@1/2 | new | pass | 10 of 10 | Kakuro, Exact and Ascend: a real win, a real loss, and the win with reduced motion |
| Shared | signed-finish-check@2/2 | new | pass | 10 of 10 | Integer Pyramid and Lookout: the same |
| Screens | room-extras-check | FAIL (8 lines) | pass | 10 of 10 | a, the "finished" strip had nowhere to go in Box Six and Double Take |
| Screens | desktop-geometry-check@3/3 | 365 s whole, 20 lines | pass | 10 of 10 | a drawing scale read wrongly for Tilt and Orbit; split. (It was 20 lines with Labyrinth and Breaker; both pass on the batch today.) |
| Arcade | arcade-fill-check@1/6 | FAIL (6 games) | pass | 10 of 10 | a, Top Bins' black strip; b, it now waits for the intro to go: since the new start flow it was measuring the intro at 390x844; split |
| Screens | desktop-layout-check@1/3 | FAIL (12 lines) | pass | 10 of 10 | b, 3D pictures, Cue Ball upright in 3D and turned when flat, Bomb Defusal's scale and finish layer, Touchdown's pixel pictures |
| Screens | desktop-layout-check@2/3 | FAIL (3 lines) | pass | 10 of 10 | as above |
| Screens | desktop-layout-check@3/3 | FAIL (14 lines) | pass | 10 of 10 | as above |
| Shared | bottom-clearance-check@7/8 | FAIL (4 lines) | pass | 10 of 10 | a, Don't Break the Chain's edges (Ascend's too, in part 6, which still has Rally's line) |
| Arcade | arena-world-check@3/8 | FAIL | pass | 10 of 10 | a, Pull! on a computer |
| Arcade | arena-world-check@4/8 | FAIL | pass | 10 of 10 | a, Top Bins on a computer; b, Cue Ball stands upright in its signed 3D view |
| Screens | desktop-geometry-check@1/3 | 365 s whole, 20 lines | pass | 10 of 10 | split; Labyrinth passes on the batch today |
| Screens | desktop-geometry-check@2/3 | as above | pass | 10 of 10 | split; Breaker passes on the batch today |
| Screens | desktop-buttons-check | FAIL | pass | 10 of 10 | a, eight newer games had no line in the computer's button list; b, six retired games out of it and out of the samples |
| Screens | identity-screens-check | FAIL | pass | 10 of 10 | b, Diamond is 324 stars (108 games) and the You page's signed star dial |
| Shared | security-hardening-check | FAIL | pass | 10 of 10 | a, five test switches read or written straight on the page |
| Shared | offline-check@1/2 | FAIL (stopped at Meteor), about 9 min so far | pass | 10 of 10 | split in halves, as the whole run came near its 900 s limit. The lines that press Continue are the offline session's own (#966), which also brought storage under 64 MB |
| Shared | offline-check@2/2 | never reached | pass | 10 of 10 | as above |
| Shared | safe-area-screens-check | FAIL (10 lines) | pass | 10 of 10 | a, a three-line name (the batch's own fix is used); b, the two looks with no goal line, and the framed computer screen's own places for the clock, name and round (the batch's own version of that change) |

## Checks that still fail, by name

Every one is on Joe's list or has an owner; none was silenced.

| Check | What fails | Where |
| --- | --- | --- |
| moments-intro-check | 1 line, Vertigo | Joe 1 |
| logic-1-steps-check | 4 lines, Box Six and Colour Flood | Joe 2 |
| depth-topup-check | 1 line, Box Six | Joe 3 |
| cards-levels-order-check | 1 line, Summit | Joe 4 |
| arena-world-check@1/8 | Minefield, Bonk | Joe 5, 6 |
| arena-world-check@2/8 | Wavefront, Tenfall | Joe 5, 6 |
| arena-world-check@5/8 | Rainbow Bridge | Joe 7 |
| arena-world-check@6/8 | Fission | Joe 5 |
| arena-world-check@7/8 | Spacewalk, Orbit | Joe 5 |
| score-row-other-check | 3 games where 11 are wanted | Joe 8 |
| sports-demos-check | 2 lines, Curl Champ | Joe 9 |
| practice-challenges-check | 2 lines, Box Six and Exact | Joe 10 |
| room-settings-check | 1 line | Joe 12 |
| bottom-clearance-check@2/8 | Spacewalk | Joe 14 |
| bottom-clearance-check@4/8 | Fission | Joe 14 |
| bottom-clearance-check@6/8 | Rally | Joe 14 |
| bottom-clearance-check@8/8 | Tempo, Wavefront | Joe 14 |
| fission-repeat-check | 12 lines, the 16 px at the foot | Joe 14 |
| arcade-lowend-check | the test server runs out of memory; with 8 GB, 3 lines on Tilt | Joe 15 |
| answer-board-size-check | 66 lines in 240 answers | Joe 17 |
| game-page-poster-check | 4 games have no poster yet | the game tiles branch |
| app-shell-check | needs the live database | nobody here |

## For Joe: lines not changed (c)

Each needs a limit, a time, an assertion or a game let off, or is a balance choice. The line on the left is in the check today.

1. **Vertigo's intro** (`scripts/moments-intro-check.ts:161`). The Tilt or Drag question you agreed on 22 December sits under the demo on the first run, so the demo box is 265 px and the line needs 313.
   - Now: `if (w === 375) check(m.stage.h >= h * HALF, …)`
   - Would become: `if (w === 375) check(m.stage.h >= h * (game === "vertigo" ? 0.39 : HALF), …)`
   - Other way: ask the question before the intro, or drop its helper line; then the check stays as it is.
2. **Box Six's levels** (`scripts/logic-1-steps-check.ts:51-52`). The good bot averages 177.6 on Normal, 180.5 on Hard and 182.7 on Expert, so harder levels pay a little more, not less. Colour Flood's Expert is 189.6 against Hard's 190.6. The near-perfect bot scores 198.7 on Box Six's Normal against 197.6 on Easy.
   - Now: `ok(g[1]! - g[2]! >= LEVEL_STEP, …)` with `LEVEL_STEP = 5`
   - Would become: a level tuning (the check stays), or `LEVEL_STEP` lowered for these two.
3. **Box Six's top scores** (`scripts/depth-topup-check.ts:181`). The near-perfect median is 148.
   - Now: `const [lo, hi] = STRETCH_ONLY.has(type) ? [150, 165] : [165, 175];`
   - Would become: `[147, 165]` for Box Six, or a level tuning.
4. **Summit's Expert** (`scripts/cards-levels-order-check.ts:28`). Against Hard: average player −18.5, elite 0.0, human +3.3, so the human bot does slightly better on Expert.
   - Now: `export const ORDER_SLACK = 3;`
   - Would become: `export const ORDER_SLACK = 4;`, or a level tuning.
5. **Tall phone scenes** (`scripts/arena-world-check.ts`, offBy over 2.5 px). On a phone these draw more sky or ground than their world holds: Wavefront 390×792 for a 390×800 world, Fission 390×792 for 390×650, Spacewalk 390×792 for 390×727. Orbit declares 450×895 on a phone and 450×700 elsewhere; Minefield's world also differs by screen. The play area is the same; the scenery round it is not.
   - Now: `else if (offBy > 2.5) failures.push(…)`
   - Would become: these stages marked `data-fill-slot`, the rule you approved on 19 December for Roofbound, Puck Rush and Vertigo.
6. **Bonk and Tenfall** (`scripts/arena-world-check.ts`): "no world drawn (NaN×NaN)". They lay their board out in the page and have no world size to report. Needs a named exemption, or a size on their stages.
7. **Rainbow Bridge** (`scripts/arena-world-check.ts`): 400×748 on a sideways tablet against 390×776 on a phone, 1 % less area. Needs a 2 % tolerance.
8. **Score rows with "Other"** (`scripts/score-row-other-check.tsx:91`). Now: `check(merged >= 11, …)`. The agreed gameplay leaves 3 games with more than four parts. Would become: `merged >= 3`.
9. **Curl Champ's intro demo** (`scripts/sports-demos-check.ts`). Recorded on curlRev 6, rooms deal 7. Needs a new recording over an existing game's fixture.
10. **Speed challenges** (`scripts/practice-challenges-check.ts`): Box Six "Solve it within 45 s" and Exact "Make it within 30 s". You are already deciding these from the batch health report.
11. **Double Take's art** is about 1,268 KB. The 400 KB budget line in `attention-overhaul-check` counts only files directly in the game's folder, so its December scenes, which sit in sub-folders, are not counted. Nothing fails; say if you want them counted.
12. **Room settings' old-pool record** (`scripts/room-settings-check.tsx`, `scripts/fixtures/room-settings-legacy.json`). The saved fingerprint of the old default pools reads `d613740eaf5d…`; today's pools give `29fdcae6790c…`, because games were added and retired. Needs your yes to record the new one over the old.
13. **First paint, late first frames** (`scripts/first-paint-check.ts`): `if (frames.length < 3)` inside `RECORD_MS = 1200`. The first part passed 10 of 10 on the final code (9 of 10 earlier: Colour Flood drew 2 frames in time); the second passed 9 of 10, one run of Matchmaker drawing 1 frame in time on a busy machine. No jump was seen. Would become: a longer `RECORD_MS`, or left as it is and run alone.
14. **Six arcade games that run to the bottom of the screen**: Tempo, Rally, Wavefront, Spacewalk, Fission and Top Bins. Since 15 December their picture has run down to the edge (or to the home bar), and the checks still want 16 px of black under it. One list decides it for `arcade-play-check`, `arcade-device-bottom-check`, `bottom-clearance-check` and `arcade-room-practice-check`; `fission-repeat-check` has its own 16 px line.
   - Now (`scripts/full-table-lib.ts:8`): `export const FULL_TABLES: ReadonlySet<string> = new Set<PuzzleType>(["freecell", "mahjong", "tripeaks", "fivehands", "rummy"]);`
   - Would become: the same list plus `"beat", "rally", "wavefront", "cross", "burst", "freekick"`.
   - Tried in a scratch copy: with that list all six pass `arcade-device-bottom-check` in its six phone set-ups, and Spacewalk passes `bottom-clearance-check`.
   - **To weigh first:** you allowed this for the card tables and for Swish, Ringer and Flightpath on the condition that nothing tapped sits in the last 16 px. Fission's two arrows and Top Bins' lowest control break that: on a phone without a home bar they end at the very edge (0 px). So `bottom-clearance-check` still fails Fission even with the list. Say if those two should move up 16 px, which changes their signed pictures a little.
15. **Memory for three test servers.** The app's test server now needs more than 4 GB to deal a round, so it died part-way in `room-e2e-check` and `arcade-lowend-check`. `room-e2e-check` passes on today's batch as it stands, close to its limit.
   - Now (`scripts/room-e2e-check.ts:93`): `--max-old-space-size=4096`. Would become `8192`, as `arcade-play-check` has.
   - Now (`scripts/arcade-perf.ts:240`): `heapMb = 4096`. Would become `heapMb = 8192`.
   - account-flow-check, app-shell-check, chat-report-check and nav-check use 4096 too; not seen to fail for it.
   - With 8 GB `arcade-lowend-check` runs to its end. All four games keep 35 to 57 fps at a quarter speed (30 is the least), and three lines then fail: Tilt switches to reduced effects at normal speed. Tilt has been in 3D for everyone since 24 December, and this machine has no graphics chip, so it draws 3D on the processor. Whether a real phone steps down is not shown here. Would become: those three lines run on Tilt's flat view, or left until you have played it.
16. **What `goal-line-check` still measures.** It passes, but three of its four games (Shikaku, Trail, Tents and Trees) now keep the goal line for screen readers only, 1 px in size, under your "no instructions on a play screen" rule. Only Lamplighter's is really measured. Nothing fails; say if you want it pointed at other games.
17. **Answer boards on the result screen** (`scripts/answer-board-size-check.ts`, 66 lines in 240 answers). The check wants each answer's board at least as big, and its cells at least as rounded, as before the redesign. The sessions that drew these answers have finished, so nobody else holds it.
   - **Smaller than before** (width × height, now against before, at 375×667 after a low score unless said):

     | Game | Now | Before |
     | --- | --- | --- |
     | Slider | 268×337 | 319×319 |
     | Mosaic (two side by side) | 154×169 each | 319×355 |
     | Swapword (two side by side) | 160×172 each | 319×319 |
     | Pipeline | 319×319 | 355×355 |
     | Gridlock | 271×347 | 296×296 |
     | Polypotions | 319×243 | 319×278 |
     | Topsy-Turvy | 289×289 | 317×317 |
     | Matchmaker | 287×344 | 290×349 |
     | Lookout | 269×307 | 319×319 |
     | Landing Lights | 319×414 | 319×445 |
     | Forage (390×844) | 300×352 | 334×334 |
     | Round Trip (390×844) | 320×420 | 335×440 |

   - Mosaic and Swapword are the two worth a look: their cells are about half the size. The rest are within a sixth or so.
   - **Rounding:** Interlock, Pipeline, Slider, Forage, Polypotions, Tents and Trees, Lamplighter and Swapword draw their own pieces, so there is no cell rounding for the check to read ("cell radius null"). Mosaic's is 3 where it was 4.4 to 5.5.
   - Would become: the signed looks' own sizes recorded as the new reference, and the rounding line skipped for a look that draws its own pieces. Or the boards you want bigger go back to a session.

## For the sessions that still hold the files

| Check | Line | Owner |
| --- | --- | --- |
| game-page-poster-check | 104 of 108: no poster yet for Swerve, Swish, Ringer and Flightpath | the game tiles branch adds them |
| app-shell-check | needs the live database | nobody here |

## Checks that were named and turned out clean

hud-bands-check, breaker-ladder-check, blockfall-check, blockfall-ladder-check, word-overhaul-check, score-bug-check, retro-summary-check, ink-v14-check and game-catalogue-check already passed on the batch when this session started.
identity-everywhere-check, plus-check and arcade-room-schedule-check (`@1/3`, `@2/3`, `@3/3`) failed in the dry run and pass now.
follow-check, beat-hold-check and logic-overhaul-2-check pass now that #923 and #949 are on the batch.

## Slow checks split

| Check | Before | After |
| --- | --- | --- |
| overcharge-o2-check | one part, about 4.5 min | 4 parts, 62 to 87 s |
| arcade-self-replay-check | 4 parts, three of them past 300 s | 8 parts |
| first-paint-check | one part | 2 parts |
| arena-world-check | 4 parts, past 300 s on a busy machine | 8 parts |
| goal-line-check | 3 parts that each ran everything, 136 s | 3 parts, one size each, 43 to 58 s |
| standard-live-check | one part, about 7.5 min | 3 parts |
| outpost-check | one part, past 300 s | 4 parts, 65 to 126 s |
| arcade-fx-check | 3 parts, past 300 s | 6 parts |
| desktop-geometry-check | one part, 365 s | 3 parts, 63 to 99 s |
| offline-check | one part, over 9 min of a 15 min limit | 2 parts, 279 and 501 s |
| d3-attention-ladder-check, attention-redesign-ladder-check | past 300 s | each maze is dealt once, not twice: about half the time |

No time limit was changed.

## Other checks run on the changed code

All of these pass. None has a changed line of its own unless the table above says so.

- **On the final merged tree:** beat-hold-check, career-check, ci-shards-check, clayshoot-agreed-check, clayshoot-body-check, design-lint-check, event-feed-check, follow-check, freekick-looks-check, freekick-v8-check, game-catalogue-check, identity-everywhere-check, logic-overhaul-2-check, speed-redesign-check, synced-star-check, whack-agreed-check, whack-check, room-practice-grade-check, offline-phone-grade-check, and the TypeScript check.
- **On an earlier merge of 25 December:** arcade-self-replay-check (all 8 parts), arcade-fx-check (all 6 parts), arena-world-check@8/8, bottom-clearance-check@1/8, `@3/8` and `@5/8`, arcade-fill-check@2/6 to `@6/6`, celebrations-check, phone-gap-check, room-e2e-check, and `theme-check` and `no-wrap-check` on the Number, Attention, Sports and Word Thief screens (`no-wrap-check` on Number and Sports). No sim has changed on this branch at any point.
- **Not run:** the full suite (yours, from the laptop), and `theme-check` and `no-wrap-check` on every screen.

## How the ten-times runs went

- They ran two at a time on one machine, with `scripts/repeat-check.ts`. The queue was stopped several times by a two-hour limit on background work and once by a restart, and each time carried on from its log. Four were therefore counted in pieces: desktop-layout-check@1/3 (8 and 2), `@2/3` (9 and 1) and `@3/3` (1 and 9), and offline-check@1/2 (4 and 6).
- **One hang to know about:** in the first ten of `bottom-clearance-check@7/8`, nine passed and the tenth stopped on its last game, True Colours, until its 1,200 s limit. True Colours alone then passed 6 of 6, and a second set of ten passed 10 of 10. The cause was not found.
- **Still close to its limit:** `desktop-layout-check@1/3` takes 11 to 13 minutes of its 15.
- `first-paint-check@2/2` is the only one at 9 of 10 (item 13 for Joe).

## Smaller things noticed

- `docs/design/thumb-row.md` still prints the button table from before the December games.
- `signed-finish-check` tests a win with reduced motion, not a loss.
- `theme-check` is dealt in 96 parts, up from 80, because its screens grew. Its jobs and limit are the same.
- Where the batch gained its own version of a line fixed here, this branch uses the batch's: first-paint-check, safe-area-screens-check, the framed name in `DeskFrame.tsx`, offline-check's Continue, journeys-fixes-check, reduced-motion-end-check and retro-overhaul-check.

Every changed check line, before and after, is in `docs/looks-check-repair-dec24-lines.md`.
