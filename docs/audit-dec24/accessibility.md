# Accessibility audit of the new looks, 24 December 2026

What a player who needs less motion, more contrast, bigger text or something other than colour gets from the December looks.
Branch `claude/accessibility-pass-dec24`, measured on `claude/gameplay-batch-dec22` before any
fix; the Now column says where each finding stands on this branch.

## How it was measured

In Chromium at 375x667 and 390x844, by two tools (not checks): `scripts/shots/a11y-audit.ts` plays each game to a win and a loss
and reads the play, the finish, the box and the results; `scripts/shots/a11y-screens.ts` opens every screen theme-check and
no-wrap-check draw (630). Each compares frames, lists running animations, and reads text size, contrast (against the pixels
behind the letters), tap sizes, labels and clipped text. Every picture used below was also looked at.

| Pass | State |
| --- | --- |
| Every playable game (108), Reduce Motion | done, both sizes, then again at 375x667 on the fixed and merged build: nothing keeps moving |
| Every screen (630), Reduce Motion | done, both sizes, on the fixed build: nothing keeps moving |
| Colour alone, from the same pictures | done, the same 108 games |
| Larger text, games and screens | done at 375x667 |
| Battery saver, games and screens | done, both sizes. It isn't meant to still the finishes; only loading marks and the "searching" ring loop |
| Settings off, for flashes over three a second | done at 390x844 |

**Limits.** This is a browser, not a phone: VoiceOver, TalkBack, the real iOS and Android text-size settings and thumbs are Joe's
to test. Larger text means the browser's own default size raised by a third. Apex, Downhill, Top Bins and Slipstream have no
December finish or box, so only their play and results were read. Pull!'s driver can't solve it, so its win was asked for, not
played. The same four have no finish to measure for flashes. Not read, because the tool ran out of time: Home Run's loss with
larger text. Larger text was read at 375x667 only, and settings off at 390x844 only.

**Read again on 25 December.** The batch redrew about fifty games' looks while the fixes were being made. After the merge each was read
again at 390x844: with the settings off for flashes, and with Reduce Motion on, where every one stands still. Their colours, contrast and
larger text were not read a second time.

## Findings, most serious first

| # | Finding | Where | Now |
| --- | --- | --- | --- |
| 1 | The win crashes to the error page | Charge & Bank, 375x667 | fixed |
| 2 | Large areas flash up to six times a second | Fission's win and loss, Pinball's losses, Spacewalk's loss in the gap | fixed for everyone |
| 3 | Continue can't be pressed | Hover's box | fixed |
| 4 | Text is fitted at the wrong size under Reduce Motion | the whole app | fixed |
| 5 | The results page jumps up and down for ever | Bomb Defusal, 375x667 | fixed |
| 6 | Finish keeps moving under Reduce Motion | Iron Wall win | fixed |
| 7 | Shakes and blinks in play under Reduce Motion | 8 games | fixed |
| 8 | The score counts up for a second under Reduce Motion | every arcade results page | fixed |
| 9 | 30 finish and box pieces end hidden under Reduce Motion | 17 stylesheets | fixed |
| 10 | Smooth scrolling under Reduce Motion | tab bar, rail, shop, tournaments, lobby | fixed |
| 11 | Pieces told apart by colour alone | 9 games, and Downhill's map | fixed with Increase contrast on (Settings, Appearance), as Joe decided |
| 12 | Text under 4.5:1 | 13 games | fixed with Increase contrast on (Settings, Appearance), as Joe decided |
| 13 | Buttons under 44x44 | 11 games, 2 screens | fixed where the look doesn't change |
| 14 | No label for a screen reader | Pull!, Downhill, Slipstream | fixed |
| 15 | A part's points squashed into one letter a line | The Divide results | fixed |
| 16 | Text under 10 px | 8 games' results | fixed, but for Forage's tile points |
| 17 | The end of the results sits below the fold with no hint | 4 games' results | fixed |
| 18 | Words written over each other | Snap, Blueprint and Hundred Metres results, any text size | fixed |
| 19 | Words cut or hidden when text is larger | The Divide, Breaker and challenge results, daily board | fixed |
| 20 | Smaller flashes over three a second | Slider and The Divide just over the limit; Turntable and others under it | fixed: all under it |
| 21 | The scorecard fades away and stays blank | Crazy Golf results, every setting | fixed |

### 1. Charge & Bank: winning crashes at 375x667

