# Unused code (24 Dec 2026)

The report of 24 Dec, with what Joe decided on 25 Dec. Read at `34e73d090` (`claude/gameplay-batch-dec22`); the changes and
their checks are on `98a5a1679`, the same branch on 25 Dec, after its polish batches.

| Group | Joe, 25 Dec 2026 | State |
|---|---|---|
| 1 | Yes, but keep the computer keys hint and High Rise's level picture | **Done on this branch:** 12 files removed |
| 2 | Not yet: after Joe's full suite. Write out the check lines | Nothing changed. Lines at the end of this report |
| 3 | Prepare it | **Done on this branch,** its own commit |
| 4 | Not yet: after Joe's full suite | Nothing changed |
| 5, 6 | No change asked | Nothing changed |

The branch `claude/unused-code-removal-dec24` was the first proposal (all 14 files). **It is out of date: don't merge it.**
Four pieces are "built but not connected"; they have their own section below, for the desktop session.
The same job was last done on 23 Oct 2026 (`docs/stale-code-report.md`).

## The short answer

| Group | What | Source size | Saved from a new player's download | Saved from the server | Risk | Needs |
|---|---|---|---|---|---|---|
| 1 | 3 images and 9 code files nothing uses | 81,959 B | 31,522 B (the images; the code never shipped) | 569 B | lowest | Done |
| 2 | 133 images of looks since replaced, each still named by a check | 739,282 B | 739,282 B | about 27 KB (their rows in the Worker's file table) | low | Joe's yes, and changed check lines |
| 3 | Two developer pages that shipped by mistake | 2 lines to change | 50,967 B (about 15.6 KB compressed) | about 52 KB | low | Done |
| 4 | Style rules for elements no code draws | about 96 KB | about 72 KB (11.7 KB compressed); 59,096 B of it (8.6 KB compressed) is in the stylesheet **the first page waits for** | 0 | medium | Joe's yes, a screen check after |
| 5 | Old components, looks and helpers that only checks or drawing tools still open | about 125 KB, and about 475 KB of Captain Joulz drawings | 0 | 0 | low to medium | Joe's yes, and changed check lines for most |
| 6 | Unused exports, imports and local names | about 151 KB (exports) | 0 | 0 | not worth it as a sweep | nothing now |

**All of groups 1 to 4 together** take a new player's full offline download from 44.13 MB to 43.23 MB of files
(894,587 B less, 2.0%), and the Worker from 36.20 MB to 36.12 MB. That is measured from two production builds, not
added up (on 24 Dec, with all 14 files of group 1). So this is tidying, not a speed fix: the one part a player could notice is group 4, on the first page.

**Which download?** The app files (code, styles and all art outside `sounds`, `tiles`, `identity`, `posters`) are fetched
in the background for offline play once a device has finished a practice round. An unused image is therefore really
downloaded by players, although no screen ever asks for it. Groups 1 to 3 change nothing on the first page view.

## How each item was proved

1. **The build's module graph.** A production build with a probe that lists every source file in the client, page and
   server bundles, the exports each kept, and the size it added. "Never built" below means in none of the three. A file
   that is in the graph but adds 0 bytes is said to be so.
2. **A search** of `src`, `scripts`, `docs`, `.github` and the CSS, by path, by name, and by the start of any name built
   in code (`token-${shape}`), plus a search of the built JS and CSS for each art folder. `knip` 5, `tsc --noUnusedLocals`
   and `jscpd` gave the first lists; they were run from outside the repo and nothing was installed in it.
3. **A build and the checks with it removed.** Group 1: results at the end, by name. Groups 2 to 4 were built with
   everything removed to measure them (the build passes). Group 2's checks were tried on 25 Dec with their lines changed (end of
   this report). **Group 4's and 5's checks were not run.**

The tools were wrong often enough that no item rests on one alone. Examples: `knip` calls the whole design system unused
(it cannot follow `@/design/components`), a name search calls Crowns' region colours dead (`cr-r${n}`), and Rainbow
Bridge's two Captain images look unnamed but are drawn on every round.

## Group 1: nothing uses it (lowest risk, removed 25 Dec)

No importer, no stamp and no check. The code files are in none of the three bundles.

| File | Size | What it was | Why it is dead |
|---|---|---|---|
| `public/attention/pairmatch/back-dec24.webp`, `face-dec24.webp` | 22,072 + 5,572 B | A card back and face that came with the painted Matchmaker art | Named nowhere in code. `docs/build-dec-2026/assets-needed/attention.md` says they "are not used" |
| `public/number/kakuro/frame.webp` | 3,878 B | Kakuro's old frame | The game asks for `cell`, `clue` and `block` only |
| `src/lib/three/games/balltrack3d.ts`, `src/lib/three/ballTrackGate.ts` | 22,726 + 2,427 B | Ball Tracker's 3D board and its switch | Replaced by the signed look (`cfdf8fd7f`, 24 Dec). Only the switch loads the board, and nothing loads the switch |
| `src/lib/three/games/codebreaker3d.ts`, `src/lib/three/codebreakerBoardGate.ts` | 14,346 + 1,838 B | Codebreaker's 3D board and its switch | The same (`449e41715`, 24 Dec) |
| `src/components/puzzles/LogicDock.tsx` | 2,943 B | The Logic games' old Undo and Reset row | Its last users moved to their signed looks on 24 Dec (`7e6d676ca`, `50e7bb47f`, `e46098a5e`) |
| `src/components/home/MatchSheet.tsx` | 3,755 B | Home's old "find a match" sheet | No importer |
| `src/config/homeConfig.ts` | 416 B | `HOME_BELL`, off | Nothing reads the switch: the bell's code is already gone from Home |
| `src/components/puzzles/number/StepChips.tsx` | 943 B | Old numbered moves in Brimful's and Checkout's answers | No importer. `number-overhaul-measure-numline-check` names it only to say Brimful must **not** use it |
| `src/puzzles/logicArt.ts` | 1,043 B | Hands out the old Logic images (group 2) | No importer; the checks read `logicArt.data.ts`, which stays |

**Left behind on purpose** (the commit only removes files): comments in `threeConfig.ts`, `ballTrackBoard.ts`,
`blueprintBoardGate.ts`, `codebreakerBoardTypes.ts`, `logic-dock.css` and `polish-nov3-number.css` that name them, and `"balltrack"` and
`"codebreaker"` in `THREE_PUZZLE_GAMES`, which now switch nothing.

## Built but not connected (for the desktop session)

Finished work that no screen shows. **Joe, 25 Dec 2026: leave all four in place. Don't delete them, and don't connect them
without a decision.** None adds a byte to a player's download except its few styles.

