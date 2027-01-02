# History: App shell and design

> Moved word for word out of `CLAUDE.md` on 17 Dec 2026 (main a099c357). App shell, tabs, page skin, design foundation F1–F5, icons, navigation, Games / Compete / You / Shop pages, celebrations, tiles and motifs, reveals, the effects pass, journeys fixes.
> Dates and wording are the originals; nothing here has been updated since. Current rules live in `CLAUDE.md`.

- `src/lib/fx/signature.ts` — the shared signature beat (gold flash + app-logo burst on every
  solve/finish, fired only from the common points: the rooms/practice verdict and arcadeFeedback);
  `src/lib/fx/roomMoments.ts` — the room's big-moment effects (Prepare to Duel, round titles 1–6, Final
  Round, the winner reveal; display only, CSS `rfx-*`, cues `room.*`, `room-moments-check`);
  `src/lib/fx/soundCues.ts` and `docs/sound-cues/` — named sound cues (`duelz-sound` events,
  `<gameId>.<event>` / `shared.<event>`; `?dev=1` logs them). Every cue, arcade moment and music slot has
  an entry in `src/lib/fx/manifest.ts` (`url: null` until a file is set; `docs/sound-cues/README.md` says how);
  `docs/sound-cues/cue-sheet.md`/`.csv` (`bun scripts/sound-cue-sheet.ts`) lists them, `sound-manifest-check` proves it. Every arcade-stage visual effect has a cue
  (`docs/sound-cues/arcade-effects.md`: success effects through `momentFrame` in `src/lib/fx/momentCues.ts`, renderer
  effects in `gameSounds.ts`); audio files are one per recording in `public/sounds/`, several slots may share one.