The run chart shrinks itself to make room, then grows back, forever, until React stops it (error 185). The player gets "That's one's
on us" in place of the box and results. It happens with every setting, so it is first. `src/puzzles/chargebank.tsx`, `RunCanvas`.

![The error page next to the same win at 390x844](accessibility/01-charge-bank-crash.jpg)

### 2. Fission and Pinball: the finish flashes

Thirteen rings of light leave the middle 96 ms apart, so every spot they cross goes light and dark six times a second. Measured at
390x844 that is 46% of the screen with the settings off and 32% with Battery saver on. The safety rule (WCAG 2.3.1) is no more than
three a second over more than about 148x148 px together: 9% of the smaller phone's screen, 7% of the larger one's. Under Reduce Motion the finish is a still picture, so nobody with that on sees it.

**Fixed for everyone (Joe, 25 December).** Fewer rings, further apart; nothing else in the finishes changes, and each ends on the
picture it ended on. The batch redrew several of these finishes on the same day, so the figures and pictures below are the redrawn ones,
without and with the fix. Every way each game can end was measured, which found two more over the limit: Pinball's loss by draining and
Spacewalk's by falling in the gap. The
limit is 218 squares of 10x10 px flashing more than three times in one second.

| Finish, settings off, 390x844 | Without the fix | Now | What changed |
| --- | --- | --- | --- |
| Fission win | 1851 | 164 | every fourth ring (what Battery saver already did) |
| Fission loss, out of time | 907 | 65 | every second ring, and every second hoop on the beam |
| Pinball loss, out of time | 39 | 39 | was 644; the batch's new drawing already spaces its rings |
| Pinball loss, drained | 377 | 57 | every third ring |
| Spacewalk loss, fell in the gap | 345 | 9 | every second ring |
| Slider win | 243 | 125 | the gap between two letters on a spinning reel is pale green, not clear, so the reel stops blinking |
| The Divide win | 264 | 9 | the bolts change shape every 0.17 s, not every 0.05 s |

Every other finish that was read is under the limit; the highest is Fission's own win. At 375x667 the nine finishes nearest the limit
were read before the redraw, 148 or less. In the pictures the two runs start a fraction of a second apart.

