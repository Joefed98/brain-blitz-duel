# Joulz on a computer and on the TV view, 24 Dec 2026

The findings are from `claude/gameplay-batch-dec22` at `8a7ade251`; the fixes sit on a later merge of it. **Nothing here was seen on a real TV or a real computer screen.** It was all headless
Chromium in a cloud container, on the repo's own harness (the real screens with made-up players and no network). 3D games are drawn in software
there, at 0.7 of the size, so they look softer in these pictures than on a real graphics card. Speed and smoothness were not judged.

**What was opened**

- Home and every tab, 33 screens, at 1280×720, 1440×900 and 1920×1080.
- A room of 2 and a room of 16 through a whole match (lobby, prepare, title, intro, round, reveal, result, standings, held scores, winner, podium), all three sizes.
- All 108 active games as a live room round, all three sizes, with a mouse layout. No page errors.
- The keyboard: every key pressed once in a live round of every game, at 1440×900. No listed key is dead; the few that did nothing depend on the moment or the deal (Colour Flood's sixth colour is Hard and Expert only).
- The computer's intro screen only through the room screens (finding 17), not for every game: that sweep caught only the loading picture on a busy machine.
- Every game's result screen at 1440×900 only. The puzzles' boards and the arcade race track are sound there.
- The TV: every moment of a match with 2, 6 and 16 players at three sizes; all 108 intros; all 108 "winner's replay" panels; a dropped connection.

## What was fixed

Findings 1 to 13 and 19 are fixed here, for a computer and the TV only. Findings 14 to 18 and 20 are left for Joe. The two just below are fixed on phones as well.

![Computer, after](desktop-tv/after-computer.jpg)
![The room panel and the menu, after](desktop-tv/after-panel.jpg)
![TV, after](desktop-tv/after-tv.jpg)

## Fixed on phones too, with Joe's yes (24 Dec 2026)

Only the picture's place and its drawer changed: no sim, stamp, score or stored run.

### Apex was drawn off the right edge of a phone

![Apex on a phone](desktop-tv/after-apex-phone.jpg)

One shared line, `bleedThree` in `src/components/puzzles/ArcadeCanvasStage.tsx`, cleared the 3D canvas's width, and Apex's canvas fell back to a 2:1 shape: 1584 px wide on a 390 px phone. At
375×667 it was 429 px wide, which cut the lap and time chips at the edges. It now keeps its own width: 390 and 375. Only Apex is affected; the other full-screen 3D games set their own. Apex's replay was sound and is
pixel for pixel the same at the end of the run. `main` had the same code, so the live site may show this until the batch is out; that was not tested.

### Flightpath's replay was a black picture, on phones and the TV

![Flightpath's replay on a phone](desktop-tv/after-flightpath-phone.jpg)

`src/lib/replay/playback.renderer.ts` drew every round with the first Flightpath's drawer, which fails on a round from stamp 10 on. Those rounds are now drawn by the live game's own drawer, so the replay shows
the draw, the flight and the arrows in the target; stamp 10 keeps its older field and stamp 11 has the signed one. The stored runs of stamps 4 to 9 draw exactly as before (24 frames compared).

## Findings, most serious first

### 1. Apex on a computer: the race is drawn far to the right

![Apex](desktop-tv/00-apex-off-centre.jpg)

All three sizes. The car is nearly under the room panel and half the track is hidden. Same cause as above (1800 px wide where the play area is 984). **Fixed**, for the computer.

### 2. TV: the winner's board is a thumbnail, a bar, or nothing

![The panel on the TV](desktop-tv/01b-tv-winners-board-close.jpg)

After a puzzle round the board is drawn at phone size in a large empty panel, with text of 10 to 13 px where a TV needs 28. It also shows "Skip" and "Watch",
which nobody at a TV can press, and "No replay for this game yet". Minefield, Cue Ball, Outpost, The Reactor, Rally, Moon Climb and Grappler shrank to one slim
line once the replay ended. Swerve drew nothing under its heading. **Fixed**: the board fills the panel, the last picture
stays up, the buttons are gone, and a run that can't be replayed leaves no empty panel. (Cue Ball and Swerve have no playable stored run here, so their real panels were not seen.)

### 3. TV: a lost connection is never mentioned

![A TV that lost its connection](desktop-tv/02-tv-lost.jpg)

After 45 seconds without an answer the TV still says LIVE, with the clock at 0:00 and players "Playing". **Fixed**: after three requests in a row fail, "Connection lost, trying again" takes the place of the round and LIVE until the next answer.

### 4. TV: many intros show the game's old look

![Cue Ball](desktop-tv/03-tv-intro-old-looks.jpg)
![Colour Flood](desktop-tv/03b-tv-intro-old-looks.jpg)

The TV shows a small example picture instead of the demo the phones play. Old or plainly different from the game today: Counterweight, Top Bins, Topsy-Turvy,
Lightbender, Crazy Golf, Cue Ball, Curl Champ, Home Run, Coral Pop, Colour Flood, Mosaic, Slider, Forage, Apex, Gemstone, Lamplighter, Hundred Metres, Touchdown and
Landing Lights. The picture is also small in its box, and 99 of the 108 intros have text under 28 px in it. **Fixed**: the TV plays the phones' demo, large, and scales the example up where a game
has no current demo. The demos live in the database, which this session can't read: with the ones recorded in the repo, 33 games play one and 75 show the example.
Hundred Metres, Landing Lights, Lightbender, Topsy-Turvy, Slider and Forage still have a plain or old example until new art is signed off. Puck Rush's and Vertigo's examples have
labels printed over each other at the top, on phones too.

### 5. Mahjong Solitaire: the top row of tiles is cut in half

![Mahjong](desktop-tv/05-mahjong-top-row.jpg)

All three sizes; phones are fine. A strip cut off the top of the old table (39 units) now cuts into the new one, which starts at 12.6. **Fixed.** `hud-bands-check` passes because it measures the old table (see "Check lines").

### 6. The room panel shows totals without the last round

![Podium and panel](desktop-tv/04-panel-final-totals.jpg)

Once a match is over the podium says 525 to 486 and the panel beside it 351 to 325. If the last round changed the lead, the panel has the wrong player on top. 2 and 16 players. **Fixed.**

### 7. Nucleus at 1920×1080: the dial is squashed

![Nucleus](desktop-tv/06-nucleus-dial.jpg)

The dial is an oval and its letters overlap. **Fixed.**

### 8. Compete at 1280×720: the ratings run into each other

![Compete](desktop-tv/08-compete-rating.jpg)

**Fixed.**

### 9. The room panel in a live round

![Code and name](desktop-tv/07-room-code-covered.jpg)
![Players at 1280×720](desktop-tv/09-panel-720.jpg)

- "Hide panels" covers the room code, in every game.
- The opponent's name is cut with "…" in every puzzle.
- At 1280×720 the player list has room for half a row, so the opponent can't be seen.
- A long name beside "finished ✓" loses its top line.

**Fixed**, all four.

### 10. Keys that work but are not shown, and buttons with no key

![Crowns and Blueprint](desktop-tv/12-no-keys-shown.jpg)

- No keys shown at all: Blueprint, Untangle.
- Undo and Reset take Z and R but never say so: Crowns, Loopline, Island Link, Turntable.
- No Undo or Reset key existed: Mosaic, Shikaku, Lamplighter.
- Undo's Z missing on Hanoi; Heave, Skid and Topsy-Turvy show neither.
- Tessellate listed Z though its Undo is gone.
- Exact, Round Trip (Undo), Codebreaker (Clear) and Trio show no key on those buttons.
- In a room the full key list is behind the closed "Controls · Keyboard" tab.

A mouse player loses no move by this, but they reach for the pointer where a thumb is already on the button. **Fixed** for Blueprint, Untangle, Crowns, Hanoi, Heave, Skid, Topsy-Turvy, Tessellate, Round Trip and Turntable, and Mosaic, Shikaku and
Lamplighter now have Z and R. Island Link and Loopline now list Z and R under Controls, but the
buttons themselves need a check line changed (below). Exact isn't in the list of games with a button row, which phones read too, so it was left; Codebreaker's Clear and Trio's icons have no key and were left too.

### 11. Leaderboards: the podium blocks stand left of their cards

![Leaderboards](desktop-tv/10-leaderboard-podium.jpg)

**Fixed.** The emblem also runs behind the end of a long name on these cards; that is the card's own design, so it is only noted.

### 12. Side menu at 1280×720: Settings is below the edge

![Side menu](desktop-tv/13-rail-720.jpg)

**Fixed**, for a guest and for a full account.

### 13. True Colours: the finish darkens a box, not the table

![True Colours](desktop-tv/17-true-colours.jpg)

At 1440×900 and 1920×1080 the finish's shade stops short of the sides with hard edges. **Fixed.**

### 14. Hanoi's Undo is the wrong button, on phones too

![Hanoi](desktop-tv/11-hanoi-undo.jpg)

It is small, blue and off its place because the hidden word "free" stops it being recognised as an Undo. The look is the phone's as well, so it is **left for Joe**.

### 15. Plain black sides beside the world

![Black sides](desktop-tv/14-black-sides.jpg)

Swerve, Swish, Flightpath, Top Bins, Ringer, The Reactor, Bonk and Night Shift. New scenery is new art, which needs a signed mockup. **Left for Joe.**

### 16. Scenery that stops in a hard line

![Hard sides](desktop-tv/18-hard-sides.jpg)

Slipstream, Counterweight and Vertigo, and more mildly Exact and Meteor. **Left for Joe** (same reason).

### 17. The intro on a computer is a phone picture in a wide black box

![Intro](desktop-tv/15-intro-box.jpg)

Every tall game. A new layout, so it needs a mockup. **Left for Joe.**

### 18. Some boards don't grow at 1920×1080

![Small boards](desktop-tv/16-small-boards.jpg)

Pipeline, Forage, Swapword, Slider and Strikeout keep about the size they have at 1440×900. They are easy to read and to hit. **Left for Joe.**

### 19. TV: a line meant for the player's own phone

![Winner card](desktop-tv/19-tv-guest-line.jpg)

A guest who wins is told "Save your progress to make a card" on the TV. **Fixed** (the batch did the same on the same day).

### 20. Tournaments at 1280×720: the fourth card runs past the column

![Tournaments](desktop-tv/20-schedule-1280.jpg)

The row scrolls sideways, so nothing is lost. Noted only.

### Smaller, no fix planned

- Key labels on buttons are 10 px, the app's own minimum.
- Settings and You say "on this phone" on a computer, and Settings shows Haptics there.
- On the TV another player's board can say "Your solution" or "Your race": the words are part of the game's result screen, shared with phones.
- The Puck Rush text says "thumb".

## Mouse against thumb

- No control was found that only works by touch.
- **Free Cell** sends different cards from a phone and a computer for the same touch points in `desktop-fairness-check`. That is not unfair: the new table lays its cards out for the
  screen, and the game is told which card was picked, not where. Both computer sizes agree.
- **Cue Ball**: `desktop-fairness-check` gets a full-power shot at phone sizes and a weak one, or none, at computer sizes. **The power is fair; the aim could not be compared.** The new cue reads a
  hand held still for 120 ms as a new, softer power, by the time stamped on each move. This container, with no graphics card, took 150 to 225 ms between moves at computer size and 85 to 115 at
  phone size. Sent to the real game with moves 40 ms apart, the same stroke gave full power (1000) at 1440×900 and 1920×1080, and 986 at 375×667; the 414×896 run failed in the test itself.
  A computer that can only draw the table at under about 8 pictures a second would lose power the same way.
  The aim differed between sizes and between runs, because the check's earlier drags turn it by their speed. So the check can't prove the new Cue Ball's aim either way, even with its line below changed.

## Checks, before and after

Before is the batch as audited (`8a7ade251`); after is this branch with the batch merged in at `17dc4ee19`. Every failure left is the batch's own: each was compared with the batch's code or comes from its
newest looks.

| Check | Before | After |
| --- | --- | --- |
| tv-check | pass, 193 | pass |
| tv-connect-check | pass | pass |
| rooms-tv-fixes-check | pass, 50 | pass |
| desktop-buttons-check | **fail**, 1 of 258 | **pass**, 261 |
| desktop-layout-check, part 1 of 3 | **fail**, 10: Cue Ball | **fail**, the same 10 |
| desktop-layout-check, part 2 of 3 | **fail**, 2: Tilt, Downhill | **fail**, 4: the same 2, and the batch's new Vertigo and Iron Wall |
| desktop-layout-check, part 3 of 3 | **fail**, 12: Cue Ball; canvas width of Bomb Defusal, Top Bins, Touchdown, Slipstream | **fail**, 14: the same 12, and the batch's new Orbit and Roofbound |
| desktop-fairness-check | **fail**, 8: Cue Ball (6), Free Cell (1), `vertigoSteer.ts` (1) | **fail**, 7: the batch fixed the last |
| desktop-geometry-check | not run | **fail**, 20: line for line the same on the untouched batch (Mirror Maze's column, Breaker at 1920, canvas width of Tilt and Orbit) |
| arena-world-check, parts 1 to 3 of 4 | not run | **fail**, 5, 8 and 2: all 15 the same on the untouched batch |
| arena-world-check, part 4 of 4 | not run | pass |
| theme-check, the screens touched only | not run | **fail**, 6: all one old style name (`--th-rail`) in Word Thief's `thief.css`, the same on the untouched batch |
| no-wrap-check, the screens touched only | not run | pass, 63 |
| design-lint, game-controls, score-bug, header-line, instant-replay, three-racing, replay-board, hud-bands, nav, leaderboards-ui, desktop-no-cut (1 and 2 of 2) checks | not run | pass |

### Checks for the two phone fixes

- Pass: reveal-score-check; replay-check (732 stored runs), replay-play-check, replay-flow-check, replay-board-check, instant-replay-check, skins-replay-check, arcade-self-replay-check (4 parts), arcade-fx-check (3 parts).
- Pass, Apex: racing-check, racing-v6-check, racing-levels-check, racing-render-check, apex-overhaul-check, three-racing-check.
- Pass, Flightpath: flight10-check, flightpath-hit-check, bullseye-standard-check, bullseye-cross-flip-tuning-check, sports-looks-check, sports-looks-3d-check, three-sports-check, three-tilt-check.
- Pass: arcade-play-check for Apex, Flightpath, Crazy Golf, Home Run and Curl Champ (the games that share the canvas code).
- **arcade-device-bottom-check and bottom-clearance-check** pass for a game when it is not the first one opened. The first one times out after 90 s here, whichever game it is, and on the batch alone too: the new dev
  server spends that long building every game's generator before its first deal.
- replay-access-check (79) and replay-sound-check (43) failed on the batch alone too; both pass 10 runs out of 10 since their set-up was fixed with Joe's yes (25 Dec 2026), see 5 and 6 below.

## Check lines that would need changing (none has been changed)

1. **Cue Ball stands upright on a computer on purpose since its 3D table** (`PhoneShell.tsx`, `upright`), but two checks still want it turned.
   - `scripts/desktop-layout-check.ts`, in `judgeGame`
     - before: `const want = DESKTOP_MODES[type].mode;`
     - after: `const want = type === "pool" ? "tall" : DESKTOP_MODES[type].mode;`
   - `scripts/desktop-fairness-check.ts`, in `GAMES` (its comparison of Cue Ball's shots would still fail here, see above)
     - before: `{ type: "pool", mode: "rotate" },`
     - after: `{ type: "pool", mode: "tall" },`
2. **3D canvases are drawn at 0.7 without a graphics card.** The check allows it for three canvases only.
   - `scripts/desktop-layout-check.ts`
     - before: `if (c.matches("canvas.sc-canvas, canvas.rg-3d, canvas.bt-3d")) {`
     - after: `if (c.matches("canvas.sc-canvas, canvas.rg-3d, canvas.bt-3d, canvas[data-three-view]")) {`
   - This covers Cue Ball, Tilt, Downhill, Top Bins, Slipstream, Vertigo, Iron Wall, Orbit and Roofbound. Bomb Defusal (603 for 402) and Touchdown (41 for 62) are a different ratio and are not explained yet.
3. **Island Link and Loopline do take Z and R.**
   - `scripts/desktop-buttons-check.tsx`, line 118
     - before: `check(hintFor("bridges", "Undo", "actions", 0) === null && hintFor("fences", "Reset", "actions", 1) === null, "buttons with no key get no hint (Island Link, Loopline)");`
     - after: `check(hintFor("bridges", "Undo", "actions", 0) === "Z" && hintFor("fences", "Reset", "actions", 1) === "R", "Island Link and Loopline show the Z and R they take");`
4. **`hud-bands-check` measures the old Mahjong table.**
   - `scripts/hud-bands-lib.ts`, case `"mahjong"`
     - before: `world: () => ({ width: g.MAHJONG_WORLD_W, height: g.MAHJONG_WORLD_H })`
     - after: the signed table's size (`SIGNED_W` × `SIGNED_H`, 390 × 792). The new table is also one full-width layer, which the check takes for a backdrop, so it needs a rule for that too.
5. **Done with Joe's yes, 25 Dec 2026: `replay-access-check` uses a room id the server no longer takes.** Four of its 70 lines fail, the same on the batch without this branch. Since the server reliability work the replay loader accepts only a real room id
   (a UUID); the check's pretend room is `r1`. Real rooms are not affected. With the id changed on a throwaway copy, all 79 pass.
   - `scripts/replay-access-check.ts`, all 13 places
     - before: `"r1"`
     - after: `"00000000-0000-4000-8000-000000000001"`
6. **Done with Joe's yes, 25 Dec 2026: `replay-sound-check` stops before it checks anything**, the same on the batch without this branch: its stand-in browser has no `requestAnimationFrame`, which the maze's garden board now uses. With the line below on a
   throwaway copy, all 43 pass.
   - `scripts/replay-sound-check.tsx`, after line 27 (just past the loop, not inside it)
     - before: nothing there
     - after: `g["requestAnimationFrame"] ??= win.requestAnimationFrame.bind(win); g["cancelAnimationFrame"] ??= win.cancelAnimationFrame.bind(win);`