- **Desktop browsers** (17 Oct 2026, presentation and input only; `docs/desktop-support.md` has the control map for every
  game): `src/lib/desktop.ts` (`DESKTOP_QUERY`: a mouse or trackpad, hover and a fine pointer, in a window ≥ 1180×560; phones
  and tablets never match), `src/polish-layout/desktop.css` (pages a centred 480 px column; puzzle screens a centred ≤ 560×1000
  column; arcade play screens a centred ≤ 640×1120 column, the world on whole CSS pixels, 56 px header, 28 px timer, the fill
  over the whole screen), `useGameKeys` (keys on mouse/trackpad devices only, feeding the same handlers and queues as taps;
  `ArcadeCanvasStage`'s `keys` prop, ArrowPad, LetterKeypad and NumberEntry cover many games at once), `KeyCursor` (display-only
  board cursor), `DESKTOP_KEYS` (`src/lib/desktopKeys.ts`, the intro's key line on desktop). Flash, Bang On, Bonk, Tenfall and
  Tempo have no keys (decisions for Joe in the doc). desktop-geometry-check (headless Chromium, shard `play14`) proves 1366×768,
  1440×900, 1920×1080, 1280×720 and resizing; arcade-play-check's 1280×800 layout window is a touch-screen laptop.
- **App shell** (18 Oct 2026, presentation and device storage only, no version stamps): a bottom tab bar
  (`src/components/app/AppTabBar.tsx`: Play `/`, Practice `/practice`, Tournaments `/tournaments`, Profile `/profile`;
  gold = current; fixed above the home bar, `polish-layout/app-shell.css`) drawn by PhoneShell's `tabs` on those four
  screens only (Practice's list, never a round); rooms, rounds, results, podium and games are unchanged. Back: a tab opened
  from Play is pushed (`fromPlayTab`), tab to tab replaces, Play goes back. Play: Quick play (Create a room; join with a
  code), "Rejoin your last room" (`deviceHistory.ts` last room, shown only while the room is open and this device is in it),
  the next public game, Warm up (`practiceRecent.ts`, else Gridlock, Hover, Blackout; `?game=` opens the round). Practice:
  search, category chips, one row per game (icon, name, category, best; the button's name is exactly the game's).
  Tournaments (beta): the schedule Joe edits in `src/config/publicGames.ts` (UK times, `src/lib/publicSchedule.ts`), Next
  up (Add to calendar, an .ics, until lobby time, then Join now to the public room), Coming up, Your results. Profile:
  the look (the lobby's `LookPicker`, saved with `rememberLook` for new rooms), rooms played / wins / podiums and recent
  rooms from this device's own record (`useDeviceRoomRecord` in the room route: each finished game it shows, place and
  points as the final screen shows them; server history can't answer this because Play again deletes results),
  practice bests, settings (the gear: sound, direction controls, How it works). Game icons (`GameIcon`): every game's
  tile scene (a small scene of its own pieces) on a black tile with its category-colour border (since 27 Oct 2026,
  "Hero moments and tile icons" below; until then each game's own art).
  app-shell-check (~2 min, `play15`) proves the tabs, Back, icons, rooms without the tab bar and the card's switch at lobby time.
- **Page skin** (19 Oct 2026, presentation only; `src/polish-layout/theme.css`, `src/lib/theme.ts`): the four tab
  screens, lobby, round leaderboard, answer reveal, standings, results and podium, settings, dialogs and sheets carry
  `data-skin` (PhoneShell `skin`, tabs automatic); inside it the shared `--th-*` tokens replace the page tokens (background
  #07070A, text #F5F5F7 / #BDBDCC, gold #F2C75C, metallic gold and teal buttons `th-btn-gold` / `th-btn-teal`, cards
  `th-card` with `data-tint` gold / teal / me, category pills `th-pill`, chip dots `th-chip-dot` and icon tiles from `data-cat` in each category's own game colour (`--category-*`), medal discs
  `Medal`, scores `th-score`, names `th-name`). `data-skin-off` restores the original tokens for a game's own art inside a
  skinned screen (reveal boards, replays). One font, Archivo, self-hosted in `public/fonts` (OFL) and preloaded from the
  root route (the skin's earlier faces were dropped in design foundation F1, 6 Nov 2026; every `--th-*` colour and font is
  now an alias of a `--jz-*` token). Game screens, round intros and room moments are not skinned. Game
  icon tiles are black with their category's colour as the border (27 Oct 2026). Round leaderboard rows keep time · verdict · summary
  on one line under the name (ellipsis; a tap opens the detail). theme-check (fonts, tokens, contrast ≥ 4.5:1,
  targets ≥ 44 px; `--list` printing a part's draws; its own jobs since 14 Nov 2026, see "Page screens and their checks" under Checks) and no-wrap-check (single-line text never wraps or is cut off but names, at 414×896 app,
  375×667 and desktop; `--list` printing a part's draws; its own jobs too) prove it; run both after changing a skinned screen.
- **Play tab without jumps** (22 Oct 2026, presentation and device storage only): the late cards (share welcome,
  Rejoin, Daily challenge, Challenge a friend) are `PlaySlot`s, always in the markup; `PLAY_CARDS_BOOT`
  (`src/lib/playCards.ts`, an inline script in the root's `<head>`) marks `<html data-play-cards>` from device storage
  before the first paint and CSS (`polish-layout/app-shell.css`) hides the slots not reserved; a reserved card draws
  its last known status (`duelz-play-cards:v1`) and updates in place; a "no" from the server collapses it smoothly and
  is remembered; an unreserved card never pops in (it is reserved next visit). The Quick play name row's height is
  reserved the same way; the public-games schedule is read in the first render. play-tab-shift-check (headless
  Chromium, `play13`) proves positions within 2 px from the first frame at 414×896 with a slow server.
- **Beta extras** (22 Oct 2026, presentation, device storage and beta recording only; no scoring, game or stamp
  changes): the app's public name is **Joulz** (`APP_NAME`, `src/lib/brand.ts`, and the manifest; storage keys, tables,
  the build id keep the old name). Values Joe supplies later live in `src/config/betaConfig.ts`
  (`SENTRY_DSN`, `TALLY_URL`, `CONTACT_EMAIL`, empty until then; read through `betaValue`, which checks can stand in
  through `window.__DUELZ_BETA_CONFIG__`); an empty value switches its feature off with nothing shown or loaded.
  *Crash reporting* (`src/lib/crashReporting.ts`): a first-party client for Sentry's envelope API (no package, so
  bun.lock is untouched), started by the root only when `SENTRY_DSN` is set; uncaught errors, unhandled rejections and
  boundary-caught errors with device type, screen, viewport, display, route pattern, game id and round
  (`useCrashContext` in the room, practice and async runs), the commit as release, no user, names, chat, answers or
  breadcrumbs, no performance data; it only observes, so a round always carries on; `/dev-crash` (development only) raises
  each kind. *Beta terms* (`/terms`, `TermsScreen`, `lib/beta/terms.ts`): shown once before a device's first room (the
  room link's join, Create and Join), daily or challenge (`TermsGate`; never inside a room the device is already in: its
  lobby, rounds, reveals and results show without them, and its next entry point asks), I AGREE stored as `duelz-terms:v1` with its date and
  sent once to `terms_events` (`supabase/migrations/20261023120000_beta_terms_events.sql`, **applied**);
  Profile → settings → Beta terms. The screen harnesses seed an agreement unless `?terms=0`. *Add to Home Screen hint*
  (`HomeScreenHint`): the Play tab's `homescreen` PlaySlot, reserved by the boot script on iPhone Safari outside a
  home-screen app until shown once (`duelz-home-hint:v1`). *Send feedback* (`FeedbackLink`, `lib/beta/feedback.ts`):
  Profile, under the podium and two-player final screen, under the daily results; `TALLY_URL` with `device` (the anonymous
  sign-in id) and `version`. *Public games*: the persistent room **JULZ** (`PUBLIC_ROOM_CODE`; JOULZ isn't a valid code),
  no games scheduled since 27 Oct 2026 (launch night delayed; `PUBLIC_GAMES` empty until the beta date is set, so no Next
  public game card and Tournaments' empty state); new rooms never get it (`RESERVED_ROOM_CODES` always holds `PUBLIC_ROOM_CODE`); made by hand once
  (`docs/beta-sql.md` section 11). The boot script also reserves the next configured public game's card on a fresh device
  (`PUBLIC_CARD_STARTS`), and the server-rendered page draws a time-free stand-in card in that space (the real one
  needs the phone's clock), so it never pops in or jumps. beta-extras-check (~2 min, `play11`) proves it all.
- **Tab screens redesign** (23 Oct 2026, Prompt R, look only; `src/polish-layout/app-pages.css`): the four tab pages
  (PhoneShell marks their column `data-app-page`), the app header (`AppHeader`: `AppWordmark`, APP_NAME
  uppercased with its last letter gold, plus `LogoMark`, `src/components/brand/`) and the tab bar take flat panels of divided rows, the gold
  shine buttons and Archivo (self-hosted, OFL, `public/fonts`); rooms, rounds, results, daily/challenge play, sheets and
  game tiles keep the page skin. The share welcome card keeps the skin's type (share-check). App icons (apple-touch 180,
  manifest 192/512/maskable, favicons 32/16) are the inverted mark on the gold shine from `APP_ICONS` in `brand.ts`, drawn
  by `bun scripts/brand-icons.ts`; the in-game logo (`APP_LOGO_URL`) is unchanged. Review shots:
  `bun scripts/shots/app-pages-shots.ts` (`screenshots/app-redesign-oct-2026/`). Connected to the beta extras (#128):
  Play's Next public game card is one layout (`PublicGameNext`: the teal date tile and three lines, then Join now and
  Add to calendar side by side; reserved 186 px, `PUBLIC_CARD_H`, titled or not, with a same-size stand-in), the Add to Home
  Screen hint a plain panel, and Profile's Send feedback the link on the right of the footer line (`FeedbackLink`);
  play-tab-shift-check covers a cached height and the hint. Gold means "tap to play" (Create a room, the Daily Play and
  Continue pills, Join now, the current tab, the logo and wordmark Z; the selected Practice chip is a light fill since 26 Oct); links, secondary buttons,
  scores and the Beta pill are neutral, icon squares take the category palette (`data-tone`), a played daily shows a grey
  Done pill and "6 rounds · 742", and every `.press` control on the pages sinks to 98 % and lightens while pressed.
  Practice is shelves: with All and no search, one horizontally scrolling row of 104 px square tiles per category
  (`.ap-shelf`, `data-practice-shelf`, "See all" selects the chip); with a category or a search, a grid of three
  (`data-practice-grid`); Retired stays collapsed. Each tile is one button named exactly its game, its best its
  description.
- **Intro demos, puzzle replays and the arcade reveal line** (23 Oct 2026, Prompt D; display only, no version stamps;
  `docs/demo-replay-audit.md` audits all 73 games): every intro has one layout, GOAL, HOW, a demo box (`IntroStage`) and
  SCORE, the box sized by the text alone; the game's still (its `IntroExample`) fills it until a saved demo draws its first
  frame, and stays for a game without one; the intro fades in without moving. Puzzle time-lapses showed an empty card (their
  fitting box had no width, so every board scaled to 0): fixed, the board laid out as on the answer reveal, Lightbender's
  action-log rounds at their recorded rhythm, Lookout and Roundabout added, at most about 8 s, ending on the stored score;
  every other puzzle shows the winner's real final board with "Replay not available for this game yet". The arcade reveal's
  snake gives each player a 6 px line in their colour (this player's 8 px, on top), fills the spare height and draws all
  text #F3F1EC at 13 px semibold on a dark backing, never overlapping (still no points figure for anyone).
  demo-intro-check (`play18`/`play19`/`play15`, sixths since 8 Nov 2026) proves zero shift from the first frame to the demo playing for every game,
  with and without a demo; replay-board-check (`play19`) plays 46 stored puzzle answers on the room's results screen.
- **Celebrations** (23 Oct 2026, Prompt P; display, sound and animation only, no version stamps): one switch,
  `FX_CELEBRATIONS` in `src/config/betaConfig.ts` (false: every screen exactly as before, proved against
  `scripts/fixtures/celebrations-off.json`, recorded on main), and `HERO_RUN_SCORE` (150). The kit
  (`src/lib/fx/celebrations.ts`): gold spark bursts, the banner pill, the hero's victory pose and run
  (`heroVictoryPose` / `heroRunPose` in `hero.renderer.ts`), the GO strike, all drawn by one fixed full-screen
  layer mounted by the root (`CelebrationLayer`, one canvas, pointer-events none, 120 pooled sparks, its frame loop
  stopped when idle; `celebrationCanvas.ts`); recorded sounds since Prompt S (24 Oct 2026: Joe's
  `public/sounds/sfx_*.mp3`, slots `shared.celebrate.*`, `celebrationSound` / `CELEBRATION_SOUND_SLOTS`; table in
  `docs/sound-cues/shared.md` "Celebrations"; effects channel, preloaded on unlock, skipped if not decoded, silent with
  the switch off). Moments: the podium hero beside the winner's step with a burst and the victory sting on every phone
  ("You win!" and the spark chime on the winner's); the hero run on a reveal of 150+
  (once per round; rooms, practice, daily; not on reopened daily reveals); practice's new best (banner, burst,
  chime); daily streaks of 3, 7 and 30 on the results (today's first daily only); standings, podium and two-player
  final totals counting up from the round before over 1.2 s with a FLIP slide and climbs sparking (tap to skip;
  `useFlipRows`, `AnimatedScore` `skip`); the app header logo charging in once per app open (SMIL, `LogoMark`
  `charge`, memory only; then #133's mark exactly); the zap on Create a room and GO; the lobby's charge meter (`ChargeMeter`, directly under the "{n} of 10 players" line, no label of its own, 20 px reserved); one
  lightning strike on GO (`RoundIntro`; never on Prepare to Duel). Reduced motion: no sparks, runs, strikes or
  count-ups, banners and the podium hero fade in still, sounds kept. Each screen's effects end when it unmounts
  (`useCelebrationScope`). celebrations-check (~2 min with its browser pass, `play13`; `--shots=<dir>`; drawn on a fixed clock, Mon 26 Oct 2026,
  `scripts/fixed-clock.ts`, as are theme-check, no-wrap-check, play-tab-shift-check and screen-bottom-check, so dated Play tab
  and Tournaments screens read the same on any day; the harness reserves the public card from the check's own schedule);
  `bun scripts/celebrations-perf.ts` measures the moments at 4× CPU slowdown. Screenshots:
  `screenshots/celebrations-oct-2026/`.
- **Quick wins before the beta** (23 Oct 2026, Prompt Q; display, docs and checks only, no stamps): Prepare to Duel
  (`DuelStart`) shows the gold `LogoMark` (cropped to its bolt, `viewBox` "6 0.5 16 33") where the old bolt grew, with the
  same zoom; thin branching gold-and-white lightning strikes behind it (`PrepareLightning.tsx`, `src/lib/fx/prepareLightning.ts`:
  ≥ 550 ms apart, so ≤ 2 a second, each gone in 260 ms, a dim gold brightening, none within 700 ms of the gold flash, a
  canvas clear of the home-bar strip, bolts built once per size); reduced motion or reduced effects: no strikes and the
  logo's static glow (prepare-lightning-check). Orbit, Breaker, Gemstone, Meteor and Tempo's icons paint their sprite's
  art at the icon's real size (`paintRocket`, `paintBrick`, `paintMatchupGem`, `paintStamp`, `paintNote`, the same
  painters behind the games' cached sprites, so in-game art is unchanged). Link previews: Open Graph and Twitter
  large-card tags in the root route's head from `LINK_PREVIEW` (`src/lib/brand.ts`, absolute on `APP_URL`, plus a canonical link per path, `canonicalUrl`; there is no
  index.html, TanStack Start renders the head), image `public/og-image.png` from `bun scripts/og-image.ts`
  (link-preview-check). app-shell-check waits out a cold dev server's reload before setup and repeats only the setup once
  on "Execution context was destroyed". The look rules (then `docs/design-system.md`, now `DESIGN.md`) and `docs/stale-code-report.md` (a
  report; nothing deleted).
- **Polish 1: game feedback, fonts and readability** (24 Oct 2026; display and sound only, no stamps; from the game
  look audit): arcade banners and pops on every world but Retro and Space draw in Archivo 800
  (`ARCADE_FX_DISPLAY_FONT`; "Fredoka"/"Nunito" were never loaded; the layer asks `document.fonts` for it once). The shared
  arcade layer has a miss moment (`misses` on each spec in `arcadeFxGames.renderer.ts`, read from the counters the sound
  observers use): a 200 ms faint red edge pulse (`ARCADE_FX_MISS_*`, edge only) and, where a point is given, a small puff
  (a pixel crack on Retro screens, painted once on its own cached canvas and blitted, so a game's own frame gets no
  extra pixel rects: snake-renderer-check counts them on Meteor's death frame); every active arcade game declares one; Gemstone's sliding gems are drawn inside the
  layer so the puff shows over them. Puzzles: Bang On's "Missed" plays `wrong`; Ascend's wrong tap gets the shared
  shake and red outline on the disc, a right tap a quiet `tick`; Interlock and Slider play `fx.onCorrect` for a word the
  player made (not words already on the board at mount). Readability (`polish-layout/readability.css`): puzzle HUD lines
  13 px / 600 on their 16 px line; Lookout letters 60 % of a cell (16–28 px); Bomb Defusal rules 14 px on 1.5;
  Cryptogrid keys 19 px, Clear/Next 16 px. arcade-fx-check proves the miss layer; `bun scripts/shots/miss-shots.ts
  --url=<origin>` draws the review frames (`screenshots/polish1-oct-2026/`).
- **Polish 2: the game frame** (24 Oct 2026; display only, no stamps; `DESIGN.md` "Game screens"): every
  game's live round (PhoneShell `play`) draws GameLayout's one 60 px header (`polish-layout/game-frame.css`,
  `GameFrame.tsx`) instead of the app's top bar and the old arcade row: the name and "{Category} · Practice / Round n
  of N / Daily" left, the 48 px timer ring centred (TimerBar), the score block (`FrameScore`: room total with place or
  opponent, daily total, practice "Best"), "?" and one sound button (MuteToggle `variant="frame"`) right; the arena
  starts directly under it (no 4 px gaps). Puzzles (`data-puzzle-play`) add the goal line (`GoalLine`, `frameGoal`;
  StageProgress games publish "Stage n of N" through `useGoalProgress`), the category gradient background, main's
  board layout exactly (never smaller; `BOARD_FILL` lifts the arena cap for Tally and Don't Break the Chain), the tray
  as its own layer hugging the board (`useBoardTray`, `boardBox` in `src/lib/boardBox.ts`) and a 52 px dock. The
  board-size check: `bun scripts/shots/frame-probe.ts --compare=scripts/fixtures/board-sizes-main.json` (every board at
  least main's size at 414×896 and 375×667, the tray within 24 px above and below).
  Toolkit for the category batches: `.gf-glass` and `gameToolkit.ts` (the unused well, glow, alert ring and
  ArcadeAtmosphere removed 7 Nov 2026). Tools: `bun scripts/shots/before-after.ts` (main beside the branch, `screenshots/before-after/`)
  and `bun scripts/shots/frame-probe.ts` (cut text, tray overflow, dock heights at 414×896 and 375×667).
- **Polish batch R: room and other screens** (25 Oct 2026; presentation only, no stamps;
  `docs/polish-batches/room-screens.md`, `src/polish-layout/room-screens.css`, the old design-system.md "Room and other
  screens"): every non-tab skinned screen (lobby, link join, round results, standings, podium and final, the
  answer reveal's chrome, daily and challenge screens, terms, settings, chat sheet, dialogs, first-time intro)
  takes the tab pages' look, gold only on the action that plays; one room footer row (`RoomFooter`: chat
  button and the main action; Disband / Leave in the header's "⋯" `RoomMenu`); intros draw the game frame's
  header (`bare` PhoneShell); ties shown with `tieDisplay.ts` (tie-display-check); one error layout
  (`ErrorState`) for the 404, room not found and challenge not found; `Wordmark.tsx` retired for
  `AppWordmark`. celebrations-off.json was re-recorded on the branch (switch set off).
- **Tab pages refresh** (26 Oct 2026; presentation and device storage only, no stamps; the old `docs/design-system.md`
  "Tab pages refresh", the design canvas's T-* boards): Play's first visit shows the first-time intro as a
  card (`IntroCard`, Play slot "intro", reserved by `PLAY_CARDS_BOOT` from the onboarding flag; its How it
  works opens the three panels; onboarding-check), the Next public game card says "Lobby opens in 1 h 25
  min" over a quiet "Opens 7:45 pm" until lobby time (`PUBLIC_CARD_H` 220), Today's dailies show Done with
  the score, Challenge a friend joins their panel, new icon tiles (`TabIcons.tsx`); Practice's chips are a
  4 × 2 grid, Recently played, category lists with a BEST column; Tournaments' results are titled from
  `publicGames.ts` with place discs, an empty state with the Discord button (`DISCORD_URL` in
  `betaConfig.ts`, hidden while empty); Profile's badge is the player's colour, and a new player sees Get
  started instead of zeros. Shots: `bun scripts/shots/tab-refresh-shots.ts` (`screenshots/tab-refresh-oct-2026/`).
- **Practice reveal, fitting reveals, Scrumper retired** (27 Oct 2026, from Joe's phone tests; display and room
  draw only, no stamps, no scoring or grading changed): practice has no separate points page after the answer
  reveal; the reveal (puzzles and arcade) stays up with small Back (the Practice list) and Play again (a new round of
  the same game) under it (`AnswerReveal` `onPlayAgain` / `onBack`, `data-practice-reveal-actions`; no countdown
  in practice). Rooms keep their timed reveal, round results and standings exactly. Every answer reveal fits its
  screen (`useRevealFit` in `AnswerReveal.tsx`): when the board and lines are taller than the space, the boards
  (outermost canvases, svgs and grids) are drawn smaller by a transform with a matching negative margin, down to
  half size, before the whole reveal shrinks (its lines never under 13 px); the reveal tray no longer runs past the
  content's end (its 10 px padding made fill-height reveals, the Logic ones, scroll and fade). Ballpark's line and
  Roundabout's crossword cells got the dark-glass pass (`batch-w-numline.css`, `batch-w-letterwheel.css`, live round
  only). Scrumper is retired (see the counts at the top).
- **Hero moments and tile icons** (27 Oct 2026; display, sound and device only, no stamps): the answer reveal's hero
  by this player's own stored score (`heroMomentFor` in `src/lib/fx/celebrations.ts`; lines `HERO_DANCE_SCORE` 190 and
  `HERO_GRAND_SCORE` 200 in `betaConfig.ts`): 150–189 the run as before; 190–199 `heroDance` (on from the left, dances
  `heroDancePose` near the left edge, off, 1.5 s); 200 `heroGrand` (a run, a leap back in the victory pose, a dance, off
  to the right, 3 s; its six gold fireworks dropped on 1 Dec 2026, Joe). A tap anywhere skips it (`skipCelebration`; a passive capture listener, so the
  tap still lands); reduced motion draws the hero still with a short glow (`HERO_STILL_MS`). Cues
  `shared.celebrate.heroDance` / `heroGrand` / `firework` reuse existing files. Every game's tile (`GameIcon`) is a
  small scene drawn with the game's own art: a few of its real pieces in a hand-made state (renderer painters for the
  arcade and engine games, the puzzle's own board components and CSS), defined in `scripts/shots/tile-scenes/<category>.tsx`
  (rules in `scene.tsx`: 104 px square on black, few bold pieces, no HUD, timers, buttons or UI words) and exported by
  `bun scripts/shots/tile-scenes.ts [types…] [--preview=<dir>]` as 208 px WebPs (`public/tiles/<type>.webp`, ~2–13 KB,
  the same bytes every build) plus `src/components/app/gameIcons/tileScenes.data.ts` (content hash on each URL); scenes
  import game art through plain `export`s added for them, nothing else changed in a game. The tile is black with a
  border in the exact `--category-*` colour (theme.css); the share card draws the same image. A game without a scene
  falls back to its line drawing (`conceptIcons.tsx`, today none). tile-scenes-check (~1 s) proves every active game has
  an image, hashes, sizes and the fallback. `arcadeIcons.renderer.ts` stays only for `scripts/shots/sharp-icons-shots.ts`.
  Contact sheet: `bun scripts/shots/tile-icons-sheet.ts` (`screenshots/tile-icons-oct-2026/`). celebrations-off.json was
  re-recorded (only the icon markup changed). **Re-run tile-scenes.ts after changing a game's look.**
- **Practice switch, arcade groups and tile backgrounds** (30 Oct 2026; presentation and device storage only, no
  stamps): the Practice tab has a Puzzles | Arcade switch under its title ("Puzzles 51" | "Arcade 21", counts from
  the registry through `practiceSideCounts`, `src/lib/duel/practiceSide.ts`; the side shown gold, remembered as
  `duelz-practice-side:v1`); search ("Search puzzles" / "Search arcade games"), Recently played, sections and Retired
  show only that side's games. Puzzles: the six categories (no Arcade chip). Arcade: chips three across (All games,
  Retro, Sports / Cards & Board over two, Action) and one section per group. Groups by registry id in
  `src/lib/duel/arcadeGroups.ts` (Retro #36E2F5 with a soft glow, Sports #4CC24A, Cards & Board #FF5C93, Action the
  arcade colour; tokens `--group-*`; the 11 new Sports and Cards & Board ids are listed and skipped until registered):
  browsing and arcade tile borders (`GameIcon` `data-group`, the share card) only; rooms, the room category picker,
  arcade rounds, the daily arcade and scoring keep Arcade as one category. **A new arcade game needs a line in
  arcadeGroups.ts** (practice-switch-check fails on an active arcade game in no group). Every tile's inside now
  echoes its game's screen (`scripts/shots/tile-scenes/backgrounds.ts`, painted under the scene into the same WebP;
  style rules in the old `docs/design-system.md` "Tile backgrounds" (now DESIGN.md); tile-scenes-check fails on a scene with no background).
  practice-switch-check (~1 min, headless Chromium); shots `bun scripts/shots/practice-switch-shots.ts` and
  `bun scripts/shots/tile-icons-sheet.ts` (`screenshots/practice-arcade-oct-2026/`).
- **The computer layout, chess.com style** (31 Oct 2026, `docs/desktop-layout.md`; presentation, input mapping and
  result recording only, no stamps, no game's world, rules, sim, scoring or grading changed): breakpoints in
  `src/lib/layoutMode.ts` (desktop: 1024 px wide and up with a mouse or trackpad; tablet: 700 px and up otherwise, pages
  in two columns, game screens exactly the phone's; phone: unchanged, every new slot renders null there, so its markup is
  byte-identical). PhoneShell marks `data-layout` and draws the 240 px rail (`AppRail`, replacing the tab bar and header;
  76 px on rooms and games), the 112 px banner slot on Play, Practice and Tournaments (`BannerSlot`, house promotions from
  `src/config/banners.ts`, never in rooms, rounds, reveals or standings), a tab page's 320 px right column (`aside`,
  `PageAside`) and a room's 380 px panel (`RoomPanel` through `RoomPanelSlot`: code, round progress by category, standings
  for 16 with playing / finished, chat between rounds). Practice on desktop: switch, search and chips in one row, games a
  3–5 card grid. **Every game declares a desktop mode** (`src/lib/duel/desktopModes.ts`, the registry's `desktop`; a new
  game needs a line): `wide` (puzzles, card and board games), `rotate` (Cue Ball only, Joe's call: the table and balls turned 90° clockwise in `ArcadeArenaSlot`'s rotor;
  pointers through `tapMapping.ts` `arenaPointer` / `arenaSize`; its HUD chips upright on the stage's `hud` strip, ball
  numbers and pop-ups counter-turned: **no text is ever drawn rotated**), `tall` (every other arcade game, upright: full height,
  scenery faded at the edges; Apex's world capped at 340×634 on desktop with its static backdrop, `maxWorldWidth`,
  for 60 fps, and its renderer skips near-grass bands the haze already paints, pixel-identical: racing-render-check). `DesktopControlsHint` shows the keys for 8 s. Every result records its input type
  (`src/lib/inputType.ts` → `input_type` on round_results, async_results, practice_plays, best effort; migration
  `20261031170000_result_input_type.sql` **applied**; it also redefines `restart_duel_room` so Play
  again's archive keeps `input_type`). Checks: desktop-layout-check (thirds,
  `play22`/`play23`), desktop-fairness-check (`play22`), `arcade-play-check --desktop` as arcade-play-desktop-check
  (halves, `play24`/`play25`); desktop-geometry-check proves the new columns. Shots `bun scripts/shots/desktop-layout-shots.ts`.
- **Shared screens batch** (3 Nov 2026; presentation, room setup, sound and input mapping only, no stamps, no game's
  play or scoring changed). *The answer reveal is its own screen* for every game (PhoneShell `reveal`,
  `data-reveal-screen`, `polish-layout/reveal-screen.css`): no frozen world behind the arcade reveal (ArcadeReveal's
  backdrop and scrim are gone), no app top bar (the reveal's header row has the sound button), a gradient in the
  game's own colours from its tile (`revealPalette.ts`, `revealPalette.data.ts` by `bun scripts/reveal-palette.ts`,
  every stop at least 7:1 under white text; **re-run it after re-exporting a tile**). The arcade chart is a snake in
  four rows on one 0–200 axis, each row a band of 50 and each bend the boundary (`arcadeChart.ts` `CHART_ROW_COUNT`,
  `chartOnBend`): no lines across, quiet labels, 0 and 200 at the snake's left ends, 50 and 150 by the right bends,
  100 by the left one, exactly 50/100/150 on the bend; taller (up to 360 px spare). *Categories*: High Rise back in Action, Bomb Defusal an Attention
  puzzle, and games in two categories (`src/lib/duel/alsoIn.ts`: a main category for counts, colours and the border;
  "also in" lists the game in one more Practice section and room pool, only when its main pick isn't also chosen,
  so Mixed counts Pull! once under Speed; `dealRoomRounds` never deals a game twice). Pull! (Speed) is also in
  Sports. Settings saved before keep reading as before (their picks are unchanged; High Rise now deals under Action).
  *Quick fixes*: the offline worker refreshes kept media whose bytes changed (`CONFIG.mediaHash`, SHA-256 per file;
  redrawn tiles such as Moon Climb's, Iron Wall's and Ringer's kept their first copy on phones with offline practice;
  offline-media-refresh-check); Iron Wall's crosshair 120 px above the thumb; Curl Champ's In / Out / Throw centred
  between the hog line and the near house (`CURL_TURN_ROW_TOP`, `ArcadeCanvasStage` `overlayBelowWorld`; the parity
  check's curlRev 4 exception follows it); Blockzone's soft drop ends on lift and on lock (`blockfallSoftDrop.ts`
  through the stage's new `discreteTick`; a flick's release used to send only the drop, so the sim's `soft` stayed
  on for every later piece; blockzone-soft-check). *Sounds*: Joe's `sounds-nov-2026` files for every Moon Climb, Iron
  Wall, Blockzone and Ringer slot in `docs/sound-cues/mapping-nov-2026.csv`, their four beds and Gemstone's
  `music_matchup.mp3` (the chiptune `music_matchup2.mp3` removed); voice lines `round8`–`round11` and five moment
  lines through `queueVoice` (never over another line; `src/lib/fx/roomVoices.ts`): `voice.newBest` (practice's New
  best, or a room run beating the device's best for the game), `voice.photoFinish` (the room's final top two 1–5 apart, only at the end), `voice.newLeader` (standings, first place changed hands),
  `voice.cleanSweep` (one player took every round), `voice.draw` (first place shared at the end, in place of
  `voice.tie` there). *Audit*: `screenshots/audit-nov-2026/` and `docs/audit/intro-reveal-text.md` (no text
  changed). New checks: reveal-palette-check, blockzone-soft-check, offline-media-refresh-check; arcade-chart,
  round-max, room-extras, reveal-marker, room-settings (legacy digest re-recorded: Bomb Defusal's move changes older
  rooms' category pools), category-pool, practice-switch, room-practice-parity and sound-batch6 updated.
- **Shared screens: intro, reveal, puzzle layout** (3 Nov 2026, Joe's audit of all 92 games, `screenshots/audit-nov-2026/`;
  presentation only, no stamps, no game's play or scoring changed). *Intro*: GOAL (22 px), the demo box at about 40 %
  of the height (`.round-instructions > .intro-stage`), HOW (15 px, brighter), SCORE as a short list (`scoreParts` in
  `PuzzleInstructions.tsx`: the same text a sentence a row), Ready; Wavefront's and Jaywalk's stills drawn by the game's
  own renderer (`ArtStill`). *Reveal*: the breakdown in plain words (`src/lib/duel/revealBreakdown.ts` and
  `RevealBreakdown.tsx`: no "→", one "·" a row at most, singular for one, lower-case units, penalties and the
  at-least-1 written out so the rows add up to the score, every row keeping its stored line in `data-line`); practice
  shows it open with "Your best" and no snake chart, rooms keep the chart behind a "See breakdown" button; "Who's
  ahead" only with more than one player; "Full clear!" once and only on a real full clear (`realFullClear`: a finish
  with the core part full); Flash, Bang On, Tenfall, Bonk, Mixed Signals and Pull! say "Finished" (`FINISH_ONLY_TYPES`),
  and the last four take the puzzle reveal (`PUZZLE_REVEAL_ENGINE_TYPES`, their stored breakdown under it); near
  misses read "7 left to pot", never "from the end"; the header has one speaker button (`MuteToggle variant="speaker"`);
  the hero keeps to a reserved strip above the score (`[data-hero-spot]`, a `HeroLane` in celebrationCanvas.ts). Puzzle
  reveals: one score line from the stored parts ("150 + 20 par + 30 speed"), the board grown into spare height
  (`useRevealFit`, up to 1.8×), and a Solution / Yours switch for the twelve side-by-side reveals (`SolutionSwitch`).
  *Colours*: one hue a game (`REVEAL_ARCADE_HUES` for arcade, each puzzle its category's colour,
  `REVEAL_CATEGORY_COLOURS`), deep at the top fading to near-black, white at 7:1 (`bun scripts/reveal-palette.ts`;
  reveal-palette-check proves one hue and one gradient per category). *Puzzle layout*
  (`src/polish-layout/puzzle-shared.css`): 12 px side margins, HUD and status lines in the UI font with even digits as
  pill chips, disabled actions grey (gold only when active). reveal-fold-check proves the breakdown's words. The snake
  chart draws straight on the reveal's gradient (no panel): a translucent white track (`CHART_TRACK_COLOUR`), every
  line, leader and dot over a thin dark edge (`CHART_OUTLINE`), quiet labels at 0.8 with a soft shadow (≥ 4.5:1 on
  every game's stops, reveal-palette-check); `bun scripts/shots/chart-gradient-shots.ts [types…]` draws the 16-player
  room reveal on any game's gradient.
- **Text pass: score text in plain words** (4 Nov 2026; text, the audit tools and checks only, no game's play or scoring
  changed, no stamps): every active game's intro SCORE line is one plain sentence of at most 90 characters (what scores,
  the bonuses by name, "Up to 200."), and its "?" help SCORE a list drawn a row a sentence (`scoreSentences` in
  `src/lib/duel/scoreList.ts`, `PuzzleInstructions` overlay `data-help-score-parts`): one line a part, "Part: how you earn
  it, up to N." (`scoreList`, `puzzleScoreList` for the finish puzzles; `stdHelp` / `stdHelpLines` in arcadeStandard.ts
  from each live spec part's plain `how`), then penalties, then "Total 200." No player text says "core", "features",
  "full at N", "units", "in thousandths", "A good run (100 points)" or history words (`SCORE_JARGON`, intro-score-text-check
  for every active game; checks read a part with `hasScorePart`). At most four intro HOW lines. The reveal reads stored
  lines in plain words at display time (`plainText` drops "(120 at 28)"-style targets and "full at N"; the folded room line
  is "142 points · distance 110 + bonuses 32", `revealSummary`); stat lines keep one "·" at most. The screenshot audit
  plays each arcade game with its skill-band bot's log at the Near-perfect level (`scripts/audit/botLog.ts` through the
  dev-only hook `src/lib/arcade/auditInput.ts`, dropped from production builds), ends puzzles on a solved reveal (the
  driver's solve, or a driver's full answer graded at the buzzer) and waits for "Stage n of" (Integer Pyramid, Brimful):
  `screenshots/audit-nov-2026-final/`, `docs/audit/intro-reveal-text-final.md`.
- **Design audit fixes** (7 Nov 2026, `docs/design-audit/INVENTORY.md`; presentation and room codes only, no stamps):
  *reduced motion*: every animated element ends visible with prefers-reduced-motion on; since the design
  foundation F1 merged (Joe's choice, 6 Nov 2026) the global rule also zeroes delays and leaves out four calm
  sequences, each with its own reduced-motion rule: the room moments' fades, practice's "New best" and the arcade
  results' headline (calm fades that end as their full versions do, at the same time) and Logic's solve glow.
  reduced-motion-end-check (~1 s, static CSS) proves the global rule, that exact excluded list, the calm fades'
  end state and time, and fails on any other animation that ends hidden unless it is a listed pure effect
  (`EFFECTS`, with reasons).
  *Room codes*: new rooms take four characters from the challenge codes' alphabet (`src/lib/duel/roomCode.ts`,
  no I, L, O, 0 or 1); everything that reads a code accepts four letters or digits, so older codes (JULZ
  included) keep working; `supabase/migrations/20261107120000_room_code_digits.sql` (**applied**) widens share_events' room-code check; without it the beta share event from a room with a digit in its
  code is refused by the old check (fire-and-forget, so play is unaffected). room-code-check (~1 s).
- **Design foundation F1: tokens and enforcement** (6 Nov 2026; presentation only, no stamps; `DESIGN.md`): every colour,
  shape, space and motion value lives in `src/design/tokens.css` as `--jz-*` (plus the category accents, arcade group
  colours and the 32 player colours as `--jz-player-N`, values unchanged), imported once at the top of `styles.css` with
  `src/design/utilities.css` (`.jz-cut-lg`, `.jz-cut-sm`, `.jz-stripes`, the type roles `.jz-title`, `.jz-section`,
  `.jz-score-m`…). The `--th-*` (theme.css) and `--ap-*` (app-pages.css) colours and fonts are aliases of the tokens (the
  F1 PR lists every nearest-token mapping); one font, Archivo (Saira, Manrope and "Duelz Mono" gone). Reduced motion
  (styles.css): every animation and transition jumps to its end, delays included, except the calm sequences with their
  own reduced-motion timing (room moments, practice's and the arcade results' fades, Logic's solve glow).
  **design-lint-check** (fast, ~1 s, `scripts/design-lint.ts`) fails on new hex/rgb()/hsl() colours outside tokens.css,
  Tailwind arbitrary values, non-Archivo font families, `--jz-*` defined elsewhere and new `@keyframes` ending hidden with
  no reduced-motion rule, in a change's added lines under `src/`; existing ones are printed as warnings with counts; game
  art (src/lib/arcade, canvas code) is excluded and puzzle boards' own art is warned, never failed; a deliberate exception
  takes `design-lint-ignore` on the line. It also proves `--jz-player-N` matches `PLAYER_COLOURS`. theme-check checks the
  token contrast pairs from tokens.css and the skinned screens on the new values.
- **Design foundation F2: shared components** (6 Nov 2026; presentation only, no stamps; `DESIGN.md` section 5):
  `src/design/components/` (import from `@/design/components`; look in `src/design/components.css`, tokens only):
  Button / ButtonLink (gold: the metal face on a solid 4 px `--jz-gold-ledge` inside the cut, drawn on `::before` so the
  focus ring shows; secondary; quiet; icon; `size` = the height), Panel / Row (`.jz-panel` / `.jz-row`, the old
  `.ap-panel` / `.ap-row` renamed), SectionHeader, Chip, Segmented, SwitchKnob, Input / CodeInput (wells, `--jz-well`),
  Sheet (vaul: drag to dismiss; the settings, room settings and chat sheets), Toast, Skeleton / SkeletonPage, LiveTag,
  GameTile, Nameplate, Medal and TabBar (one `TABS` list for AppTabBar and AppRail). Each has hover, pressed (0.97),
  focus-visible and a 44 px target; `/dev-design` (development only) shows every one in every state. **The old
  `.th-btn-*`, `.ap-btn-*`, `.rs-btn*`, `.th-input`, `.ap-input`, `.th-chip`, `.ap-chip`, `.rs-cat`, `.ap-switch`, `.rs-seg`
  and `.rs-switch` classes are deleted: use the components.** The shadcn files in `src/components/ui` are down to
  button, popover and slider (still used by puzzles and the sound popover). Focus rings show on any device with a
  keyboard, iPad included (touch-highlight-check: a tap leaves none, Tab shows one); `--screen-edge` stays #070709
  (not `--jz-bg`; the bottom, fill and play-screen checks compare against it). Checks find buttons by `data-variant`
  (share-check, theme-check's Ready). Happy-dom checks that draw a sheet need `MutationObserver` and `CustomEvent`
  on the global (Radix's focus scope under vaul).
- **Design foundation F3: game chrome** (6 Nov 2026; presentation only, no stamps; `DESIGN.md` sections 3 and 9):
  `--font-display`, `--font-body` and `--font-mono` (styles.css) are Archivo (`--jz-font`; `.font-mono` keeps
  `tabular-nums`); the Google Fonts load is Press Start 2P only (`GOOGLE_FONTS_CSS`, Retro game art). It uses F2's
  components (Button; Chip's non-interactive `status` variant, a 22 px label-and-value `<span>`, for every HUD pill). The intro (title, Goal / How / Score `.intro-label`
  and friends, the 3-2-1 `.intro-countdown-number`, Ready as the gold Button in its 52 px row), the frame header, timer
  ring, HUD pills (`HudPills` renders `Chip variant="status"`) and the answer and arcade reveals (Back / Play again / See breakdown as
  Buttons, `.reveal-*` type classes, `--reveal-text-2` for secondary text on the gradient) take `--jz-*` tokens; the
  backdrops' base is `--jz-bg` under the unchanged category tint, and the reveal palette is unchanged. Game art inside
  the play area is untouched; canvas art that names JetBrains Mono keeps it through a self-hosted `@font-face` for game
  art only (`src/lib/arcade/gameArtFonts.css`, asked for by `preloadGameArt`; DESIGN.md section 9's exception). Shots:
  `screenshots/design-f3-nov-2026/`.
- **Design foundation F4: brand and polish** (6 Nov 2026; presentation only, no stamps; `DESIGN.md`): *one wordmark*
  (`src/components/brand/wordmark.ts`): APP_NAME in Archivo 900 at 118 %, every letter white (`--jz-white`, capitals by
  CSS), then the bolt in flat `--jz-gold` (LogoMark; both halves one path, `LOGO_PATHS.bolt`, so no seam), on the
  header, the share card (a canvas face pinned to 900 / 118 %, `loadWordmarkFace`), the link preview and the update
  overlay (`AppWordmark still`). The canvases and asset scripts read the brand colours from `logoGeometry.ts`
  (`BRAND_GOLD`, `BRAND_INK`, `BRAND_TEXT_3`, `RING_GOLD`, `cssGradientLine`), mirrors of the tokens. `bun
  scripts/brand-icons.ts` draws the app icons (the black bolt on the ring-gold metal, `--jz-gold-metal` at 165°), the
  solve burst's logo (`public/icon-512.png`: the bolt in the ring-gold metal on `--jz-bg`) and the iPhone launch
  screens (`APP_SPLASHES`, `public/splash/`, the gold bolt on `--jz-bg`, linked as `apple-touch-startup-image`, not kept
  offline); `bun scripts/og-image.ts` the link preview; the manifest's background and theme colours and the
  theme-color meta are `--jz-bg`. The share card's gold and black are the tokens (background `--jz-bg`, gold text
  `--jz-gold`, gold fills and the first-place disc the ring-gold metal, text on gold `--jz-on-gold`). Copy: player-facing
  strings use ’ “ ” (the mechanical pass from `docs/design-audit/strings.csv`; the bomb bank's stored rule text and dev
  messages left alone). Press states: `.jz-press` (`src/design/utilities.css`, on the shadcn Button) and one rule for
  every other button in app and game chrome sink to 97 % over `--jz-fast` with the `scale` property (never in game
  art: `data-skin-off`, `data-game-arena`, `data-game-stage`); `.press` and its skin overrides match. brand-assets-check
  (~1 s) proves the mirrors, the wordmark's sources and every image's size; review images
  `bun scripts/shots/brand-f4-shots.ts` (`screenshots/brand-f4-nov-2026/`).
- **Design foundation F5: approved art** (6 Nov 2026; presentation only, no stamps; `docs/art/README.md`, DESIGN.md
  section 5 "Reward art"): the metals, inks and glow are tokens (`--jz-metal-*`, `--jz-ink-*`, `--jz-glow`,
  `--jz-art-*`); `src/design/art/` holds Emblem, Trophy, Badge and the medal art, ported line for line from
  `docs/art/source/gen.py` (`markup.ts`, colours through var()); `Medal` (same name and API) draws the medal art for
  1st–3rd (no numbers, "=" tag on a shared place, "1st"/"Joint 1st" labels), and the share card draws it as an image
  (`loadCardMedals`). **Captain Joulz** replaces the hero skin in `src/lib/arcade/hero.renderer.ts`: `drawCaptain` is
  hero2.py variant '4' in canvas primitives, gold on SVG's objectBoundingBox gradient; the celebrations build the
  figure from the approved ready, run and win poses (`CAPTAIN_POSES`, captain-poses.json), interpolating joints
  (victory = win, run = run with limbs trading places, dance = ready ↔ win arms); the games' HeroPose joints are
  retargeted onto the same body (shoulders and hips from the torso, elbows and knees solved near-straight, helmet by
  head radius, fists and short boots, the cape as wide as the old one), the small figure (< 40 px) flat gold without
  fine detail; Moon Climb's ninja gear stays an overlay. Hit boxes, sims, timings, seeds and scores are untouched.
  art-check (~3 s, no browser) proves the 17 reward SVGs byte for byte, the metals, the poses, the canvas captain
  against the approved SVGs (pixels), every game pose no bigger than main's figure
  (`scripts/fixtures/hero-bounds-main.json`, `--record=<main checkout>`) and the Medal. The Roofbound, Grappler and
  Moon Climb tiles are re-exported. Shots: `bun scripts/shots/captain-shots.ts [--old=<main checkout>]`,
  `bun scripts/shots/art-gallery-shots.tsx` (`screenshots/art-f5-nov-2026/`); `/dev-design` shows every piece.
- **Icon swap** (7 Nov 2026; presentation only, no stamps; `DESIGN.md` section 6): the approved Joulz icons
  (`docs/icons/svg/`, `names.json`, README) drawn by `Icon` in `src/design/components/` (`name`, `size` 18 / 20 / 22 /
  24, `tone` a token, decorative unless `label`), inlined from `src/design/icons/icons.data.ts` (built by
  `bun scripts/icons-build.ts`; **re-run it after changing an SVG**), every icon on `/dev-design`. The tab bar and
  rail (outline in `--jz-text-3`, `-on` in `--jz-gold` when current), headers, the game menu (sound / music / help rows),
  sheets' ✕, chat, share, calendar, lock, back, search, settings, ticks and the expand carets use it; a 16 px slot
  keeps its footprint with `-m-px` round an 18 px icon. `lucide-react` stays where the set has no icon yet (list in
  DESIGN.md) and in game boards. icons-check (~1 s) proves the data file, the drawings, the component and that no
  replaced stock icon returns to app chrome. celebrations-off.json re-recorded (only svg markup changed). Shots
  `bun scripts/shots/icon-swap-shots.ts` (`screenshots/icon-swap-nov-2026/`).
- **Icon swap 2** (7 Nov 2026; presentation only, no stamps): the second set (`chevron-right`, `chevron-down`, `more`,
  `send`, `expand`, `collapse`, `add-home`, `challenge`, `announce`, `rejoin`, `external`, `offline`) replaces lucide's
  ChevronRight, MoreHorizontal, Send, Maximize2 / Minimize2, SquarePlus, Swords, Megaphone, DoorOpen, ExternalLink and
  CloudOff, and `timer` / `calendar` replace PendingClock's Clock3 and Tournaments' empty-state CalendarDays, in app
  chrome (icons-check's replaced list holds all 13); every icon keeps its size and position (slots outside 18–24 px
  set their old size inline; `Icon` passes `data-*` through). lucide-react stays for game boards only.
- **The navigation frame** (phase 2 step 1, 14 Nov 2026; `docs/design/style-guide/`, review `docs/design/nav-review/`;
  presentation only, page contents unchanged): `TABS` (`src/design/components/TabBar.tsx`) is Home · Games ·
  Tournaments · Shop (its switch) · More, the art kit's 3D icons (`src/components/nav/NavArt.tsx`, WebP 1x/2x/3x in
  `public/nav/` from `bun scripts/nav-art.ts [--check]`, ~100 KB); the ids keep their old names (`play` is Home `/`,
  `practice` is Games). No Play or Profile tab: the gold Play bar (`PlayBar`, Home and Games only, opens Home's play
  section) and the avatar top left (`AvatarButton`: Profile for an account, the save-your-progress sheet for a guest).
  More (`/more`): Profile, Friends, Leaderboards · Challenges (Games, scrolled to the list), Daily · Joulz Plus (Shop
  on), Settings, Support. Tournaments is always a tab: players without tournaments (the hub's `open`) get a
  coming-soon page that lists scheduled public games where any exist. The rail (`AppRail`) on computers and sideways
  tablets (`useNavPlacement`), compact in rooms and games on a computer; tab bar on phones and upright tablets. Back:
  one screen at a time, and from a main tab to Home before leaving (`useHomeBeneath` puts Home under a tab opened
  directly). The launch screen (`LaunchSplash`) shows only until hydration. New `--jz-*` tokens sit beside today's
  (none changed); the light theme (`<html data-theme="light">`, no setting yet) reaches only `.jz-nav`. nav-check
  (headless Chromium) proves it; the screens are `NAV_SCREENS` in theme-check and no-wrap-check at every size and the
  sideways tablet (`NAV_SIZES`).
- **Retired games out of the app** (13 Nov 2026, Joe's rule; Retirements session): `RETIRED_TYPES` (catalogue.ts) is the
  one switch, now 23 games (Eagle Eye and Tally since 14 Dec 2026, Joe's decision with the Attention redesign; the nine of 13 Nov 2026: Mixed Signals, Gradient, Turntable, Blackout, Bang On, Slice, Ringer,
  Swish, Flightpath). A retired game is never offered, dealt, played or counted: `isPlayable(type)` is asked by Practice (no
  Retired section, search, Recently played, Warm up, `?game=`), the practice deal / grade / pack / queued-grade server
  functions (a retired game is refused: "That game isn’t available any more."; a queued run is rejected `retired`), offline
  packs, Practice challenges (`challengeLive`), recorded rated runs (`recordedRefusal` "retired"), the Plus Daily archive
  (a day that included one is hidden, `holdsRetiredGame`; since 1 Jan 2027 the games in `ARCHIVE_OPEN_TYPES` keep their days until they age out), friend challenges (none made from such a room; an open one
  holding one reads as closed, `retiredClosed`), the shop's daily pool and Customise (`forRetiredGame`, a retired game's
  skins and themes; owned ones stay owned; bundles are the Cosmetics session's), the star total (`STAR_TOTAL_MAX` = live
  games × 3, 249; `starCounts`), the gems (Diamond is every live star) and the badge facts. In SQL the server keeps a
  mirror, `public.game_retirement` (`20261117300000_retired_games.sql`, synced by `syncRetirement` in
  `src/lib/data/retirement.server.ts`), read by `practice_star_total`, `practice_gems_for` and `badge_facts`. Nothing is
  deleted: stars, bests, completions, owned items, results and history stay, and history still names the game (display
  only). retirement-check (~30 s, PostgreSQL) proves it all and the bring-back. Same day: Minefield moved to Logic on
  `minesRev 2` (20 mines, `arcadeRun`, Speed full by 37 s; docs/arcade-standard/minesweeper.md; minefield-logic-check) and
  Tenfall to Speed (category only).
- **The Games pages** (phase 2 step 3, 14 Nov 2026; presentation and routing only, no stamps, scoring, stars, bests or
  offline packs changed; review `docs/design/pages-review/games/GALLERY.md`): the Games tab (`/practice`,
  `src/components/games/GamesCatalogue.tsx`) is the catalogue: "Games" with the star total and a search button (names
  only) in the header, chips (All, each live puzzle category, each live arcade group, `gameMeta.ts` `catalogueShelves`)
  in place of the Puzzles | Arcade switch, a hero (the game of the day, `src/lib/duel/gameOfTheDay.ts`: worked out on the
  phone from the UK date, the same for everyone; the Daily Puzzle's own games can't be read by a phone), and a grid of
  `GameTile size="card"` tiles (2 columns on a phone, up to 5 wider) each in a `[data-practice-game]` wrapper with its
  offline mark or pending clock and its best for screen readers. No challenges on the catalogue. **A game's page** is
  `/practice?page=<id>` (`gamePageHref(id)` / `gamePageLink(id)` in `src/lib/nav/gamePage.ts`, the one helper every link
  to a game uses; `GamePage.tsx`): art, name, tag, time limit, best, stars, the intro's goal and how-to lines, that
  game's challenges (`ChallengeRows.tsx`, Joules only where the pass is on) and Play, which deals and opens RoundIntro
  already in its 3-2-1 (`load(type, true)`; Play again does the same; Joe, 14 Nov 2026; RoundIntro unchanged). A
  `/practice?game=<id>` link still opens the full intro with Ready (checks that judge the intro use it,
  `practiceGameUrl` in `scripts/practice-side-lib.ts`; `playFromCatalogue` goes tile → page → Play). **Challenges**
  (`src/routes/challenges.tsx`, More → Challenges): done count and bar, In progress | New | Done | Friends (no counts on
  the tabs), grouped by game, each game's name opening its page; Friends is `YourChallenges variant="tab"` (Profile's
  former list; with none, one line and a Challenge a friend link, `CHALLENGE_A_FRIEND`, today `/challenge` until `/rooms`
  exists). On a phone the catalogue's chips are one sideways-scrolling row (`data-scroll-x`, edge faded); tablets and
  computers wrap them. PhoneShell `railTab` draws the full rail on these pushed pages. Screens:
  `scripts/screens/games.ts` (theme-check in sixths, no-wrap-check in elevenths); shots `bun scripts/shots/games-shots.ts`.
- **Tournaments, Leaderboards and Daily pages** (phase 2 step 3, 14 Nov 2026; `docs/design/style-guide/` list mockups,
  review `docs/design/pages-review/tournaments/GALLERY.md`; presentation only, no server, scoring or stamp change): the
  hub (`TournamentHubSections`) is two views on a segmented control, Upcoming (live events as hero cards, the week as
  list rows: the event's art-kit icon, name, pick · entry · players, the time on the right, the bell for accounts) and
  Your results (entries, then public-game results); both views are in the markup, the other `hidden`. The Category Cup
  and the Championship stay hidden while their switches are off (`kindShown`). Event pages: a cut hero card, the
  boards' top three as compact cards side by side at every size (`PlatePodium`: 2nd · 1st · 3rd, 1st raised, the mini
  card, name, medal and points; a hidden player a plain disc that opens nothing; Joe, 14 Nov 2026), then the
  NameplateStrip rows from 4th (`splitPodium`, nobody twice), prizes with medals, the rules as a row; the main
  Leaderboards page keeps its full-card podium. Leaderboards: a board picker (`BoardPickerButton`: a sheet on phones and
  tablets, the `data-board-side` list beside the board on a computer) holding the Joulz Rating, Puzzles, Arcade, the
  Daily top 100 and the eleven category boards (`/leaderboards?board=<category>`); Profile's `CategoryBoards` is
  unchanged. The Daily page: a cut hero card per kind and your line (`DailyYou`); the Daily archive's rows one
  secondary button each. Art: `bun scripts/tournament-art.ts [--check]` (tournament-art-check) cuts the art kit to
  `public/tournaments-art/` (`TournamentArt`, `KIND_ART`). Styles `src/polish-layout/tournaments-pages.css`. Screens:
  `scripts/screens/tournaments.ts` (`TOURNAMENT_PAGES_SCREENS`, dark and light at every size; harness modes
  `tournament`, `tournamentrules`, `dailyarchive`); theme-check in sixths and no-wrap-check in elevenths.
- **The games foundation** (phase 2 step 4, 15 Nov 2026; `docs/design/game-fx/README.md`, gallery
  `docs/design/pages-review/game-frame/GALLERY.md`; presentation and input mapping only, no stamps). *Effects kit*:
  `gameFx(kind, element, options)` in `src/lib/fx/kit.ts` (tap, pickUp, drop, slide, pour, match, wrong, combo, countUp,
  nearMiss, win, newBest, stars; transform and opacity only, shared sounds through playSound, haptics only through its
  one call site; reduced / lite / calm variants), React pieces in `src/components/fx/GameFx.tsx`; **family sessions use
  these, never a second kit**; fx-check. *Game timer*: the player's choice, Settings → Appearance → Game timer (Bar, the
  default: a gold bar with no seconds until the last 10 s, red then; Ring; Chip; `gameFrameConfig.ts`, `useGameTimer`;
  every look keeps the 60 px header and the timer's accessible label; game-controls-check).
  *The arena* (`src/lib/gameFrame/arena.ts`): a computer's or a sideways tablet's (≥ 1024 px) live round has no header;
  its timer, score, best, stars, the board's progress and status pills (hidden on the board, so each number shows once),
  goal, practice's next challenges, menu and Controls tab are portalled once into the side panel (`ArenaGamePanel`; the
  top of the room panel in a room); on a phone a puzzle's board and controls sit together at the bottom
  (phone-gap-check); the identical world at the largest uniform scale (arena-world-check). *Controls*:
  `src/lib/gameControls.ts` (schemes per game, chosen from the game menu, the Controls tab and Settings; input mapping
  only; game-controls-check). The reveal's verdict row is the shared result card (`reveal-result`) with practice's
  stars and new best (`RevealPayoff`).
- **The effects pass** (15 Nov 2026, `docs/design/effects-pass/README.md`, gallery
  `docs/design/pages-review/effects/GALLERY.md`; presentation only, no stamps, RoundIntro's behaviour and timing unchanged):
  Prepare to Duel's players' mini cards arriving (`DuelLineup`) and a richer build-up; five round-title backdrops in turn
  (`ROUND_BACKDROPS`) with the round's numeral behind the title and a bigger final round; a small, freshly built strike on
  each of 3-2-1 (`countdownStrike`, every strike varied); one entrance for the reveal and results screens
  (`useMomentEnter`) and a page fade; the kit's moments on badges, pass level-ups and claims, season rewards, challenges,
  tournament results, new trophies and the rating count-up (`useAppMoment`). New overlay parts are `rich` (celebrations on,
  full effects) and listed in reduced-motion-end-check. Also: the phone status panel above a puzzle's board (`PhoneStatus`,
  phone-gap-check), the room's finished strip below the timer bar, the reveal heading from `revealHeading.ts` ("Your
  answer" / "The solution" / "Answer and solution") and compact shared reveal rows on short phones (`SHORT_REVEAL_QUERY`).
  app-moments-check (~1 s).
- **Stage 4 PR 4.1: the reveal meter, LiveWord and StageBackdrop** (30 Nov 2026; display only, no stamps, no server
  change; Joe's gallery v7, stage 8's backdrop spec). *The reveal meter* (`src/components/results/ArcMeter.tsx`, rules in
  `src/lib/results/meter.ts`): a fine gold 270° arc on 0–200 drawn to the stored score round the reveal's own score
  element (the one `data-reveal-score`), faint marks at 150 and 190, the ★ at 175 and 200 in practice (plain marks in
  rooms and the Daily), the best as a cyan dashed mark (practice's best; a room's from `arcadeRoomBest`), and one line:
  "N off a star" only from 165 to 174 in practice, "N off your best" within 10 elsewhere. Arcade reveals draw the full
  arc (a room's folded reveal fits it down to 88 px so the chart keeps its height). **Puzzle answer reveals** draw it
  inline (`ArcMeter inline`, 1 Dec 2026, Joe's hard rule that nothing makes a board smaller): a small dial in the verdict
  row where the score line was, drawn out of the row's flow at its height (`data-has-meter`, the row keeping the score
  line's 30 px minimum), its `StoredScore` number small inside (the `InArcMeter` context, "points" for screen readers),
  so every answer board lays out exactly as before: answer-board-size-check (headless Chromium, ~5 min) measures every
  active puzzle's room answer board and stage at 375×667 and 390×844 against main's
  (`scripts/fixtures/answer-board-sizes-main.json`, recorded on main e295fed3 with `--record`). Static here: the charge,
  tier words and bars arrive in PR 4.3. *LiveWord* (`@/design/components`): light runs
  through the letters, then soft gold pulses, then rest (reduced motion: a fade; Battery saver: no crackle); its crackle
  is lane C's `crackle.ts`; DESIGN.md hard rule 5's one named exception to "no gradient text". *StageBackdrop*
  (`@/design/components`, `src/design/backdrop.css`, the six `--jz-stage-*` tokens): spotlight, depth and versus modes,
  one warmth 0–1 easing over 450 ms (quarters under reduced motion and Battery saver, which also drops the vignette);
  PhoneShell draws it inside `.screen-background` (so the home-bar strip stays on top): the spotlight from its `backdrop`
  prop (round results 0.25, standings 0.3, set in the room route) and the depth on every answer reveal. Stage 8 reuses
  both. results-meter-check (~1 s).
- **Stage 8's show kit** (PR 1, 1 Dec 2026; Joe's plan v5, gallery https://claude.ai/artifact/NdVpuDuF3d2quVYN5Pig3D; display
  only, no stamps, no server change): `src/components/moments/show/` (`GoldRule`, the hairline drawn from its centre;
  `CardArc`, stage 1's Arc struck once, then dimmed to a third; `CardSlot`, where a player card stands and how it arrives:
  slide left / right or drop, each settling 2 px, never a bounce, the motion on the slot's outline so stage 6's card
  carries over; `blank` for names last, `nameDrop` for a name landing on a blank), styles `src/design/show.css` (every
  arrival a fade in place under reduced motion). `src/lib/fx/showTimings.ts` is the one timings table: the versus screen
  inside today's 6.0 s Prepare to Duel, the lineup (80 ms a card), and the winner reveal and podium as one scene with names
  last and no stakes step (`scenePlan`, `winnerRevealMs`: 2 players 6.3 s, 3 8.2 s, 6 9.55 s, 16 10.0 s; a close finish,
  the photo-finish rule's 1–5 apart, +1 s). Nothing reads `winnerRevealMs` until PR 3 switches the server and the room
  to it. **Every tier word is in `src/lib/words/tiers.ts`** (combo callouts, result tiers, rating tiers; their names are
  under review): lane C's milestones and W3a's tiers read it; never type a tier word anywhere else. Uses stage 4's
  `StageBackdrop` and `LiveWord`; builds no background of its own. show-kit-check (~1 s).
- **Stage 4 PR 4.3: the reveal sequence, tiers and living words, with the puzzle reveal's opening beat** (1 Dec 2026;
  display and sound slots only, no stamps, no server change; the gallery's playable reveal and Joe's approved frames).
  ONE timeline table, `src/lib/results/timings.ts` (`sequencePlan(score, surface)`, `valueAt`, `tierAt`): arcade reveals
  charge the arc from 200 ms over min(1,400, 600 + score × 4) ms, holding 140 ms at each tier mark passed below the
  score, then settle (1.03 → 1) and glide the chip in 260 ms after the landing; puzzle answer reveals are its puzzle row
  (550 ms with 70 ms holds, the word at 550, the glide 750–1,050). Tiers in one file, `src/lib/results/tiers.ts`
  (Charged 150, Supercharged 175, Overload 190, Lightning 200); the top tier's glow from lane C's pieces only
  (`tierGlow.ts`: `edgeFlash`, `edgeHold`, the Surge motif); stings `shared.tier.*` (manifest, `url: null` until Joe's
  files). The arcade reveal plays it through `useRevealSequence` (`ArcadeReveal` `sequence`); the puzzle reveal through
  the fixed overlay `OpeningBeat.tsx` (`openingBeat.ts`), which glides into #547's dial while the board rises at its
  full size (`data-beat` on the reveal: opacity only until the glide, so the board lays out at its final size from the
  first frame; answer-board-size-check unchanged). One decision in `AnswerReveal`: celebrations on, a fresh reveal (not
  reopened), no reduced motion or Battery saver, not under automation unless the page sets
  `__DUELZ_ALLOW_REVEAL_BEAT__`, and in a room the landing (arcade) or the whole beat (puzzle) plus a second left; a tap
  skips. The Captain's run and dance give way to the tier moment on a reveal that plays it (his 200 lap stays, after it).
  `__DUELZ_REVEAL_BEAT_AT__` holds the clock for checks and frames (never in production). reveal-beat-check (headless
  Chromium, ~1 min); frames `bun scripts/shots/opening-beat-shots.ts` (`screenshots/stage4-pr43-dec-2026/`). The bars
  ticking up arrive with 4.2.
- **Stage 12 PR 1: game motifs and the identity slot** (4 Dec 2026; presentation and data only, no stamps;
  `docs/design/game-motifs/README.md`, plan `docs/stage12-game-identity/` on `claude/trusting-turing-fbuu3a`): one solid
  motif for every active game (set B, 24 grid, fills only: `docs/design/game-motifs/motifs.py` → `svg/` → `bun
  scripts/game-motifs-build.ts` → `src/design/game-motifs/motifs.data.ts`), drawn by `GameMotif` (`@/design/components`)
  in `--jz-motif-<family>` (the family colour on dark and on game screens, a deeper ink on light pages), in nine places
  (score bug, round title, intro, reveal header, standings, round results, game page, the Daily results'
  round list, Home's featured game), none growing a box; the share card keeps each game's tile picture. `GAME_IDENTITY` (`src/lib/gameIdentity/`, data in
  `games.data.ts`) is the one slot each family PR fills: motif, family, finish (a pointer to the existing payoff, or the
  gap), the perfect moment's name (`src/lib/words/moments.ts`), the feel line, the two silent sound slots
  (`<game>.signature`, `<game>.finish`, `url: null`, `docs/sound-cues/stage12-elevenlabs.md`), Overcharge and Joe's note.
  **A new game needs a motif (motifs.py, then the build), an identity entry and a moment name.** No "Game over" headline in
  any player string (the room panel says "All rounds played", Pinball's lost-every-ball line "RUN BANKED").
  game-motifs-check and game-identity-check (~2 s each, no browser). On tiles (T1) the motif goes in the name row, right
  of the name (Joe, 4 Dec 2026; `docs/design/game-motifs/tile-mockup/`).
- **Stage 12 T1: the v5 tiles and the tile frame** (4 Dec 2026; presentation only, no stamps; `docs/design/tiles-v5/`):
  the 51 games in a puzzle category redrawn to Joe's approved v5 style by one light rig in the tile pipeline
  (`scripts/shots/tile-scenes/v5.ts`, used by `bun scripts/shots/tile-scenes.ts`: the category's lit field, or the game's
  own world for Bonk, Tenfall and Pull!; a window onto each scene (Joe's choice C, 4 Dec 2026) from a whole row of pieces
  down to just above the stars (px 63), its last row of letters or numbers ending there and plain board running on,
  fading into the band (`cut` ends a scene before its next row of glyphs), clipped to the scene's width; contact shadows; a grade; a spotlight and vignette;
  per-game `hero` CSS, Gridlock's champagne car). Each v5 tile's small-crop centre is written to `TILE_V5_SPOTS`
  (`tileScenes.data.ts`); GameIcon draws a v5 tile (`data-tile="v5"`) with the fine light edge and no coloured border,
  and below 100 px its art alone, 1.3×. GameTile's card is the live v5 frame: the band (a dark gradient over the bottom 60 % the picture fades into), the stars
  above the name, the name in Archivo wdth 125 / 800 capitals with the game's motif just after its last word (bright
  family colour in either theme), fitted by `TILE_NAME_STEPS` (one line down to 80 %, then two balanced lines, then two
  a little narrower; never three, never under 10 px, never clipped or "..."), long words breaking at
  `TILE_NAME_BREAKS` (a drawn hyphen; **a new game whose name has a word of 9+ letters needs a line there**,
  tile-frame-check). The Games page's game of the day breaks the same words (`softBreaks`). Stage 12 T2 (4 Dec 2026): the 32
  arcade tiles drawn the same way on their own worlds (`ownWorld`), Breaker in its own bricks, High Rise warmly lit, Cue
  Ball at a slight angle (`rotate`); an arcade v5 tile keeps its group (`data-group`) but draws the shared frame (no group
  border or glow). tile-frame-check (~1 s); contact sheet
  `bun scripts/shots/tile-v5-sheet.ts`, app shots `bun scripts/shots/tiles-v5-shots.ts`.
  **Re-run tile-scenes.ts after changing a puzzle's look or the rig.**
- **Stage 10: the tab pages** (3–6 Dec 2026; plan on `claude/great-davinci-3ua1s7`, `docs/stage10-tab-pages/README.md`,
  gallery https://claude.ai/artifact/PJUgdLRR5HpZbezvw9Tu1V; ten PRs; DESIGN.md section 8 "Tab pages" has the patterns
  and section 2 Joe's named colour exceptions). The tabs are Home, Games, Compete (id `tournaments`), Shop and You
  (Profile). No gameplay, scoring, stamp or timing change in any of them.
  - *10.1 Home's today's three* (#561): Daily Puzzle, Daily Arcade and Featured (the game of the day) as three equal
    cards, each keeping the dailies' glow, a cyan tick when done today, the streak flame on the Today line (Featured never
    lights or breaks it); rules `src/lib/home/todayThree.ts`; `featuredTodayFn` (`src/lib/home/featuredToday.functions.ts`)
    answers whether the caller has a counted play of today's game; the Daily Puzzle art is a rendered jigsaw of the logo
    (`scripts/home-jigsaw/jigsaw.py`, cut by `scripts/home-art.ts`). home-today-check; screens `scripts/screens/home-s10.ts`.
  - *10.2 Home's adaptive hero* (#565): one 244 px banner with one gold button, the first state that applies
    (`src/lib/home/heroPriority.ts`: your room playing, a friend's challenge, a live event you've entered, ranked play,
    pick up where you left off, new here), drawn from its last state from the first frame and moving only once every
    source above it has answered (6 s at most); never the game of the day (Featured has it); the shared last-room lookup
    `src/lib/home/lastRoom.ts`. home-hero-check; screens `home-s10-hero.ts`.
  - *10.3 Games' moods* (#593): Game of the week as the hero (`src/lib/games/gameOfTheWeek.ts`, the same for everyone from
    the UK week), Close to a star and Not tried yet (`personalShelves.ts`), eight mood shelves holding every active game
    once (`moods.ts`; **a new game needs a mood**), All with the Puzzles | Arcade switch by category or group; the game of
    the day skips the week's game. games-moods-check.
  - *10.4 Compete* (#603): the standing (`src/components/compete/StandingPanel.tsx`: the rated ladder where rated play is
    open, else a calm panel with today's best Daily place), the tier's wash (`compete.css`, `washTier` in
    `src/lib/compete/strip.ts`; every line in the panel at 4.5:1 or more), the Tournaments strip (`TournamentsStrip.tsx`)
    or one calm "Tournaments open soon" card, then stage 7's boards untouched. compete-strip-check.
  - *10.5 You* (#621): the card at page width with a quiet Customise, the lit trophy shelf, badges four across with the
    nearest unearned filling the row (`src/components/you/YouBadges.tsx`, rules `src/lib/you/you.ts`), stars by game by
    family (`YouStars.tsx`). you-page-check.
  - *10.6 the brain profile* (#628): Brain profile (puzzle families) and Game profile (arcade groups) as a radar and
    compare bars in family colours, unscored families faint; your scores worked out on the phone from practice progress,
    the UK medians from an hourly snapshot (`supabase/migrations/20261205120000_brain_profile.sql`, `brainMediansFn`, only
    medians with 20+ players; Worker task `you:brain-profile`). brain-profile-check.
  - *10.7 Home's rival line* (#643): one line naming a friend just ahead, else a near player, through the boards' own reads
    and privacy (never a non-friend under-18, an opted-out, blocked or deleting account, or a guest); today's Daily while
    `RATED_PLAY_FOR_EVERYONE` is off, the Joulz Rating once on; the nudge shows the friend's score
    (`20261205130000_rival_line.sql`, `src/lib/home/rival.server.ts`). rival-line-check.
  - *10.8 the Shop* (#657): this week's set (every item shown, its items' total struck through: the only struck-through
    price, shop-pages-check), Today's four, a Legendary shelf and one sideways shelf per kind holding every item on sale
    (`src/lib/shop/shelves.ts`: sellable, not withdrawn, not for a retired game), the themed sets; **every shelf item is
    buyable any day** (Joe's question 21; `buyItem` refuses anything else as `not_for_sale`); any card opens try-on first
    (`TryOn.tsx`: card art, frames, name colours and finishes on your own card, anything else large). The podium try-on
    waits for stage 8 PR 3. shop-tryon-check, shop-check's "shelves" section.
  - *10.9 the game page as a poster* (#662): the game's stage 12 scene photographed five times larger
    (`public/posters/<type>.webp`, 1,040 px, `TILE_POSTER=1 bun scripts/shots/tile-scenes.ts`, `posterArt.data.ts`;
    **re-run it after re-exporting a tile**) edge to edge at the top as the page's shared element (`PosterArt`), its motif,
    family, seconds and name over a dark fade (`data-skin-off`: dark in either theme; Back and "?" sit over it from
    outside, so they keep the pressed sink); under it a light wash of the game's family colour (`--gm-wash`), Best and
    Stars, the four levels as pips, the level line in words, How to play, Challenges, and one gold Play, sticky at the
    foot. Posters are not in the offline download (`keepPublicFile`); with no signal the tile shows. game-page-poster-check.
  - *10.10*: these docs. Each PR's frames are in `screenshots/stage10-*-dec-2026/`.
- **Journeys fixes** (11 Dec 2026, `docs/audit-dec-2026/journeys-and-bugs.md` B2–B17; presentation, words and device storage
  only, no game's rules, scoring, deal or stamp, no stored data): a failure is no longer told as something else.
  `LoadFailed` (`src/components/app/LoadFailed.tsx`: Captain Joulz, a title, one line, Try again, Back home; never an
  error's text) is the one "it didn't load" screen: the Daily's first call, a room link's preview, a one-game and a
  friend-challenge link's lookup (`limited` on the server's refused-lookup answer, `OneGameInfo` / `ChallengeInfo`),
  Badges (`BadgesState.failed`) and the Daily archive; a practice deal that fails with a connection says "Couldn’t get a
  {game} game" with Try again (`noticeRetry`), never "not saved for offline play". `plainFailure`
  (`src/lib/net/failureText.ts`) shows only a server's own whole sentence, so Create a room never shows "Invariant
  failed". The app's own Back is `backOrHome` (`src/lib/nav/appBack.ts`: the router's own `canGoBack`, else the page's
  fallback, replacing it) on every page that used `window.history.length`; Back during a practice round ends the round.
  The beta terms are asked at the tap (`useTermsFirst`, `TermsScreen`'s `onDecline` "Not now"), after a room or challenge
  link is known to be usable; `TermsGate` is no longer used by the link pages. A mistyped sign-in code says "That code
  didn’t work" (Supabase sends `otp_expired` for both); the sign-in warning no longer promises bests stay on the phone;
  rating boards, Compete's board link and You's "Rated wins" wait for `useRatedPlayOpen()` (rated play off: "Rated play
  isn’t open yet"); the Daily archive says "Coming with Joulz Plus" while `PLUS_FOR_EVERYONE` is off; the Daily plays a
  round in one tab (`runLease.ts`, `RunLeaseGate`: a lease in local storage renewed every 2 s, 20 s to run out, "Play
  here instead"); sign-up keeps its step, email, name, colour and birthday in the tab's session storage
  (`signUpDraft.ts`, 30 minutes, cleared on leaving; the browser's Back inside sign-up is unchanged); the worker's offline
  page reloads on `online` and Practice's own never links to itself. journeys-fixes-check (~2 s, happy-dom); screens
  `scripts/screens/journeys-fixes.ts` (the harness reads `__harnessLookupFails`, `__harnessDealFails`,
  `__harnessBadgesFail`); pictures `bun scripts/shots/journeys-fixes-shots.ts --tag=before|after`
  (`screenshots/fixes-dec-2026/journeys/`).

- **The Captain clear of the reveal's words (19 Dec 2026, Joe's review of #767 round 2).** On the practice reveals the
  hero stood over "First go at this one". His lane (`HeroLane`, `src/components/duel/HeroLane.tsx`) is still out of the
  band's flow (the board keeps its size), but is now the biggest clear box right of the arc that no word, pill or icon
  of the band's column reaches into: beside the stars on the arcade reveals, beside the last line on the puzzle ones.
  Where no box is 42 × 48 px the lane is empty and no hero is drawn (the whole hero or none). In a narrow lane he
  stands in its middle (`celebrationCanvas` heroShow). Checked on Top Bins, Home Run, Turntable and Ball Tracker at
  375×667 and 390×844: every lane overlaps no word.

- **The tab pages from the platform Final (24 Dec 2026, Joe).** Home, Games, Compete, Shop, You and the lobby with the host alone
  take the platform Final's layouts, with colour and depth: the results screens' slate background (`.jz-results-bg`), lit
  cards and pills, the Shop's items drawn large from the app's own art with a finite sweep of light (`shop-shine.css`,
  `useShopLights.ts`). The Games page's Shelves · All switch became a front (this week's game, Close to a star, Not tried yet,
  a pill a category and a mood) with All and each mood one tap in; You's profiles, matches and medals open from rows.
  Presentation only. Sheets and differences: `docs/design/tabs-final-build/README.md`.

- **App screens: the icon, the opening, the loading mark, the round intro and the 3-2-1 (24 Dec 2026, signed by Joe).**
  View only; no room phase, clock, deal, score or stored data changed.
  *Icon*: C3, the glowing gold slim bolt on black (`docs/design/app-icon/C3`, copied by `scripts/brand-icons.ts`, new
  `brand-icons-check`). The files are `app-icon-c3-*` and `favicon-c3-*`: since Chrome 144 an installed app notices a new
  icon only when its address changes. The slim bolt is the one shape in the app (`CHARGE_BOLT`, `LOGO_PATHS.bolt`).
  *Opening*: `LaunchSplash.tsx` draws the dial of `boltDial.ts` over the load the app already has; the bolt fills, shakes and
  sparks for 680 ms and settles into Home's avatar, leaving at the same moment as before (900 ms or when the app has started, then
  200 ms). Reduce motion: four still steps, a 120 ms fade. `scripts/shots/opening-shots.ts` takes the frames and, with
  `--time=N`, the time to Home (1.11 s before and after).
  *Loading mark*: `LoadingMark` / `LoadingLine` replace every spinner and loading line; waits for other players keep `Dots`
  (battery-check holds the locked room to a few drawn frames a second). A gold button that is working stays gold.
  *Round intro*: the demo in a category-colour frame, the level, chat button and points parts with no background.
  *The 3-2-1*: rings with dial marks, a smooth gold bolt, and the game's own board behind at 10 % (`CountdownPreview.tsx`):
  the real play screen is drawn once unseen and locked, copied to a still picture and taken down again, on phones with full
  effects only; Matchmaker is held out (`countdownPreviewHeld.ts`). `countdown-preview-check` plays every live game and
  proves no input, submit, draft or sim tick lands before GO, and that a round is the same with and without the picture.
  *The flash before the 3*: a quick start in practice drew the whole intro, its game picture included, for up to a tick, because
  the screen's clock stands still while a deal loads. The practice and countdown flow (`introClock.ts`, `startGate.ts`) fixes it.
  `countdown-frames-check` looks at every frame up to GO, for every way in and every live game at both sizes: never more than
  10 % of the board.
  Sheets and what is left: `docs/build-dec-2026/differences/app-screens.md`; `scripts/shots/app-screens-shots.ts` and
  `loading-mark-shots.ts` take the frames.

- **The icon is E, and the opening starts on its navy (25 Dec 2026, picked by Joe).** View only.
  *Icon*: the signed C3 render relit (`scripts/brand-icon-art.ts`): pale-to-deep gold with a lit left edge, on black running
  down to navy. The colours are the `--jz-icon-*` tokens; `bun scripts/brand-icons.ts` draws every size into
  `docs/design/app-icon/E` and copies them to `public/app-icon-e-*` and `favicon-e-*` (new addresses, as for C3). Against the
  picked mockup the foot's gold is lifted and the navy deeper, so the foot reads at 29 and 16 px (contrast 5.1 to 7.5 and
  4.2 to 7.2); at 32 px and under the tail is lifted a little more. C3's files stay as the source. The solve burst's logo is unchanged.
  *Opening*: the iPhone launch images and the first paint lie on the same navy (`.jz-launch-navy`), which holds for a quarter of
  the charge and fades to `--jz-bg` by its end, before Home shows. Timing is unchanged (1.11 s to Home). If the opening has to
  leave with no time left, the navy goes on fading with the ground, never cut. The dial now stands on a whole pixel in both, so
  it no longer shifts by half a pixel on screens of odd width or height. The launch images keep 112 colours, under the 60 KB limit.
  Before and after, filmstrips: `docs/mockups/icon-e-build-dec-2026/index.html`.

- **Icon E on Codex's blue, and its own bolt in the opening (25 Dec 2026, Joe, after Codex's second opinion).** View only.
  *Icon*: the ground is now the gradient of Codex's option 01, `linear-gradient(160deg, #0C1123, #183467)`, measured from its
  sheet (`codex/second-opinion-dec25`, `14.png`) and kept as `--jz-icon-ground-1` / `-2`. The bolt is the same, pixel for pixel.
  *Opening, launch images, loading mark*: only the bolt changed. It is the icon's own render with its glow
  (`src/design/bolt-art.css`: two small WebP layers in the stylesheet, so it is there at the first paint), gold from the first
  frame; the grey bolt that filled is gone. In the opening the bright line still climbs it and the arc still marks the charge;
  the loading mark keeps its turning arc. The launch images' metal is smoothed a little to stay under the 60 KB limit.
  Before and after: `docs/mockups/icon-e-blue-dec-2026/index.html`.
  *The fill is back (same day, Joe):* in the opening the bolt starts unlit, the same render in a low amber light (`UNLIT`,
  `scripts/brand-icon-art.ts`), and the icon's bright gold rises through it as before, its glow coming up behind; it ends as the
  icon's bolt. The launch images show it unlit, so they still match the first frame. Under Reduce motion it fills in four steps.
  Timing, arc and loading mark unchanged. Clips and frames: `docs/mockups/icon-e-opening-fill-dec-2026/index.html`.

- **Practice's flow and an honest GO (24 Dec 2026, Joe's brief on the audit's findings 1-5, 7, 10-13).** Display and flow only; no
  room phase, clock, deal, score, stamp or stored data changed.
  *GO* comes on the round's first drawn frame that takes taps, in rooms and Practice, never on a timer
  (`src/components/moments/startGate.ts`): the 3-2-1's last picture stays over the play screen until then
  (`screenHold.ts`, at most 1.5 s, and it takes every tap), then the word, the strike, the haptic and Practice's own clock start
  together. An arcade run's first frame counts no time (`arcadeDelta`, `src/lib/arcade/clock.ts`).
  *The count* is shown whole or without its numbers: Practice's runs on its own clock (`components/practice/introClock.ts`), which waits
  for the screen under the loader and adds at most 250 ms a tick; a room phone that joins it late sees the bolt and "Get ready".
  *A room* whose step was missed reads the room again 300 ms after the leader's own request, 1 s after GO for the others (was 3 s).
  *Practice*: every load has its own number and a stale answer changes nothing; "Making a puzzle" offers Back and Try again after 4 s;
  a slow score says so after 0.5 s and gives way to the result screen after 4 s; Back leaves a finished game; "First go" only
  when the server says so; the offline banner promises Practice only with a game saved.
  *Growing nodes* (finding 13) came from the measuring script's element handles, not the app: with none held, ten rounds stay flat.
  *3D games*: a quick start keeps the loading picture until the board behind the count is drawn (at most 2.5 s), and in Practice the
  run's first frame, with GO on it, is the 3D world's (`startCanWait`, at most 1.4 s of waiting). Never in a room: its clock is
  running and has 3 s to spare after the run, so there GO comes on the 2D stand-in and the 3D world follows.
  *An installed app's* board is hidden until the phone's geometry settles (PhoneShell): GO waits for that too.
  Checks: `practice-flow-check`, `room-go-check`; frames `scripts/shots/round-flow-frames.ts`.
- **Results and leaderboards to the signed mockups (24 Dec 2026, branch `claude/results-build-dec24`)**: standings, head
  to head, the winner reveal, the match finish and the leaderboards rebuilt to `docs/design/room-finish/final` (PR 846)
  with Joe's changes of 24 Dec. One slate background (`.jz-results-bg`, `PhoneShell results`) behind the whole page. The
  shared head and column headings are `src/components/results/ResultsHead.tsx`, the words `src/lib/duel/resultsCopy.ts`,
  the styles `src/polish-layout/results-final.css` and `leaderboards-final.css`, the reveal `WinnerScene.tsx` and
  `show.css`. The finish for three or more has no lines under 2nd and 3rd and no three statistics. Presentation only:
  no score, rank, tie-break, timing, stamp or stored value changed. Shots: `scripts/shots/results-final-shots.ts` and
  `results-final-reveal-shots.ts`; page screens `scripts/screens/results-final.ts`.

- **Game tiles from the signed looks (24 Dec 2026, branch `claude/game-tiles-dec24`)**: every game whose new look had
  reached the batch has a tile and poster photographed from the real game mid-play (`scripts/shots/tile-photos.ts`,
  `tile-scenes/photoSpecs.ts`, `tile-scenes/real.tsx`; how in `docs/design/tiles-v5/README.md`), and fourteen small icons were
  redrawn (`docs/design/game-motifs/README.md`). The old hand-made scenes stay in the category files, unused where a
  photograph replaces them. Art only.
  **Second pass (25 Dec 2026, Joe):** all 108 photographed again as posters, each staged so the whole idea of the game stands
  above the name (`tileStage.ts`, `photoSpecs.ts`), Sports C's four games included, and sharp at the source; how and why in the README.
  **Two tile sizes (25 Dec 2026, Joe):** a 416 px tile beside the 208 px one, for sharp screens with a signal
  (`public/tiles-416`, GameIcon `tileSizes`). The offline download still holds only the 208 px ones, so it did not grow.
  **Colour down to the name (25 Dec 2026, Joe):** no dark band. The picture keeps its colour to the foot, with only as much shade
  behind the stars and name as that tile needs (`TILE_SHADES`, measured by `scripts/shots/tile-scenes/shade.ts`), and nothing readable of
  the game's under them. All 108 were photographed again; posters keep their fade.
  **Frame B (25 Dec 2026, Joe, from Codex's review, PR 962):** replaces that shade. The name stands on a solid plate in the category's
  colour at 30 %, the stars on a tab level on every tile, the picture at full colour above; posters lose their fade and carry the same
  plate. `GameTile size="card"` now also draws Home's Jump back in, Game of the week and Not tried yet. 33 photographs were cut again so
  nothing that matters sits under the plate. `TILE_SHADES` and `shade.ts` are gone. Numbers: `docs/design/tiles-v5/README.md`.
- **The framed desktop game screen (24 Dec 2026, branch `claude/desktop-frame-build-dec24`)**: on a computer, during a live round, the
  game's own world fills the window, a frame holds the board at 96 % of the height and two framed boards carry the figures and the
  standings (one board in a squarer window), to Joe's signed pictures (PR 916, `docs/design/mockups-dec-2026/desktop/`, rounds 2 and 3).
  On for every live game: six with a frame and world of their own (Nucleus, Polypotions, Meteor, Cue Ball, Moon Climb, Crazy Golf), 18 in
  their category's frame in their own colours, the rest in their category's undressed one (eleven families). How it works and its rules: `docs/desktop-layout.md` "The framed game screen". Presentation only: no sim, input,
  score or stamp changed; phones, tablets and every page as they were.

- **Page motion (24 Dec 2026, Joe; replaces "no animation on every page swap" of 29 Nov).** Pages, plain dialogs and lists
  arrive by one kit, `src/design/motion/`: `fade` between tabs, `forward` into a page, `back` out of it, `rise` for the
  report and confirm dialogs, `settle` for lists and the results
  screens, whose Continue and Play again are whole on the first frame. Named on the arriving column from the app's history, so no page was
  edited; off with Reduce Motion and Battery saver. Sheets and the tile's flight keep 280 ms (agreed). Check
  `page-motion-check`; clips `screenshots/page-motion-dec24/`; report and what each screen adopts `docs/page-motion/README.md`.
- **The event feed** (25 Dec 2026, `docs/event-feed.md`): Home's one live line, Compete's "Happening now" and `/happening`
  (`src/lib/feed/`, `src/components/feed/`, `src/polish-layout/feed.css`, `public.event_feed`), after the signed "wire"
  mockup. Asked for once after the first paint, never polled; off with one row of `public.app_switches`, no deploy.
  event-feed-check; screens `scripts/screens/event-feed.ts`. No stamps; no stored round or result changes.
- **The first-time welcome** (25 Dec 2026, signed by Joe; `docs/welcome.md`, build sheets `docs/build-dec-2026/welcome/`): a
  brand new player's app opens to Puzzle or Arcade (Ascend or Blockzone on Easy), one lit move with no clock, an ordinary
  practice round, then the name ("Keep this name") and "What next?". `FIRST_GAME_ON_OPEN` is on. It replaced, and removed, the
  three swipeable first-open screens (wave 1, `FIRST_OPEN_ONBOARDING`, never switched on) and the first game of 22 Nov (P2,
  Ascend at once with a coach line and its own win screen, never switched on). The "How it works" panels
  (`src/lib/onboarding.ts`) and the 18+ beta terms are unchanged. No stamps.
- **Page motion 2: the move that matches what a page change means** (26 Dec 2026, `claude/page-motion-2-dec26`; for Joe's view;
  presentation only: no rule, deal, score or stamp). `src/design/motion/routeMoves.ts` is the table, a row for every route
  (typed by the router's own list): tabs slide across the way the bar goes (220 ms), one step deeper pushes in from the right
  (240 ms) and Back takes it out (200 ms), `/settings` and `/card` rise and sink on the sheets' 280 / 200 ms, a change inside a
  page has no travel. The page left is its own nodes in an inert layer (`[data-motion-ghost]`), not a view transition, so taps
  land; a finger during a move ends it. The confirm dialogs, the in-game help, the safety notes and the chat's message menu
  rise and sink too (`DialogScrim`). Games to a game's page still flies the tile. page-motion-check; clips and numbers
  `docs/page-motion/README.md`.
- **The TV game show** (2 Jan 2027, `claude/tv-show-build-jan2`; Joe's signed round 3 of 25 Dec, PR 896; off: `TV_SHOW_ENABLED`).
  A room's television as a show on the show channel: everybody's stack rising on one scale from lobby to winner. Presentation only:
  no rule, deal or score. A build has it with `JOULZ_TV_SHOW=1`, and then only the rooms the database's `live_door` lets in.
  Second lap, the same day: the games being played beside the stacks (held back on the live server until everybody has passed that
  moment), somebody brilliant, points at risk, who is ready, the Captain's 33 written lines, the best moment at half speed and the
  interval; and the phones leave the room's news to the TV. One new room token, **`interval:1`**, written as a room starts with the
  show on its TV and never otherwise: the middle round's standings last 10 s longer, in games of four rounds or more. Every other
  room keeps its times. tv-show-check, tv-show-screens-check, tv-show-room-check, tv-show-phones-check; `docs/live/tv-show.md`.
- **The goal before the clock** (2 Jan 2027, `claude/first-play-goal-jan2`): the first time a player plays a game, Play opens on the intro and
  waits for Ready before the 3-2-1; after that it goes straight in, and How to play has "Show me how". `src/lib/games/met.ts`,
  `docs/first-play-goal-jan2/README.md`. No stamps. Check: first-play-goal-check.
- **Intro guides** (2 Jan 2027, `claude/intro-guides-build-jan2`, Joe chose treatment A of `docs/design/intro-guides-jan2/`): an intro is a
  step by step guide on the real game, one thing at a time (the goal, the controls, the first skill, where the 200 points are, the master's
  skill), in place of the intro film. Alone it plays itself and taps move it; in a room it runs on the server's clock inside the same 33 s.
  A guide is built from one spec file a game and the staged demo's recordings, and shows only while the game deals the stamp it was made on
  (the older intro otherwise). `docs/intro-guides/README.md`. No stamps. Check: guides-check.
