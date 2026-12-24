# Fix list status, 24 December 2026

Every item on the two fix lists (`older-lists.md`, `small-fixes-dec19.md`) and every finding of the December audit (draft PRs 676 to 681), checked against the code of `claude/gameplay-batch-dec22` at 9524cbd68 with `claude/project-thread-573bcj` merged in.

Verdicts:
- **fixed**: the commit or file that shows it is named. Every commit named here is in this branch. Fixes were matched by commit and spot-checked in the code; they were not replayed on a phone.
- **rebuilt**: it sits on a screen another session is rebuilding; the branch is named.
- **still open**: nothing on this branch fixes it. "This sweep" means this branch takes it on.
- **Joe's decision**: a rule, a cost or a tuning only Joe can settle.

`looks-*` below is short for `claude/looks-*-dec24`. `claude/results-build-dec24`, `claude/rooms-lobby-build-dec24` and `claude/app-speed-flow-dec24` had not been pushed when this was written, so what they cover is taken from `older-lists.md` and the sweep's brief.

## 1. older-lists.md

### Party playtest, 6 December

| Item | Verdict | Shown by, or why |
|---|---|---|
| Room flow must be seamless | rebuilt | `claude/app-speed-flow-dec24` (after the buzzer) and `claude/rooms-lobby-build-dec24`. The audit's room blockers are fixed: see F1, F3 and F5 below |
| Intro demos must make clear how to finish each game | rebuilt | intro demos are rebuilt after the looks merge; the plan is on `claude/intro-guide-plan-dec24` |
| After the buzzer: reveal, score, race lanes, leaderboard, no dead time | rebuilt | `claude/app-speed-flow-dec24` |
| Lag on some page switches | rebuilt | `claude/app-speed-flow-dec24` |
| Word games: lag between a word and it showing | rebuilt | `claude/app-speed-flow-dec24`; the rate-limit half is fixed (40eae9aca) |

### December audit, left after the 14 December batch

| Item | Verdict | Shown by, or why |
|---|---|---|
| Realtime wall and heartbeat | still open | waits for the live server (`claude/live-server-stage1-dec24`); L7 and L14 below |
| Home's heavy first screen (S-F3) | rebuilt | `claude/home-tabs-build-dec24` |
| Room items F6 and F8 | still open | F6 and F8 below |
| TV polish | fixed | 30c3eff31; F13, F14, F20 and F21 below |
| TV view on old smart-TV browsers | Joe's decision | options and cost in `old-smart-tvs.md` |
| Coin farming and rated abuse | Joe's decision | both switches are off (`TOURNAMENTS_FOR_EVERYONE`, `RATED_PLAY_FOR_EVERYONE`); L16 and L17 below |
| Retention and under-18 chat | Joe's decision | report only; L5 and L10 below |
| Level figures | Joe's decision | his tuning, report only; G7 to G10 and G12 to G14 below |
| "Save intro demos" has never run (G6) | still open | `.github/workflows/save-intro-demos.yml` needs Actions, which is locked for billing |

### Not a look item

| Item | Verdict | Shown by, or why |
|---|---|---|
| Practice challenges: Ball Tracker, Three Cups, Free Kick, Rings | rebuilt | done on `claude/batch-health-dec24` (its `scripts/challenge-kits.ts`): the four games are back in the pool with recorded runs, along with 23 more games. This sweep had built its own (6b419edca) and took it out again, because both change the same recorded-runs file |
| Desktop frame times for flip, slipstream, downhill | rebuilt | the drawing is on `claude/looks-action-3d-dec24` (flip) and `claude/looks-sports-c-dec24` (downhill, slipstream). Cause for the last two: every frame draws the scene twice, once in the box and again across the whole screen behind it (`paintBeyond`); without the second drawing they run at 17.5 and 18.0 ms. The sports branch already draws it once (`onePicture.renderer.ts`). `arcade-play-desktop-check` today, limit 18.3 ms, here then on their branch: flip 28.2 then 20.2, downhill 36.6 then 38.6, slipstream 40.2 then 49.3. Their slipstream (and perhaps downhill) is now 3D, which this machine draws without a graphics card, so theirs needs a real computer to judge |
| Round music: Swerve, Touchdown, Downhill, Slipstream, Gold Rush | Joe's decision | `src/lib/fx/theme.ts:164-168` still borrows other games' beds; needs new tracks, report only |

### Polish list, 4 to 7 December