| Piece | File | What it does | What to know before connecting it |
|---|---|---|---|
| The keys hint for computer players | `src/components/duel/DesktopControlsHint.tsx`, styles `.dk-controls-hint` in `desktop-layout.css` | On a live round, with a mouse, shows the game's keys and how the mouse plays beside the game for 8 seconds, where there is 150 px free | `docs/desktop-layout.md` and `docs/desktop-support.md` still say players see it. They don't |
| High Rise's level picture | `src/lib/levels/pictures/retro-action/skyline.tsx` | Draws how wide the blocks are at each level | It needs a line in `LEVER_PICTURES` (`retro-action.tsx`), as the other games have. It reads today's levels (`skylineRev` 15). It would show beside High Rise's level on the results screen, where there is no picture now |
| The "Level 12 reached" notice | `src/components/pass/PassLevelNotice.tsx`, style `.pass-level-toast` | A message above the tab bar when a pass level is reached | **Replaced on purpose:** the comment in `AppTabBar.tsx` says the Shop tab's dot took over from it (21 Nov 2026). Showing both would say it twice. `app-moments-check` reads the file |
| The "back in the shop" notice | `src/components/shop/ShopBackNotice.tsx`, style `.shop-back-toast` | A message when an item on the player's wishlist is back, with its own sound (`moment.shop.backInShop`) | The Shop tab's dot covers this too, but nothing says the message was dropped on purpose. `docs/economy/shop.md` still describes it. `moments-group3-check` reads the file |

The Pass and Shop are for testers only today.

## Group 2: replaced art that checks still ask for

Every file here is in the offline download, and its folder or name appears nowhere in the built JS or CSS as an image. One
loader builds `logic-art/` names in code (`logicArt.renderer.ts`); its only caller passes Minesweeper's `mine-` names, which
stay. No older stamp
draws them: an old round is drawn by the same boards, which no longer ask for these images.

| Art | Files | Size | Replaced by | What pins it |
|---|---|---|---|---|
| `public/logic-art/potion-*`, `flask-glass.webp`, `cork.webp` | 23 | 266,188 B | Polypotions' signed look (`5f723848b`, 24 Dec) | `logic-overhaul-1-check` (its `SPRITES` list) |
| `public/pattern-art/pipes/` | 33 | 226,832 B | Pipeline's drawn board (`looks/PipelineBoard.tsx`) | `pattern-overhaul-pipes-check` ("expected 33") |
| The 35 images in `src/puzzles/logicArt.data.ts` (tents, trail, bridges, fences, lamps, Fillomino, Shikaku) | 35 | 100,494 B | The Logic games' signed looks | `logic-art-check`, `logic-overhaul-2-check` |
| `public/pattern-art/gravity/` | 19 | 68,208 B | Topsy's gallery marbles and tray | `pattern-overhaul-gravity-check`, `pattern-overhaul-gravity-levels-check` |
| `public/pattern-art/flow/` | 16 | 43,784 B | Chroma's drawn jewels | `pattern-overhaul-flow-check`, `pattern-overhaul-flow-levels-check` |
| `public/number/numline/` `card`, `pin`, `pin-placed`, `ruler-l`, `ruler-m`, `ruler-r` | 6 | 22,712 B | Ballpark's signed look (it uses `steel.webp` only) | `number-overhaul-measure-numline-check` |
| `public/sports/pool/arm.webp` | 1 | 11,064 B | Cue Ball's newer look | `sports-sprites-check` (`pool-overhaul-check` names it in a comment only) |

The gravity and pipes stylesheets say their images "stay on disk", so an earlier session kept them on purpose. The cost of
that is every player's download. The exact check lines, before and after, are at the end of this report.
**Middle way, with no check change:** keep the files in the repo and leave them out of the offline list, as the 68 kept
sounds already are. That saves the download but not the deploy.

## Group 3: developer pages that shipped to players (fixed 25 Dec)

`/dev-design` (43,601 B plus 317 B of CSS) and `/dev-crash` (1,386 B) are for development only and answer "not found" on
the live site. Their own comments said the build drops them. It did not: the page's code was still built, installed for
offline play and put on the server. `/replay-lab` did it right (435 B left), because its component also returns early.

The change, one line in each file: `component: DevDesign` is now
`component: import.meta.env.DEV ? DevDesign : () => null` (and the same for `DevCrash`). Each page's file in the build is now
127 B. In development both pages still open and draw as before.

Measured on the 25 Dec code, groups 1 and 3 together: **82,877 B less to download (48 KB compressed)**, of which 51,355 B is
code, and 54,712 B less on the server. No page loads more than before; most load about 1 KB less.

## Group 4: styles for elements nothing draws

About 96,300 B of source rules need a class or attribute that no code writes any more. About three quarters of it is in the
main stylesheet (1,001,662 B built), which every first visit waits for.

| Stylesheet | Dead | Of | What it styled |
|---|---|---|---|
| `src/polish-logic/logic-2.css` | 23,267 B | 31,569 B | The old tents, trail, bridges, fences, lamps and Shikaku boards |
| `src/polish-batch-p/batch-p.css` | 8,298 B | 39,916 B | The same games' older look, old tubes and Hanoi |
| `src/polish-logic/logic.css` | 7,260 B | 36,510 B | Old camps, lamps, glass, Hanoi stage |
| `src/polish-layout/reveal-screen.css` | 5,811 B | 29,123 B | The old results band and score block |
| `src/polish-layout/games.css` | 5,101 B | 25,579 B | The old game page header (`gm-page-*`) |
| `src/polish-layout/profile.css` | 4,093 B | 17,725 B | Profile's old badges, friends and mastery strips |
| `src/polish-layout/polish-nov3-logic.css` | 4,089 B | 5,589 B | Old Logic HUD pills and camps |
| `src/polish-layout/nav.css` | 3,863 B | 26,981 B | The old More page's list (`jz-nav-*`) |
| `src/polish-layout/shop.css` | 3,606 B | 17,106 B | The Shop's old hero and section heads |
| `src/polish-layout/cosmetics.css` | 2,604 B | 5,527 B | The old Plus page |
| `src/components/results/results.css` | 2,586 B | 13,499 B | The old opening beat |
| `src/polish-layout/desktop-layout.css` | 1,383 B | 22,050 B | The practice switch |
| `src/polish-number/redesign.css` | 2,046 B | 26,161 B | A recording mode that is never set |
| `src/polish-layout/app-pages.css` | 2,004 B | 20,265 B | The first-time card |
| 36 more sheets | 20,296 B | | under 1,400 B each: `polish-nov3-number`, `logic-dock`, `identity`, `depth4`, `room-screens`, `home-play`, `styles` and others |

**These figures are from 24 Dec.** Several games' styles have changed since, so scan again before doing this group.

**Not in these figures, and must stay:** `.dk-controls-hint`, `.shop-back-toast` and `.pass-level-toast` (1,202 B). A scan calls
them dead, but they style the pieces that are built but not connected.

