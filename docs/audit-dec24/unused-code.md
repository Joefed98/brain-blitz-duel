# Unused code (24 Dec 2026)

A report. **Nothing is deleted on this branch.** The lowest-risk group is removed on a separate proposal branch,
`claude/unused-code-removal-dec24`, for Joe to accept or refuse. Read at `34e73d090`
(`claude/gameplay-batch-dec22`).
The same job was last done on 23 Oct 2026 (`docs/stale-code-report.md`).

## The short answer

| Group | What | Source size | Saved from a new player's download | Saved from the server | Risk | Needs |
|---|---|---|---|---|---|---|
| 1 | 3 images and 11 code files nothing uses | 89,761 B | 31,522 B (the images; the code never shipped) | 569 B | lowest | Joe's yes to the proposal branch |
| 2 | 133 images of looks since replaced, each still named by a check | 739,282 B | 739,282 B | about 27 KB (their rows in the Worker's file table) | low | Joe's yes, and changed check lines |
| 3 | Two developer pages that ship by mistake | 2 lines to change | 50,967 B (about 15.6 KB compressed) | about 52 KB | low | Joe's yes (a code change, not a deletion) |
| 4 | Style rules for elements no code draws | about 97 KB | 72,774 B (11.7 KB compressed); 59,096 B of it (8.6 KB compressed) is in the stylesheet **the first page waits for** | 0 | medium | Joe's yes, a screen check after |
| 5 | Old components, looks and helpers that only checks or drawing tools still open | about 128 KB, and about 475 KB of Captain Joulz drawings | 0 | 0 | low to medium | Joe's yes, and changed check lines for most |
| 6 | Unused exports, imports and local names | about 151 KB (exports) | 0 | 0 | not worth it as a sweep | nothing now |

**All of groups 1 to 4 together** take a new player's full offline download from 44.13 MB to 43.23 MB of files
(894,587 B less, 2.0%), and the Worker from 36.20 MB to 36.12 MB. That is measured from two production builds, not
added up. So this is tidying, not a speed fix: the one part a player could notice is group 4, on the first page.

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
   everything removed to measure them (the build passes), but **their checks were not run**: most of groups 2 and 5 would fail
   by design, because a check asks for the file.

The tools were wrong often enough that no item rests on one alone. Examples: `knip` calls the whole design system unused
(it cannot follow `@/design/components`), a name search calls Crowns' region colours dead (`cr-r${n}`), and Rainbow
Bridge's two Captain images look unnamed but are drawn on every round.

## Group 1: nothing uses it (lowest risk, the proposal branch)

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
| `src/components/duel/DesktopControlsHint.tsx` | 4,001 B | The keys hint beside a live round on a computer | No importer; only comments name it |
| `src/components/puzzles/number/StepChips.tsx` | 943 B | Old numbered moves in Brimful's and Checkout's answers | No importer. `number-overhaul-measure-numline-check` names it only to say Brimful must **not** use it |
| `src/lib/levels/pictures/retro-action/skyline.tsx` | 3,801 B | High Rise's level picture | Not in the picture list (`retro-action.tsx`) |
| `src/puzzles/logicArt.ts` | 1,043 B | Hands out the old Logic images (group 2) | No importer; the checks read `logicArt.data.ts`, which stays |

**Left behind on purpose** (the proposal only removes files): comments in `threeConfig.ts`, `ballTrackBoard.ts`,
`blueprintBoardGate.ts`, `codebreakerBoardTypes.ts` and `desktopKeys.ts` that name them, and `"balltrack"` and
`"codebreaker"` in `THREE_PUZZLE_GAMES`, which now switch nothing.

**Two to think about before saying yes.** The computer keys hint and High Rise's level picture were each finished work
that nothing connects. If either was dropped by accident, it should be reconnected, not deleted.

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
| `public/sports/pool/arm.webp` | 1 | 11,064 B | Cue Ball's newer look | `sports-sprites-check`, `pool-overhaul-check` |

The gravity and pipes stylesheets say their images "stay on disk", so an earlier session kept them on purpose. The cost of
that is every player's download. If Joe says yes, the exact before and after of each check line comes first, as always.
**Middle way with no check change:** keep the files in the repo and leave them out of the offline list, as the 68 kept
sounds already are. That saves the download but not the deploy.

## Group 3: developer pages that ship to players

`/dev-design` (43,601 B plus 317 B of CSS) and `/dev-crash` (1,386 B) are for development only and answer "not found" on
the live site. Their own comments say the build drops them. It does not: the page's code is still built, installed for
offline play and put on the server. `/replay-lab` does it right (435 B left), because its component also returns early.

The change, one line in each file: `component: DevDesign` becomes
`component: import.meta.env.DEV ? DevDesign : () => null`. Measured: 50,967 B less code for the phone.
The design gallery still works with `bun run dev`.

## Group 4: styles for elements nothing draws

97,509 B of source rules need a class or attribute that no code writes any more. About three quarters of it is in the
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
| `src/polish-layout/shop.css` | 3,815 B | 17,106 B | The Shop's old hero and section heads |
| `src/polish-layout/cosmetics.css` | 2,604 B | 5,527 B | The old Plus page |
| `src/components/results/results.css` | 2,586 B | 13,499 B | The old opening beat |
| `src/polish-layout/desktop-layout.css` | 2,340 B | 22,050 B | The controls hint (group 1), the practice switch |
| `src/polish-number/redesign.css` | 2,046 B | 26,161 B | A recording mode that is never set |
| `src/polish-layout/app-pages.css` | 2,004 B | 20,265 B | The first-time card |
| 36 more sheets | 20,332 B | | under 1,400 B each: `polish-nov3-number`, `logic-dock`, `identity`, `depth4`, `room-screens`, `home-play`, `styles` and others |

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
| `pass/PassLevelNotice.tsx` | 1,732 B | `app-moments-check` |
| `shop/ShopBackNotice.tsx` | 1,500 B | `moments-group3-check` |
| `leaderboards/ProfileBoards.tsx` | 1,427 B | `leaderboards-ui-check`, `profile-pages-check` |

**These two may be mistakes, not leftovers:** `PassLevelNotice` (the "Level 12 reached" notice) and `ShopBackNotice` (a
wishlisted item is back) are never put on a screen, though both have sounds and checks. The Pass and Shop are testers-only
today, so nobody would have noticed. Decide before Season 1 whether they should show.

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
| `HOME_BELL` | off, read by nothing | Group 1 |
| `THREE_PUZZLE_GAMES`: `balltrack`, `codebreaker` | on, read by nothing after group 1 | Tidy when the file is next edited |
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

## Checks run with group 1 removed, by name

Run on the proposal branch's files. Any check that failed was then run on the untouched code, to see whether the removal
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
and the full suite. The identical phone build is why I judged them unnecessary for group 1. **They are needed for groups 3
and 4.**

The base moved by one commit during this work (`31d546b69`, four check files, no app code). It is merged in. The runs above
were on `34e73d090`, except the browser checks from `retro-overhaul-check` and the `desktop-` ones on, which had it.
`celebrations-check`, whose stored screens that commit changed, was not run.