| Item | Verdict | Shown by, or why |
|---|---|---|
| Desktop side panel cuts the category line | fixed | 30c3eff31: the line shrinks to fit (`PhoneShell.tsx`), with eight other "…" cuts; `desktop-no-cut-check` holds it |
| Desktop "Game menu" button 28×20 | fixed | `src/polish-layout/game-frame.css:270` gives it a 44 × 44 press area; the drawn icon is smaller on purpose |
| Arcade reveal leaves the lower half empty on a computer | still open | not on a rebuilt list by name; needs its own layout and a mockup |
| You page's empty column on a computer | rebuilt | `claude/home-tabs-build-dec24` |
| TV: code-entry screen small and plain | fixed | 30c3eff31: a two-column entry with steps, scaled to the screen (`tv.css` `.tv-entry`) |
| TV: names small against the bands with about six players | fixed | 30c3eff31: 22 px before the TV's scale on one-column boards, up to eight players |
| TV: winner's card shows the player number twice | fixed | 30c3eff31: the number pill, empty signature and "Earn stars" line are off on the TV |
| TV: replay panel names the player twice, picture narrow | fixed | 30c3eff31: one name, and the picture is drawn larger |
| Share cards: real card art and frame | still open | `src/lib/share/cards/frame.ts` draws its own card; needs a design from Joe |
| "Your turn" share card's game tile small | still open | `src/lib/share/cards/back.ts:52` draws the tiles at 130 px |
| Rated result title cuts the opponent's name | fixed | `src/components/rated/RatedMatchScreens.tsx:275` fits the whole title |
| Reveal can read "Warming up" beside "Solved" | still open | a finish is 150 or more on the scoring standard, so its word is a tier; not yet proved over every game's own rules |
| Game page headers: Polypotions under the "?", "SPORTS · 90 SECONDS" cut | fixed | 35dc861ed and `GamePage.tsx:150` fit both; the page is rebuilt again later |
| Game of the Day blurb cut | rebuilt | `claude/home-tabs-build-dec24` |
| Cue Ball page's art box shows "Normal" | rebuilt | tile and page art follow `looks-sports-b` |
| Leaderboard and row card arts dark at phone size | rebuilt | `claude/results-build-dec24` |
| King of the Hill row breaks a 16-letter name | rebuilt | `claude/results-build-dec24` |
| Draft and lineup screens use only the top half | still open | `DraftScreens.tsx`; the formats are switched off (`ROOM_FORMATS_ON`), see F16 |
| `scripts/shots/hero-icons-shots.ts` is broken | fixed | 56c1e18f2: it uses the catalogue's own selectors and draws its pictures again |
| Motion controls beyond Vertigo and Downhill | Joe's decision | to discuss, report only |

## 2. small-fixes-dec19.md

| Item | Verdict | Shown by, or why |
|---|---|---|
| Home Run / Top Bins "Maximum update depth" loop | fixed | 3e01aafc5 |
| Apex: grey asphalt | rebuilt | `looks-sports-c` |
| Home Run: practice reveal over the 3D park | rebuilt | `looks-sports-b` |
| Ringer: speed lanes | rebuilt | `looks-sports-a` |
| Orbit: corona on the win | rebuilt | `looks-action-3d` |
| Rally: gold table glow | rebuilt | `looks-retro-b` |
| Blueprint: result pill and finish edge | rebuilt | `looks-pattern-a` |
| Untangle: result pill and finish edge | rebuilt | `looks-pattern-b` |
| Round Trip: result pill | rebuilt | `looks-logic-b` |
| True Colours: result banner, warmer background | rebuilt | `looks-speed-b` |
| Landing Lights: border and fog | rebuilt | `looks-attention`; Expert's traffic is Joe's tuning |
| Puck Rush: keeper, pills, loss frame, "Read beaten" | rebuilt | `looks-sports-a`; the goal's width is Joe's tuning |
| Vertigo: loss camera, flame, pills, arrows | rebuilt | `looks-action-3d` |
| Swerve: rock mix, tags, reveal scene | rebuilt | `looks-action-2d` |
| Gold Rush: sky strip, reveal route | rebuilt | `looks-retro-a` |
| Cue Ball: power bar to red | rebuilt | `looks-sports-b` |
| Touchdown: beam and frame edges | rebuilt | `looks-retro-a` |
| The Divide: rims, flare, board width, chips | rebuilt | `looks-joulz`; small loops filling the chain are Joe's tuning |
| The Reactor: surround, slim pill | rebuilt | `looks-joulz`; the generous scores are Joe's tuning |
| Reveal strip: no room for the Joulz figure | rebuilt | the performance box, `claude/looks-foundations-dec24` |
| Outpost: spires, lightning, rock, road end | rebuilt | `looks-strategy` |
| Practice challenge kits | rebuilt | done on `claude/batch-health-dec24` (its `scripts/challenge-kits.ts`): the four games are back in the pool with recorded runs, along with 23 more games. This sweep had built its own (6b419edca) and took it out again, because both change the same recorded-runs file |
| Round music | Joe's decision | as above |
| Fill look seams (tilt, curling, beat) | rebuilt | `looks-strategy`, `looks-sports-b`, `looks-retro-b` |
| Desktop frame times | rebuilt | as above |
| Black strip or border line at the bottom, 11 games | rebuilt | `looks-sports-a` (Ringer, Swish, Flightpath), `looks-sports-c` (Top Bins), `looks-joulz` (Circuit Duel, Reactor, Storm), `looks-action-2d` (Night Shift, Swerve), `looks-strategy` (Outpost), `looks-cards` (Rummy Rush) |
| Hanoi: progress line cut at both edges | rebuilt | `looks-logic-c` |

