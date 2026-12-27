# Gameplay batch, December 2026: the notes wave by wave

Moved here from PR 813's description on 27 December 2026, word for word, because it had reached GitHub's size limit. Newest wave first. These are a record: heads, counts and "needs Joe" points are as they stood on each wave's day, and the final report is PR 813's description.

---

## Overnight builds (26 Dec): head `af088b351`

| PR | Merge | Conflict, and how it was settled |
|---|---|---|
| #913 Game tiles | `c8dbe3f4f` | none |
| #968 Event feed: shorter lines | `580bb7eef` | none |
| #976 Looks check repair | `f064238f7` | none |
| #969 Sports C polish | `a087311fd` | none |
| #970 Joulz group and final round | `2e32a6e9f` | none |
| #972 Room moments restage | `6e40b112c` | `rooms-and-rated.md`: every entry kept |
| #974 Event ticker | `7b9662c8e` | `rooms-and-rated.md`: every entry kept |
| #975 No clock | `7bc3f9f7d` | `PhoneShell.tsx`: the ticker and its own header, both kept |
| #973 First-time welcome | `057fb9915` | `shards.ts`, `practiceRevealParts.ts`, `tokens.css`: both sides kept |

`4bebc9c9b` to `af088b351` take in the last heads of #969, #970, #973 and #975: their own merges of the batch, and #975's build pictures and notes. Only files under `docs/` differ from `cd14ac9c5`, the head the checks below ran on.

Still to come: #971 (Daily card) and #967 (icon opening), both passed by Joe, once their sessions have merged this head.

**Fixes on the batch:** `28f99e0a3` the welcome knows the no-clock stage (types). `29e6c3d6a` the finished strip in the header keeps its rules. `180411859` Topsy-Turvy goes without the ticker, which would have shrunk its board (agreed 26 Dec).

**Check lines changed** (no limit moved, no assertion removed):
- `desktop-layout-check` (yes given 26 Dec), old then new:
  - `if (c.matches("canvas.sc-canvas, canvas.rg-3d, canvas.bt-3d")) {`
  - `if (c.matches("canvas.sc-canvas, canvas.rg-3d, canvas.bt-3d, canvas[data-three-view]")) {`
  - #976's version also named `canvas[data-arena-3d]`; it isn't needed, all three parts pass without it. **To confirm:** #976 also gives Bomb Defusal and Touchdown their own size tests, and expects Cue Ball's 3D view upright.
- `offline-art-check` (agreed 26 Dec): `notMedia` gains `"tiles-416"`.
- `deal-identity-check`: `names.size === 219` is now `220`, for #970's `roomPreJoulzFinal`, added last in `POST_RECORDING_PINS`.
- `room-settings-check`: `roundCap(["cards"])` is now `roundCap(["cards"], true)`, and the cap note expects `${cardsCap}` in place of `${pickTypes("cards").length}`, for the Joulz final round.
- `photoSpecs.ts` (tile pictures): the hide lists gain `.lc-actions`, the new name of Logic's buttons.

**Checks on `cd14ac9c5`.** Type check, production build, `practice-stamps`, `game-guide` and `game-catalogue` pass. `theme-check` passes on the 72 screens these PRs change. 390 checks and parts were run; 366 pass, some only when rerun alone because the machine ran out of memory or time. The rest:

| Check | What fails | New? |
|---|---|---|
| `deal-identity` part 4 | 16 whole rooms differ from `main` | same on `main` |
| `room-settings` | "older rooms deal exactly as before": its recording is out of date | known; needs Joe's yes |
| `celebrations` | stored `home` and `standings` screens | since #913; needs Joe's yes to re-record |
| `sports-demos` | two Curl Champ lines | same on the batch before |
| `moments-intro` | Vertigo's demo box at 375x667 | same on the batch before |
| `countdown-preview` both parts | now and then, on 3D games | same on the batch before |
| `no-wrap` | final round reveal, 10 players, four sizes: no text to judge | same on the batch before |
| `arcade-device-bottom` 1 to 4, `bottom-clearance` 2, 4, 6, 8, `fission-repeat` | Spacewalk, Rally, Fission, Tempo, Wavefront: 16 px wanted at the foot | #976's list, item 14 |
| `arena-world` 1, 2, 5, 6, 7 | Minefield, Bonk, Wavefront, Tenfall, Rainbow Bridge, Fission, Spacewalk, Orbit | #976's list, items 5 to 7 |
| `answer-board-size` | 66 lines | #976's list, item 17 |
| `arcade-lowend` | three lines on Tilt, with an 8 GB server | #976's list, item 15 |
| `arcade-fill` part 3 | Slipstream, about 1 run in 6: it takes the energy bar's outline for a border line. The bar covers 45 to 59% of the width before these merges and 54 to 61% after; the limit is 60% | not a fault in the game; for Joe |

No timeouts are left: each part that ran out of time was finished, or its remaining games were run by name.

**Migrations, fourteen, all add-only, in order:** `20261224100000_rated_settle_lease`, `20261224100100_async_room_repair`, `20261224100200_play_again_with_winner`, `20261224100300_tournament_paid`, `20261224100400_owed_rewards`, `20261224100500_pass_claim_together`, `20261224120000_room_scoring_default_placings`, `20261224150000_flash_retired`, `20261225100000_practice_play_once`, `20261225110000_badge_rule_words`, `20261225120000_event_feed`, `20261225200000_rated_career`, `20261225210000_event_ticker_switch` (needs `event_feed` first), `20261226100000_analytics_no_clock`.

`bun.lock` and `replay-runs.json` are unchanged. Nothing was tested on a phone, and the full suite was not run.

<details><summary>Checks that pass on this head (a number is the part that passes, where another part fails)</summary>

analytics-events, apex-overhaul, app-moments, app-update, appearance, arcade-batch1, arcade-batch3, arcade-device-bottom (5,6,7,8), arcade-fill (1,2,4,5,6), arcade-fx, arcade-review-fixes, arcade-self-replay, arcade-standard, arcade-tuning-a, arcade-tuning-c, arcade-tuning-e, arcade-tuning-f2, arcade-tuning-g1, arcade-tuning-g2, arcade-tuning-g3, arena-world (3,4,8), art, attention-levels, attention-overhaul, attention-redesign-ladder, attention-rework, bastion, battery, beat-hold, beta-extras, bottom-clearance (1,3,5,7), brain-profile, brand-assets, brand-copy, brand-sounds, bubble-levels, burst-small, captain-rig, card-art-fit, cards, cards-board, cards-board-overhaul, cards-nov7, career, category-pool, chat-notice, ci-shards, clock-display, codeword, cosmetics-screens, crash-reporting-live, cross-ladder, cross-rev11, d3-attention-ladder, d6-cards-levels, d6-strategy-levels, daily-tournaments-play, deal-identity (1,2,3), depth-wordhunt, design-lint, desktop-buttons, desktop-fairness, desktop-geometry, desktop-layout, desktop-no-cut, difficulty, downhill, downhill-looks, duel-start, event-feed, event-ticker, event-ticker-frames, event-ticker-room, expansion-e2, final-hold, final-round, finished-pings, first-impressions, first-impressions-screens, first-paint, freekick, freekick-layered, freekick-looks, freekick-v8, game-catalogue, game-code-split, game-guide, game-identity, game-motifs, games-moods, ghosts, goal-line, haptics, hills-ui, home-music, home-today, hover-ladder, hud-channel, hud-contrast, icons, identity-everywhere, identity-screens, ink-v11, instant-replay, joulz-finale, joulz-finale-sheet, journeys-fixes, killer-sudoku-stage, leaderboards, link-preview, live-art-motion, live-channel, live-feed, live-reactions, live-score-publisher, live-standings, logic-1-levels, logic-levels, logic-overhaul-1, migrations, minefield-logic, moderation-ui, moments-countdown, moments-decisions, moments-final, moments-group1, moments-group2, moments-group3, moments-group4, no-clock-grade, no-clock-server, no-clock-ui, no-side-effect-imports, number-depth, offline, offline-art, offline-media-refresh, offline-start, onboarding, outpost, overcharge-o2, overcharge-o3, overcharge-o4, pass, pass-screens, pattern-logic-oct14, pattern-logic-pictures, pattern-overhaul-demos, pattern-overhaul-flow, pattern-overhaul-flow-levels, pattern-overhaul-gravity-levels, pattern-overhaul-iceslide, pattern-overhaul-push-levels, pattern-overhaul-unblock, pattern-overhaul-unblock-levels, pattern-redesign-unblock, place-seats, play-tab-shift, player-card, player-strips, practice-bests, practice-flow, practice-goals, practice-progress, practice-receipt, practice-switch, presentation-geometry, progress-cache, public-ids, puzzle-frame, puzzle-input-tuning, race-strip, racing, racing-levels, racing-looks, racing-render, racing-v6, rated-honest-log, rated-matchmaking, rated-multi, rated-play, rated-screens, rated-server, rated-stakes, rated-week-change, rated-win-count, ratings, reduced-motion-end, reliability-rated, replay, replay-access, replay-sound, results-meter, retirement, reveal-marker, reveal-palette, reveal-score, room-16, room-e2e, room-formats, room-go, room-moment-timings, room-moments, room-practice-grade, room-practice-parity, room-rounds, room-scoring, room-veto, room-viewport, round-end, round-max, safe-area-screens, score-bug, scoring-audit-arcade, scoring-bands, scoring-rev3, scoring-targets, security-fixes, security-hardening, security-rooms, security-trials, server-input, server-task, share, shared-box, shop-tryon, show-kit, showpiece-motion, signature-beat, signed-finish, skyline-overhaul, slipstream, slipstream-looks, slipstream-v2, small-text, sound-controls, sound-manifest, sound-moments, speed-tuning, sports-2-controls-legacy, sports-controls, sports-controls-legacy, sports-gameplay, sports-gameplay-legacy, sports-looks, sports-looks-3d, sports-overhaul-fx, sports-six-legacy, sports-sprites, stage-state-reload, standard-live, standard-logic, standard-number, standard-pattern, strikeout-levels, submitted-round, three-downhill, three-racing, three-slipstream, three-sports, thumb-row, tile-frame, tournament-events, tournament-events-server, tournament-plates, tournaments, transitions, voice-lines, wavefront-expand, wavefront-phone, wavefront-wide, welcome, word-levels-proof, word-star, wordhunt-levels, you-page

