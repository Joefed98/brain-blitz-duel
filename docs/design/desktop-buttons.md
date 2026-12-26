# On-screen buttons on a computer (stage 2a PR 5, 29 Nov 2026)

Joe's decision: direction-only pads (the arrow pads, Fission's ◀ ▶) are **hidden on a computer**, where the arrow keys do the job; choice pads
(numbers, Pencil / Clear, Undo / Reset, Putt / Chip, Fire…) **stay under the board** with a small key hint on each button the keyboard can press.
Phones and tablets are unchanged. The table below is the code (`src/lib/gameFrame/desktopButtons.ts`; `scripts/desktop-buttons-check.tsx` proves it
against each stage's source and each game's key list) and is **for Joe to spot-check**. Regenerate with `bun scripts/desktop-buttons-doc.ts`.

A pad only hides while the game stays fully playable. Two games' pads are their mouse's only way to move (Topsy-Turvy, Fission), so they hide with the
**Keyboard** scheme (the default on a computer) and come back in the **Mouse** scheme (Settings → Game controls, or the game menu), which turns the keys off.
The card games draw Undo / Reset / Hint in their canvas (not DOM buttons), so they are out of this list.

## Hide on desktop (5 games)

| Game | Category | Hides | How it is played without the pad |
|---|---|---|---|
| Fission (`burst`) | arcade | with the keys on (Keyboard scheme) | ← → / A D hold to move, Space fires; the mouse clicks the arena to fire but moves only with the pad, so the Mouse scheme (keys off) keeps it |
| Labyrinth (`maze`) | attention | always on a computer | ← → ↑ ↓ / WASD move; or drag on the board |
| Topsy-Turvy (`gravity`) | pattern | with the keys on (Keyboard scheme) | ← → ↑ ↓ / WASD tilt; the pad was its only mouse control, so the Mouse scheme (keys off) keeps it |
| Skid (`iceslide`) | pattern | always on a computer | ← → ↑ ↓ / WASD slide; or drag-flick on the board |
| Heave (`push`) | pattern | always on a computer | ← → ↑ ↓ / WASD step; or drag-flick on the board |

## Keep with key hints (54 games)

A hint is a small badge at the button's top-right corner, drawn in a layer over the board (never on the button), so the button keeps its own label, size and markup and the mouse plays exactly as before. A button with no key shows none, and neither does a button whose label already is its key (the digits, the operators, Enter, ⌫).

