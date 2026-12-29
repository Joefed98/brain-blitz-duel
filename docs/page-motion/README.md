# Page motion, December 2026

# 26 December: the move that matches what a page change means

**For Joe's view, not merged.** Clips in phone frames with the whole route table: `screenshots/page-motion-dec26/index.html`
(open it from a checkout; `build.ts` beside it writes it). The rule for every route is one table,
`src/design/motion/routeMoves.ts`; how to use the kit is `src/design/motion/README.md`. This replaces the page moves of 24
December below; the rest of that report still holds.

| Change | 24 December | Now |
|---|---|---|
| Tab to tab | `fade` 140 ms | slides across the way the tab bar goes, 220 ms; the page left goes out the other way |
| One step deeper, and Back | 16 px nudge, 200 / 160 ms | pushes in from the right 240 ms, taken out by Back in 200 ms |
| Settings, Your card | the same nudge | rise and sink, the sheets' 280 / 200 ms |
| Confirm dialogs | `fade` 140 ms | rise and sink, 280 / 200 ms |
| In-game help, safety notes, the chat's message menu | hard cut | rise and sink, 280 / 200 ms |
| A filter, a sub-tab, a refreshed list | plain | plain |
| Match found, round intro, countdown, results | their own | their own, untouched |
| A tile on Games into its game's page | the tile flies, 280 ms | **the same, for Joe to choose** (below) |

## How it stays fast

- The page left is its own nodes, put back for the length of the move in a layer that takes no taps. A view transition would be
  less code, but it takes no taps while it runs.
- A finger that comes down during a move ends it at once, so the tap lands on the page where it is drawn. Tried in the
  production build with real touches: a tab during a tab's slide, Back during a push, five tabs 40 ms apart.
- Off with Reduce Motion and Battery saver. When the phone draws its own swipe back and says so
  (`hasUAVisualTransition`), the kit makes no second move. iPhones before iOS 18 do not say so: an edge swipe there may show two.
- Where a whole page should not cross, the small moves of 24 December stand in: beside the rail, out of a game screen, and on a
  phone already found too slow for the full effects (`html[data-reduced-effects]`).

## A slow phone

`bun scripts/shots/page-motion-frames.ts` on production builds of this branch and of its base, eight page changes, four times each,
the processor slowed. Chromium here draws in software, so compare the columns.

| Processor | Frames missed before | now | Longest gap before | now | New page's first frame after the tap, before | now |
|---|---|---|---|---|---|---|
| Full speed | 0 of 276 | 5 of 401 | 19 ms | 35 ms | 28 ms | 30 ms |
| 4x slower | 11 of 319 | 26 of 460 | 41 ms | 45 ms | 82 ms | 109 ms |
| 6x slower | 26 of 366 | 46 of 506 | 66 ms | 44 ms | 131 ms | 157 ms |

The later first frame is the page left being styled, laid out and painted once more (10 to 40 ms at 4x).

## For Joe

1. **Tile flight or push** for a tile on Games. The flight (signed 24 December) takes no taps for its 280 ms; the push does. The push
   would mean changing `transitions-check`, which proves the flight: those lines come to Joe first.
2. **The timing**: brisk 180 / 200 / 160 ms (tab, in, Back), proposed 220 / 240 / 200, longer 250 / 250 / 230.
3. **Any route on the wrong move**: one word in the table.

A shop item has no page of its own: it opens as a sheet, so it rises. The category and mood lists on Games are a view inside
Games, so they switch plainly.

## Check lines changed

`scripts/page-motion-check.ts`. No limit changed and no assertion removed; the small moves are still checked, on a page with the rail.

| Old | New |
|---|---|
| `["/", 0, "/practice", 1, "fade"],` | `["/", 0, "/practice", 1, "right"],` |
| `["/practice", 1, "/", 0, "fade"],` | `["/practice", 1, "/", 0, "left"],` |
| `["/shop", 1, "/profile", 1, "fade"],` | `["/shop", 1, "/profile", 1, "right"],` |
| `["/profile", 1, "/settings", 2, "forward"],` | `["/profile", 1, "/settings", 2, "up"],` |
| `["/settings/", 2, "/profile", 1, "back"],` | `["/settings/", 2, "/profile", 1, "down"],` |
| ``check(frames.length === 5, `the kit's five keyframes (${frames.length})`);`` | ``check(frames.length === 6, `the kit's six keyframes (${frames.length})`);`` |
| `for (const name of ["--motion-fade", "--motion-forward", "--motion-back"])` | the same list with `"--motion-tab", "--motion-push", "--motion-pop"` added |
| `const page = await open();` | `const page = await open({ rail: true });` |