![Fission's win](accessibility/32-fission-win.jpg)
![Fission's loss](accessibility/33-fission-loss.jpg)
![Spacewalk, fell in the gap](accessibility/34-spacewalk-gap.jpg)
![Pinball drained](accessibility/35-pinball-drain.jpg)
![Slider's win](accessibility/36-slider-win.jpg)
![The Divide's win](accessibility/37-divide-win.jpg)

### 3. Hover: Continue can't be pressed

The box's glass dome is drawn over the whole box and takes the tap, so Continue does nothing. Every setting.
`src/puzzles/hoverBox.tsx`.

![Hover's box](accessibility/25-hover-continue.jpg)

### 4. Text fitted at the wrong size under Reduce Motion

The app's rule that ends every animation at once also gives every element a 0.01 ms transition. A size just set then still reads as the
old size until the next frame, so everything that measures its own text got it wrong: names cut or running into the chart, words
broken in two, and the results strip refitting on every frame, which is itself a flicker. One rule in `src/styles.css` fixes it: an
element with no transition of its own gets none. The first version of this report put the broken "Breakdown" button down to its look;
it was this, and it doesn't happen with the settings off.

![Before and after, on two results pages](accessibility/21-text-fit.jpg)

### 5. Bomb Defusal: the results page never settles

At 375x667 the results page shrinks a tall picture to fit. The bomb then measured its own shrunken width, redrew at another size, and
the page fitted it again, on every frame: a quarter of the screen jumps for as long as it is open. Every setting.
`src/puzzles/bombCaseStage.tsx`, `CaseReveal`.

![Three frames of the same results page](accessibility/22-bomb-results-jump.jpg)

### 6. Iron Wall: the win finish keeps moving

The finish is told Reduce Motion is on but its valley still plays: smoke, fire and the wreck change up to 17% of the screen between
frames. `src/lib/arcade/bastionValley.renderer.ts`. Every other finish stands still on its end picture. (Gemstone and
Curl Champ also change between frames, but only because the last in-game word, "CHARGED" or "ON THE BUTTON!", fades out.)

![Two frames of the finish two seconds apart](accessibility/03-iron-wall-finish.jpg)

### 7. Shakes and blinks in play

Found by reading every renderer for timed offsets and on-off drawing that never asks about Reduce Motion:

- **Shakes:** Tenfall (a refused drop), Untangle (a refused drop), Coral Pop (the rows dropping), Gold Rush (TNT and loose rocks).
- **Blinks, 3.75 to 6 a second:** Circuit Duel (the lit fuse and the live wire), True Colours (the rule-change banner), Meteor (the
  stunned comet), Apex (the off-track rain light).

Each one tells the player something, so the fix holds a steady mark rather than removing it. The picture shows the games, not the
motion.

![The games, in play](accessibility/04-shakes-and-blinks.jpg)

### 8. Results: the score counts up

The box shows its full score at once, as it should. The results page after it then counts the same score up from 0 for about a
second in every arcade game. `src/components/duel/ArcadeReveal.tsx`, `useCountUp`.

![Orbit's results on the first frame and settled](accessibility/02-results-count-up.jpg)

### 9. Finish and box pieces that end hidden

`reduced-motion-end-check` fails with 30 lines. Reduce Motion cuts every animation to its last frame, and these pieces' last frame is
invisible. All 30 are things that leave (sparks, beams, a lid, a falling link), so the end picture is complete without them; the
stylesheets just never say so. Four of them pictured, on their end state.

![Four finishes under Reduce Motion](accessibility/05-hidden-pieces.jpg)

Files: `looks/skid.css`, `blueprint.css`, `light.css`; `polish-speed/speed-redesign.css`, `ascend-climb.css`, `chain-charms.css`;
`polish-word/looks/roundabout.css`, `thief.css`, `interlock-look.css`, `swapword-look.css`, `word-scene.css`, `slider-look.css`,
`strikeout-look.css`, `forage-look.css`; `puzzles/doubleTakeBox.css`; `polish-layout/minigolf-box.css`, `pool-box.css`.

### 10. Smooth scrolling

Five places scroll with `behavior: "smooth"` whatever the setting: `AppTabBar`, `AppRail`, `ShopFront`, `TournamentHub`,
`RoomLobby`. Found in the code; the picture is the shop.

![The shop](accessibility/16-smooth-scroll.jpg)

### 11. Colour alone

Each picture is as drawn, as a red-green colour-blind player sees it, and in grey.

- **Codebreaker:** the red and green pegs become the same olive, so the code can't be worked out.
- **Colour Flood:** pink and mint become the same grey, on the board and on the buttons.
- **Chroma Lines:** orange, brown and yellow close up. Joe asked on 22 Nov to keep the colour-blind symbols; the new look dropped them.
- **Ball Tracker:** red and blue stay apart for red-green blindness but not in grey, and nothing else marks the cups.
- **Topsy-Turvy:** eight marbles by colour alone; red, orange and lime close up, as do blue and purple.
- **Landing Lights:** planes match runways by colour alone; orange and lime become one yellow.
- **Polypotions:** blue and purple look the same.
- **Snap:** a "Colour" round asks for the card's colour, and nothing else names it.
- **Trio:** red and green tiles close up; the shapes don't say which colour.
- **Downhill:** the results map marks gates made and missed in green and red (minor: the count is written beside it).

With Increase contrast on (Settings, Appearance), each colour now carries one shape, the same in every game (Trio uses R, P, G). With it off
nothing is drawn differently.

![Codebreaker](accessibility/06-colour-codebreaker.jpg)
![Colour Flood](accessibility/07-colour-flood.jpg)
![Chroma Lines](accessibility/08-colour-chroma-lines.jpg)
![Ball Tracker](accessibility/09-colour-ball-tracker.jpg)
![Topsy-Turvy, Landing Lights, Polypotions, Snap, Trio](accessibility/23-colour-more-games.jpg)

The shapes, with Increase contrast on:

![Nine games with their marks](accessibility/24-colour-marks-on.jpg)

Checked and fine, because shape or a mark says the same: Coral Pop, Gemstone, Spacewalk, Tessellate, Roofbound, Crowns.

### 12. Contrast under 4.5:1

Measured against the pixels behind the letters. Large text counts the same: DESIGN.md asks 4.5:1 for all of it.

| Game | Text | Ratio |
| --- | --- | --- |
| Checkout | ring numbers over the lit wood | 1.1 to 3.0 |
| Colour Flood | letters on the results strip; words in the box | 1.4 to 4.0; 3.4 to 4.3 |
| Counterweight | finish: numbers, "Par", move count | 1.4 to 3.9 |
| Mosaic | box: "Round score", the score | 2.2, 2.7 |
| Bomb Defusal | loss finish: the clue words | 2.3 to 4.3 |
| Regions | results: the ghost numbers | 2.4 |
| Tessellate | box: Continue | 3.1 |
| Codebreaker | finish: row labels | 3.3 to 4.1 |
| Ballpark | results: number tags | 3.4 |
| Kakuro | finish and results: sums | 3.4 to 4.4 |
| Pull! | box: part points | 3.6 |
| Ball Tracker | finish: "1 change", "Par"; tray points | 3.7; 4.4 |
| Three Cups | box: part points | 4.4 |

![Counterweight, Kakuro, Ballpark](accessibility/10-contrast-numbers.jpg)
![Mosaic, Tessellate, Colour Flood, Pull!, Three Cups](accessibility/11-contrast-boxes.jpg)
![Bomb Defusal, Colour Flood, Regions, Codebreaker](accessibility/12-contrast-other.jpg)

Checkout's ring numbers read well by eye (white on the black ring), so its figure needs a second look before any change. Outlined
display words ("Lightning") and numbers filled with a gradient (Gold Rush, Home Run, Spacewalk) read as 1.0 by the tool and are not findings.

### 13. Buttons under 44x44

| Control | Size | Fix without changing the look |
| --- | --- | --- |
| Topsy-Turvy results: step chips | 22x22 | no: they touch each other |
| Topsy-Turvy results: board tabs | 91x36 | no: the row above touches |
| Island Link, Loopline results: Your answer / Solution | 112x36 | yes |
| Fission box: Continue | 146x38 | yes |
| Regions at 375: number keys | 38x52 | no: eight in a row |
| Checkout results: Yours / Solution | 86x40 | yes |
| True Colours box: Continue | 200x38 | yes |
| Hundred Metres box: Continue | 238x42 | yes |
| Topsy-Turvy, Blueprint, Chroma Lines, Loopline, Iron Wall boxes: Continue | 40 to 43 tall | where nothing is beside it |
| Circuit Duel at 375: the overdrive strip | 367x40 | no: the board is above, the edge below |
| Bomb Defusal at 375: clue cards | 182x43 | no: they touch each other |
| Username: colour swatches | 39x40 | no: eight in a row |
| Room settings and Brain: filter chips | 40 to 42 tall | no: rows 6 px apart |

![Small buttons](accessibility/18-small-buttons.jpg)

### 14. No label for a screen reader

The canvas behind Pull!'s finish and box, and the course maps on Downhill's and Slipstream's results, are neither named nor hidden.
Every button the tool met has a name.

![Downhill's results map](accessibility/19-unlabelled.jpg)

### 15. The Divide's results

"Deep capture chains" leaves no room for "20/20", which falls into one character a line (390) or off the edge (375). Settings on or
off. The box already calls this part "Deep chains", which fits. **Fixed:** the results now call it that too. The part and its points are the
stored ones. The map also draws at the size it is shown, so its words are no longer shrunk with it.

![The Divide's parts](accessibility/14-divide-row.jpg)

### 16. Text under 10 px

Results pictures at 375: The Divide's map (6 px), Bomb Defusal's little bomb (6 to 10 px), Charge & Bank's chart (7.6 px), Curl Champ's
stone numbers (8.6 px), Codebreaker's "Code" and "Free" (8.9 px). At 390 The Divide and Bomb Defusal stay under 10. Read again
for the fix, four more were found: Checkout's ring numbers (8.7), The Reactor's chart (9.7), True Colours' words (9.6) and Nucleus's
letters (9.2).

**Fixed:** all are 10 px or more at both sizes, on the results only; the games in play are unchanged. **Left:** the small points in the corner of
Forage's tiles (5 to 7 px). At 10 px they would cover the letters; each word's points are listed under the board.
Also the hole's number on the little flag in Crazy Golf's map, which the line under the map repeats.

![Small text on five results pages](accessibility/17-small-text.jpg)
![Five of them now](accessibility/40-small-text-after.jpg)

### 17. Results that run below the fold

The last line sits under the buttons with nothing to say the page scrolls: Five Hands ("185 + 30 = 200"), Free Cell ("Cards home"),
Mahjong Solitaire ("Pairs taken"), Crazy Golf (the map's key).

**Fixed:** the table or the hole's map narrows until the last line is on screen (`src/components/duel/fitPicture.ts`). Where it already
fitted, nothing changes. Bomb Defusal, Forage and Nucleus still scroll on the smaller phone: their lists fade out at the foot to say so.

![Four results pages](accessibility/15-cut-results.jpg)
![The same four now](accessibility/39-results-fold-after.jpg)

### 18. Words over words

Snap's "Mistakes by rule" writes its three long labels ("Number: 7 missed, 6 wrong") on one line each, across each other. Blueprint's
"1 · 1 missed" runs out of its tile. Any text size. **Fixed:** a label shrinks to 10 px, then takes two lines, and Snap's says the rule on
one line and the count on the next. Snap's 21 bars, whose figures also touched, stand in two rows on a phone.

![Snap and Blueprint](accessibility/27-labels-collide.jpg)

Hundred Metres at 375x667: the race picture is shrunk over its own colour key, so "off the beat" and "stumble / knock" can't be read,
with a third of the panel empty below. At 390x844 it is right. **Fixed:** the picture opens at the smaller height, instead of being fitted
tall and then shrinking.

![Hundred Metres at the two sizes, before](accessibility/29-hundred-metres-key.jpg)
![Snap, Blueprint and Hundred Metres now](accessibility/41-labels-after.jpg)

### 19. Cut or hidden with larger text

In The Divide the map lay over the parts and their points fell off the edge. The parts now take one column. Three more lines ended in
"…" and now take two lines: each round's line on a challenge's results, "Bricks broken" in Breaker's results, and "Hidden player" on the
daily board. All four change only when the player's own text size is larger. Most sizes in the app are fixed in pixels, so the browser's
text setting changes little else: nothing more was cut in the games and screens read.

The challenge's round line was cut at the normal size too ("Hits 0 / 58, Wrong 0, …"). **Fixed:** it takes a second line.

![The Divide](accessibility/28-divide-larger-text.jpg)

![A challenge's results](accessibility/31-larger-text-cuts.jpg)

### 20. Smaller flashes

The share of the screen flashing more than three times in its worst second:

| Finish | Settings off | Battery saver |
| --- | --- | --- |
| Slider win | 9% | 10% |
| The Divide win | 9% | 3% |
| Turntable win | 5% | 6% |
| Fission loss | see 2 | 5% |
| Spacewalk win | 5% | 3% |
| Wavefront win | 5% | 4% |
| Touchdown loss | 2% | 4% |
| Rally loss | 4% | under 1% |
| Breaker loss | under 1% | 4% |

Every other finish is 3% or less. **Slider's win** (its letter reels spinning past) and, with the settings off, **The Divide's win** (its
flickering lightning) read just over the limit. **Both are fixed: see 2.** All stand still under Reduce Motion.

![Turntable solved](accessibility/20-flash-turntable.jpg)

### 21. Crazy Golf: the scorecard goes blank

On the results each hole under par faded out as it landed and never came back, so a good round showed an empty strip where the
scorecard belongs; it is also how a player switches holes. It happens with every setting: the page asked the effects kit for "match",
which clears a piece off a board. **Fixed:** it now asks for "combo", a small pop that stays. Found while fixing 17; the first pass missed it.

## Seen on the way, not accessibility

- The results under the strip are empty in Night Shift, Ringer, Swish, Flightpath, Gold Rush, Swerve and
  Touchdown in this harness. It may be the
  harness's practice answer, not the app; worth one look on a phone.

## Where the Increase contrast setting is

**Settings, under Appearance: "Increase contrast".** It is on the first screen of Settings on both phone sizes, with "Shapes on coloured
pieces, stronger words." under it. It is new: before, only the phone's own setting did this. It is off to begin with, is kept on the
device, and nothing looks different while it is off. If the phone's own Increase Contrast is on, the switch shows on and says so.

It draws the marks in finding 11 and the stronger words in finding 12. The signed looks carry no symbols inside coloured pieces
otherwise (Joe, 23 December).

![The switch](accessibility/38-contrast-setting.jpg)

## Controls that cannot grow

Left as they are, as Joe asked: each touches its neighbour, so a larger tap area would take taps meant for the next one.

| Control | Size | Why |
| --- | --- | --- |
| Topsy-Turvy results: step chips | 22x22 | they touch each other |
| Topsy-Turvy results: board tabs | 91x36 | the row above touches |
| Regions at 375: number keys | 38x52 | eight in a row |
| Circuit Duel at 375: the overdrive strip | 367x40 | the board above, the edge below |
| Bomb Defusal at 375: clue cards | 182x43 | they touch each other |
| Username: colour swatches | 39x40 | eight in a row |
| Room settings and Brain: filter chips | 40 to 42 tall | rows 6 px apart |