| Game | Category | Hints (button → key) | Note |
|---|---|---|---|
| Swish (`bintoss`) | arcade | none | its one button is the cancel spot shown while a flick is held: no key |
| Circuit Duel (`circuit`) | arcade | overdrive → O |  |
| Curl Champ (`curling`) | arcade | In → I; Out → O; throw → Enter |  |
| The Divide (`divide`) | arcade | none | the strip is a thumb's own; the keys are in the Controls list (← → ↑ ↓, Space) |
| Home Run (`homerun`) | arcade | none | no buttons since homerunRev 9 (23 Dec 2026): the swipe is the swing |
| Rainbow Bridge (`inkbridge`) | arcade | undo → Z; reset(\s*\(?free\)?)? → R; release → Enter; drop again → D |  |
| Mahjong Solitaire (`mahjong`) | arcade | undo( \u00B7 free)? → Z; reset( \u00B7 free)? → R |  |
| Crazy Golf (`minigolf`) | arcade | (putt|chip) → C | C switches between putt and chip |
| Orbit (`orbit`) | arcade | none |  |
| Outpost (`outpost`) | arcade | Bolt(?! II) → 1; Frost(?! II) → 2; Mortar(?! II) → 3; II: (Arc|Glacier|Cluster) → 1; II: (Lance|Shatter|Skyburst) → 2; Send early → Space |  |
| Cue Ball (`pool`) | arcade | spin → WASD; where the tip strikes → WASD; (up to|down behind) → V |  |
| Puck Rush (`puckrush`) | arcade | none | the row under the rink is a line of words, not a button |
| Vertigo (`vertigo`) | arcade | none | the strip is a thumb's own; the keys are in the Controls list (← → / A D, Space, Shift) |
| Bomb Defusal (`bomb`) | attention | defuse → Enter; reset(\s*\(?free\)?)? → R | the wires (1–9) and buttons (A / B) are on the board, not a pad: no hint |
| Double Take (`spotdiff`) | attention | next → N |  |
| Island Link (`bridges`) | logic | undo(\s*\(?free\)?)? → Z; reset(\s*\(?free\)?)? → R |  |
| Codebreaker (`codebreaker`) | logic | lift → ⌫; check → Enter | 1–8 pick a colour on the tray, which is not a pad: no hint |
| Loopline (`fences`) | logic | undo(\s*\(?free\)?)? → Z; reset(\s*\(?free\)?)? → R |  |
| Regions (`fillomino`) | logic | eraser → 0 | 1–9 are the labels on their buttons: no hint |
| Colour Flood (`flood`) | logic | pots → 1–5 |  |
| Lamplighter (`lightup`) | logic | undo(\s*\(?free\)?)? → Z; reset(\s*\(?free\)?)? → R |  |
| Minefield (`minesweeper`) | logic | reveal|flag → F | F switches between Reveal and Flag |
| Mosaic (`nonogram`) | logic | undo(\s*\(?free\)?)? → Z; reset(\s*\(?free\)?)? → R | Fill / Cross have no key: Space turns a cell through both |
| Crowns (`queens`) | logic | undo(\s*\(?free\)?)? → Z; reset(\s*\(?free\)?)? → R |  |
| Round Trip (`roundtrip`) | logic | undo( leg)? → Z; clear → R |  |
| Safe Cracker (`safe`) | logic | try → Enter | the ▲ ▼ buttons act on one drum: ← → pick it, ↑ ↓ turn it |
| Shikaku (`shikaku`) | logic | undo(\s*\(?free\)?)? → Z; reset(\s*\(?free\)?)? → R |  |
| Box Six (`sudoku`) | logic | pencil → P; clear → ⌫ | 1–6 are the labels on their buttons: no hint |
| Tents and Trees (`tents`) | logic | undo(\s*\(?free\)?)? → Z; reset(\s*\(?free\)?)? → R |  |
| Hanoi (`tower`) | logic | undo(\s*\(?free\)?)? → Z; reset(\s*\(?free\)?)? → R |  |
| Trail (`trail`) | logic | undo(\s*\(?free\)?)? → Z; reset(\s*\(?free\)?)? → R |  |
| Polypotions (`tubes`) | logic | undo(\s*\(?free\)?)? → Z; reset(\s*\(?free\)?)? → R |  |
| Checkout (`checkout`) | number | undo(\s*\(?free\)?)? → Z |  |
| Kakuro (`kakuro`) | number | pencil → P; clear → ⌫ | 1–9 are the labels on their buttons: no hint |
| Ballpark (`numline`) | number | place → Enter |  |
| Integer Pyramid (`numpyramid`) | number | none | Undo and Skip have no key |
| Tessellate (`blockparty`) | pattern | reset(\s*\(?free\)?)? → R | no Undo since the connector pieces: a piece is lifted off the board instead |
| Blueprint (`blueprint`) | pattern | undo(\s*\(?free\)?)? → Z; remove → ⌫; check → Enter |  |
| Chroma Lines (`flow`) | pattern | undo → Z; reset → R |  |
| Lightbender (`laser`) | pattern | fire → Space; reset(\s*\(?free\)?)? → R |  |
| Pipeline (`pipes`) | pattern | undo → Z; reset → R |  |
| Turntable (`rings`) | pattern | undo → Z; reset → R; turn left → ←; turn right → → |  |
| Trio (`trio`) | pattern | none | Undo and Reset have no key |
| Gridlock (`unblock`) | pattern | undo(\s*\(?free\)?)? → Z; reset(\s*\(?free\)?)? → R |  |
| Untangle (`untangle`) | pattern | undo(\s*\(?free\)?)? → Z; reset(\s*\(?free\)?)? → R |  |
| Hundred Metres (`sprint`) | speed | none | the two thumb halves draw nothing: the keys are in the Controls list (F / J or ← →, Space, S) |
| Roundabout (`letterwheel`) | word | submit → Enter; clear → Esc; shuffle → Space |  |
| Strikeout (`strikeout`) | word | delete → ⌫; solve → Enter | the keypad's keys are the letters themselves |
| Interlock (`tilegrid`) | word | done → Enter |  |
| Forage (`wordhunt`) | word | submit → Enter |  |
| Lookout (`wordsearch`) | word | done → Enter |  |
| Slider (`wordslide`) | word | reset(\s*\(?free\)?)? → R |  |
| Nucleus (`wordsmith`) | word | clear → Esc | Enter is the label on its button: no hint |
| Word Thief (`wordthief`) | word | clear → Esc | Enter is the label on its button: no hint |

## Decided (Joe, 30 Nov 2026)

1. Topsy-Turvy and Fission hide with the Keyboard scheme (the default on a computer) and come back only in the Mouse scheme.
2. Letter keypads (Cryptogrid, Strikeout) get no hint: the key is the letter on the button. Digits get their own digit.
3. Button sizes are unchanged on a computer for now; the hints are corner badges only.
4. (Joe, 30 Nov 2026) A button keeps its own label: Pencil and Clear still read "Pencil" and "Clear" with the key as a badge, and no badge where the key is the label (digits, operators, Enter, ⌫, the letter keypads).