**Risk: medium**, because CSS fails silently and one class name built in code is enough to break a screen. Three attributes
(`data-solve-flourish` and two like it) were first counted dead and are not: the code sets them under another spelling. Some names are also read by checks:
`logic-lamp-cell`, `logic-light-in`, `logic-lantern` (`logic-polish-check`, `reduced-motion-end-check`), `logic2-hint`,
`data-hint-hidden` (`logic-overhaul-2-check`), `laser-beam-neon` (`pattern-overhaul-laser-check`), `pass-home-meta`
(`pass-screens-check`), `data-practice-switch` (`offline-check`), `reveal-parts-tap` (`reveal-fold-check`), `reveal-band`
(`app-moments-check`), `gm-tag` (`practice-bests-check`), `camp-cell` (`sound-review-fixes-check`). Do it one sheet at a time,
with `theme-check`, `no-wrap-check`, `design-lint-check` and before-and-after screens.

## Group 5: old screens and looks that no player can reach

None of these ship a byte, so removing them only makes the repo smaller and clearer.

**Replaced this week or last, now opened only by a tile-drawing tool:** `src/puzzles/sprintStadium.ts` (25,927 B, Hundred
Metres, replaced `c0a7cf75f`), `src/puzzles/cupsScene.ts` (16,089 B, Three Cups, `651b76b85`),
`src/puzzles/codebreakerScene.ts` with `src/lib/three/codebreakerBoardTypes.ts` (28,487 B and its types, `449e41715`),
`src/components/app/gameIcons/arcadeIcons.renderer.ts` (13,735 B). `scripts/shots/tile-scenes/` and
`sharp-icons-shots.ts` import them, so redrawing a tile would break. Low risk once the tiles are drawn from the new looks.

**Old results pieces:** `results/OpeningBeat.tsx` (7,828 B), `src/lib/results/bandFit.ts` (3,252 B), `results/ArcMeter.tsx`
(7,416 B, in the graph but adding 0 B), and about 14 leftover names in `AnswerReveal.tsx` and 7 in `ArcadeReveal.tsx`
(`Verdict`, `MetaChips`, `bandBudget`, `shortReveal`, `FitLine` and others). Pinned by `results-meter-check` and
`reveal-beat-check`, which read their source.

**Old page pieces, each kept alive only by the check that draws it:**

| Component | Size | Check |
|---|---|---|
| `profile/ProfileFriends.tsx` | 4,732 B | `friends-ui-check`, `profile-pages-check` |
| `shop/BundleCard.tsx` | 2,824 B | `shop-check` (its comment says it is kept for that) |
| `app/ProfileChallenges.tsx` | 2,820 B | `practice-goals-check` (allowed list) |
| `profile/ProfileBadges.tsx` | 2,521 B | `profile-pages-check` |
| `app/IntroCard.tsx` | 2,352 B | `onboarding-check` (a comment only) |
| `pass/PassHomeCard.tsx` | 2,067 B | `pass-screens-check` |
| `leaderboards/ProfileBoards.tsx` | 1,427 B | `leaderboards-ui-check`, `profile-pages-check` |

**Also:** `pattern/topsyArt.tsx` (2,338 B, goes with the gravity art), `design/art/captainRig.data.ts` (1,088 B,
`captain-rig-check`), and the 23 large and 3 small unused Captain Joulz drawings in `src/lib/arcade/captain2d/`
(about 475 KB of source, 0 B shipped). `captain-joulz-check` requires a large drawing for every pose.

## Group 6: unused exports and names

- 713 exports that nothing imports, 642 of them named only where they are declared (151 KB of source, already dropped by
  the build). 107 have a stamp in their name. **Leave the stamped files alone.** The largest plain ones:
  `PracticeChallenges` (3,522 B), `matchupArenaScene` (1,888 B), `SweetIcon` and `Kettlebell` (`refreshIcons.tsx`, 2,888 B),
  the Trail-era helpers in `GridDrag.tsx` (2,939 B), `RoundWinnerCard` (1,331 B), `skylineFill` (1,242 B), `fairPennant`
  (1,250 B), `drawWalkerHero` (1,106 B), `useDailyPlayedToday` (809 B).
- 492 unused imports and local names in about 230 files. 0 B shipped. Worth clearing only in a file being edited anyway.

## Routes and server functions

- **Routes: none dead.** `/play` and `/more` are two-line redirects for old links and saved history; keep them. The two
  developer pages are group 3.
- **Server functions: 209, of which four are never called by the app.** `roomGameLooksFn`, `getMyBadges` and
  `placementStatusFn` are called by checks only (`skins-db-check`, `public-ids-check`, `badges-check`, `seasons-check`,
  `pass-check`, `ratings-check`). `joinRatedMultiQueueFn` is the way into 4- and 8-player rated matches, not on yet.
  They are small, but each is a public address on the live server. The first three could go later with their check lines
  (risk medium: the checks use them to prove privacy and awards). Keep the fourth.

## Feature switches

| Switch | State | Advice |
|---|---|---|
| `HOME_BELL` | off, read by nothing | Removed with group 1 |
| `THREE_PUZZLE_GAMES`: `balltrack`, `codebreaker` | on, read by nothing now | Tidy when the file is next edited |
| `NEW_GAME_SOUNDS` | on since 18 Nov | Could be fixed on; six checks and the sound build read it. Low gain |
| `FX_CELEBRATIONS` | on since 23 Oct | Keep: `celebrations-check` proves the off state, a quick way back |
| `ARENA_CABINET_LEFT`, `ARENA_HUD_IN_PANEL` | on since 22 and 27 Nov | Could be fixed on, with three geometry checks. Low gain |
| `NUMBER_STAGE_MOMENT_SOUND`, `PUSH_NORMAL_STUCK_HINT` | always on | A few characters each. Leave |
| `REDRAWN_ART_ON` | all on except the Championship frame | Keep: that one waits for the Championship |
| `AR4_EXPERT_PIN` | on | **Keep.** A gameplay value of a dealt stamp |
| `THREE_URL_FLAG_GAMES` | empty | Keep: the phone-test flag, read by `three-tilt-check` |
| `ROOM_SETTINGS_PLUS_ONLY` | off since 31 Oct | Keep until Plus is decided |
| `ROOM_FORMATS_ON`, `SHOP_TAB_ENABLED`, `PASS_FOR_EVERYONE`, `PLUS_FOR_EVERYONE`, `RATED_PLAY_FOR_EVERYONE`, `TOURNAMENTS_FOR_EVERYONE`, `PUSH_FOR_EVERYONE`, `GOOGLE_` and `APPLE_SIGN_IN_ENABLED`, `FIRST_OPEN_ONBOARDING`, `FIRST_GAME_ON_OPEN` | off | **Keep.** Waiting for launch; testers use most of them now |
| `STOP_WORKER_REGISTRATION` | off | **Keep.** The emergency switch in the runbook |

If the first game on opening (`FIRST_GAME_ON_OPEN`) is chosen, the three-screen intro (`FIRST_OPEN_ONBOARDING`) can go: one
replaces the other.

## The same thing in two places