</details>

## Five more (25 and 26 Dec): head `87c831bfb`

| PR | Merge | Conflict |
|---|---|---|
| #964 Event feed | `672d3a9c2` | none |
| #963 Career page and match report | `14e7685f6` | none |
| #960 Shop art shine (`d6b3e473e`) | `4212584c5` | none. Joe's answer is in: Charge, Lava, Maple Dusk and Frost keep our own moving art |
| #932 Offline and updates (`a6945d7a1`) | `65590f8fb` | none. Storage with everything merged: 63.7 MB of 64 |
| #966 Offline, second round (`42181f3b6`) | `87c831bfb` | none. Offline scores stay off; no migration. Its changed check lines are listed in its PR |

- Type check passes after each. On `87c831bfb` the type check, the production build and all 24 of #966's checks pass (`offline-practice` in its eight parts, `offline`, `journeys-fixes`, `room-practice-grade`, `replay` and the rest). #964's and #963's named checks: all pass but `identity-screens` and `identity-everywhere`, the same lines as before the merges.
- `89eae093d`: the new screens took `theme-check` to 41 draws a part and `no-wrap-check` to 42, so they run in 96 and 126 parts (were 88 and 108). The ceiling of 40 and the jobs are unchanged, and `ci-shards-check` passes.
- `fae78e729`: two check lists take in #932 (yes given 25 Dec): `offline-media-refresh` (the art `assets.ts` names) and `room-practice-grade` (`phoneGrade.ts`). No limit changes, no assertion goes.
- **Two new migrations, twelve in all:** `20261225120000_event_feed.sql` and `20261225200000_rated_career.sql`, after the ten listed below. Both only add; only the server can call their functions.
- `646167f14`, `edd5cac00`, `91ad96d48`: `practice-flow-check` opens a game from All, on its own side, when the signed Games front (#894) doesn't show it; no assertion changed. All five parts pass.
- **For Joe:** `theme-check` fails now and then on the live standings of a final round: a gold spark drifting behind "They won't see chat" takes it under 4.5:1. `main` draws the same sparks, but its line sits higher on the screen; the new layout puts it where they drift. Nothing changed for it.
- `desktop-layout-check`: settled 26 Dec, see the top.
- `arcade-play-check` fails for Rally (0 px above the bottom, wants 16) and Minesweeper (play area's shape) on `main` and the earlier batch too.
- **For Joe:** `bottom-clearance-check` fails for Fission, Spacewalk, Tempo and Wavefront on the same 50 lines as `main` (they fill the phone's screen to the edge since 16 Dec; the check wants 16 px). Crowns and Swapword pass on `main` and fail here on a faint background seam.
- `9aeb52df0`: `safe-area-screens-check` reads a room round's name, round and timer on the signed frame (#951) at 1024x768, in place of the old side panel. **`2dd5b7fbb`:** Don’t Break the Chain, the only game over (of 131 names, four desktop sizes), took three lines; it now shrinks to two (36.5 to 30.7 px at 1024x768 and 1440x900, 44 to 37 px at 1920x1080). Smallest name anywhere: 27.2 px. The check keeps `lines > 2`.
- `4c3a5e327`, **`security-trials-check` line 146 needs no change:** it passes on its original text `/if \(timed \|\| runStartedAt === null\) return;/`, 10 of 10. #940's `|| demoFeedOn()` in `ArcadeCanvasStage.tsx` didn't work: the demo feed stops just before the demo's stage closes, so a staged demo still sent an `arcade_run_timed` of its own length (6.6 s). It is now settled as the demo's first clip loads.
- `930ac3b98`: `synced-star-check` stopped after #932 (its stand-in storage had no `deleteOne`); fixed with the line #966 carries, no assertion changed.
- `5f6ec7444`: `first-paint-check` plays Snap in the place of Flash (both lines, `"reaction"` to `"snap"`).
- `29fc78b79`: Flash is retired, so the test screens that opened its page open live games instead (Box Six for the failed deal, Snap for the Speed pages). Every assertion stays.
- `8cdde336f`, `275928903` (approved 25 Dec): #927 shows bought name colours in small name rows, and on the light theme a gold name was 1.69:1 (limit 4.5). Those rows now show the plain name in the light theme only. `theme-check.tsx` line 235, old `if (!el.closest(".pcard")) return false;` new `if (!el.closest(".pcard, .jzcard-chip")) return false;`: it judges these names by their drawn pixels, as on a card. No tolerance or limit moved.
- **For #951's session:** Pull! (`clayshoot`) loses its bottom 1 px in the 1440x900 computer frame (`arena-world` part 3).

## Last four (25 Dec): head `117397810`

| PR | Merge | Conflict, and how it was settled |
|---|---|---|
| #924 Placings, final version (`af426ce18`) | `69384095a` | none. A round score of 0 now earns no points and takes no place |
| #929 Accessibility | `b8728f297` | 17 files, mostly small text and picture sizes fixed on both sides: both kept where they differ, otherwise the fix that covers more cases |
| #961 Sports C intro demos | `9b81fe996` | none |

- #920 is closed without merging. #924 brought Joe-approved lines in `final-hold`, `room-read-order` and `results-rows`.
- **The five check updates below are in (approved 25 Dec):** `2234f19f5` four check lines, and `1880ff944` the stored `reveal150` screen; that commit lists each difference and the merge it came from. Settled, the screen is pixel-identical to #906's.
- `reduced-motion-end`: from about 30 lines to 4 (three effects from #943, one from #954). All four were opened with Reduce Motion on and hold nothing a player needs, so they are listed as effects (Joe's yes) and the check passes, 10 of 10: `rb-mint` (the mint face over a gold square, whose letter stays), `rb-beam` (not drawn at all with Reduce Motion), `th-edge-light` (a glow on Word Thief's closing doors) and `jz-launch-settle` (the launch screen's navy ground).
- Type check passes on `9b81fe996`. The production build passes on it too. The checks these PRs name are running.
- No new migration in these three: still the ten listed below. `bun.lock` and `replay-runs.json` unchanged. Nothing tested on a phone; full suite not run.

## Fifth wave (25 Dec): head `d90efbf28`

| PR | Merge | Conflict, and how it was settled |
|---|---|---|
| #934 Action 3D polish | `f2a7da671` | none |
| #937 Pattern A polish | `2bbc1b2f1` | `signed-compare.ts`: #934's version kept |
| #938, #941, #944, #946, #947, #948, #949, #950 polish | `ee37f81a3` to `11ec3739f` | none |
| #921 The Divide's Speed part | `10c82cde1` | #948's pictures and notes kept; #948 already had the code line |
| #923 Batch health | `4a222b62f` | none |
| #931 Rooms and lobby | `b3c1ac9f5` | stored screens: batch's podium, final and Home, #931's lobby |
| #945 Room moments | `98a5a1679` | room screen: both sides kept |
| #951 Desktop frame | `8b893d624` | Reactor: #951's figure lines in #948's colour; room standings: both |
| #924 Whole-room playthrough | `b5a2c2827` | none |
| #928 First five minutes | `fc3f0bbde` | none |
| #914 Frame rate | `2441383e6` | `pixelStage.renderer.ts`: #950's signed glow; the rest of #914 in |
| #952 Faster full suite | `bbd09b2fe` | `shards.ts`: every check from both sides |
| #876 Sports C | `39f7493e3` | Apex: both imports; Slipstream: #876's day look, then #914's saving |
| #943 Word B polish | `a05ad6e62` | none |
| #922 Signed places | `fa4245c6b` | none |
| #906 Page motion | `35c1f01db` | results screen: both; stored screens: #906's podium, standings, final and `reveal150` (Joe's yes) |
| #912 Desktop and TV | `53ec80bcd`, `b7e577399` | arena: #951's framed placing when framed, #912's otherwise; room standings: both |
| #919 Speed and flow | `f5c8cfb23` | launch screen, room and Home: both; the wait at GO is #909's, everywhere else #919's |
| #925 Arcade playthrough | `5b9d454a9` | two notes: newer polish text with #925's facts |
| #927 Cosmetics | `0e8f013ca` | Apex: both |
| #930 Rated audit | `2baca3144` | room standings: both; one import renamed (`recordedSeat`) |
| #939 Daily, challenges, tournaments | `23b5110bc` | private stamps and no-run tests: both |
| #953 Stars and notifications | `c730ba7f1` | none |
| #954 App icon E | `ce74031bb` | none |
| #894 Home and tabs | `df7cb5e20` | app frame: both; stored screens: #894's Home |
| #920 Puzzle playthrough | `a912fa81b` | results sizing: #920's (it includes #925's); round end: both; Nucleus and Word Thief styles: the newer polish |
| #915 Shop art | `a179f3a70`, `3378a91c8` | see below |
| #955 Codex's shop polish | `a76e9b49f` | its 16 looks win; #915's second pass kept elsewhere |
| #940 Intro demos and how to play | `ff1b13b6d` | #940's agreed words, checked against what the games draw |
| #936 Words sweep | `4cc8b4765`, `dec40351b` | 169 places in 44 files: where both changed a how-to-play line, #940's stands (#936's own rule); every other change from both sides kept |

`bun.lock` and every stored run are unchanged (420 and 374).

- **Shop pictures (#894, #915, #955):** all three rebuilt the same tiles. They are drawn again by the merged builder: #894's framing, #915's and #955's art. #915 and #927 both dress the 3D balls, stones and cars; as #915 asks, its own drawing is used for the skins it rebuilt and #927's for the rest.
- **#936's migration is renumbered** `20261225110000_badge_rule_words.sql`: #953 already had `20261225100000`.
- **Not in:** #913 (not on the newest list), #942 and the live server PRs #885, #887, #888 (on hold).

### Checks on this wave
Still running; results so far, by name.

- **Pass:** type check (`d90efbf28`), production build (`dec40351b`), `results-meter` (10 of 10), `celebrations` screens for rooms and lobby, `no-wrap` (rooms and lobby), `live-art-motion`, `finished-pings`, `arcade-fx` (3 parts), `battery`, `frame-timer`, `hud-bands`, `design-lint`, `no-side-effect-imports`, `game-catalogue`, `reactor2`, `duel-start`, `moments-countdown`, `live-standings`, `round-end`, `room-e2e`, `nav`, `page-motion`, `rated-play` (parts 2 and 4 of 4), `desktop-no-cut` (part 2 of 2), and 87 of the 89 room, first-minutes, arcade and Sports C checks run so far.
- **Fail, the same before this wave:** `desktop-geometry` (12 lines, Tilt and Orbit canvases), `desktop-fairness` (6 lines, Cue Ball), `desktop-buttons`, `hud-channel`, `landscape`, `thumb-row`, `identity-everywhere`, `hills-ui`, `minefield-logic`, `moments-decisions`, `round-engine-parity`, `sports-demos` (Curl Champ, already listed below).
- **New, fixed on the batch (`209795d84`):** `desktop-layout` found Apex's push button off the screen and Downhill's tilt button in the window's corner on a computer. #876 placed them at the play area's edges, which #951's framed screen makes the whole window. They now stand in the board's corner; phones measure the same as before.
- **New, fixed on the batch (`cc1efa80d`):** `celebrations` found the answer screen drawing the solution and the player's board side by side at half size, with no Solution / Yours switch (seen on Box Six in a room). #919 loads that screen on demand, so it can open with the answers already in, and the switch looked for the boards once, too early. It now looks again before the screen is drawn. Its row now counts in the first measure too (`d90efbf28`), so nothing shifts as the board lands. 91 of 92 browser checks in `celebrations` pass.
- **New, fixed on the batch (`d90efbf28`):** `ci-shards` (theme-check parts at 41 draws, ceiling 40): `parts: 80` is now `parts: 88` in `.github/ci/shards.ts`, the routine approved for page-check growth. The ceiling is unchanged.
- **New, for Joe:** the stored answer screen `reveal150` in `celebrations-off.json` (not changed). It looks the same; its markup differs in attribute order (3 places), an empty `style=""`, and this line. The other five stored screens match.

```diff
-<dl … style="grid-template-columns: repeat(3, minmax(0px, 1fr));">
+<dl … style="grid-template-columns: minmax(0px, 1fr) minmax(0px, 1fr) minmax(0px, 1fr);">
```
- **Fail, not from this wave:** `deal-identity` (16 recorded rooms, all 16 also differ on `main`; the rooms deal the same before and after this wave) and `practice-challenges` (2 lines, Box Six and Exact).
- **New since #920 and #940 met:** `staged-demos` (Forage: its intro demo was recorded on wordHuntRev 7 and rooms now deal 8). It waits for the one demo recording after tuning.
- **`desktop-layout` part 1 of 3 timed out** at 900 s; being run again in six parts.
- **New, for Joe:** `results-rows` and `desktop-no-cut` (below).


### For Joe
- **Two check lines, not changed.** First, `results-rows-check` newly fails since #945. The game is right: the room's last round still draws Scores are in, inside the results layout. #945's signed "Seal it!" moment now sits between two code lines the check expects next to each other. The new line keeps the whole assertion and adds the seal:

```diff
-/const scoresAreIn = round >= duel\.round_count && !ratedBetween;\s*if \(isMulti \|\| ratedBetween \|\| scoresAreIn\) \{[\s\S]{0,800}\{scoresAreIn \? <ScoresAreIn /
+/const scoresAreIn = round >= duel\.round_count && !ratedBetween;\s*if \(sealUp && scoresAreIn && phaseStart !== null\)\s*return \(\s*<>\s*<SealMoment [\s\S]{0,500}?<\/>\s*\);\s*if \(isMulti \|\| ratedBetween \|\| scoresAreIn\) \{[\s\S]{0,800}\{scoresAreIn \? <ScoresAreIn /
```
- Second, `desktop-no-cut-check`: it waits for the old side panel's label on a practice round. #951's signed frame puts the game on a side board instead. No assertion or limit changes:

```diff
-await page.locator(".game-frame-context-text").first().waitFor({ timeout: 20_000 });
+await page.locator(`.game-frame-context-text, [data-desk-board="left"]`).first().waitFor({ timeout: 20_000 });
```
- Third, `home-music-check` (since #945): the lobby still asks for its music; the signed room start now asks for it too, on the same line. No assertion or limit changes:

```diff
-/duel\?\.status === "waiting"\s*\? "lobby_loop"/
+/duel\?\.status === "waiting"(?: \|\| \(startUp && serverNow\(\) < phaseStart! - 250\))?\s*\? "lobby_loop"/
```
- Fourth, `attention-box-lines-check` (since #936): a Landing round nobody played is now a plain 0 with no counts (Joe, 25 Dec, `noRun.ts`); the check still reads the counts. All assertions stay; it grades the round without that stamp:

```diff
-const g = gradeAnswer(puzzle, "", 0);
+const g = gradeAnswer({ ...puzzle, noRunZero: undefined } as PuzzleData, "", 0);
```
- Fifth, `pattern-overhaul-iceslide-check`, two lines (since #936 met #940): the help for older Skid rounds names the arrow pad again, because those rounds still draw it. The live game says only "Swipe". Lines 281 and 288 go back to what they were before #940:

```diff
-check(!/arrow pad|tap an arrow/i.test(live), "the live help still names the arrow pad, which is gone");
+check(/game menu \(⋮\)/.test(live) && /Settings → Game controls/.test(live), "the live help doesn't say where the arrow pad / swipe choice lives");
-check(/Swipe to slide until something stops you/.test(live) && …
+check(/Swipe or tap an arrow/.test(live) && …
```
- **Ten migrations** to deploy, all new files: `20261224100000` to `20261224100500` (six), `20261224120000`, `20261224150000`, `20261225100000`, `20261225110000`.
- **Changed with Joe's yes:** the `results-meter-check` line (`010f081b4`), 10 of 10.
- **Lines that arrived inside these PRs** are listed in each PR's own text: #941 `balance-nudge`; #949 `logic-overhaul-2`; #923 `depth-d6`, `reveal-views`; #931 `results-meter`, `home-join-double-tap`, `app-shell`; #945 `duel-start`, `rated-screens`, `no-wrap`; #951 `desktop-geometry`, `desktop-layout`; #922 `puzzle-frame`, `phone-gap`; #906 `celebrations`; #912 `replay-access`, `replay-sound`; #919 `room-e2e`; #954 `brand-icons`; #894 the checks that follow the new tabs; #915 `skins`, `cosmetic-redraws`; #920 `forage-play`, `word-demos`; #940 and #936 the how-to-play and "Ranked" words.
- Nothing was tested on a phone, and the full suite was not run.

## #917 countdown check merged (25 Dec, `2937332a5`): the fourth wave is complete

Its description now says it is finished and only had to follow #909. No conflicts. It adds `countdown-frames-check` (twelve parts), sets the board behind the count to zero strength before the count (`countdown.css`), and changes no existing check line. Type check, `game-catalogue`, `game-guide`, `practice-stamps` (nothing to rebuild), `moments-countdown`, `haptics`, `signature-beat`, `round-end`, `practice-challenge-fit`, `design-lint`, `no-side-effect-imports` and `ci-shards` pass. The build and `countdown-frames` are running. `countdown-preview-check` is expected to fail on the slow 3D games, as accepted for #917.

- **For Joe:** in a room, a phone stuck for more than 1.5 s as the round opens can show the full board before GO. A one-line fix worked in a trial (`docs/build-dec-2026/differences/app-screens/slow-3d-countdowns.md`); it is in neither PR.

## #909 practice and countdown flow merged (25 Dec, `b04046f21`)

No conflicts. Type check, `game-catalogue`, `game-guide`, `practice-stamps` (nothing to rebuild), `moments-countdown`, `haptics`, `round-end`, `design-lint`, `no-side-effect-imports` and `ci-shards` pass. `bun.lock` and the stored runs (420 and 374) are unchanged. The production build passes, and so do all parts of `practice-flow` and `room-go`, all four parts of `arcade-self-replay`, `arcade-standard`, `replay`, `arcade-fx`, `reveal-score`, `transitions`, `signature-beat`, `beat-hold`, `practice-receipt`, `practice-switch`.

- **Assertions it replaces** in `moments-countdown-check`, because GO now waits for the round and no longer runs on a timer: the two `INTRO_MS` / `setTimeout` lines, and `GO_RELEASE_GRACE_MS === 600` with `GO_STRIKE_GRACE_MS = 600`. The old lines are kept in a comment there.
- **For Joe:** in rooms, a 3D game can still freeze briefly just after GO. #909's session suggests building the scene once and keeping it for the round, as separate work.

## Last browser checks on the fourth-wave tree (24 Dec, evening)

- **Pass:** `retro-overhaul` (10 of 10), `battery`, `phone-gap`, `share`, `sports-looks`, `sports-looks-3d`, `ink-live`, `ink-live-bottom`, `vite-guard`, `practice-challenge-fit`, all four parts of `arcade-self-replay`; `bottom-clearance` for Breaker, Meteor and Gemstone.
- **Pass once the test server had 8 GB instead of 4 GB** (scratch copies, no check changed): `three-switch` for all 17 live 3D games, `three-tilt-browser`, `room-e2e` (13 of 13).
- **Same failure before any looks:** `pattern-overhaul-iceslide-levels` (Skid), `attention-redesign-ladder` (Labyrinth), `puzzle-frame` (29 lines, as before the third wave).

**Checks that still expect what a signed look replaced (not changed, for Joe)**

| Check | What it expects | Choice |
|---|---|---|
| `fission-repeat` (Nucleus) | Play again straight after the round; the signed box waits for Continue first | add a Continue press to its loop (tried on a copy: all four rounds play). Its 18 px gap lines are old and stay |
| `goal-line` (Lamplighter) | the shared goal line; the signed look has its own count | drop `"lightup"` from `TYPES`, or name another game |
| `beat-hold-browser` | the shared end beat on Box Six and Ballpark; both have their own finish now | name two games still on the shared beat, or follow the new sequence |
| `pattern-redesign-gravity-browser` (Topsy-Turvy) | the old board and its 3D view | move the swipe and arrow comparison to the painted tray; the 3D lines would have nothing to test |
| `desktop-fairness` (Cue Ball, 6 lines) | a table turned on its side on a computer | does the signed 3D table stay upright? |

## Checks the signed looks broke (24 Dec, Joe's yes; commit `31d546b69`)

| Check | Change |
|---|---|
| `retro-overhaul-check` | `["burst", "cross", "rally"]` → `["burst", "cross", "rally", "breaker", "snake", "blockfall"]`: these games must draw no text |
| `desktop-fairness-check` | Free Cell presses named cards. The file is #923's, as it stands; every assertion after the press is kept and one is added. Cue Ball's lines still fail and need their own decision |
| `celebrations-off.json` | only `podium`, `final2` and `home` re-recorded; `standings`, `lobby3` and `reveal150` byte for byte |

**Ten repeats each:** `retro-overhaul` 10 of 10. `desktop-fairness` fails all ten, only on Cue Ball's lines (five every time, "queued no input payload" nine times); Free Cell is clean in all ten. `celebrations` fails all ten, only on `reveal150`.

**Not changed, back to Joe**

- **`room-extras-check`:** the reason given to Joe was wrong. The "Ali finished" strip does not sit in an empty gap: on Box Six it covers the count, and on Double Take the found count and the miss dots, while it shows. Testing it against the board would hide that.
- **`celebrations-check`, `reveal150`:** its new header ring counts down in figures the check does not take out, so a recording would not repeat. Proposed, in `markup()` of `scripts/celebrations-browser.ts`, then re-record that screen:

```diff
+    .replace(/aria-label="\d+ seconds left"/g, 'aria-label="# seconds left"')
+    .replace(/stroke-dashoffset="[\d.]+"/g, 'stroke-dashoffset="#"')
```

## Looks merge, fourth wave (24 Dec 2026)

Pushed at `34e73d090`. The type check passes; `bun.lock`, the 420 stored replay runs and the 374 challenge runs are unchanged. No new migrations.

| | PRs | Merge |
|---|---|---|
| Taken, no conflicts | #918 strategy polish, #911 attention polish | b548f6d6f, 7c6657bfe |
| Already in | #908, #910, #860, #872, #862, #903, #897, #890, #891, #883 | |
| Left out | #909 practice flow: its session found four new `first-paint-check` failures on its own branch and is fixing them | |
| Left out | #917 app screens countdown check: waits for #909, and says "do not merge yet" | |

**Check line changed** (Joe's 24 Dec rule, an old count): `deal-identity-check` expects 219 era switches (was 218), for Orbit's new `orbitPreCraft`.

**For Joe, not changed:** `reduced-motion-end-check` had 1 failing line before the looks and has 30 now, across 17 style files (the new finishes and boxes of Skid, Blueprint, Ascend, Forage, Slider, Swapword, Word Thief, Double Take, Crazy Golf, Cue Ball and others). Each is an effect that ends hidden with reduced motion on. Each needs a look: either it stays visible, or it is a pure effect and goes on the check's own list with a reason. That list is an exemption, so it needs Joe's yes.

## Looks merge, third wave (24 Dec 2026)

Pushed at `70772f0c6`. The type check passes. `bun.lock` is unchanged; the stored replay runs went from 419 to 420 (one added for Orbit's new orbitRev 21, the first 419 unchanged) and all 374 challenge runs are kept. No new migrations.

| Group | Taken | Merge |
|---|---|---|
| 1 and 2 | #883, #890, #891, #897, #900 were already in from the second wave (#900 has the five-part box) | |
| 3 | #884 batch health (two commits newer); #865 had not moved | 2a3512751 |
| 4, polish | #895 sports-b, #898 action-2d, #899 speed-a, #905 retro-a, #908 word-a, #910 cards | 3251ac58f, 0b71c31bb, b99584cf5, a78236d44, b917c1edc, 1fb5e06e3 |
| 4, looks | #860 number (newer Exact commits), #867 action-3d | 48d87667f, e1310998c |
| 4, added once their sessions finished | #872 pattern-b (newer commits), #862 sports-a, #903 sports-a polish; all clean | e0df6c40e, a76d32a80, 70772f0c6 |

**Left out, not finished by their own sessions**

| PR | Why |
|---|---|
| #876 sports-c | its report still lists work to come, and its session is fixing slow frames in Apex and Slipstream |
| #909 practice and countdown flow | its ten repeats and last browser checks are still running |

**Conflicts judged:** `practice-receipt-check.ts` (#884 drops two source-reading assertions; both kept beside its new ones), Curl Champ and Crazy Golf imports and comparison sheets (#895), and the shared lists in #867 (both sides kept, new entries last; `orbitPreCraft` moved to the end of the deal pins).

**Check lines changed on the batch** (Joe's 24 Dec rule, an old stamp named): the demo rule in `orbit-expand-check`, `orbit-fuel-check` and `arcade-tuning-g3-check` now reads `ORBIT_REV_CRAFT` (21) where it read `ORBIT_REV_RACE` (20); `play-control-clearance-check` says orbitXpRev is orbitRev 12 to 21 (was 12 to 20) and still refuses the next one, 22 (was 21). Iron Wall's intro still had its two properties reordered so `bastion-overhaul-check` finds it; no check line changed for that.

**Checks:** `game-catalogue`, `practice-stamps`, `replay`, `arcade-standard`, `practice-receipt`, `orbit-craft`, `orbit-expand`, `orbit-fuel`, `three-tilt`, `three-curling`, `three-minigolf`, `intro-demo` and `action-demos` pass. The changed games' own checks and the rest of the first wave's are still running on this head.

## Looks merge, second wave (24 Dec 2026)

Pushed at `dd40e1064`. All of the second wave you listed is in, each as its own merge. The type check passes and the production build succeeds. `bun.lock` is unchanged, and the stored replay runs went from 416 to 419 with the first 416 unchanged.

| Group | PRs | Merges |
|---|---|---|
| 1. Looks | #873, #869, #868, #881, #861, #874, #880 | 25ed2fc89, da67d4cb2, 5a3c52560, bab7990b0, 91979b154, 9a933b205, 409723577 |
| 2. Newer commits | #878, #864, #870, #877, #863 | 1487eaa15, 0194ea5c6, 360c798c6, e806efe88, 0fbaa8c74 |
| 3. Sweeps and server | #883, #890, #891, #897 | 9afc35e7b, 38e8aeb5d, 54a5a562d, df1bcfd64 |
| 4. Foundations, second round | #900 | 8bfc4c21d |
| Top-ups of first-wave branches | #865, #884, #897 | 0085f4835, 08afe167b, af1afae4a |

- **Not in at that point:** see the third wave above.
- **Never merged:** #857, #889, #896, #902, #904.
- **Migrations to deploy before the app:** `20261224100000` to `20261224100500` (#897), `20261224120000_room_scoring_default_placings.sql` (#886), `20261224150000_flash_retired.sql` (#884).
- **Still running:** the first-wave games' own checks, now on the third wave's head.

## Looks merge, first wave (24 Dec 2026)

Pushed at `de1baace9`. All 18 first-wave PRs are in. The type check and the production build pass on this tree.

- **In, checks finished, nothing newly failing:** #858 foundations, #859 painted art.
- **In, checks still running (on the newer head above):** #860, #863, #872, #875, #877, #864, #879, #866, #878, #865, #870, #886, #882, #893, #871, #884. A merge that newly fails a check will be reverted with a normal commit, never a force-push.

All 15 gameplay PRs, Meteor (#815), Vertigo tilt (#816) Pinball's taller table (#817) and the seven control and text PRs of 23 December on one branch, for Joe's one full suite and for the look builds to start on. **Do not merge yet.** Nothing here was tested on a phone, and the full suite was not run.

**Head of that part:** `096165ac2`. `main` is still `73e2e2bc`. The type check is clean and the production build succeeded (built on this head's code). `bun.lock` is unchanged, there are no migrations, no game was added or retired, and the swingRev 6 star fixture is untouched.

## Needs Joe

**1. Check lines left alone, for a decision** (the rule of 24 Dec does not cover them)

| Check | Old line | New line it would need | Why it was left |
|---|---|---|---|
| sports-demos-check | `else ok(… d.puzzle[field] === rev, …)` for Curl Champ | `else if (type === "curling") ok(… d.puzzle[field] === 6 && rev === 7, "curling: dealt on curlRev 6, so the intro shows its still until a curlRev 7 demo is recorded")` | exempts Curl Champ from a rule the others keep |
| sports-demos-check | `REPLAY[type]!(…, d.input_log.run, rev)` | `REPLAY[type]!(…, d.input_log.run, Number(d.puzzle[field]))` | Cue Ball's demo would no longer be proved on today's stamp |
| arcade-review-fixes-check | `hoverGoldHudText(…) === "GOLD STARS 4/10" && /text: hoverGoldHudText\(state\)/` | `/right\.push\(\["GOLD", \(state\.stars \?\? 0\)\+"\/"\+state\.totalStars/` | the 15 Dec look says "GOLD 4/10"; not clear Joe signed losing "STARS" |
| game-catalogue-check | `/\.tsx?$/.test(name) ? [path]` | `/(?<!\.d)\.tsx?$/.test(name) ? [path]` | skips type-only `.d.ts` files. On a copy it then passes all 4,270 checks |
| practice-goals-check | `ARCADE_STANDARD[c.type]!.spec!.parts.find((p) => p.label === c.goal.label)!.key` | needs rewriting to read the cards' stored counts | Free Cell and Summit challenges name parts the games have replaced; no simple swap |
| practice-challenges-check | `sp(late) < c.goal.max` (Box Six) and `sp(at) >= c.goal.max` (Exact, 30 of 35) | none proposed | would move a score limit |
| practice-challenges-check | `if (!done) check(c.type === "tiles", …)` (Chroma Lines) | `c.type === "tiles" \|\| c.type === "flow"` | exempts a game |
| desktop-fairness-check | `FORBIDDEN` includes `/matchMedia/` | none; move the device test out of `vertigoSteer.ts` | exempts a file |
| arcade-play-check (Home Run, Swish, Top Bins) | `ARCADE_BOTTOM_PX` 16 | none proposed | a pixel limit |
| deal-identity-check | the recorded deals | none | 27 older pins on main are missing from the list, and Colour Flood, Heave, Strikeout and Exact deal differently from the recording. Same on main |

**1b. Intro demos that show a still** until they are recorded after tuning: Pinball, Home Run, Crazy Golf, Cue Ball, Top Bins, Curl Champ.

**2. Kakuro's intro demo.** `number-demos-check` fails: the demo stops short on the check's own test page. The same demo played to the end in the app's dev server. Its first tap was recorded near the edge of a square, and the test page misses it. It is as recorded; re-record it with the rest after tuning.

**3. Check lines changed on this branch** (listed at the bottom): approved by Joe as they stand, 22 Dec.

**4. Going live.** The re-recorded demos that live in the database need your usual "Save intro demos" step; the bundled ones ship with the app. Safe Cracker and Meteor have no demo and show a still.

**5. From the PRs, for tuning or a decision**
- Reactor on Expert is tight (120 of 439 deals); Hanoi on Expert is demanding; Round Trip can tie at 175; Codebreaker's targets could drop by one.
- Common Ground on Easy: tapping everything works about 3 times in 10. Divide has a dart-out tactic a bot can use.
- Safe Cracker in Practice needs a connection. Summit loses hints and undo.
- Outpost's special timing, the moved Strategy trial values, and the readings chosen for Lookout, Strikeout, Swapword, Forage, Nucleus, Word Thief, Regions and Mahjong's bridges.
- Tempo's music is written in code and needs a listen. Iron Wall draws in 2D. Rivals' live progress on puzzles is not built.

## What merged

| # | PR | Head | Merge |
|---|---|---|---|
| 1 | #798 Attention | 727ec9780 | 0a52a9ac1 |
| 2 | #802 Number | 110ee2654, then a7f25ba1f (docs) | 54a8f2928, 96f945191 |
| 3 | #804 Word | 40e8bf55e | 95e0148b6 |
| 4 | #803 Speed | 6ac81734b | a72b7d04d |
| 5 | #805 Pattern | 34a29d360 | 60c7e7b19 |
| 6 | #808 Logic 1 | 685eaeef7 | 46053ff75 |
| 7 | #807 Logic 2 | bf2434055 | 324b7e25e |
| 8 | #800 Cards & Board | 10f578c18 | 703b75362 |
| 9 | #801 Joulz games | c7e266638 | 238c39e1f |
| 10 | #810 Strategy | 82d168c21 | 62c9f591d |
| 11 | #806 Retro 1 | 757d5fc90 | fbdd3d2f9 |
| 12 | #811 Retro 2 | 3345e0cc9 | b836f58ff |
| 13 | #799 Sports 2 | d469d12ba | 83a4f5607 |
| 14 | #809 Sports 1 | 466d0aa60 | 95429f65a |
| 15 | #812 Action | 0a6b66e66 | 94c1a33da |
| 16 | #815 Meteor | 8f4544e71 | 5933765c7 |
| 17 | #816 Vertigo tilt | 657e83e4f | 64746c333 |
| 18 | #817 Pinball taller table | 4fa3d4c92 | 3d55db2c8 |
| 19 | #848 Vertigo controls | e21c1cbd7 | f1190e634 |
| 20 | #850 Gold Rush controls | e7f3a52d8 | 0503a00e0 |
| 21 | #852 Pinball plunger | 8b4aa1561 | 8ac2d830d |
| 22 | #851 Sports part 1 controls | 0f06a7120 | 00930826d |
| 23 | #849 Sports 2 controls | 381e4191b | 9734776bb |
| 24 | #854 The Divide's thin rail | ade364a14 | 3d2b5ec91 |
| 25 | #855 Mahjong text fixes | 1f0c3dbc4 | f96adc480 |

Joe's two approved `arcade-play-check` lines are in: Roofbound 45 → 140 (367c43608) and the Meteor wrap reset (92b6ead36).

## Fixes made on the batch

- **Clock shown before a round:** Counterweight showed 120 s but deals 90, Defuse 90 but deals 75, Matchmaker 90 but deals 96. They now show what is dealt.
- **Intro text:** shorter score lines for Counterweight, Colour Flood, Crazy Golf and Slipstream; Orbit's goal fits one line; short intro lines for Forage, Swapword and Charge & Bank, so the demo keeps its size; Pinball's "Called ramps" chip says "Called"; Rainbow Bridge's help says "around".
- **Older stamps:** new pin `joulzPreDec22`, so an older-era deal gives Joulz games their older rounds. Ten more pins that the branches had left out were added to the end of the recorded list.
- **Intro player:** its taps now count as real taps (Pipeline needs that); Polypotions' example is today's deal.
- **`replay-check`:** the seek section now cuts a run through `cutRunAt(c, t)`, because Fission's new input log can't be cut the old way.
- **`arcade-standard-check`** ran past the 300 s limit, so it runs as two parts (about 190 s and 205 s). No assertion changed.
- `server-input-check` now covers "Same deal again"; `ghosts-check` draws Hover's race with its own renderer.

## Checks

### The seven merges of 23 December (24 Dec)

Only the checks for the games they touch, plus the five named by Joe. The type check and the build pass.

**Pass:** arcade-self-replay-check@1/4, arcade-self-replay-check@2/4, arcade-self-replay-check@3/4, arcade-self-replay-check@4/4, arcade-standard-check@1/2, arcade-standard-check@2/2, bintoss-small-bucket-check, bintoss-standard-check, cards-board-stamps-check, cards-levels-check, cards-solitaire-check, ci-shards-check, comebacks-legacy-check, comebacks2-legacy-check, crazy-golf-demos-check, crazy-golf-v3-check, crazy-golf-v5-check, curling-levels-check, curling-overhaul-check, curling-v5-check, divide-check, divide2-check, downhill-check, freekick-check, freekick-v8-check, game-guide-check, goldrush-check, goldrush-swipe-check, goldrush2-check, goldrush3-check, homerun-check, homerun-innings-check, homerun-v7-check, homerun-v8-check, homerun-v9-check, mahjong-bridges-check, minigolf-check, minigolf-sync-check, minigolf-v6-check, minigolf-v7-check, pinball-90-check, pinball-check, pinball-joulz-check, pinball-ladder-check, pinball-standard-check, pinball11-check, pinball12-check, pinball13-check, pool-check, pool-levels-check, pool-overhaul-check, pool-v6-check, pool-v7-check, pool-v8-check, practice-challenge-fit-check, puckrush-check, puckrush-v2-check, puckrush-v3-check, retro-demos-check, sports-2-controls-legacy-check, sports-controls-check, sports-controls-legacy-check, sports-gameplay-check, sports-gameplay-legacy-check, sports-overhaul-fx-check, sports-six-legacy-check, sports-sprites-check, three-curling-captain-check, three-curling-check, three-downhill-check, three-minigolf-check, three-pool-check, three-puckrush-check, three-puckrush-stick-check, three-vertigo-check, vertigo-check, vertigo-drag-check, vertigo-race-check, vertigo-tilt-check, replay-check (after the three runs below), card-challenge-compatibility. `arcade-play-check`: vertigo, goldrush, pinball, puckrush, minigolf, pool, curling, downhill, divide, mahjong.

**Check lines changed under Joe's rule of 24 Dec** (096165ac2): no limit moved, no assertion removed, no fixture touched. Each changed check was run 10 times with `repeat-check`; none timed out.

- **10 of 10:** curling, d6-normal-stamps, d6-sports-levels, e4-expansion, expansion-e5, freekick-layered, home-run-top-bins-demos, overcharge-o2, pool-v9, retro-overhaul, swish10.
- **0 of 10, only on lines left alone:** arcade-review-fixes (Hover), sports-demos (Curl Champ, 2 lines), deal-identity (parts 1 to 4: 34, 32, 6 and 7 lines, all of which also fail on main).

A pin on `POST_RECORDING_PINS` has no recorded baseline, so it is held fixed in every other comparison and not compared on its own: two lines fewer for each of the seven. orbit-overhaul-check and ricochet-overhaul-check, which read the list, still pass.

Every line, before and after, is in a comment on this PR.

**Still failing:** the checks in the table under Needs Joe, and number-demos (Kakuro) and hud-bands from before.

**No timeouts.** arcade-self-replay-check@4/4 took 372 s here, over the default 300 s.

**Clashes.** Lists keep every entry; the 441 self-replay entries and 399 stored runs are unchanged and first. `replay-runs.json` is now 408: 6 from the branches and 3 added here (Swish 12, Top Bins 10, Curl Champ 7), which `replay-check` needs. #849 and #851 both added `sports-controls-legacy-check`; #849's is `sports-2-controls-legacy-check` here. The shared play stage passes each touch's own time, for both.

### Up to #817

All run here, on the merged tree, over the last three commits. After a fix, the checks it touched were run again.

**New checks from the PRs, all pass:** action-gameplay-legacy-check, ascend-agreed-check, attention-play-check, balltrack-agreed-check, bastion-valley-check, beat16-check, blockzone6-check, blueprint-checked-check, breaker16-check, burst18-check, chain-agreed-check, chargebank2-check, chroma-lanes-check, circuit2-check, clayshoot-agreed-check, codebreaker-agreed-check, coral-roots-check, cross18-check, divide2-check, fivehands-draft-check, flip-cave-check, flood-agreed-check@1/4, flood-agreed-check@2/4, flood-agreed-check@3/4, flood-agreed-check@4/4, forage-play-check, freecell-costs-check, gemstone-queue-check, goldrush2-check, gridlock-joint-check, homerun-v8-check, hoverRace-check, ink-flex-check, interlock-play-check, lightbender-glass-check, logic-agreed-b-legacy-check, logic-dec22-check@1/4, logic-dec22-check@2/4, logic-dec22-check@3/4, logic-dec22-check@4/4, lookout-play-check, loopline-agreed-check, mahjong-bridges-check, minigolf-v6-check, moon-race-check, nightshift-heist-check, nucleus-play-check, number-gameplay-check@1/2, number-gameplay-check@2/2, orbit-race-check, outpost-crossing-check, pinball11-check, pipeline-valve-check, pool-v8-check, puckrush-v2-check, push-plate-check, queens-agreed-check, racing-v6-check, rally17-check, reactor2-check, regions-agreed-check@1/4, regions-agreed-check@2/4, regions-agreed-check@3/4, regions-agreed-check@4/4, roundabout-play-check, roundtrip-agreed-check, rummy-par-check, skid-save-check, skyline-pairs-check, slider-play-check, slipstream-v2-check, snap-agreed-check, sports-gameplay-check@1/3, sports-gameplay-check@2/3, sports-gameplay-check@3/3, sports-gameplay-legacy-check, sports-six-legacy-check, sprint-agreed-check, strikeout-play-check, summit-park-check, swapword-play-check, swerve4-check, swing-race-check, tendrop-agreed-check, tessellate-joins-check, thief-play-check, tilt-plates-check, topsy-switch-check, touchdown2-check, tower-agreed-check, trio-short-check, truecolours-agreed-check, tubes-agreed-check, turntable-turns-check, untangle-legal-check, vertigo-race-check, wavefront19-check, whack-agreed-check, word-play-legacy-check.

**Meteor, all pass on the merged tree:** meteor-loops-check, meteor-loops-deal-check, snake-renderer-check, snake-rev10-check, snake-rev12-check, snake-standard-check, snake-ladder-check, retro-demos-check, retro-summary-check. `arcade-play-check snake` fails on the arena aspect (375 × 599 is not 468:868), the failure Joe said to leave.

**Fixed since the first report, now pass:** arcade-tuning-f-check, number-levels-balance-target-check, pattern-overhaul-blockparty-check, puzzle-batch-nov-check, puzzle-polish-nov-check.

**#816, run after its merge, all pass:** vertigo-tilt-check, vertigo-check, vertigo-race-check, three-vertigo-check, `arcade-play-check vertigo`, downhill-check, the type check and the build.

**`six-game-scoring-check` now passes** (it fails on main), with Joe's three intro lines (cf3d8c280).

**#817, run after its merge, pass:** pinball12-check, pinball11-check, pinball-check, pinball-90-check, pinball-standard-check, pinball-ladder-check, arcade-standard-check (both parts), retro-demos-check, arcade-self-replay-check (all four parts), the type check and the build. Also pinball-joulz, retro-summary, retro-b, retro-levels, replay, reveal-score, category-pool, score-row and ci-shards.
**Fails, as on main:** hud-bands-check. It stops at Breaker, whose top band was measured on brkRev 14 (rooms deal 16; main deals 15). Behind it, Tilt's and Mahjong's bands are out of date too, on main as well. Pinball no longer has a band.

**Fail, new against main (1):** number-demos-check (Kakuro's demo, 2 above).

**Fail on main too (94, plus hud-bands-check):** the failure lines were compared with main's and none is a new problem; where a line differs, it names a newer stamp or text. arcade-batch1-check, arcade-batch3-check, arcade-phone-notes-check, arcade-play-check snake, arcade-review-fixes-check, arcade-tuning-c-check, arcade-tuning-e-check, arcade-tuning-f2-check, arcade-tuning-g2-check, arcade-tuning-g3-check, attention-levels-check, attention-overhaul-check, attention-redesign-ladder-check@1/3, attention-rework-check, blockfall-ladder-check, breaker-ladder-check, bubble-levels-check, cards-check, cards-check@1/8, cards-levels-order-check, clock-display-check, cross-ladder-check, cross-rev11-check, d3-attention-ladder-check, d3-speed-ladder-check, d6-cards-levels-check, d6-normal-stamps-check, d6-strategy-levels-check, deal-identity-check@1/4, deal-identity-check@2/4, deal-identity-check@3/4, deal-identity-check@4/4, depth-wordhunt-check, desktop-buttons-check, e4-expansion-check, flip-deal-check, flip-ladder-check, flip-overhaul-check, flip-rev11-check, flip-x200-check, flood-wide-check, game-catalogue-check, highrise-overcharge-check, hover-ladder-check, ink-v13-check, logic-1-steps-check, logic-levels-check@1/4, logic-overhaul-1-check, logic-overhaul-2-check, moon-blockzone-check, number-batch-check, number-depth-check, overcharge-o1-check, overcharge-o2-check, overcharge-o3-check, overcharge-o4-check, pattern-overhaul-demos-check, pattern-overhaul-flow-check, pattern-overhaul-flow-levels-check, pattern-overhaul-gravity-check, pattern-overhaul-gravity-levels-check, pattern-overhaul-iceslide-check, pattern-overhaul-iceslide-levels-check, pattern-overhaul-push-levels-check, pattern-overhaul-unblock-check, pattern-overhaul-unblock-levels-check, pattern-redesign-unblock-check, practice-challenges-check, practice-goals-check, retro-overhaul-check, score-bug-check, scoring-audit-arcade-check, scoring-rev3-check, skyline-ladder-check, skyline-levels-check, skyline-overhaul-check, skyline-rev12-check, stage-state-reload-check, standard-logic-check, standard-number-check, standard-pattern-check, strikeout-levels-check, swing-dark-check, swing-ladder-check, swing-rev8-check, swing-rework-check, swing-slide-check, wavefront-wide-check, word-levels-proof-check, word-overhaul-check, word-star-check, wordhunt-levels-check, wordsearch-levels-check, wordsmith-levels-check.

`practice-goals-check` stops at the same line as on main (a TriPeaks part that no longer exists), so its later sections never run on either. The tool behind one of them, `practice-challenge-numbers`, has 35 stale lines against main's 18; it needs its own tidy-up.

**Need longer than 300 s on this machine; they pass with more time:** arcade-self-replay-check@4/4 (464 s), puzzle-bank-check (527 s), standard-live-check (589 s), outpost-check (631 s), demo-intro-check (740 s). d3-attention-ladder-check also needs longer, and fails as on main.

**Builders:** practice-stamps, level-clocks, game-guide and the challenge catalogue are all current (`--check`).

The list of older checks that passed was taken out for length (26 Dec); it is in this description's edit history.

## Fixtures, before and after

**Intro demos.** These were recorded before Joe's note to stop; none since. The number of entries is unchanged, and games not listed as re-recorded are byte for byte.

| Set | Re-recorded | Unchanged |
|---|---|---|
| Action (6) | flip, swing, ricochet, bastion, skyline, orbit | none |
| Attention (6) | spotdiff, maze, bomb, pairmatch | symscan, countup |
| Cards (5) | freecell, mahjong, tripeaks, fivehands | pyramid |
| Crazy Golf (1) | minigolf | none |
| Home Run / Top Bins (2) | homerun, freekick | none |
| Logic (1), Logic 2 (7) | minesweeper; tents, shikaku, lightup, trail, fences, fillomino, bridges | none |
| Bundled Logic | nonogram, flood, sudoku, tower, tubes | the rest |
| Number (8) | balance, target, numpyramid, checkout, numline, kakuro | equation, measure |
| Pattern (7) | blockparty, pipes, flow, iceslide, gravity, unblock, laser | none |
| Speed (3) | whack, tendrop, clayshoot | none |
| Sports (3) | pool, curling, racing | none |
| Strategy (5) | tilt, matchup, bubble, inkbridge | balltrack |
| Word (9) | wordsmith, tilegrid, wordslide, wordhunt, wordsearch, letterwheel, strikeout, swapword | codeword |
| Retro (10) | hover, breaker, rally, beat, burst, wavefront, pinball, cross, blockfall | snake |

**`practice-challenges-runs.json.gz`:** 297 → 309 runs, the first 297 identical. Added: bintoss, curling, rally, beat, cross and bastion (one each), pinball (3), burst (3).

**`replay-runs.json`:** 347 → 398 runs, main's byte for byte. Added: 36 from the PRs, Meteor's 4, and 11 for new stamps no PR had a run for (blockfall, breaker, clayshoot, fivehands, freecell, hover, mahjong, rummy, tendrop, tripeaks, whack).

**New frozen copies of older demos**, so the checks about them still have them: `logic-demos-before-dec22.json`, `strategy-demos-before-dec22.json`, `pattern-demos-before-dec22.json`, `breaker-demo-before-dec22.json`.

## Clashes, by file

The first 16 merges' list was taken out for length (26 Dec); it is in this description's edit history.

## Check lines to review

**#817's clashes (6 files).** `arcade.md` and self-replay: both sides kept, #817's at the end. `replay-runs.json`: 398 → 399 runs, the first 398 identical. `liveBands.ts`: Pinball reads pinRev 12, every other game as the batch had it. `practiceStamps.data.ts`: rebuilt. `retro-demos-check`: the approved line said Pinball's demo is on pinRev 9; the batch's is on 11, so the row reads `[11, 12, false, true]` and the demo is checked under `pinballPreTall`. That pin is also last in `POST_RECORDING_PINS`.

**Inside the PRs.** No limit was loosened except Roofbound's approved one. Removed assertions were moved to the older stamp's archive (Tempo, Pinball, Rally, Moon Climb, Gold Rush, Touchdown) or replaced with the new rule's text (Fission, Gemstone, Hover, retro-overhaul). Numbers that moved: Five Hands' Expert clock 30 → 60 s; Puck Rush full speed 2.5 → 3 s a goal; Plumber's par bonus 10 → 20; Gems 108 → 40 in tuning-c; proof timings for TriPeaks, FreeCell and Mahjong; challenge numbers for Hover, Rally, Swerve, Lance, Match-up and Meteor. The Overcharge help line in `overcharge-o1-check` is now conditional.

<details><summary>Lines I changed on the batch branch (old, then new)</summary>

```diff
# scripts/attention-demos-check.ts
- ok(row.input_log.presentation === ATTENTION_OVERHAUL_PRESENTATION && puzzlePresentation(game) === ATTENTION_OVERHAUL_PRESENTATION, `${game}: on the overhaul's presentation`);
+ ok(row.input_log.presentation === puzzlePresentation(game) && puzzlePresentation(game) === (ATTENTION_REDESIGN_DEMOS.has(game) ? ATTENTION_REDESIGN_PRESENTATION : ATTENTION_OVERHAUL_PRESENTATION), `${game}: on today's presentation`);
# scripts/cards-demos-check.ts
-for (const t of CARDS_DEMO_GAMES) check(CARDS_DEMO_STAMPS[t]!.rev === dealt[t], `${t}: the demo rule names the recorded stamp (${dealt[t]})`);
- check(cardsDemoPlays(d.type, d.puzzle), `${d.type}: the demo rule plays it`);
- check(!cardsDemoPlays(d.type, { ...d.puzzle, [field]: dealt[d.type]! - 1 }), `${d.type}: a demo on the stamp before stops`);
+for (const t of CARDS_DEMO_GAMES) check(CARDS_DEMO_STAMPS[t]!.rev === dealt[t], `${t}: the demo rule names the archived stamp (${dealt[t]})`);
+ check(cardsDemoPlays(d.type, d.puzzle) && cardsDemoTeaches(d.type, d.puzzle), `${d.type}: the demo rule plays it and the intro shows it`);
+ check((d.puzzle as unknown as Record<string, unknown>)[field] === recorded(d.type), `${d.type}: recorded on ${field} ${recorded(d.type)}`);
+ check(!cardsDemoPlays(d.type, { ...d.puzzle, [field]: dealt[d.type]! - 1 }), `${d.type}: a demo on the stamp before the archived one stops`);
+ if (d.type === "mahjong" || d.type === "tripeaks" || d.type === "fivehands") check(!cardsDemoTeaches(d.type, { ...d.puzzle, [field]: recorded(d.type) - 1 }), `${d.type}: the intro never shows a demo of the rules before`);
# scripts/crazy-golf-demos-check.ts
- ok(row.puzzle.type === "minigolf" && row.puzzle.golfRev === MINIGOLF_REV_D6, `recorded on the dealt stamp golfRev ${MINIGOLF_REV_D6} (got ${row.puzzle.golfRev})`); // Changed with Joe's approval, 27 Nov 2026 (D6)
- ok(JSON.stringify(row.puzzle) === JSON.stringify(await withPreSig(() => exampleDeal("minigolf"))), "the puzzle is the intro example deal on golfRev 4 exactly (minigolfPreSig; re-run crazy-golf-demos-record.ts after the bank changes)");
+ ok(row.puzzle.type === "minigolf" && row.puzzle.golfRev === MINIGOLF_REV_AGREED, `recorded on the dealt stamp golfRev ${MINIGOLF_REV_AGREED} (got ${row.puzzle.golfRev})`); // 22 Dec 2026: re-recorded on the stamp rooms deal (Joe, 22 Dec 2026)
+ ok(JSON.stringify(row.puzzle) === JSON.stringify(await exampleDeal("minigolf")), "the puzzle is the intro example deal exactly (re-run crazy-golf-demos-record.ts after the bank changes)");
# scripts/home-run-top-bins-demos-check.ts
- const dealt = game === "homerun" ? HOMERUN_REV_DEALT : FREEKICK_REV_DEALT;
- const deal = game === "homerun" ? HOMERUN_DEAL_V5.normal : FREEKICK_DEAL_V6.normal;
+ const deal = game === "homerun" ? HOMERUN_DEAL_V8.normal : FREEKICK_DEAL.normal;
# scripts/logic-demos-check.ts
- ok(row.puzzle.type === game && row.puzzle.minesRev === MINES_REV_NORMAL, `${game}: recorded on minesRev ${MINES_REV_NORMAL} (got ${row.puzzle.minesRev})`);
- ok(!logicDemoPlays(type, { type, level: "expert" } as unknown as PuzzleData) && logicDemoPlays(type, { type } as unknown as PuzzleData), `${type}: only a Normal demo plays`);
+ ok(row.puzzle.type === game && row.puzzle.minesRev === MINES_REV_NORMAL_ACC, `${game}: recorded on minesRev ${MINES_REV_NORMAL_ACC} (got ${row.puzzle.minesRev})`);
+ ok(!logicDemoPlays(type, { ...normal, level: "expert" } as unknown as PuzzleData) && logicDemoPlays(type, normal), `${type}: only a Normal demo plays`);
+ ok(!logicDemoPlays(type, LOGIC_1_BUNDLED_DEMOS[type]!.puzzle) && pickLogicDemo(type, null) === null, `${type}: the older demo is stopped on today's rules (the intro shows the still)`);
# scripts/pattern-demos-check.ts
- ok(st && st.key === stamp.key && stamp.rev === (game === "gravity" ? TOPSY_LINE_REV : st.to), `${game}: the fixture's stamp is the one Normal deals today (${stamp.key} ${stamp.rev})`); // Changed with Joe's approval, 22 Nov 2026
- ok(turnedBack, "laser: the run turns a mirror and Undo turns it back");
- ok(movedBack, `laser: the run moves a mirror and Undo moves it back (${moves.join(", ")})`);
- ok(drags === 1 && taps === places + (turns - 1) + 2 + 2 + 1, `laser: the touches are the answer's actions (${taps} taps, ${drags} drag)`);
+ ok(st && st.key === stamp.key && stamp.rev === st.rev, `${game}: the fixture's stamp is the one Normal deals today (${stamp.key} ${stamp.rev})`);
+ ok(turnedBack, "laser: the run turns a mirror the wrong way and turns it back");
+ ok(movedBack, `laser: the run moves a mirror and moves it back (${moves.join(", ")})`);
+ ok(drags === moves.length && taps === places + turns + 2 + 1, `laser: the touches are the answer's actions (${taps} taps, ${drags} drags)`);
# scripts/speed-demos-check.ts
- ok(/data\.type === "whack" && demo\?\.puzzle\.type === "whack" && demo\.puzzle\.whackRev !== WHACK_REV_NOTES && demo\.puzzle\.whackRev !== WHACK_REV_OC\) return null/.test(src) && WHACK_REV_OC === 6, "Bonk's demo plays only on whackRev 4 and 6");
- ok(/data\.type === "tendrop" && demo\?\.puzzle\.type === "tendrop" && demo\.puzzle\.tenRev !== TEN_DROP_RESET_REV\) return null/.test(src), "Tenfall's demo plays only on tenRev 6 (older demos stop)");
- ok(/data\.type === "clayshoot" && demo\?\.puzzle\.type === "clayshoot" && demo\.puzzle\.clayRev !== CLAY_REV_WIDE && demo\.puzzle\.clayRev !== CLAY_REV_OC\) return null/.test(src) && CLAY_REV_OC === 12, "Pull!'s demo plays only on clayRev 10 and 12 (older demos stop)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
- ok(WHACK_REV_NOTES === 4 && TEN_DROP_RESET_REV === 6 && CLAY_REV_WIDE === 10, "the rules' stamps are 4, 6 and 10");
+ ok(/p\.type === "whack" && p\.whackRev !== WHACK_REV_AGREED\) return null/.test(src), "Bonk's demo plays only on whackRev 8");
+ ok(/p\.type === "tendrop" && p\.tenRev !== TEN_DROP_STREAM_REV\) return null/.test(src), "Tenfall's demo plays only on tenRev 9 (older demos stop)");
+ ok(/p\.type === "clayshoot" && p\.clayRev !== CLAY_REV_AGREED\) return null/.test(src), "Pull!'s demo plays only on clayRev 14 (older demos stop)");
+ ok(WHACK_REV_AGREED === 8 && TEN_DROP_STREAM_REV === 9 && CLAY_REV_AGREED === 14, "the rules' stamps are 8, 9 and 14");
# scripts/strategy-intro-replay-check.ts
- assert.equal(old, null);
- assert.equal(pickIntroDemo(type, old, row), row);
+ assert.equal(stampSignature(original.puzzle), dealtSignature(type));
+ assert.notEqual(old, null);
+ assert.equal(pickIntroDemo(type, old, row), old);
# scripts/retro-summary-check.ts
- if (type === "breaker") check(value("Bricks broken")?.startsWith(String(f.bricks!.filter((hp) => hp <= 0).length)), `breaker: bricks broken from the wall as left`);
+ if (type === "breaker") check(value("Bricks broken")?.startsWith(`${gaps(f) - gaps(stepper.init())} of `), `breaker: bricks broken from the wall as left`);
# scripts/logic-current-check.ts
- assert.equal(pickLogicDemo(type, old), null);
- if (type === "flood") setDealPin("floodPreAgreed", false);
- if (type === "flood") setDealPin("floodPreAgreed", true);
+ assert.notEqual(pickLogicDemo(type, old), old);
+ assert.equal(pickLogicDemo(type, old), bundledIntroDemo(type));
# scripts/logic-deadline-check.tsx
-assert.equal(JSON.stringify(recorded), JSON.stringify(bundledIntroDemo("nonogram")?.puzzle));
+assert.equal(JSON.stringify(recorded), JSON.stringify(before.nonogram.puzzle));
```

Also: `logic2-demos-check` lost two pins, and `scoring-rev3-check`, `number-demos-check` and `logic-demos-check` gained pins for the older stamps.
</details>

https://claude.ai/code/session_011WK1FgqKVhps3dh23M4Hm1


---
_Generated by [Claude Code](https://claude.ai/code)_