# 24 December: the kit

How moving around Joulz works now. Joe, 24 December 2026: build the kit; it replaces his 29 November decision ("no animation on every page swap"); sheets and the tile's flight stay at 280 ms. How to use the kit: `src/design/motion/README.md`.

## In short

- **No page change goes to black any more.** Every arriving page starts part visible and is whole in 140 to 200 ms. Before, it came up from nothing in 220 ms, or did not move at all.
- **Going in and coming back are now one move and its reverse**, whichever button does it, the phone's own Back included.
- **The report dialog moves like the sheets, and the confirm dialogs fade.** Both were hard cuts.
- **Continue, Play again and Rematch are whole on the first frame** of the results screens (below).
- No game, data load, sheet time, words on screen or check limit was changed.

## Before and after

| Change | Before | After | Clips |
|---|---|---|---|
| Tab to tab | A blink: up from black in 220 ms | `fade`: half visible to whole in 140 ms | [before](../../screenshots/page-motion-dec24/before/tabs-home-games.mp4) [after](../../screenshots/page-motion-dec24/after/tabs-home-games.mp4); [before](../../screenshots/page-motion-dec24/before/tabs-games-compete.mp4) [after](../../screenshots/page-motion-dec24/after/tabs-games-compete.mp4); [before](../../screenshots/page-motion-dec24/before/tabs-compete-shop.mp4) [after](../../screenshots/page-motion-dec24/after/tabs-compete-shop.mp4); [before](../../screenshots/page-motion-dec24/before/tabs-shop-you.mp4) [after](../../screenshots/page-motion-dec24/after/tabs-shop-you.mp4); [before](../../screenshots/page-motion-dec24/before/tabs-you-home.mp4) [after](../../screenshots/page-motion-dec24/after/tabs-you-home.mp4) |
| Home to a game's page, and back | The same blink both ways | `forward` 200 ms, `back` 160 ms | [before](../../screenshots/page-motion-dec24/before/pushed-home-game-page.mp4) [after](../../screenshots/page-motion-dec24/after/pushed-home-game-page.mp4); [before](../../screenshots/page-motion-dec24/before/pushed-game-page-home.mp4) [after](../../screenshots/page-motion-dec24/after/pushed-game-page-home.mp4) |
| A game's page back to Games with the phone's own Back | Hard cut | `back` 160 ms | [before](../../screenshots/page-motion-dec24/before/game-page-browser-back.mp4) [after](../../screenshots/page-motion-dec24/after/game-page-browser-back.mp4) |
| Games to a game's page, and its Back button | The tile flies, 280 ms | The same, untouched | [before](../../screenshots/page-motion-dec24/before/game-page-open.mp4) [after](../../screenshots/page-motion-dec24/after/game-page-open.mp4); [before](../../screenshots/page-motion-dec24/before/game-page-back.mp4) [after](../../screenshots/page-motion-dec24/after/game-page-back.mp4) |
| Home to Rooms, and back | Hard cut in, blink back | `forward`, `back` | [before](../../screenshots/page-motion-dec24/before/pushed-home-rooms.mp4) [after](../../screenshots/page-motion-dec24/after/pushed-home-rooms.mp4); [before](../../screenshots/page-motion-dec24/before/pushed-rooms-home.mp4) [after](../../screenshots/page-motion-dec24/after/pushed-rooms-home.mp4) |
| Home to the Daily, and back | Hard cut in, blink back | `forward`, `back` | [before](../../screenshots/page-motion-dec24/before/pushed-home-daily.mp4) [after](../../screenshots/page-motion-dec24/after/pushed-home-daily.mp4); [before](../../screenshots/page-motion-dec24/before/pushed-daily-home.mp4) [after](../../screenshots/page-motion-dec24/after/pushed-daily-home.mp4) |
| You to Settings, and back | Hard cut in, blink back | `forward`, `back` | [before](../../screenshots/page-motion-dec24/before/you-settings.mp4) [after](../../screenshots/page-motion-dec24/after/you-settings.mp4); [before](../../screenshots/page-motion-dec24/before/you-settings-back.mp4) [after](../../screenshots/page-motion-dec24/after/you-settings-back.mp4) |
| Rooms into a room | Hard cut | `forward`, carried on across its two loading screens | [before](../../screenshots/page-motion-dec24/before/join-into-room.mp4) [after](../../screenshots/page-motion-dec24/after/join-into-room.mp4) |
| A player's report dialog | Hard cut in and out | `rise` 280 ms in, 200 ms out, as the sheets | [before](../../screenshots/page-motion-dec24/before/lobby-settings-report-open.mp4) [after](../../screenshots/page-motion-dec24/after/lobby-settings-report-open.mp4); [before](../../screenshots/page-motion-dec24/before/lobby-settings-report-close.mp4) [after](../../screenshots/page-motion-dec24/after/lobby-settings-report-close.mp4) |
| "Disband this room?" and the other confirm dialogs | Hard cut in and out | `fade` 140 ms in and out | [before](../../screenshots/page-motion-dec24/before/lobby-settings-confirm-open.mp4) [after](../../screenshots/page-motion-dec24/after/lobby-settings-confirm-open.mp4); [before](../../screenshots/page-motion-dec24/before/lobby-settings-confirm-close.mp4) [after](../../screenshots/page-motion-dec24/after/lobby-settings-confirm-close.mp4) |