- **Code:** 83 exact copies, 4,010 lines, 0.6% of the code. Most are lists of dealt seeds (`homerunDeal` to `V4`,
  `nightshiftDeal`, `swishDealV10`, `wavefrontDealV16`): **they belong to stamps; leave them.** Worth sharing one day:
  the play-stage set-up repeated in about 15 arcade stages (20 to 54 lines each: `dual`, `ricochet`, `steady`, `rally`,
  `cross`, `breaker`, `pinball`, `bubble`, `slice`), and the "say it once a session" memory in `src/lib/fx/announcer.ts:69`
  and `src/lib/sound/commentary.ts:125`. 49 lines shared by `sprintStadium.ts` and `sprintStrip.ts` go with group 5.
- **Files with identical bytes:** 162,629 B extra. Sounds under two or more names (`tubes.undo` = `tubes.uncover` =
  `measure.reset` = `wordslide.resetArm`; `swapword.out` = `tubes.outOfPours` = `moment.outofmoves`; `streak` =
  `streakBig`; `ui.tap` = `ui.confirm`); the trophy in `nav`, `settings-art` and `tournaments-art`; `home/friends` =
  `home/rooms`; `tournaments-art/board` = `championship`; five avatars' two finishes; two badges (`arena-champion` =
  `giant-slayer`). Each name is its own slot, so Joe can record or redraw one alone. Leave them. **Two look like missing
  art rather than a saving:** the two badges, and Home's Friends and Rooms, show the same picture.

## Sounds

**No dead sound files.** Every file in `public/sounds/` is on a slot, is one of the commentator's lines (their names are
built in code), or is one of the 68 recordings Joe chose to keep (`keptUnusedSounds.ts`, 362,334 B). Those 68 are deployed
but already left out of the phone's download.

## Dependencies (for Joe; `package.json` and `bun.lock` are untouched)

**None can simply be removed.** Two look unused:

| Package | Finding |
|---|---|
| `@radix-ui/react-dialog` | Not imported by us. `vaul` (our sheets) needs it and would still install it, so removing our line saves nothing for players. Kept on purpose (`docs/audit-nov-2026/architecture.md`) |
| `@tanstack/router-plugin` | Not imported by us. TanStack Start uses it; our line pins the version on purpose (`docs/audit-nov-2026/build-health.md`) |

`drizzle-kit`, `vite-tsconfig-paths`, `@tailwindcss/vite`, `@vitejs/plugin-react`, `eslint-config-prettier`,
`tw-animate-css` and `tailwindcss` are used by a config file, by CSS or by Lovable's build. Some scripts import packages that
are only there through others: `seroval` (four demo and survey scripts), `esbuild`, `@tailwindcss/node`, `@tailwindcss/oxide`,
`@tanstack/start-client-core`, `@tanstack/start-storage-context`.

## Looks dead, must stay

Do not remove any of these because a tool, or "nothing imports it", says so.

| What | Why it stays |
|---|---|
| `DesktopControlsHint.tsx`, `retro-action/skyline.tsx`, `PassLevelNotice.tsx`, `ShopBackNotice.tsx` and their styles | Joe's decision, 25 Dec 2026. See "Built but not connected" |
| Older deal lists and banks that are never built: `ballTrackBank.server.ts` (about 390 KB), `ballTrackBankTall`, `bombBank`, `swingBankV4`, `tiltBank`, `curlingBank` to `V3`, `poolBank` and `V2`, `minigolfBank`, `freekickDeal` to `V5`, `homerunDeal` to `V3`, `racingDeal` and `V2`, `swerveDealV2`, `blockfallDeal`, `standard/queens.server.ts`, `laserGlassSolve`, `levels/codeword*` | Older stamps. The legacy and identity checks deal from them to prove old rounds still replay and score the same |
| Every older stamp's rules, graders, renderers and intro examples (`LegacyIntroExample`, `ClassicIntroExample`, `…V1`, `…Rev3`), and every retired game | Stored rounds, replays and practice still draw and score them |
| Attention's drawn sprites (`eagle-`, `token-`, `symbol-`, `wire-`, `cap-`, `reef-`, `sweet-`) and the racing `car-`, `brake-` and `mask-` frames | File names built in code; older stamps draw them |
| `public/strategy/inkbridge-captain-ready.webp` and `-win.webp` | Rainbow Bridge draws them; the name is chosen in code |
| `public/sports/curling/` beside `curling-hall/`, the alley, swish and puck halls and the older rooms in `public/3d/` | Today's stamp uses one room, older stamps the other |
| `*Build*`, `*Solve*`, `rummySolver.ts` and other solvers nothing ships | They make and prove the banks |
| Design system parts (`EmptyState`, `Panel`, `Row`, `Switch`…) and `src/design/motifs/` | False alarm: about 170 files import them through one index file |
| `src/lib/round/index.ts` and `rank.ts`; `src/lib/rated/multi/`; `lib/duel/roomFormats/` | The agreed way in for new modes, and features waiting for launch |
| `src/lib/gameIdentity/`, `roundEnd/outcomes.data.ts`, `roundEnd/result.ts`, `roundEnd/downhillSetback.ts`, `round/deal.server.ts`, `practiceBest.ts`, `levels/pictures/retro-action/flip.tsx`, the depth text files (`logicDepthText`, `numberDepthText`, `depth/attentionTexts`, `depth4/text`, `depth4/blockD4`) | Checks read them as the written rule for a game |
| `src/lib/offline/swPlugin.ts`, `assets.ts`, `soundBatches.ts`, `sw.template.js`, `src/lib/build/*`, `push/sw.push.js` | They run while the app is being built, so they are in no bundle |
| Files that hold only types (`*types.ts`, `resultShape.ts`, `data/db.ts`, `three/view.ts`, `*.d.ts`) and one-line pass-through files (`fx/cardSounds.ts`, `limits.ts`…) | They disappear in the build but the code needs them |
| CSS files with no importer in the graph, and `src/assets/looks-dec24/*.svg` | Reached by `@import` and `url()` from other CSS |
| `src/assets/music/*.asset.json`, `src/assets/sounds/*.asset.json` (117 files, 53 KB) | Lovable's pins; `sound-manifest-check` and two moments checks read them |
| `src/lib/duel/bundledDemos/patternDec14/*.json` (4 files) | Kept for comparison with that stamp; the index file says so |
| `keptUnusedSounds.ts` and its 68 recordings | Joe's decision, 19 Nov 2026 |
| `src/integrations/supabase/cron-auth.ts`, `drizzle/`, `drizzle.config.ts`, `routeTree.gen.ts`, root scratch files (`fix.py`, `check_example.ts`, `m.md`, `mem/`, `roadmap.md`) | Lovable's or generated |
| Splash images, `fonts/OFL-*.txt`, `word-art/manifest.json`, app icons | Named in code by size, required by the font licence, or read by `word-overhaul-check` |
| `supabase/migrations/`, `scripts/fixtures/`, every `*-check.ts` | Never removed |

## Checks run on 25 Dec, on the finished change

On the merged code (`98a5a1679` with groups 1 and 3 applied). Each failure was run again without the change. **None comes from
the change.**

