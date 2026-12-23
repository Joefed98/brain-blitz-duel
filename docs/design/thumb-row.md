# The thumb row: which games have on-screen buttons (stage 2a PR 3, 29 Nov 2026)

Joe: the frame supplies the row only; games keep drawing their own buttons. The table below is worked out from each stage's source
(`scripts/thumb-row-check.tsx` proves it and fails on a stage that gains buttons without a line) and is **for Joe to confirm**.
The code is `src/lib/gameFrame/thumbRow.ts` (`THUMB_ROW`); the frame draws a thumb row slot only for the **buttons** games, and the row is
empty, and not drawn at all, until a game moves its buttons in with `<ThumbRow>`.

## Buttons: the frame draws a row slot (47 games)

| Game | Category | Its buttons today (the stage's `data-game-controls` rows and shared pads) |
|---|---|---|
| Fission (`burst`) | arcade | pad |
| Curl Champ (`curling`) | arcade | turn |
| Home Run (`homerun`) | arcade | swing |
| Rainbow Bridge (`inkbridge`) | arcade | tools |
| Mahjong Solitaire (`mahjong`) | arcade | confirm-reset, shuffle |
| Crazy Golf (`minigolf`) | arcade | shot |
| Orbit (`orbit`) | arcade | checkpoint |
| Cue Ball (`pool`) | arcade | power |
| Vertigo (`vertigo`) | arcade | strip |
| Outpost (`outpost`) | arcade | build |
| Bomb Defusal (`bomb`) | attention | actions |
| Tally (`countup`) | attention | number entry |
| Labyrinth (`maze`) | attention | pad, arrow pad |
| Double Take (`spotdiff`) | attention | actions |
| Eagle Eye (`symscan`) | attention | actions |
| Island Link (`bridges`) | logic | actions |
| Loopline (`fences`) | logic | actions |
| Shikaku (`shikaku`) | logic | actions |
| Lamplighter (`lightup`) | logic | actions |
| Mosaic (`nonogram`) | logic | actions (Fill / Cross, Undo, Reset) |
| Tents and Trees (`tents`) | logic | actions |
| Regions (`fillomino`) | logic | numbers, actions |
| Colour Flood (`flood`) | logic | colours |
| Minefield (`minesweeper`) | logic | mode |
| Safe Cracker (`safe`) | logic | dial, actions |
| Box Six (`sudoku`) | logic | numbers |
| Hanoi (`tower`) | logic | actions |
| Trail (`trail`) | logic | actions |
| Polypotions (`tubes`) | logic | actions |
| Checkout (`checkout`) | number | rings, actions |
| Operator (`equation`) | number | operators, submit |
| Kakuro (`kakuro`) | number | numbers |
| Brimful (`measure`) | number | actions |
| Ballpark (`numline`) | number | actions |
| Tessellate (`blockparty`) | pattern | tray, actions |
| Topsy-Turvy (`gravity`) | pattern | pad, actions, arrow pad |
| Skid (`iceslide`) | pattern | actions, arrow pad |
| Lightbender (`laser`) | pattern | pieces, actions |
| Heave (`push`) | pattern | actions, arrow pad |
| Gridlock (`unblock`) | pattern | actions |
| Cryptogrid (`codeword`) | word | letter keypad |
| Roundabout (`letterwheel`) | word | actions |
| Strikeout (`strikeout`) | word | letter keypad |
| Interlock (`tilegrid`) | word | tray, actions |
| Forage (`wordhunt`) | word | actions |
| Lookout (`wordsearch`) | word | words, actions |
| Slider (`wordslide`) | word | actions |
| Nucleus (`wordsmith`) | word | input, actions |

## Drawn in the world: no DOM row (4 games)

The card games draw Undo / Reset / Hint in their canvas (`cardButtons.renderer.ts`).

| Game | Category | Buttons |
|---|---|---|
| Five Hands (`fivehands`) | arcade | buttons drawn in the world |
| Free Cell (`freecell`) | arcade | buttons drawn in the world |
| Thirteen (`pyramid`) | arcade | buttons drawn in the world |
| Summit (`tripeaks`) | arcade | buttons drawn in the world |

## None (34 games)

Played on the board or world alone (a tap, a drag, a swipe, the device's tilt), or by dragging pieces from a tray. To confirm: **Counterweight, Integer Pyramid** drag weights or tiles from a tray and have no buttons; I counted them as none.

Counterweight (`balance`), Ball Tracker (`balltrack`), Iron Wall (`bastion`), Tempo (`beat`), Blockzone (`blockfall`), Breaker (`breaker`), Coral Pop (`bubble`), Don’t Break the Chain (`chain`), Pull! (`clayshoot`), Spacewalk (`cross`), Roofbound (`flip`), Chroma Lines (`flow`), Top Bins (`freekick`), Hover (`hover`), Gemstone (`matchup`), Ascend (`numhunt`), Integer Pyramid (`numpyramid`), Matchmaker (`pairmatch`), Pinball (`pinball`), Pipeline (`pipes`), Puck Rush (`puckrush`), Apex (`racing`), Rally (`rally`), Flash (`reaction`), Moon Climb (`ricochet`), High Rise (`skyline`), Meteor (`snake`), Swapword (`swapword`), Grappler (`swing`), Exact (`target`), Tenfall (`tendrop`), Tilt (`tilt`), Wavefront (`wavefront`), Bonk (`whack`).
Counterweight (`balance`), Ball Tracker (`balltrack`), Iron Wall (`bastion`), Tempo (`beat`), Blockzone (`blockfall`), Breaker (`breaker`), Coral Pop (`bubble`), Don’t Break the Chain (`chain`), Pull! (`clayshoot`), Spacewalk (`cross`), Roofbound (`flip`), Chroma Lines (`flow`), Top Bins (`freekick`), Hover (`hover`), Gemstone (`matchup`), Ascend (`numhunt`), Integer Pyramid (`numpyramid`), Matchmaker (`pairmatch`), Pinball (`pinball`), Pipeline (`pipes`), Apex (`racing`), Rally (`rally`), Flash (`reaction`), The Reactor (`reactor`), Moon Climb (`ricochet`), High Rise (`skyline`), Meteor (`snake`), Swapword (`swapword`), Grappler (`swing`), Exact (`target`), Tenfall (`tendrop`), Tilt (`tilt`), Wavefront (`wavefront`), Bonk (`whack`).

## Questions for Joe

1. Is the **buttons** list right? In particular: Minefield's mode switch, Safe Cracker's dial, Fission's pad, Cue Ball's power and spin controls, and Orbit's SET CHECKPOINT count as buttons.
2. Should the card games' canvas-drawn buttons (**drawn**) stay in the world, or get DOM buttons in the row later?
3. The row is only a slot today. Which games move their buttons in first (stage 12 or the per-game stages)?