## 3. Rooms and TV (PR 676)

| Item | Verdict | Shown by, or why |
|---|---|---|
| F1 nobody takes over from the host | fixed | eb423f528 |
| F2 TV a beat behind | fixed | 131bae44c |
| F3 reveal waits for a missing player | fixed | 90eff1f15 |
| F4 TV shows a round that isn't happening, in formats | still open | `tvMomentOf` in `src/lib/tv/tvShow.ts` still falls through to "live"; the formats are off |
| F5 "finished" ping covers the goal line | fixed | 31c9c2839 |
| F6 TV shows no scores at the reveal | still open | the reveal draws statuses only and "Scores are in" shows none; what may be shown early is a design choice |
| F7 ties and places disagree | fixed | 131bae44c; the new tie rules are on `claude/room-scoring-default-dec24` |
| F8 slow phone 1 to 3 s behind | still open | the current and next game's code is fetched (`duel.$code.tsx`), the art is still built at the intro; belongs with `claude/app-speed-flow-dec24` |
| F9 podium's first frame is long | rebuilt | `claude/results-build-dec24` |
| F10 a player who has gone keeps a place | fixed | 11957cc97, 883883719: kept and marked Left, Joe's option |
| F11 TV final shows three only | fixed | d947cdb6d |
| F12 a TV can only be added in the lobby | fixed | d947cdb6d |
| F13 winner's card repeats itself | fixed | 30c3eff31, as above |
| F14 replay named three times, narrow | fixed | 30c3eff31, as above |
| F15 old TV browsers | Joe's decision | options and cost in `old-smart-tvs.md`; the build target is untouched |
| F16 Draft and Underdog screens | still open | formats off; the header line is `ExtraScreens.tsx:144` |
| F17 two menu buttons on the intro | rebuilt | `claude/app-screens-dec24` (round intro) |
| F18 cut lines on room screens | rebuilt | the boxes and Flash: `claude/looks-foundations-dec24`, `looks-speed-a` |
| F19 hand-overs run 0.2 s long | rebuilt | `claude/app-speed-flow-dec24` |
| F20 TV title and intro repeat themselves | fixed | 30c3eff31: each word once, and the intro picture is whole; a demo or a race on the TV is new work |
| F21 TV code entry plain | fixed | 30c3eff31, as above |
| F22 phones and TV both play the bed | still open | phones still learn of the TV from the heartbeat reply (`api.ts:282`) |
| F23 two tabs play the same seat | still open | no lease on a room round; no score is doubled |
| F24 word checks wait on the server | rebuilt | `claude/app-speed-flow-dec24` |
| F25 2-player final lists one game of three | rebuilt | `claude/results-build-dec24` (head to head) |

## 4. Speed and smoothness (PR 677)