**Build:** the production build passes, and so does `tsc --noEmit`. The developer pages' code is gone from the phone's files and
the server's. On a production server both addresses show the same "Nothing here" page as an address that doesn't exist. In
development both still open.

**Self-replay and older rounds: pass.** `arcade-self-replay-check` (all 24 parts), `deal-identity-check` (parts 1 to 3 of 4),
`action-gameplay-legacy-check`, `arcade-room-identity-check`, `comebacks-legacy-check`, `comebacks2-legacy-check`, `d5-remodels-legacy-check`, `d6-legacy-check`, `game-identity-check`, `instant-replay-check`, `logic-agreed-b-legacy-check`, `orbit-legacy-replay-check`, `orbit-rev3-replay-check`, `ranking-identity-check`, `replay-check`, `replay-flow-check`, `skins-replay-check`, `sports-2-controls-legacy-check`, `sports-controls-legacy-check`, `sports-gameplay-legacy-check`, `sports-six-legacy-check`, `standard-legacy-check`, `strategy-intro-replay-check`, `word-play-legacy-check`.

**Also pass (66):** app-moments-check, attention-box-lines-check, attention-demos-check, attention-play-check, attention-redesign-check, balltrack-agreed-check, balltrack-check, balltrack-deal-check, balltrack-levels-check, balltrack-logic-check, beta-extras-check, blueprint-check, captain-joulz-check, category-pool-check, ci-shards-check, codebreaker-agreed-check, codebreaker-check, crash-reporting-live-check, depth-matchmaker-check, design-lint-check, difficulty-check, game-catalogue-check, hills-check, home-hero-check, home-today-check, icons-check, intro-demo-check, kakuro-check, logic-art-check, logic-overhaul-2-check, logic-polish-check, moments-group4-check, nav-check, no-side-effect-imports-check, nonogram-pair-flood-check, number-completion-check, number-gameplay-check, number-levels-checkout-kakuro-check, number-levels-ladder-check, number-overhaul-checkout-kakuro-check, number-overhaul-measure-numline-check, offline-media-refresh-check, phone-notes-check, practice-goals-check, puzzle-surface-check, race-strip-check, retirement-check, reveal-score-check, ringer3-check, room-formats-check, round-end-check, round-max-check, server-task-check, show-kit-check, six-game-scoring-check, sound-manifest-check, sound-review-fixes-check, standard-attention-check, strategy-demos-check, strategy-overhaul-check, three-curling-check, three-minigolf-check, three-pool-check, three-racing-check, three-sports-check, three-tilt-check. `nav-check` and `crash-reporting-live-check` use a real browser; the second
makes its own production build.

**Fail the same with and without the change (12):** `deal-identity-check` (part 4), `attention-levels-check`, `attention-overhaul-check`,
`d6-strategy-levels-check`, `desktop-buttons-check`, `logic-overhaul-1-check`, `presentation-geometry-check`,
`replay-access-check`, `replay-sound-check`, `room-settings-check`, `scoring-bands-check`, `scoring-targets-check`.

**Comes and goes:** `server-functions-check` fails about one run in three, with the change (5 of 12 runs) and without it (4 of
12). Each time a finished round can't be turned into a challenge ("That result can't be turned into a challenge"). It is not
from this change. I did not look for the cause; if a real player's result can be refused the same way, it matters.

**Not run again on 25 Dec:** the slow browser checks of 24 Dec (next section) and the full suite, which is Joe's.

## Checks run on 24 Dec with all 14 files of group 1 removed, by name

Run on the first proposal's files (`claude/unused-code-removal-dec24`). Any check that failed was then run on the untouched code, to see whether the removal
caused it. **No failure comes from the removal:** each one below also fails without it, on the same lines except where
noted. The machine was busy, so some checks needed longer than their usual limit or were run in parts.

**The strongest proof is the build:** with the 14 files gone, the production build passes and all 1,055 app files for the
phone are identical to the base build, byte for byte, once build ids are ignored. On the server only the file table (the
three images) and the order of some imports differ. `tsc --noEmit` passes.

**Self-replay and older rounds: pass.** `arcade-self-replay-check` (all 24 parts), `action-gameplay-legacy-check`, `arcade-room-identity-check`, `balltrack-deal-check`, `comebacks-legacy-check`, `comebacks2-legacy-check`, `d5-remodels-legacy-check`, `d6-legacy-check`, `game-identity-check`, `instant-replay-check`, `logic-agreed-b-legacy-check`, `orbit-legacy-replay-check`, `orbit-rev3-replay-check`, `ranking-identity-check`, `replay-check`, `replay-flow-check`, `skins-replay-check`, `sports-2-controls-legacy-check`, `sports-controls-legacy-check`, `sports-gameplay-legacy-check`, `sports-six-legacy-check`, `standard-attention-check`, `standard-legacy-check`, `strategy-intro-replay-check`, `word-play-legacy-check`,
`arcade-standard-check` (both parts), `arcade-fx-check` (all 3 parts), `follow-check`.

**Also pass (128):** account-screens-check, app-moments-check, arcade-help-bands-check, arcade-phone-notes-check, attention-box-lines-check, attention-demos-check, attention-play-check, attention-redesign-check, balltrack-agreed-check, balltrack-check, balltrack-levels-check, balltrack-logic-check, bastion-ladder-check, beat-hold-check, beat-ladder-check, beat16-check, blockfall-ladder-check, blueprint-check, burst-ladder-check, captain-joulz-check, captain-rig-check, category-pool-check, codebreaker-agreed-check, codebreaker-check, cosmetic-redraws-check, depth-matchmaker-check, design-lint-check, difficulty-check, divide-check, e6-check, flight10-check, flip-cave-check, flood-wide-check, frame-timer-check, game-catalogue-check, game-controls-check, game-motifs-check, games-moods-check, ghosts-check, hills-check, home-hero-check, home-today-check, icons-check, intro-demo-check, iron-wall-3d-check, kakuro-check, live-channel-check, logic-art-check, moderation-ui-check, moments-group4-check, moon-race-check, no-overcharge-check, no-side-effect-imports-check, nonogram-pair-flood-check, number-completion-check, number-gameplay-check, number-levels-checkout-kakuro-check, number-levels-ladder-check, number-overhaul-checkout-kakuro-check, number-overhaul-measure-numline-check, offline-media-refresh-check, orbit-craft-check, orbit-ladder-check, orbit-race-check, pass-check, pattern-redesign-gravity-check, phone-notes-check, pool-v9-check, practice-goals-check, progress-cache-check, puzzle-surface-check, race-strip-check, racing-v6-check, rally-ladder-check, rated-multi-check, rated-screens-check, retirement-check, reveal-score-check, ringer3-check, rival-line-check, roofbound-3d-check, room-code-check, room-formats-check, room-practice-grade-check, round-max-check, score-bug-check, security-fixes-check, security-rooms-check, security-trials-check, server-functions-check, server-task-check, shop-check, shop-pages-check, signature-beat-check, six-game-scoring-check, snake-ladder-check, sound-manifest-check, sound-review-fixes-check, speed-redesign-check, sports-looks-3d-check, strategy-demos-check, strategy-overhaul-check, swerve2-check, swerve4-check, swing-ladder-check, swing-race-check, swish10-check, three-curling-captain-check, three-curling-check, three-downhill-check, three-minigolf-check, three-orbit-check, three-outpost-check, three-pool-check, three-puckrush-check, three-puckrush-stick-check, three-racing-check, three-rally-check, three-slipstream-check, three-sports-check, three-tilt-check, three-vertigo-check, tilt-plates-check, tournament-events-check, tournaments-check, vertigo-3d-check, vertigo-drag-check, wavefront-ladder-check.

