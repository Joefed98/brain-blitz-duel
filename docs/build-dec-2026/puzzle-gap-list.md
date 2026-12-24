# Puzzle gap list: gameplay code against the final mockups (24 Dec 2026)

Code checked: branch `claude/gameplay-batch-dec22` (draft PR 813, head 3d55db2c). Mockups: each game's newest look folder on PRs 787, 788, 791, 792, 793, 797.

How it was checked: for all 60 games, the rules page, the level table in the code, and the buttons and counters in the play component, against the Easy and Expert mid-play mockups. Nothing was run, and no phone was used.

## Result

The rules agree in all 60 games. Every new rule in the code is drawn in its mockup (reefs, brackets, gates and hedges, links, tags, padlocks, the shared tray, closing wedges, the spare vial, sealed slips and keys, two paint fronts, crossing counts), and level sizes agree except Lookout.

## Differences, decided by Joe 24 Dec 00:54 (the Suggested column is agreed)

| Game | Mockup | Code | Suggested |
|---|---|---|---|
| Lookout | Boards 8x8 (Easy) and 9x11 (Expert) | Deals 7x7, 7x8, 8x9, 9x9, because every spare letter is part of the message | Keep the code's sizes, draw the look on them |
| Roundabout | A "+3" counter beside the wheel | The bonus jar was cut (wheelRev 7); extra words score nothing | Drop the counter |
| True Colours | Objects are gem, boot, key, lamp, shell, mug, flask; Expert shows the word "Kite", which is not in its row | Seven objects from kite to fish | Use the mockup's objects; words follow that set |
| Kakuro, Loopline, Regions | Easy boards drawn with tall cells | Square grids | Apply the square-cell rule here too |
| Crowns | No quota shown | Quota line above the buttons (agreed rule) | Keep the quota line |

## Screen changes the build must make (no rule change)

- Labyrinth: remove the arrow pad and Undo under the maze on phones. Drag only; keys stay on desktop.
- Lightbender: remove Undo.
- Integer Pyramid: remove Undo, keep Check.
- Blueprint: add the quarter turn of the platform by swipe or arrows. Not in the code.
- Ballpark: the ruler stands upright in the mockup. I believe the code's tape is horizontal; to confirm at build.
- Bomb Defusal: phrase clue cards in place of icon cards, and tapping a card lights the parts it means.
- Codebreaker: pegs lose their glyphs (colour only).
- Box Six: no gold tick on a finished cage. Island Link: a finished island changes colour, no tick. Checkout: a closed wedge's number greys, no strike-through.
- Topsy-Turvy: the gravity dial and the home cups under the tray. Three Cups: the higher view of the round table.

## Art the mockups imply

- Double Take: the code has three scenes drawn in code. The mockup is one painted scene. Each scene needs painting with its 12 changes, three scenes at least.
- Matchmaker: 28 pictures for Expert in place of colour-and-shape cards.
- Common Ground: the new painted picture set.

## Already in the code (my 00:02 list was wrong on these)

- Tenfall: next three tiles, next target, landing preview and Clear (tenRev 9).
- Three Cups: cups pass in front and behind (cupsRev 2).
- Hundred Metres: no on-screen buttons; taps and swipes.
- Pipeline valve, Slider padlocks and linked columns, Strikeout shared guess, Checkout Reset round.

## In neither

- Rivals' live progress. The rules pages ask for it; no puzzle has it and no mockup draws it.

## Needs Joe's yes later

- Intro demos re-recorded on the new stamps (they show a still until then).
- Rules pages: colour-only line (True Colours, Landing Lights, Codebreaker, Topsy-Turvy) and Checkout's strike-through line.