| Item | Verdict | Shown by, or why |
|---|---|---|
| F1, F2 Games route heavy, catalogue in one task | fixed | 9895c67ef |
| F3 Home's first screen | rebuilt | `claude/home-tabs-build-dec24` |
| F4 Apex 18 fps | rebuilt | `looks-sports-c` owns the renderer |
| F5 arcade rounds start slowly on slow phones | rebuilt | the `looks-*` branches own the renderers; measure again after they merge |
| F6 courses built inside the 3-2-1 | still open | its part fix 3376b6159 was taken out again by e390df1bd |
| F7 too much sound decoded | fixed | 48e577ce5, 6248e8393 |
| F8, F11 offline download and worker | fixed | 24970d84d |
| F9 a stalled deal | fixed | f88bf80c3 |
| F10 word checks | rebuilt | the rate limit is fixed (40eae9aca); the rest is `claude/app-speed-flow-dec24` |
| F12 Home's Daily card tap | fixed | a75495a0e, c7f98903e |
| F13 first deal on a cold server | still open | rated "nice"; the bundle is smaller since L1, not measured again |
| F14 the same reads asked many times | still open | rated "nice"; needs a trace of a whole session |
| F15 public files checked on every visit | still open | rated "nice"; no `_headers` file in `public/` |
| F16 Google Fonts on every page | fixed | fb19e6721 |
| F17 sounds decoded again each round | still open | `KEPT_GAMES = 2` in `src/lib/sound.ts`; keeping more costs phone memory |
| F18 four puzzles over 100 ms a tap | rebuilt | the games' own looks branches |
| F19 Back during a practice round | fixed | 720d55c65 |
| F20 offline worker's poll never stops | fixed | 56c1e18f2: it rests when nothing is waiting |

## 5. Motion (PR 678)

| Item | Verdict | Shown by, or why |
|---|---|---|
| M1 sheets vanish on close | fixed | 506a27fa5 |
| M2 pushed pages cut in | rebuilt | page switches, `claude/app-speed-flow-dec24` |
| M3, M19 Games scroll and a lost Back tap | fixed | 0e752c25f |
| M4 double tap on Join | fixed | 927046445 |
| M5, M6 poster text late, empty poster at 4× | rebuilt | page switches, `claude/app-speed-flow-dec24` |
| M7 pictures pop in | rebuilt | `claude/home-tabs-build-dec24` |
| M8 one-frame skeleton on the Daily | still open | `daily.tsx:75` draws it at once |
| M9 splash holds 0.9 s | rebuilt | `claude/app-screens-dec24` (opening) |
| M10 Compete's board panel collapses | rebuilt | `claude/home-tabs-build-dec24` and `claude/results-build-dec24` |
| M11 two presses on shared parts | still open | the global press in `src/design/utilities.css` still applies to them |
| M12 Gridlock shows the board again | rebuilt | `looks-pattern-b` (finish) |
| M13 two tier words during the glide | rebuilt | `claude/looks-foundations-dec24` (round end) |
| M14 Prepare to Duel still for 4.4 s | rebuilt | `claude/rooms-lobby-build-dec24` (match found) |
| M15 winner's name cut | fixed | e3bf74e47 |
| M16 backdrop warmth restarts each frame | rebuilt | `claude/results-build-dec24` (winner) |
| M17 reveal board size under Reduce Motion | fixed | 6cb25d922 |
| M18 overshoot easings on app chrome | rebuilt | reveal, podium and standings are all being rebuilt |
| M20 two Reduce Motion behaviours | still open | Home in Battery saver is fixed (420ed2417); the page changes are not |
| M21 two entrance fades at once | rebuilt | `claude/results-build-dec24` |
| M22 "How to play" cuts in and out | rebuilt | how to play is rebuilt after the looks merge |
| M23 the countdown's "3" cut short | rebuilt | `claude/app-screens-dec24` (countdown) |

## 6. Journeys and bugs (PR 679)