**Browser checks that pass:** `nav-check`, `transitions-check`, `share-check`, `number-input-check`, `practice-switch-check`,
`retro-overhaul-check`; and `ci-shards-check` (no browser).

**Fail with and without the removal** (already broken on `claude/gameplay-batch-dec22`, not touched here):

| Check | What it says |
|---|---|
| `deal-identity-check` | All 16 stored whole rooms differ from the recording (parts 1 to 3 pass) |
| `offline-check` | Offline storage is 83.4 MB, over its 64 MB limit; then an offline round's result never shows |
| `attention-levels-check`, `attention-overhaul-check`, `attention-redesign-ladder-check` (part 1 of 3), `d3-attention-ladder-check` | Double Take's and Matchmaker's new stamps; Labyrinth's clock, keys and Hard against Expert |
| `d6-strategy-levels-check` | Rainbow Bridge's stamp is 16 |
| `overcharge-o3-check` | Moon Climb's and Orbit's bands, practice stamps and demos |
| `arcade-batch1-check`, `arcade-tuning-g3-check`, `scoring-bands-check`, `scoring-targets-check` | Spacewalk's intro words; 13 of 1,463; 1 of 5,724; 2 of 2,769 |
| `word-levels-proof-check` | Some Nucleus Hard boards don't reach 200 |
| `logic-overhaul-1-check`, `replay-sound-check` | Crash: `requestAnimationFrame is not defined` |
| `logic-overhaul-2-check`, `pattern-logic-pictures-check`, `practice-challenges-check` | Lamplighter's hint line; Unblock's car count; two challenge timings |
| `reduced-motion-end-check` | 30 animations end hidden with reduced motion |
| `room-settings-check`, `replay-access-check`, `security-hardening-check` | Room pools; 4 of 70 replay access checks; one module reads a window stand-in |
| `mp3-gapless-check`, `desktop-buttons-check`, `presentation-geometry-check`, `thumb-row-check` | 1 of 3,801; 1 of 259; one equality; 21 of 121 |
| `desktop-fairness-check`, `desktop-geometry-check`, `puzzle-frame-check` | 6, 20 and 29 problems, the same ones both times |
| `small-text-check` | 2 problems both times (596 and 602 texts read) |
| `first-paint-check` | 12 problems with the removal, 15 without. **Not the same lines:** it measures timing and the machine was busy |
| `three-switch-check` | Tilt's practice page never opened in either run, so it judged nothing |

Many of these look like checks not yet updated to this week's new stamps, but I did not look into them. Three are worth a look
before launch whatever happens here: `deal-identity-check`, `offline-check` and `replay-access-check`.

**Did not finish (timeout), so not a result:** `desktop-layout-check` (15 min), `theme-check` (10 min; every line it reached
passed), `phone-gap-check` (5 min). `nav-check` passed with the removal and failed once without it, on a page that was slow
to open.

**Not run:** `arcade-play-check`, `no-wrap-check`, `replay-play-check`, `replay-board-check`, `standard-live-check`,
`landscape-check`, `number-demos-check`, `demo-intro-check`, `moments-intro-check`, `pattern-redesign-gravity-browser-check`,
and the full suite. The identical phone build is why I judged them unnecessary for group 1. **They are needed for group 4.**

The base moved by one commit during this work (`31d546b69`, four check files, no app code). It is merged in. The runs above
were on `34e73d090`, except the browser checks from `retro-overhaul-check` and the `desktop-` ones on, which had it.
`celebrations-check`, whose stored screens that commit changed, was not run.
## Group 2's check lines, before and after (nothing changed yet)

For Joe's yes, after his full suite. Lines starting `-` are today's; lines starting `+` replace them. Each game can be accepted
alone. Every rule taken out only tests the image files (present, WebP, see-through, small enough) or the list of their names. In its place
goes a rule that the old images are gone, so they can't creep back.

**Tried, not kept:** all of this was made in a throwaway copy, with the 133 images removed. The type check passes. Every check
below then passed or failed exactly as it does today, with the same failure lines; four of them already fail on the base for
other reasons. `ci-shards-check` passes.

### Polypotions (23 images): `scripts/logic-overhaul-1-check.tsx`

No other change. Rules checked: 215 checks before, 196 after.

