# Accessibility audit of the new looks, 24 December 2026

What a player who needs less motion, more contrast, bigger text or something other than colour gets from the December looks.
Branch `claude/accessibility-pass-dec24`, measured on `claude/gameplay-batch-dec22` before any fix.

## How it was measured

In Chromium at 375x667 and 390x844, by two tools (not checks): `scripts/shots/a11y-audit.ts` plays each game to a win and a loss
and reads the play, the finish, the box and the results; `scripts/shots/a11y-screens.ts` opens every screen theme-check and
no-wrap-check draw (630). Each compares frames, lists running animations, and reads text size, contrast (against the pixels
behind the letters), tap sizes, labels and clipped text. Every picture used below was also looked at.

| Pass | State |
| --- | --- |
| Every playable game (108), Reduce Motion | 85 read, the rest running |
| Every screen (630), Reduce Motion | running |
| Colour alone, from the same pictures | the 85 games above |
| Larger text, games and screens | next |
| Battery saver, games and screens | next |
| Settings off, for flashes over three a second | last |

**Limits.** This is a browser, not a phone: VoiceOver, TalkBack, the real iOS and Android text-size settings and thumbs are Joe's
to test. Larger text means the browser's own default size raised by a third. Apex, Downhill, Freekick and Slipstream have no
December finish or box, so only their play and results were read. Pull!'s driver can't solve it, so its win was asked for, not
played.

## Findings, most serious first

| # | Finding | Where | Plan |
| --- | --- | --- | --- |
| 1 | The win crashes to the error page | Charge & Bank, 375x667 | fix |
| 2 | Finish keeps moving under Reduce Motion | Iron Wall win | fix |
| 3 | Shakes and blinks in play under Reduce Motion | 8 games | fix |
| 4 | The score counts up for a second under Reduce Motion | every arcade results page | fix |
| 5 | 30 finish and box pieces end hidden under Reduce Motion | 17 stylesheets | fix |
| 6 | Smooth scrolling under Reduce Motion | tab bar, rail, shop, tournaments, lobby | fix |
| 7 | Pieces told apart by colour alone | Codebreaker, Colour Flood, Chroma Lines, Ball Tracker | fix for phones asking for more contrast; default is Joe's |
| 8 | Text under 4.5:1 | 13 games | fix for phones asking for more contrast; default is Joe's |
| 9 | Buttons under 44x44 | 9 games | fix where the look doesn't change |
| 10 | No label for a screen reader | Pull!, Downhill, Slipstream | fix |
| 11 | "Breakdown" squeezed or overlapping on the results strip | every results page | Joe |
| 12 | A part's points squashed into one letter a line | The Divide results | Joe |
| 13 | Text under 10 px | 5 games' results | Joe |
| 14 | The end of the results sits below the fold with no hint | 4 games' results | Joe |
| 15 | Flashes faster than three a second with the settings off | Turntable, launch screen, several arcade games | measured in the settings-off pass |

### 1. Charge & Bank: winning crashes at 375x667

The run chart shrinks itself to make room, then grows back, forever, until React stops it (error 185). The player gets "That's one's
on us" in place of the box and results. It happens with every setting, so it is first. `src/puzzles/chargebank.tsx`, `RunCanvas`.

![The error page next to the same win at 390x844](accessibility/01-charge-bank-crash.jpg)

### 2. Iron Wall: the win finish keeps moving

The finish is told Reduce Motion is on but its valley still plays: smoke, fire and the wreck change up to 17% of the screen between
frames. `src/lib/arcade/bastionValley.renderer.ts`. The other finishes read so far stand still on their end picture. (Gemstone and
Curl Champ also change between frames, but only because the last in-game word, "CHARGED" or "ON THE BUTTON!", fades out.)

![Two frames of the finish two seconds apart](accessibility/03-iron-wall-finish.jpg)

### 3. Shakes and blinks in play

Found by reading every renderer for timed offsets and on-off drawing that never asks about Reduce Motion:

- **Shakes:** Tenfall (a clear), Untangle (a refused drop), Coral Pop (the rows dropping), Gold Rush (TNT and loose rocks).
- **Blinks, 3.75 to 6 a second:** Circuit Duel (the lit fuse and the live wire), True Colours (the rule-change banner), Meteor (the
  stunned comet), Apex (the off-track rain light).

Each one tells the player something, so the fix holds a steady mark rather than removing it. The picture shows the games, not the
motion.

![The games, in play](accessibility/04-shakes-and-blinks.jpg)

### 4. Results: the score counts up

The box shows its full score at once, as it should. The results page after it then counts the same score up from 0 for about a
second in every arcade game. `src/components/duel/ArcadeReveal.tsx`, `useCountUp`.