| Item | Verdict | Shown by, or why |
|---|---|---|
| B1 names of 15 and 16 letters | fixed | 785b336ab |
| B2, B3, B5 endless waits, terms first, failed lookups | fixed | 01930e0b3 |
| B4 a failed deal blames offline play | fixed | f88bf80c3 |
| B6 "Invariant failed" | fixed | 2db71ffda |
| B7, B14 Back leaves the app or the round | fixed | 720d55c65 |
| B8 wrong code called expired | fixed | 8f9530a0e |
| B9 sign-in warning | fixed | ad41ec390 |
| B10 Daily archive dead end | fixed | c00451020 |
| B11 pages talk about rated play | fixed | d5c4615b8 |
| B12 sign-up forgets its step | fixed | d7631faf6 |
| B13 Badges' failure | fixed | 43a78594e |
| B15 category line cut on the intro | fixed | c6ac9eb87 |
| B16 a Daily in two tabs | fixed | 7349af4be |
| B17, B26 offline page | fixed | 406ddb23d |
| B18 Daily errors stay after the signal returns | fixed | 56c1e18f2: a failed first load runs again when the signal returns |
| B19 "‹ Play" back buttons | fixed | 420ed2417 |
| B20 a lost session becomes a new guest | Joe's decision | the audit asks Joe to judge it on a phone |
| B21 "Room's full" with no next step | rebuilt | `claude/rooms-lobby-build-dec24` (join) |
| B22 rail lists Notifications when they are off | Joe's decision | `nav-check.ts:382` pins the six rows, so the line needs his yes; the old and new lines are in the sweep's report |
| B23 "Challenge" button, nameless guest | still open | on the reveal; the name half is `claude/home-tabs-build-dec24` |
| B24 Pull! at 0 says "Finished" | fixed | 56c1e18f2 |
| B25 "Room" tab on a Daily's reveal | fixed | 56c1e18f2 |

## 7. Load and safety (PR 680)

| Item | Verdict | Shown by, or why |
|---|---|---|
| L1 Worker bundle size | fixed | db131e60a, 721ca80d6 |
| L2 nobody told when it breaks | fixed | 6bdd1959f in code; `SENTRY_DSN` is still empty, so Joe has to add a key |
| L3 name and chat filters | fixed | 641f5c7e8 |
| L4 guest clean-up scans | fixed | b74923a33 |
| L5 retention | Joe's decision | rule 4; report only |
| L6 bans | fixed | 3169bede1 |
| L7 realtime message count | still open | waits for the live server |
| L8 machine runs not flagged | Joe's decision | a log-only trial runs (2bfda9ff7); acting on it is Joe's call |
| L9 a deal graded again and again | fixed | 77980553e, 8e807ffb9 |
| L10 under-18 and guest chat | Joe's decision | report only |
| L11 rate limits | fixed | 63a3e3db5 |
| L12 wrong final-sounding errors | fixed | cd2546ebe |
| L13 rollback and outage pages | fixed | c2879a824, `docs/runbook/` |
| L14 heartbeats | still open | waits for the live server |
| L15 a second Daily attempt as a new guest | fixed | 40915d4fd, Joe's option (a): places count accounts only |
| L16 coin tournaments farmed | Joe's decision | before tournaments open |
| L17 guests in rated play | Joe's decision | before rated opens |
| L18 a deleted account's id | fixed | c4a483a7e |
| L19, L21, L23 addresses, jobs, reports | fixed | 225964440, 32df37616 |
| L20 Google Fonts | fixed | fb19e6721 |
| L22 point-in-time recovery | Joe's decision | a Supabase setting with a monthly cost |
| L24 moved server functions break old phones | fixed | written down in `docs/local-deploy.md`, "Before a deploy" |
| L25 `pass_activity` is slow | still open | no migration since touches it; the pass is off |

## 8. Games (PR 681)

| Item | Verdict | Shown by, or why |
|---|---|---|
| G1 seconds on the game page | fixed | 78f849c89 |
| G2 category line cut on 54 games | fixed | c6ac9eb87, 3e7b2feac, dede57c0b |
| G3 goal line cut | fixed | c36273977 |
| G4 "Penalties" with no reason | fixed | 3eeb76be9 |
| G5 score chips | fixed | c41622b59, dede57c0b |
| G6 demo runs never saved | still open | needs Actions, locked for billing |
| G7 to G10, G12 to G14 level figures | Joe's decision | tuning, report only; several of these games have new stamps since |
| G11, G18 contrast and small text | fixed | c91011932 |
| G15, G16 no fair measuring tool | still open | tools only, no player sees it |
| G17 demo plays Normal's board | rebuilt | intro demos are rebuilt after the looks merge |
| G19 discs overlap | fixed | b073f78ed |
| G20 note covers a pill | fixed | e0f95404a |
| G21 sound slots with no file | Joe's decision | `src/lib/fx/manifest.ts`; needs new sounds |
| G22 Meteor borrows a bed | Joe's decision | needs a new track |
| G23 empty band above the puzzle | fixed | by design, `phone-gap-check` |
| G24 perfect bots under 200 | Joe's decision | the bots are not oracles; each new stamp is proved to reach 200 on its own |