```diff
@@ -453,3 +453 @@ const press = (el: Element | null | undefined) =>
-const POTIONS = ["red", "blue", "green", "purple", "pink", "orange", "brown", "yellow", "teal", "pearl"];
-const SPRITES = ["box-tile", "box-tile-given", "flask-glass", "potion-meniscus", "cork",
-  ...POTIONS.flatMap((c) => [`potion-${c}`, `potion-${c}-bottom`]),
+const SPRITES = ["box-tile", "box-tile-given",
@@ -463 +461 @@ const SPRITES = ["box-tile", "box-tile-given", "flask-glass", "potion-meniscus",
-    "Box Six": (n) => n.startsWith("box-"), Polypotions: (n) => n.startsWith("potion-") || n === "flask-glass" || n === "cork",
+    "Box Six": (n) => n.startsWith("box-"),
@@ -472,0 +471 @@ for (const s of SPRITES) ok(existsSync(`public/logic-art/${s}.webp`), `art: ${s}
+for (const s of ["flask-glass", "cork", "potion-meniscus", "potion-red", "potion-red-bottom"]) ok(!existsSync(`public/logic-art/${s}.webp`), `art: Polypotions' replaced ${s}.webp is gone`);
```

### Pipeline (33 images): `scripts/pattern-overhaul-pipes-check.ts`

In `pipesArt.tsx`, `PIPE_ART_BASE`, `PIPE_TURNS`, `pipeSpriteUrl` and `pipeArtUrls` go; nothing in the app reads them. Rules checked: 1,654 before, 1,587 after.

```diff
@@ -32 +32 @@
-import { readFileSync, statSync } from "node:fs";
+import { existsSync, readFileSync } from "node:fs";
@@ -57 +57 @@ const { PipesBoard, pipesPuzzle, networkLeakArms, pipesRevealView, PIPES_LONG_PR
-const { pipeArtUrls, pipeSprite } = await import("../src/components/puzzles/pattern/pipesArt");
+const { pipeSprite } = await import("../src/components/puzzles/pattern/pipesArt");
@@ -158,20 +158 @@ for (const seed of SEEDS) {
-  let total = 0;
-  for (const url of pipeArtUrls()) {
-    const path = new URL(`../public${url}`, import.meta.url);
-    let buf: Buffer | null = null;
-    try {
-      buf = readFileSync(path);
-    } catch {
-      failures.push(`sprite: ${url} missing`);
-      continue;
-    }
-    total += statSync(path).size;
-    const webp = buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP";
-    // An alpha channel: VP8X with the alpha flag, or a lossless VP8L.
-    const kind = buf.subarray(12, 16).toString();
-    const alpha = (kind === "VP8X" && (buf[20]! & 0x10) !== 0) || kind === "VP8L";
-    check(webp && alpha, `sprite: ${url} isn't WebP with alpha (${kind})`);
-    check(buf.length <= 25_000, `sprite: ${url} is ${buf.length} bytes`);
-  }
-  check(total <= 400_000, `sprites: ${total} bytes for the game`);
-  check(pipeArtUrls().length === 33, `sprites: expected 33, ${pipeArtUrls().length}`);
+  check(!existsSync(new URL("../public/pattern-art/pipes", import.meta.url)), "sprites: the replaced pipe images are still in the app");
```

### The other Logic games (35 images): `scripts/logic-overhaul-2-check.ts` and `scripts/logic-art-check.ts`

`src/puzzles/logicArt.data.ts` and `scripts/logic-art.ts` go. The Blender originals in `docs/design/logic-art/source/` stay.
Rules checked: 168 both times.

```diff
@@ -21 +21 @@
-import { existsSync, readFileSync, statSync } from "node:fs";
+import { existsSync, readFileSync } from "node:fs";
@@ -53 +52,0 @@ import { FillominoBoard } from "../src/puzzles/fillomino";
-import { LOGIC_ART_URLS } from "../src/puzzles/logicArt.data";
@@ -223,11 +222,3 @@ function trailRuns(p: TrailPuzzleData, undos: number) {
-  // Every sprite a board names exists.
-  const missing = Object.entries(LOGIC_ART_URLS).filter(([, url]) => !existsSync(join(import.meta.dir, "..", "public", url.split("?")[0]!)));
-  ok(missing.length === 0, `every Logic sprite is on disk (${missing.map(([n]) => n).join(", ")})`);
-  // Image budget (Joe, 15 Nov 2026): each game's art and tile under about 400 KB.
-  const prefixes: Record<string, string[]> = { tents: ["tents-"], shikaku: ["shikaku-", "logic-cell"], lightup: ["lightup-", "logic-cell"], trail: ["trail-"], fences: ["fences-"], fillomino: ["fillomino-"], bridges: ["bridges-"] };
-  for (const [game, pre] of Object.entries(prefixes)) {
-    const bytes = Object.entries(LOGIC_ART_URLS)
-      .filter(([n]) => pre.some((x) => n.startsWith(x)))
-      .reduce((sum, [, url]) => sum + statSync(join(import.meta.dir, "..", "public", url.split("?")[0]!)).size, 0) + statSync(join(import.meta.dir, "..", "public", "tiles", `${game}.webp`)).size;
-    ok(bytes < 400 * 1024, `${game}: art and tile ${Math.round(bytes / 1024)} KB, under 400 KB`);
-  }
+  // The replaced Blender pieces are out of the app: the boards draw their own.
+  for (const n of ["tents-turf", "shikaku-pane-ruby", "lightup-lamp", "trail-stone", "fences-slate", "fillomino-tile-1", "bridges-coin", "logic-cell"])
+    ok(!existsSync(join(import.meta.dir, "..", "public/logic-art", `${n}.webp`)), `the replaced ${n}.webp is gone`);
```

**One whole check would go:** `scripts/logic-art-check.ts`. All it does is run `scripts/logic-art.ts --check`, which proves these
35 images match their originals, so nothing would be left for it to test. Its only working lines today:

```diff
-const run = spawnSync("bun", ["scripts/logic-art.ts", "--check"], { stdio: "inherit" });
-if (run.status !== 0) {
-  console.log("logic-art-check: FAIL");
-  process.exit(1);
-}
-console.log("logic-art-check: 1 passed, 0 failed");
```

`CLAUDE.md` names `logic-art.ts` in its list of art builders; that word would go too. If Joe would rather not lose a check,
leave these 35 images (100,494 B) and do the rest.

### Topsy (19 images), first check: `scripts/pattern-overhaul-gravity-check.ts`

`topsyArt.tsx` goes. Rules checked: passes both times.

```diff
@@ -70 +69,0 @@ const { TopsyStage, TopsyBoardView, topsyTiltSounds, stopTopsyRumble } = await i
-const { TOPSY_SPRITES, TOPSY_BLOCK_URL, TOPSY_FLOOR_URL, TOPSY_FRAME_URL, topsyHoleUrl, topsyMarbleUrl } = await import("../src/components/puzzles/pattern/topsyArt");
@@ -271,32 +270 @@ const asV8 = (p: GravityPuzzleData): GravityPuzzleData => ({ ...p, gravityRev: 8
-  const webpInfo = (url: string) => {
-    const buf = readFileSync(new URL(`../public${url}`, import.meta.url));
-    const riff = buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP";
-    const chunk = buf.toString("ascii", 12, 16);
-    let alpha = false;
-    let w = 0;
-    if (chunk === "VP8X") {
-      alpha = (buf[20]! & 0x10) !== 0;
-      w = 1 + (buf[24]! | (buf[25]! << 8) | (buf[26]! << 16));
-    } else if (chunk === "VP8L") {
-      const bits = buf.readUInt32LE(21);
-      w = (bits & 0x3fff) + 1;
-      alpha = ((bits >> 28) & 1) === 1;
-    }
-    return { riff, alpha, w, bytes: buf.length };
-  };
-  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Pattern overhaul, stage 3: Expert's eight balls
-  // add a lime green and a pearl white marble and cup).
-  check(TOPSY_SPRITES.length === 19, `${TOPSY_SPRITES.length} sprites listed, not 19 (8 marbles, 8 cups, block, floor, frame)`);
-  let total = 0;
-  for (const url of TOPSY_SPRITES) {
-    if (!existsSync(new URL(`../public${url}`, import.meta.url))) {
-      failures.push(`${url} is missing`);
-      continue;
-    }
-    const info = webpInfo(url);
-    total += info.bytes;
-    check(info.riff && info.alpha, `${url} isn't a WebP with alpha`);
-    check(info.bytes <= 25_000, `${url} is ${info.bytes} bytes (over 25 KB)`);
-    check(info.w >= 96, `${url} is ${info.w} px wide (under 2× a ~45 px cell)`);
-  }
-  check(total <= 400_000, `the Topsy-Turvy sprites total ${total} bytes (over 400 KB)`);
+  check(!existsSync(new URL("../public/pattern-art/gravity", import.meta.url)), "the replaced Topsy images are still in the app");
@@ -317 +284,0 @@ const asV8 = (p: GravityPuzzleData): GravityPuzzleData => ({ ...p, gravityRev: 8
-  check(topsyMarbleUrl(0).endsWith("marble-yellow.webp") && topsyHoleUrl(5).endsWith("hole-orange.webp"), "the sprite colours aren't in ball order");
```

### Topsy, second check: `scripts/pattern-overhaul-gravity-levels-check.ts`

Rules checked: 259 before, 242 after.

```diff
@@ -36 +36 @@
-import { existsSync, readFileSync, statSync } from "node:fs";
+import { readFileSync } from "node:fs";
@@ -71 +70,0 @@ const { TopsyStage, TOPSY_COLOURS } = await import("../src/components/puzzles/pa
-const { TOPSY_ART_COLOURS, TOPSY_SPRITES, topsyHoleUrl, topsyMarbleUrl } = await import("../src/components/puzzles/pattern/topsyArt");
@@ -257 +256 @@ const dealt: Partial<Record<Banked, Leveled>> = {};
-  check(TOPSY_COLOURS.length === 8 && new Set(TOPSY_COLOURS).size === 8 && TOPSY_ART_COLOURS.length === 8, "eight ball colours aren't defined (Expert's eight balls)");
+  check(TOPSY_COLOURS.length === 8 && new Set(TOPSY_COLOURS).size === 8, "eight ball colours aren't defined (Expert's eight balls)");
@@ -261,15 +259,0 @@ const dealt: Partial<Record<Banked, Leveled>> = {};
-  check(TOPSY_SPRITES.length === 19, `${TOPSY_SPRITES.length} sprites (8 marbles, 8 cups, block, floor, frame)`);
-  for (let i = 0; i < 8; i++) {
-    for (const url of [topsyMarbleUrl(i), topsyHoleUrl(i)]) {
-      const path = new URL(`../public${url}`, import.meta.url);
-      if (!existsSync(path)) {
-        failures.push(`${url} is missing`);
-        continue;
-      }
-      const buf = readFileSync(path);
-      const riff = buf.subarray(0, 4).toString("latin1") === "RIFF" && buf.subarray(8, 12).toString("latin1") === "WEBP";
-      const chunk = buf.subarray(12, 16).toString("latin1");
-      const alpha = chunk === "VP8X" ? (buf[20]! & 0x10) !== 0 : chunk === "VP8L" ? ((buf.readUInt32LE(21) >> 28) & 1) === 1 : false;
-      check(riff && alpha && statSync(path).size <= 25_000, `${url}: not a WebP with alpha within 25 KB`);
-    }
-  }
```

### Chroma (16 images), first check: `scripts/pattern-overhaul-flow-check.ts`

In `flowArt.tsx`, `flowBeadUrl`, `FlowBead`, `FLOW_WALL_URL` and `FLOW_CELL_URL` go. Rules checked: 403 before, 355 after.

```diff
@@ -29 +29 @@
-import { readFileSync, statSync } from "node:fs";
+import { existsSync, readFileSync } from "node:fs";
@@ -188,21 +188 @@ const COLOURS: FlowColour[] = ["RED", "BLUE", "GREEN", "PURPLE", "PINK", "ORANGE
-  let total = 0;
-  const sprites = [...COLOURS.map((c) => `bead-${c.toLowerCase()}`), "wall", "cell"];
-  for (const name of sprites) {
-    const file = `public/pattern-art/flow/${name}.webp`;
-    let bytes: Buffer;
-    try {
-      bytes = readFileSync(file);
-    } catch {
-      check(false, `${file} exists`);
-      continue;
-    }
-    total += statSync(file).size;
-    const webp = bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP";
-    check(webp, `${name}: a WebP`);
-    const chunk = bytes.subarray(12, 16).toString();
-    // Alpha: an extended WebP with the alpha flag, or a lossless one whose header says alpha is used.
-    const alpha = chunk === "VP8X" ? (bytes[20]! & 0x10) !== 0 : chunk === "VP8L" ? ((bytes.readUInt32LE(21) >>> 28) & 1) === 1 : false;
-    check(alpha, `${name}: has an alpha channel (${chunk})`);
-    check(bytes.length <= 25_000, `${name}: ${bytes.length} bytes, within 25 KB`);
-  }
-  check(total <= 400_000, `the game's sprites total ${total} bytes, within 400 KB`);
+  check(!existsSync("public/pattern-art/flow"), "the replaced bead, wall and cell images are out of the app");
```

### Chroma, second check: `scripts/pattern-overhaul-flow-levels-check.ts`

Rules checked: 196 before, 195 after.

```diff
@@ -230 +229,0 @@ check(new Set(Object.values(FLOW_SYMBOL_PATH)).size === 14 && ALL.every((c) => !
-check(ALL.every((c) => existsSync(`public/pattern-art/flow/bead-${c.toLowerCase()}.webp`)), "every colour has its bead sprite");
```

### Ballpark (6 images): `scripts/number-overhaul-measure-numline-check.ts`

No other change. Rules checked: 871 before, 872 after.

```diff
@@ -167,2 +167,2 @@ const between = (text: string, from: string, to: string) => {
-  for (const f of ["measure/jug-front", "measure/shelf", "numline/ruler-l", "numline/ruler-m", "numline/ruler-r", "numline/card", "numline/pin", "numline/pin-placed"])
-    ok(existsSync(`public/number/${f}.webp`), `art: public/number/${f}.webp`);
+  for (const f of ["measure/jug-front", "measure/shelf", "numline/steel"]) ok(existsSync(`public/number/${f}.webp`), `art: public/number/${f}.webp`);
+  for (const f of ["ruler-l", "ruler-m", "ruler-r", "card", "pin", "pin-placed"]) ok(!existsSync(`public/number/numline/${f}.webp`), `art: Ballpark's replaced ${f}.webp is gone`);
```

### Cue Ball (1 image): `scripts/sports-sprites-check.ts`

The arm's size stays in `sportsSprites.data.ts`: `poolArmPlacement` reads it. Rules checked: passes both times.

```diff
@@ -47 +47 @@ const FILES: Record<string, string[]> = {
-  pool: ["arm", "table"],
+  pool: ["table"],
@@ -93,4 +93,4 @@ clearSportsSpritesForShots();
-ok(sportsSprite("pool", "arm", true) === null, "the loader answers null where there is no Image (the painted fallback is drawn)");
-const img = await loadImage(readFileSync(join(ROOT, "pool/arm.webp")));
-setSportsSpriteForShots("pool", "arm", img);
-ok(sportsSprite("pool", "arm", true) === (img as unknown), "a script's image is handed back to the renderer");
+ok(sportsSprite("pool", "table", true) === null, "the loader answers null where there is no Image (the painted fallback is drawn)");
+const img = await loadImage(readFileSync(join(ROOT, "pool/table.webp")));
+setSportsSpriteForShots("pool", "table", img);
+ok(sportsSprite("pool", "table", true) === (img as unknown), "a script's image is handed back to the renderer");
```