## Continue and Play again from the first frame

Applied on 24 December 2026 with Joe's yes, once the Results session's branch had merged (#891). `results-adoption.patch` beside this file is the exact change.

It is the same one-line change on nine screens. On each screen's root element, the class `animate-phase-in` came off and `data-motion-settle=""` went in just before the existing `{...enter}`:

```tsx
// before (src/components/duel/Standings.tsx)
<div className="rsx flex min-h-0 flex-1 flex-col text-left animate-phase-in" data-compact={…} data-placings={…} {...enter}>
// after
<div className="rsx flex min-h-0 flex-1 flex-col text-left" data-compact={…} data-placings={…} data-motion-settle="" {...enter}>
```

The nine: `RoundResult`, `RoundResultsTable`, `Standings`, `DuelOverall`, `FinalResult`, `Podium`, `ScoresAreIn` and `AnswerReveal` in `src/components/duel/`, and `src/components/async/AsyncResults.tsx`. `useMomentEnter` and `{...enter}` stay, because `app-moments-check` reads them.

Why it works: `animate-phase-in` hides the whole screen, footer included, for 200 ms, and the old stagger brings the footer in last. The kit's settle leaves the room's footer out and has everything else in place within 240 ms.

Measured on this branch at `1c8990d4`, with and without the patch: time from the server's change to the button being fully visible.

| Screen | Button | Before | After | Clips |
|---|---|---|---|---|
| Round results, three or more players | Continue | 477 ms | 68 ms | [before](../../screenshots/page-motion-dec24/results/before/room-end-reveal-result.mp4) [after](../../screenshots/page-motion-dec24/results/after/room-end-reveal-result.mp4) |
| Standings | Continue | 480 ms | 35 ms | [before](../../screenshots/page-motion-dec24/results/before/room-end-result-standings.mp4) [after](../../screenshots/page-motion-dec24/results/after/room-end-result-standings.mp4) |
| Podium | Play again | 518 ms | 70 ms | [before](../../screenshots/page-motion-dec24/results/before/room-final-winner-podium.mp4) [after](../../screenshots/page-motion-dec24/results/after/room-final-winner-podium.mp4) |
| Round results, two players | Continue | 355 ms | 58 ms | [before](../../screenshots/page-motion-dec24/results/before/room-duel-reveal-result.mp4) [after](../../screenshots/page-motion-dec24/results/after/room-duel-reveal-result.mp4) |
| Score so far, two players | Continue | 552 ms | 33 ms | [before](../../screenshots/page-motion-dec24/results/before/room-duel-result-overall.mp4) [after](../../screenshots/page-motion-dec24/results/after/room-duel-result-overall.mp4) |
| End of the match, two players | Rematch | 592 ms | 51 ms | [before](../../screenshots/page-motion-dec24/results/before/room-duel-winner-final.mp4) [after](../../screenshots/page-motion-dec24/results/after/room-duel-winner-final.mp4) |

In every "after" the button is whole in the first frame the screen is drawn. `AnswerReveal`, `ScoresAreIn` and `AsyncResults` have the same line, but their buttons were not timed.

**Recorded again, with Joe's yes:** the podium, standings, two-player finish and reveal entries of `scripts/fixtures/celebrations-off.json`. "lobby3" and "home" are the base's, byte for byte ("home" was recorded again on the base by another session on 24 Dec, with Joe's yes). `celebrations-check` no longer compares the reveal's live countdown (the seconds left and its ring), with Joe's yes on 25 Dec, and passed 10 of 10 runs.

## What each session adopts, after the merge

| Session | Where | Change |
|---|---|---|
| Results (`results-build-dec24`, merged as #891) | the nine screens above | done |
| Rooms and lobby (`rooms-lobby-build-dec24`) | the lobby's root (`RoomLobby.tsx`) and Prepare to Duel's backdrop | add `data-motion="fade"` |
| | the chat's message menu (`RoomChat.tsx`, `data-chat-message-menu`) | move it to its own component with `{...useDialogMotion("rise")}` on the scrim |
| | the room menu (`RoomMenu` in `RoomFooter.tsx`) | add `data-motion="fade"` to `rs-menu` |
| Round intro and countdown (from `app-screens-dec24`, merged as #871) | `RoundIntro.tsx`, the root's `animate-round-in` | take the class off, add `data-motion="fade"` |
| | the live round after GO in a room | use Practice's GO release, so the board is lit from the start |
| Home and tabs (`home-tabs-build-dec24`) | `hp-arrive` in `home-play.css` (320 ms, plays on top of the page's own move) | take it off, or `{...useSettle()}` on the list of cards |
| | Home's refused card (`data-play-slot`, 420 ms) | not the kit: with no database, the panels below slide up as it closes, a layout shift of about 0.02 with the kit on or off |
| Practice flow (`practice-flow-fixes-dec24`) | the in-game help (`PuzzleInstructions.tsx`, `data-help-sheet`) | draw the open help as its own component with `{...useDialogMotion("rise")}` on the scrim |
| App speed (`app-speed-flow-dec24`) | the tab bar | move the highlight on the tap, before the page is ready |
| Any | `SafetyNotices.tsx` | `{...useDialogMotion("fade")}` on the scrim |

Only the Results change has been built. The rest are where to look. On 24 December `rooms-lobby-build-dec24`, `practice-flow-fixes-dec24` and `app-speed-flow-dec24` were not on GitHub.

## Stage 1: every change of screen, as it was

Clips and strips are in `screenshots/page-motion-dec24/before/` (390×844; each strip shows 0, 40, 80, 120, 160, 200, 250, 300, 400 and 600 ms after the tap), with the figures in `figures.json` there. "Stage 3" in the last column is done; the rest is the list above.

### Moving between pages

| Change | Was | Should be | Why | Move | Who applies it |
|---|---|---|---|---|---|
| **Tab to tab** (clip [1](../../screenshots/page-motion-dec24/before/tabs-home-games.mp4) [2](../../screenshots/page-motion-dec24/before/tabs-games-compete.mp4) [3](../../screenshots/page-motion-dec24/before/tabs-compete-shop.mp4) [4](../../screenshots/page-motion-dec24/before/tabs-shop-you.mp4) [5](../../screenshots/page-motion-dec24/before/tabs-you-home.mp4)) | A blink. The old page vanishes in one frame, and the new one comes up from black over 220 ms. The tab bar stays still, but its highlight waits until the new page is ready. | Fade, 140 ms, starting half visible so the screen never goes black. Tab bar and background stay still. | Tabs are side by side, so nothing should slide. This is the most repeated move in the app and today it is its darkest. | fade | Stage 3 |
| **Home to a game's page, and back** (clip [1](../../screenshots/page-motion-dec24/before/pushed-home-game-page.mp4) [2](../../screenshots/page-motion-dec24/before/pushed-game-page-home.mp4)) | The same blink from black in both directions. The same page opened from Games flies in instead. | Forward in, back out. The page arrives from 16 px to the right over 200 ms, and Home returns from the left over 160 ms. | The page is one step deeper. It should not feel like changing tab. | forward / back | Stage 3 |
| **Games to a game's page, and its Back button** (clip [1](../../screenshots/page-motion-dec24/before/game-page-open.mp4) [2](../../screenshots/page-motion-dec24/before/game-page-back.mp4)) | The best move in the app: the tile's art flies to the header in 280 ms while the rest cross-fades in 220 ms. | Kept exactly as it is, at 280 ms. | It shows where the page came from. Joe, 24 Dec: 280 ms is the agreed figure. | keep | None |
| **Game's page back to Games with the phone's own Back** (clip [1](../../screenshots/page-motion-dec24/before/game-page-browser-back.mp4)) | Hard cut. | Back, 160 ms. | The page's own Back button flies home, so the phone's Back should not feel broken beside it. | back | Stage 3 |
| **Home to Rooms, and back** (clip [1](../../screenshots/page-motion-dec24/before/pushed-home-rooms.mp4) [2](../../screenshots/page-motion-dec24/before/pushed-rooms-home.mp4)) | Hard cut going in, then the blink from black coming back. | Forward in, back out. | Going in and coming out should be one move and its reverse. | forward / back | Stage 3 |
| **Home to the Daily, and back** (clip [1](../../screenshots/page-motion-dec24/before/pushed-home-daily.mp4) [2](../../screenshots/page-motion-dec24/before/pushed-daily-home.mp4)) | Hard cut to a loading skeleton, hard cut to the page, then the blink coming back. | Forward once, on whichever comes first (skeleton or page). The swap from skeleton to page does not move. | One tap should give one movement, not two. | forward / back | Stage 3 |
| **You to Settings, and back** (clip [1](../../screenshots/page-motion-dec24/before/you-settings.mp4) [2](../../screenshots/page-motion-dec24/before/you-settings-back.mp4)) | Hard cut going in, the blink coming back. | Forward in, back out. | As Rooms. | forward / back | Stage 3 |
| **Rooms into a room** (clip [1](../../screenshots/page-motion-dec24/before/join-into-room.mp4)) | Hard cut to the loading skeleton, then a hard cut to the room. | Forward on the skeleton. The lobby then fades in. | Joining is a step deeper, and it is the first thing a new player sees in a room. | forward | Stage 3 for the route; lobby adopts the fade |

### Inside a room

| Change | Was | Should be | Why | Move | Who applies it |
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

| Change | Was | Should be | Why | Move | Who applies it |
|---|---|---|---|---|---|
| **Game's page to its intro (Play)** (clip [1](../../screenshots/page-motion-dec24/before/play-page-intro.mp4)) | A near-black frame, then a 200 ms fade up. | Fade, 140 ms, starting half visible. | As the room's intro. | fade | Round intro |
| **3-2-1 to the live round** (clip [1](../../screenshots/page-motion-dec24/before/play-countdown-play.mp4)) | GO opens over the lit board. | Leave it. | This is the version the room should copy. | keep | None |

### Sheets, dialogs and menus

| Change | Was | Should be | Why | Move | Who applies it |
|---|---|---|---|---|---|
| **Every bottom sheet: Boards, player card, room settings, chat, game menu, save your progress** (clip [1](../../screenshots/page-motion-dec24/before/sheet-boards-open.mp4) [2](../../screenshots/page-motion-dec24/before/sheet-boards-close.mp4) [3](../../screenshots/page-motion-dec24/before/card-sheet-open.mp4) [4](../../screenshots/page-motion-dec24/before/card-sheet-close.mp4) [5](../../screenshots/page-motion-dec24/before/lobby-settings-open.mp4) [6](../../screenshots/page-motion-dec24/before/lobby-settings-close.mp4) [7](../../screenshots/page-motion-dec24/before/chat-open.mp4) [8](../../screenshots/page-motion-dec24/before/chat-close.mp4) [9](../../screenshots/page-motion-dec24/before/play-menu-open.mp4) [10](../../screenshots/page-motion-dec24/before/play-menu-close.mp4) [11](../../screenshots/page-motion-dec24/before/you-save-sheet.mp4)) | Consistent: up in 280 ms with the background dimming, down in 200 ms. | Kept exactly as they are, at 280 ms. | Already one family. Joe, 24 Dec: 280 ms is the agreed figure. | rise (already) | None |
| **In-game help and the report dialog** (clip [1](../../screenshots/page-motion-dec24/before/play-help-open.mp4) [2](../../screenshots/page-motion-dec24/before/play-help-close.mp4) [3](../../screenshots/page-motion-dec24/before/lobby-settings-report-open.mp4) [4](../../screenshots/page-motion-dec24/before/lobby-settings-report-close.mp4)) | Hard cut in and out. Help appears while the menu sheet is still sliding away beneath it. | Rise in 280 ms, out in 200 ms, as the sheets. | They sit where sheets sit, so they should move like them. | rise | Stage 3 (report); help is inside the game screen, so on the adoption list |
| **Room menu (the three dots)** (clip [1](../../screenshots/page-motion-dec24/before/lobby-settings-menu-open.mp4)) | Hard cut. | Leave it for now; a 120 ms fade when the lobby is rebuilt. | A small menu under the finger is right to be near instant. | fade | Rooms and lobby |

With Reduce Motion or Battery saver on, tab changes were already cuts and the tile's flight a 120 ms cross-fade. Both are unchanged.

## Limits

- **The old page still leaves in one frame.** A true cross-fade needs the browser's view transitions, which take no taps while they run.
- **Home still darkens a little on the way in**: its cards have a 320 ms arrival of their own on top of the page's move. That is Home's to take off.
- The clips come from a development server with no database, so waits before a page appears are longer than on the live site, and Home, the Daily and joining a room show their empty states. Room steps use the app's real screens in the test harness.
- With Reduce Motion or Battery saver on, eleven page changes were recorded in each and the kit made no move in any of them.
- Nothing here has been tried on a phone.

Recorder: `bun scripts/shots/page-motion-clips.ts --group=app|room|play|sheets --out=<dir>` (a tool, not a check).
