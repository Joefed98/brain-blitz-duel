# Page motion, December 2026: Stage 1 report

What every change of screen does today, what it should do, and the kit proposed to do it. **Nothing in the app has changed yet.** This branch adds only the recorder, the clips and this report.

- Clips and strips: `screenshots/page-motion-dec24/before/` (46 steps at 390×844; each strip shows 0, 40, 80, 120, 160, 200, 250, 300, 400 and 600 ms after the tap). The measured figures are in `figures.json` beside them.
- Recorder: `bun scripts/shots/page-motion-clips.ts --group=app|room|play|sheets --out=<dir>` (a tool, not a check). Stage 3 re-runs it for the "after" clips.
- Recorded on `de1baace`, so the new round intro and countdown (#871) are in them.

## In short

1. The main fault is a **blink**, not only cuts: on every tab change the old page vanishes and the new one comes up from black (7 to 15 dim frames at 60 a second).
2. **Going in and coming back do not match.** Rooms, the Daily and Settings cut in and blink back.
3. **Continue arrives last** on the round's results and the standings (400 to 600 ms), on a path repeated every round.
4. Sheets and the tile's flight are already good. They run at 280 ms, just over the 250 ms limit.

## The table

### Moving between pages

| Change | Now | Should be | Why | Kit name | Who applies it |
|---|---|---|---|---|---|
| **Tab to tab** (clip [1](../../screenshots/page-motion-dec24/before/tabs-home-games.mp4) [2](../../screenshots/page-motion-dec24/before/tabs-games-compete.mp4) [3](../../screenshots/page-motion-dec24/before/tabs-compete-shop.mp4) [4](../../screenshots/page-motion-dec24/before/tabs-shop-you.mp4) [5](../../screenshots/page-motion-dec24/before/tabs-you-home.mp4)) | A blink. The old page vanishes in one frame, and the new one comes up from black over 220 ms. The tab bar stays still, but its highlight waits until the new page is ready. | Fade, 140 ms, starting half visible so the screen never goes black. Tab bar and background stay still. | Tabs are side by side, so nothing should slide. This is the most repeated move in the app and today it is its darkest. | fade | Stage 3 |
| **Home to a game's page, and back** (clip [1](../../screenshots/page-motion-dec24/before/pushed-home-game-page.mp4) [2](../../screenshots/page-motion-dec24/before/pushed-game-page-home.mp4)) | The same blink from black in both directions. The same page opened from Games flies in instead. | Forward in, back out. The page arrives from 16 px to the right over 200 ms, and Home returns from the left over 160 ms. | The page is one step deeper. It should not feel like changing tab. | forward / back | Stage 3 |
| **Games to a game's page, and its Back button** (clip [1](../../screenshots/page-motion-dec24/before/game-page-open.mp4) [2](../../screenshots/page-motion-dec24/before/game-page-back.mp4)) | The best move in the app: the tile's art flies to the header in 280 ms while the rest cross-fades in 220 ms. | Keep it. Shorten to 240 ms if you approve decision 2. | It shows where the page came from. It is over the 250 ms limit, and the screen ignores taps while it runs. | keep | Decision 2 |
| **Game's page back to Games with the phone's own Back** (clip [1](../../screenshots/page-motion-dec24/before/game-page-browser-back.mp4)) | Hard cut. | Back, 160 ms. | The page's own Back button flies home, so the phone's Back should not feel broken beside it. | back | Stage 3 |
| **Home to Rooms, and back** (clip [1](../../screenshots/page-motion-dec24/before/pushed-home-rooms.mp4) [2](../../screenshots/page-motion-dec24/before/pushed-rooms-home.mp4)) | Hard cut going in, then the blink from black coming back. | Forward in, back out. | Going in and coming out should be one move and its reverse. | forward / back | Stage 3 |
| **Home to the Daily, and back** (clip [1](../../screenshots/page-motion-dec24/before/pushed-home-daily.mp4) [2](../../screenshots/page-motion-dec24/before/pushed-daily-home.mp4)) | Hard cut to a loading skeleton, hard cut to the page, then the blink coming back. | Forward once, on whichever comes first (skeleton or page). The swap from skeleton to page does not move. | One tap should give one movement, not two. | forward / back | Stage 3 |
| **You to Settings, and back** (clip [1](../../screenshots/page-motion-dec24/before/you-settings.mp4) [2](../../screenshots/page-motion-dec24/before/you-settings-back.mp4)) | Hard cut going in, the blink coming back. | Forward in, back out. | As Rooms. | forward / back | Stage 3 |
| **Rooms into a room** (clip [1](../../screenshots/page-motion-dec24/before/join-into-room.mp4)) | Hard cut to the loading skeleton, then a hard cut to the room. | Forward on the skeleton. The lobby then fades in. | Joining is a step deeper, and it is the first thing a new player sees in a room. | forward | Stage 3 for the route; lobby adopts the fade |

### Inside a room

| Change | Now | Should be | Why | Kit name | Who applies it |
|---|---|---|---|---|---|
| **Lobby to Prepare to Duel** (clip [1](../../screenshots/page-motion-dec24/before/room-start-lobby-starting.mp4)) | Hard cut to an empty backdrop for about 100 ms, then the scene builds. | Fade the backdrop in over the first 140 ms. The scene is unchanged. | This is a signature moment. It only needs a clean way in. | fade | Rooms and lobby |
| **Prepare to Duel to the round's title** (clip [1](../../screenshots/page-motion-dec24/before/room-start-starting-title.mp4)) | Hard cut to dark, then the title comes up. | Leave it. | The cut to dark is the drama. DESIGN.md allows motion to be theatrical here. | keep | None |
| **Round title to the round intro** (clip [1](../../screenshots/page-motion-dec24/before/room-start-title-intro.mp4)) | The title vanishes, and the intro comes up from black over 200 ms. | Fade, 140 ms, starting half visible. | The intro is a reading screen, so it should be readable at once. | fade | Round intro |
| **Round intro to 3-2-1** (clip [1](../../screenshots/page-motion-dec24/before/room-start-intro-countdown.mp4)) | Hard cut, then the countdown. | Leave it. | The count is timed by the server. A soft edge would blur the start. | keep | None |
| **GO to the live round, in a room** (clip [1](../../screenshots/page-motion-dec24/before/room-start-countdown-play.mp4)) | A near-black frame, then the board fades up over 200 ms while the clock is running. | The same release as Practice: GO opens over a board that is already lit. | The player loses the first fifth of a second to a dark board. Practice already does this well. | existing GO release | Countdown |
| **Live round to the answer reveal** (clip [1](../../screenshots/page-motion-dec24/before/room-end-play-reveal.mp4)) | Hard cut to a plain colour for about 100 ms, then two fades (200 and 360 ms). | One fade, 140 ms, on the whole reveal. | Two fades on top of each other read as lag. | fade | Results |
| **Answer reveal to the round's results** (clip [1](../../screenshots/page-motion-dec24/before/room-end-reveal-result.mp4)) | Hard cut to blank, then rows rise one after another. Continue is fully there after about 600 ms. | Fade in. The rows settle within 240 ms in all, and Continue is there from the first frame. | This is repeated every round, and the button a player wants is the last thing to arrive. | fade + settle | Results |
| **Results to the standings** (clip [1](../../screenshots/page-motion-dec24/before/room-end-result-standings.mp4)) | Hard cut to blank, then a staggered fade. Continue takes 400 to 600 ms. | As the round's results. | As the round's results. | fade + settle | Results |
| **Standings to the next round's title** (clip [1](../../screenshots/page-motion-dec24/before/room-end-standings-title.mp4)) | Hard cut to dark, then the title comes up. | Leave it. | Same moment as the first title. | keep | None |
| **Last round to the winner, then the podium** (clip [1](../../screenshots/page-motion-dec24/before/room-final-result-winner.mp4) [2](../../screenshots/page-motion-dec24/before/room-final-winner-podium.mp4)) | Hard cut to an empty stage. The podium then builds, with Play again after 400 to 600 ms. | Keep the winner reveal. On the podium, Play again is there from the first frame. | Seen once a match, so it may take its time, but the way out should not. | keep + settle | Results |

### Practice

| Change | Now | Should be | Why | Kit name | Who applies it |
|---|---|---|---|---|---|
| **Game's page to its intro (Play)** (clip [1](../../screenshots/page-motion-dec24/before/play-page-intro.mp4)) | A near-black frame, then a 200 ms fade up. | Fade, 140 ms, starting half visible. | As the room's intro. | fade | Round intro |
| **3-2-1 to the live round** (clip [1](../../screenshots/page-motion-dec24/before/play-countdown-play.mp4)) | GO opens over the lit board. | Leave it. | This is the version the room should copy. | keep | None |

### Sheets, dialogs and menus

| Change | Now | Should be | Why | Kit name | Who applies it |
|---|---|---|---|---|---|
| **Every bottom sheet: Boards, player card, room settings, chat, game menu, save your progress** (clip [1](../../screenshots/page-motion-dec24/before/sheet-boards-open.mp4) [2](../../screenshots/page-motion-dec24/before/sheet-boards-close.mp4) [3](../../screenshots/page-motion-dec24/before/card-sheet-open.mp4) [4](../../screenshots/page-motion-dec24/before/card-sheet-close.mp4) [5](../../screenshots/page-motion-dec24/before/lobby-settings-open.mp4) [6](../../screenshots/page-motion-dec24/before/lobby-settings-close.mp4) [7](../../screenshots/page-motion-dec24/before/chat-open.mp4) [8](../../screenshots/page-motion-dec24/before/chat-close.mp4) [9](../../screenshots/page-motion-dec24/before/play-menu-open.mp4) [10](../../screenshots/page-motion-dec24/before/play-menu-close.mp4) [11](../../screenshots/page-motion-dec24/before/you-save-sheet.mp4)) | Consistent: up in 280 ms with the background dimming, down in 200 ms. | The same move at 240 ms, if you approve decision 2. | Already one family. It is only 30 ms over the limit. | rise | Decision 2 |
| **In-game help and the report dialog** (clip [1](../../screenshots/page-motion-dec24/before/play-help-open.mp4) [2](../../screenshots/page-motion-dec24/before/play-help-close.mp4) [3](../../screenshots/page-motion-dec24/before/lobby-settings-report-open.mp4) [4](../../screenshots/page-motion-dec24/before/lobby-settings-report-close.mp4)) | Hard cut in and out. Help appears while the menu sheet is still sliding away beneath it. | Rise in 240 ms, out in 200 ms. | They sit where sheets sit, so they should move like them. | rise | Stage 3 (report); help sits in the game screen, so on the adoption list |
| **Room menu (the three dots)** (clip [1](../../screenshots/page-motion-dec24/before/lobby-settings-menu-open.mp4)) | Hard cut. | Leave it for now; a 120 ms fade when the lobby is rebuilt. | A small menu under the finger is right to be near instant. | fade | Rooms and lobby |

With **Reduce Motion** on, every tab change is a cut and the game's page is a 120 ms cross-fade. With **Battery saver** on, the same. Both stay as they are: the kit does nothing in either case. (Tabs and the game page only, recorded on the earlier base `6809c090`.)

## The kit proposed (Stage 2)

New files only: `src/design/motion/` (code, one CSS file, a short README).

| Name | Moves | Time | Easing |
|---|---|---|---|
| `fade` | opacity 0.5 to 1 | 140 ms | `--jz-ease-out` |
| `forward` | 16 px from the right, opacity 0.4 to 1 | 200 ms | `--jz-ease-out` |
| `back` | 16 px from the left, opacity 0.4 to 1 | 160 ms | `--jz-ease-out` |
| `rise` | sheets and dialogs, up from the bottom | 240 ms in, 200 ms out | `--jz-ease-out`, ease-in |
| `settle` | list rows: 8 px up and a fade, 20 ms apart, first five rows only | 240 ms in all | `--jz-ease-out` |
| `press` | a button or card under the finger: scale 0.97 | 70 ms down, 160 ms up | `--jz-ease` |

- **Only the arriving page moves.** The old page still leaves in one frame. A true cross-fade needs the browser's view transitions, which ignore taps while they run, so it would break "nothing that delays input". Starting half visible removes the black without that cost.
- **The page content moves; the tab bar and background do not.** Transforms and opacity cause no layout shift.
- **A page can be tapped from its first frame.** A second tap mid-move simply starts the next move.
- Direction comes from the router: tab to tab is `fade`, a later history entry is `forward`, an earlier one is `back`. One small component in `__root.tsx` listens, so no screen is edited.
- The kit replaces today's 220 ms page fade (`data-page-enter`) where it runs, without removing the rule or the code that `app-moments-check` reads.
- Off with Reduce Motion, with Battery saver, in a hidden tab, and in automated browsers unless a check asks for it, as the tile's flight already is.
- No new `@keyframes`. Times and easings are CSS variables in the kit's own file, named `--motion-*`, because design-lint allows `--jz-*` only in `tokens.css`, which other sessions are editing.

## Decisions for Joe

1. **Build it?** `docs/transitions.md` records your decision of 29 Nov 2026: "no animation on every page swap", and "never a general route transition". This brief reverses that. If you say go, Stage 3 updates that page.
2. **Sheets and the tile's flight from 280 to 240 ms?** One token, `--jz-dur-sheet-in`, sets both. Two check lines pin it. Neither has been touched, and without a yes both stay at 280 ms:

   `scripts/nav-check.ts:80`

   ```ts
   // before
   ["--jz-dur-sheet-in", "280ms"],
   // after
   ["--jz-dur-sheet-in", "240ms"],
   ```

   `scripts/transitions-check.tsx:422` (only the two numbers change; the new range is tighter)

   ```ts
   // before
   check(!!g0 && g0.ms >= 250 && g0.ms <= 320, `${label}: the flight takes the movement token's time (${g0?.ms} ms)`);
   // after
   check(!!g0 && g0.ms >= 210 && g0.ms <= 250, `${label}: the flight takes the movement token's time (${g0?.ms} ms)`);
   ```

## Where other sessions adopt it, after the merge

| Session | Adopts |
|---|---|
| Rooms and lobby (`rooms-lobby-build-dec24`) | `fade` on the lobby and on Prepare to Duel's backdrop; `fade` on the room menu |
| Results (`results-build-dec24`) | one `fade` on the reveal; `fade` + `settle` on the round's results and standings, with Continue and Play again outside the settle |
| Round intro and countdown (`app-screens-dec24`, already merged as #871) | `fade` on the round intro; the Practice GO release in rooms |
| Home and tabs (`home-tabs-build-dec24`) | `settle` in place of Home's 320 ms arrival; `press` on cards |
| Practice flow (`practice-flow-fixes-dec24`) | `fade` on the intro after Play; `rise` on the in-game help |
| App speed (`app-speed-flow-dec24`) | moving the tab highlight on the tap itself, before the page is ready |

On 24 Dec, `rooms-lobby-build-dec24`, `practice-flow-fixes-dec24` and `app-speed-flow-dec24` were not on GitHub yet, so their rows come from the brief and not from their code.

## What the clips cannot show

- They come from a development server, so waits before a page appears are longer than on the live site (Home to Games took 402 ms here). Judge the movement, not the wait.
- There is no database here. Home shows its signed-out state, the Daily says "coming soon", and joining a room ends in "Couldn't check this room".
- Room, Practice play, chat, room settings and player card steps use the app's real screens in the test harness, with made-up players.
- Nothing here has been tried on a phone.