![Orbit's results on the first frame and settled](accessibility/02-results-count-up.jpg)

### 5. Finish and box pieces that end hidden

`reduced-motion-end-check` fails with 30 lines. Reduce Motion cuts every animation to its last frame, and these pieces' last frame is
invisible. All 30 are things that leave (sparks, beams, a lid, a falling link), so the end picture is complete without them; the
stylesheets just never say so. Four of them pictured, on their end state.

![Four finishes under Reduce Motion](accessibility/05-hidden-pieces.jpg)

Files: `looks/skid.css`, `blueprint.css`, `light.css`; `polish-speed/speed-redesign.css`, `ascend-climb.css`, `chain-charms.css`;
`polish-word/looks/roundabout.css`, `thief.css`, `interlock-look.css`, `swapword-look.css`, `word-scene.css`, `slider-look.css`,
`strikeout-look.css`, `forage-look.css`; `puzzles/doubleTakeBox.css`; `polish-layout/minigolf-box.css`, `pool-box.css`.

### 6. Smooth scrolling

Five places scroll with `behavior: "smooth"` whatever the setting: `AppTabBar`, `AppRail`, `ShopFront`, `TournamentHub`,
`RoomLobby`. Found in the code; the picture is the shop.

![The shop](accessibility/16-smooth-scroll.jpg)

### 7. Colour alone

Each picture is as drawn, as a red-green colour-blind player sees it, and in grey.

- **Codebreaker:** the red and green pegs become the same olive, so the code can't be worked out.
- **Colour Flood:** pink and mint become the same grey, on the board and on the buttons.
- **Chroma Lines:** orange, brown and yellow close up. Joe asked on 22 Nov to keep the colour-blind symbols; the new look dropped them.
- **Ball Tracker:** red and blue stay apart for red-green blindness but not in grey, and nothing else marks the cups.

![Codebreaker](accessibility/06-colour-codebreaker.jpg)
![Colour Flood](accessibility/07-colour-flood.jpg)
![Chroma Lines](accessibility/08-colour-chroma-lines.jpg)
![Ball Tracker](accessibility/09-colour-ball-tracker.jpg)

Checked and fine, because shape or a mark says the same: Coral Pop, Gemstone, Spacewalk, Tessellate, Roofbound, Crowns.

### 8. Contrast under 4.5:1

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

### 9. Buttons under 44x44

| Control | Size | Fix without changing the look |
| --- | --- | --- |
| Topsy-Turvy results: step chips | 22x22 | no: they touch each other |
| Topsy-Turvy results: board tabs | 91x36 | no: the row above touches |
| Island Link, Loopline results: Your answer / Solution | 112x36 | yes |
| Fission box: Continue | 146x38 | yes |
| Regions at 375: number keys | 38x52 | no: eight in a row |
| Checkout results: Yours / Solution | 86x40 | yes |
| Topsy-Turvy, Blueprint, Chroma Lines, Loopline, Iron Wall boxes: Continue | 40 to 43 tall | where nothing is beside it |
| Circuit Duel at 375: the overdrive strip | 367x40 | no: the board is above, the edge below |
| Bomb Defusal at 375: clue cards | 182x43 | no: they touch each other |

![Small buttons](accessibility/18-small-buttons.jpg)

### 10. No label for a screen reader

The canvas behind Pull!'s finish and box, and the course maps on Downhill's and Slipstream's results, are neither named nor hidden.
Every button the tool met has a name.

![Downhill's results map](accessibility/19-unlabelled.jpg)

### 11. The results strip

"Breakdown" breaks mid-word ("Breakdow / n"), shrinks to 10 px, or lies over the line beside it, depending on the length of that line.
Seen with the settings off too, so it is a look, and Joe's call. `ScoreStrip.tsx`, `reveal-strip.css`, `FitText.tsx`.

![Four results strips](accessibility/13-strip-breakdown.jpg)

### 12. The Divide's results

"Deep capture chains" leaves no room for "20/20", which falls into one character a line (390) or off the edge (375). Settings on or
off. The box already calls this part "Deep chains", which fits. `src/puzzles/divide.tsx`.

![The Divide's parts](accessibility/14-divide-row.jpg)

### 13. Text under 10 px

Results pictures at 375: The Divide's map (6 px), Bomb Defusal's little bomb (6 to 10 px), Charge & Bank's chart (7.6 px), Curl Champ's
stone numbers (8.6 px), Codebreaker's "Code" and "Free" (8.9 px). At 390 The Divide and Bomb Defusal stay under 10.

![Small text on five results pages](accessibility/17-small-text.jpg)

### 14. Results that run below the fold

The last line sits under the buttons with nothing to say the page scrolls: Five Hands ("185 + 30 = 200"), Free Cell ("Cards home"),
Mahjong ("Pairs taken"), Crazy Golf (the map's key).

![Four results pages](accessibility/15-cut-results.jpg)

### 15. Flashing with the settings off

The code holds loops faster than three a second in Turntable's solved lights, the launch screen's sparks and several arcade games. Size
matters as well as speed: small lights are safe where a whole screen isn't. The settings-off pass measures how much of the screen
changes and fills this in.

![Turntable solved](accessibility/20-flash-turntable.jpg)

## Seen on the way, not accessibility

- The results under the strip are empty in Night Shift, Alley Roll, Bin Toss, Bullseye and Gold Rush in this harness. It may be the
  harness's practice answer, not the app; worth one look on a phone.

## For Joe to decide

1. **Colour marks and stronger contrast for everyone?** The looks are signed off, so both are drawn only when the phone asks for more
   contrast (iOS: Increase Contrast). iOS's own "Differentiate Without Colour" can't be read by a web page. I recommend marks always on
   in Codebreaker and Chroma Lines, as those can't be played without them.
2. The strip's Breakdown button (11), The Divide's label (12), small results text (13) and the fold (14) change how things look.
3. The controls in 9 marked "no" need a layout change.
