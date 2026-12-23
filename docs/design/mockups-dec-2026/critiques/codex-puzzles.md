# Puzzle mockup review · 23 December 2026

**60 games · 7 Ready · 39 Polish · 14 Rework**

Start with the interaction problems in [the ten weakest games](#the-ten-weakest-games). The most expensive mistake here would be building polished animation around a move the player cannot see how to make. Untangle and Bonk are good first builds. Each puts the thing I need to notice where I’m already looking.

**Ready** means I would build this layout and handle the notes during implementation. **Polish** means keep the layout and fix specific issues before sign-off. **Rework** means prove a control, a rule or the board geometry again before producing final art. Problems are in descending order of impact. **Brief** records visible breaks or borderline calls against Joe’s visual rules.

| Category | Games | Ready | Polish | Rework | Reviewed branch | Revision |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| [Logic](#logic) | 18 | 0 | 15 | 3 | `codex/logic-round-one-dec` | `eb26a0acb` |
| [Pattern](#pattern) | 12 | 3 | 4 | 5 | `codex/pattern-directions-r1` | `df378a054` |
| [Word](#word) | 9 | 0 | 8 | 1 | `codex/word-directions-dec26` | `33767c5b2` |
| [Number](#number) | 6 | 1 | 5 | 0 | `codex/number-directions-dec26` | `ddc3eba88` |
| [Speed](#speed) | 8 | 2 | 4 | 2 | `codex/speed-directions-dec26` | `a6c9235f1` |
| [Attention](#attention) | 7 | 1 | 3 | 3 | `codex/attention-round-one` | `ecfb70234` |

## What the pictures establish

I selected the highest numbered folder containing each game independently. I compared start, mid-play, win and loss at **390 × 844** and **375 × 667**, plus each sheet’s smallest and largest layout. For a score game I treated the successful and expired examples as the two endings. Logic and Attention show both extremes across states. Word also shows Normal. Pattern, Number and Speed generally show the four states on Normal with the extremes sampled in play. Those samples cannot establish every ending at every difficulty.

Six newest folders contain only a **390 × 844 mid-play choice**. I used the latest full set for the remaining evidence. Each of these reviews links both rounds. The small-screen measurements and finish judgements belong to that full set. The chosen variants still need confirmation at 375 and in the other states.

| Game | Direction I would ship | Choice | Full set |
| --- | --- | --- | --- |
| Bomb Defusal | A · Action cards, with the state changes restored | R6 | R5 |
| Lightbender | C · Lit exit edges | R7 | R6 |
| Strikeout | A2 · Sky enamel | R5 | R3 |
| Forage | A1 · Ice glaze | R5 | R3 |
| Lookout | B1 · Starlight | R5 | R3 |
| Round Trip | B · Alpine valley | R5 | R3 |

I compared spacing with the C redesign frames in [independent-art](https://github.com/Joefed98/brain-blitz-duel/tree/73dd04fd7a03e340c321ccfc528256ead1417dfd/docs/independent-art/) on `codex/joulz-independent-art`. There were 45 matching games. The other 15 were Ball Tracker, Crowns, Round Trip, Codebreaker, Turntable, Trio, Blueprint, Untangle, Word Thief, Snap, Hundred Metres, True Colours, Common Ground, Three Cups and Landing Lights. I used the play area shown for each deal. Changes of rules and board count sometimes make a straight size comparison misleading.

I used [CLAUDE.md](../../../../CLAUDE.md), [DESIGN.md](../../../../DESIGN.md), the [shared puzzle rules](../../../gameplay/shared-puzzle-rules.md) and the linked game pages on main at `73e2e2bc2`. Agreed mechanics govern play. Trial counts, timings and gestures are targets for evaluation. The solo sheets give no evidence about multiplayer displays. Joe’s brief governs presentation where an older spec asks for ticks, result edges or a different face.

- **Size.** All measurements are logical pixels. I used sheet dimensions where printed and estimated distances from the labelled phone width elsewhere. A pitch includes gaps. A face is the visible control. I used 44 × 44 for a touch target, including invisible padding, and 10 px for text and meaningful marks. Thin outlines and decorative texture are excluded. A screenshot cannot establish font metrics, hidden hit areas or device safe areas.
- **Reading.** I looked for one face throughout, including the game art. Use Archivo. I found no obvious truncated copy. Dotted clues and counters that read like an ellipsis are flagged separately. I treated short state labels, playable numbers, letters and actual clues as game content. An extra mark that identifies a colour, a tutorial sentence or a row of unrelated metrics fails the brief.
- **Build.** These are still-image judgements. Where no special risk is called out, a static board with event-driven updates should suffice. I did not time animations, test a phone or verify a seed. For each ending I judged whether the visible information would justify holding play for a few seconds. Keep every finish in the game view.

## Logic

### Box Six — Polish

[Round 4](https://github.com/Joefed98/brain-blitz-duel/tree/eb26a0acb4c879dabf66dc0932625c8319323ca5/docs/design/mockups-dec-2026/logic/round-4/sudoku) · [Rules](../../../gameplay/games/sudoku.md)

**Keep** Black givens, blue entries and small pencil notes are distinct. Expert starts correctly with no givens. The taller cells buy space above the digit for the sum.

1. The thin solid cage edges nearly merge with cell rules, particularly inside the top-left box. Restore the agreed dashed cages and show completion locally. The faded sum alone is weak. Keep any required live cage tick out of the ending.
2. The 390 board is roughly 375 × 626, versus the earlier much squarer grid. Its 63 × 104 cells make scanning a 2 × 3 box easy but stretch vertical comparisons. Keep the pad anchored when cage progress disappears.
3. Pencil and Clear are each about 116 × 50. Bring them in from opposite corners and trim the faces. Cache the cage outlines and repaint just the changed digits.

**Win** The solved grid is worth a glance, but 36 identical gold-edged discs hide the last deduction. Settle the last cage and leave the digits readable.

**Loss** The folded corners on empty cells are too cryptic to earn a hold. Keep the unfinished grid, then reveal the missing digits separately.

**Brief** Oversized auxiliary controls. The discs read as badges around every answer. Drop them for a plain on-board finish.

### Hanoi — Polish

[Round 4](https://github.com/Joefed98/brain-blitz-duel/tree/eb26a0acb4c879dabf66dc0932625c8319323ca5/docs/design/mockups-dec-2026/logic/round-4/tower) · [Rules](../../../gameplay/games/tower.md)

**Keep** The gold third post and its star make the destination immediate. The plain sky improves on last week’s busy mountains, particularly behind twelve rings.

1. The two large purples in the Easy middle positions differ by only about 10 px in width. The smallest Expert steps are even closer. Separate adjacent shades by brightness and keep each rim visible.
2. At nine moves nothing shows what a refused drop would leave selected. Lift the chosen ring above its source, hit the entire post lane and animate just that ring.
3. Undo and Reset each take about 180 × 52 on 390. Reset is far too easy to hit next to Undo. Separate and shorten both. Keep every transfer in the count, including reversals.

**Win** All seven or twelve sizes nested under the star explain the result. The last drop deserves a short pause.

**Loss** “15 left” makes the scattered stacks useful. Say “15 moves left” and calculate it from the position, since par minus moves can be wrong after a detour.

**Brief** Oversized paired controls. Colour separation needs work.

### Polypotions — Polish

[Round 3](https://github.com/Joefed98/brain-blitz-duel/tree/eb26a0acb4c879dabf66dc0932625c8319323ca5/docs/design/mockups-dec-2026/logic/round-3/tubes) · [Rules](../../../gameplay/games/tubes.md)

**Keep** The Easy rack grows from 363 × 227 to 365 × 474 at 375. Four distinct layers now read through the glass without the old symbols.

1. The special mouth in the top row is ambiguous. On Expert, a broken bolt and a brown jewel both occupy gold collars. Show uses left explicitly beside the neck and keep a permanent colour rim on the restricted spare.
2. The Expert rack gains only 17 px of height at 375. Pink and red, then amber and orange, approach each other under the white reflection. Reduce that reflection and separate their lightness.
3. Undo and Reset are roughly 175 × 52 each on the short phone. Compact them. Reuse static glass highlights and animate liquid only in the two participating vessels.

**Win** Full bottles corked, spares empty, a few bubbles. This earns the pause because it explains why two empties are fine.

**Loss** Mixed bands show unfinished work but a still rack resembles mid-play. Hold briefly on the last unresolved boundary, after the final pour settles.

**Brief** Oversized controls and marginal colour separation. Keep functional collar markings outside the liquid.

### Safe Cracker — Rework

[Round 4](https://github.com/Joefed98/brain-blitz-duel/tree/eb26a0acb4c879dabf66dc0932625c8319323ca5/docs/design/mockups-dec-2026/logic/round-4/safe) · [Rules](../../../gameplay/games/safe.md)

**Keep** Circled dial indices make the arithmetic far quicker to scan than the earlier sentence clues. All six Expert drums remain legible at 375.

1. Try is bright gold under “Need another clue” even with two dials undetermined. Disable it visually as well as logically until there is one possible code.
2. In the right half of clue row three the padlock has a tiny brown link to its neighbour. Make the prerequisite unmistakable. At zero keys show the next reveal’s cost before accepting a tap.
3. The Expert key faces are about 55 × 34 at 375. Hit the entire half-row, about 180 × 53. Keep the dial arrows’ targets separate from Try, which spans about 345 × 52.
4. Keep candidate checks off the animation path. Six 0–15 dials give 16,777,216 raw combinations. Return eligibility with the revealed slip and cache the drum art.

**Win** The door opens in place and is worth seeing. Leave the accepted numbers visible for a beat before it swings.

**Loss** A blank last drum looks like a rendering delay. Freeze the entered code and leave the unresolved or broken open clue visible. Skip the spin.

**Brief** Nearly full-width Try, unnecessary prompt under the drums and weak disabled state.

### Mosaic — Polish

[Round 4](https://github.com/Joefed98/brain-blitz-duel/tree/eb26a0acb4c879dabf66dc0932625c8319323ca5/docs/design/mockups-dec-2026/logic/round-4/nonogram) · [Rules](../../../gameplay/games/nonogram.md)

**Keep** Clues stay aligned through the switch from a 5 × 5 to a 9 × 14. Teal paint, bare ivory and a player’s red notes are exceptionally easy to separate.

1. On 375 the Expert grid has about 35 × 32 px per cell and the final row touches the controls. Last week left a gutter. Reserve a release gap and lock drags to the first action so a stroke cannot switch tools.
2. On tall Easy, squares become roughly 69 × 105. A recognisable image matters more here than filling the height. Keep the picture proportionate and use spare space to separate the stacked clues.
3. Fill and Cross are about 111 × 52 each on 375. Shorten them. A single cached colour layer over the solved cells will do.

**Win** The colour reveal earns a beat on Expert. The Easy bands are hard to name as a picture. Test recognition without the title.

**Loss** The last few rows fold away, making the missing work harder to count. Hold the intact incomplete picture briefly.

**Brief** Large mode buttons. The loss keeps crosses from play. Clear notes for the ending while retaining the actual fill pattern.

### Colour Flood — Polish

[Round 3](https://github.com/Joefed98/brain-blitz-duel/tree/eb26a0acb4c879dabf66dc0932625c8319323ca5/docs/design/mockups-dec-2026/logic/round-3/flood) · [Rules](../../../gameplay/games/flood.md)

**Keep** The opposing paint rows map directly to A and B. At 375 the Easy field gains 138 px of height over last week’s 348 px square, while stones survive even the final wash.

1. On Expert the top and bottom pot centres are about 46 px apart but the faces are only about 36 px across. Give the whole pitch to each pot. Move the padlock onto the rail outside the paint.
2. At 375 the 24 rows get about 20 px each. A, B and the small Join tag fight the selected ring. Mark the actual contact edge and make the temporarily legal matching colour stand out on both rails.
3. Amber and yellow both look brown under the pot shading. Match their lit faces to the field and cache the joined outlines per move.

**Win** One continuous colour around the stones proves the union. A single travelling ripple is enough.

**Loss** The separate pink pockets explain what remains. Floating drops distract from the fact that the two fronts still need to join. Hold only the stranded patches.

**Brief** Lock symbols on coloured pots and ambiguous warm colours. Both rails are needed for input.

### Minefield — Polish

[Round 3](https://github.com/Joefed98/brain-blitz-duel/tree/eb26a0acb4c879dabf66dc0932625c8319323ca5/docs/design/mockups-dec-2026/logic/round-3/minesweeper) · [Rules](../../../gameplay/games/minesweeper.md)

**Keep** The pre-opened centre and persistent burnt mine make it clear that a hit is survivable. Expert grows from 304 × 478 to 367 × 501 at 375.

1. The loss still has blank covered cells and ordinary flags. Neither remaining mines nor incorrect flags are identifiable as agreed. Reveal them after time, retaining the scorch on actual hits.
2. Expert cells are about 37 × 31 at 375. Opening neighbours on the wrong numeral is costly. Track the pressed cell, cancel on slide-off and suppress release after a long press.
3. Reveal and Flag occupy about 170 × 50 each. Shrink the pair and spend the space on separation from row sixteen. Batch any opening cascade into one board update.

**Win** The mine locations pop out against open navy. Worth a short look, even if the player cleared without flags.

**Loss** A single glowing hit looks like another recoverable error. Give the time to the flag audit instead.

**Brief** Oversized mode controls. Combine the labelled mine and hit counts into the existing mine readout with the hit cost beside the mode switch.

### Tents and Trees — Polish

[Round 3](https://github.com/Joefed98/brain-blitz-duel/tree/eb26a0acb4c879dabf66dc0932625c8319323ca5/docs/design/mockups-dec-2026/logic/round-3/tents) · [Rules](../../../gameplay/games/tents.md)

**Keep** The lit tents and physical gate sell access without instructions. At 375 the small camp grows from 363 × 283 to 367 × 539.

1. The Easy squares stretch to about 43 × 80. A tent above its tree looks twice as far away as one beside it. Make the vertical pairing as easy to see as the horizontal one.
2. On Expert the little silver coils at right centre resemble footpaths. Give the blocked edges hedge texture and distinguish them from traversable grass. Show accessible ground at reveal.
3. A dark green tree on shaded grass almost disappears, particularly under smoke. Lighten the crown. Recompute reachability on each edit and reuse one lantern sprite.

**Win** The open gate and warm camp are worth the pause. Keep the lanterns tied to access alone during play.

**Loss** Smoke makes the isolated group clear but implies every extinguished tent was unreachable. Preserve the actual access result, then expose the route.

**Brief** Undo and Reset still use about 110 × 52 each. Shorten both. Keep the functional flame at the tent entrance.

### Shikaku — Polish

[Round 3](https://github.com/Joefed98/brain-blitz-duel/tree/eb26a0acb4c879dabf66dc0932625c8319323ca5/docs/design/mockups-dec-2026/logic/round-3/shikaku) · [Rules](../../../gameplay/games/shikaku.md)

**Keep** The green draft edge around the six distinguishes a legal area from committed pastel blocks. The 375 Expert board gains 35 px of width over last week.

1. The 390 Easy grid is 380 × 683 for ten by seven. A cell is 38 × 98. A four-cell run spans 152 px across but 392 px down. The same area becomes much harder to estimate. Keep cells closer to square.
2. At 375 Expert each cell is about 36 × 34. Put the proposed extent beyond the thumb and update just the four draft edges while dragging. A release must never double as a removal.
3. The two roughly 175 × 52 controls touch the grid. Separate them from the bottom clues. Darken the boundary between lavender and pink.

**Win** The final tessellation and full count are satisfying. One sweep across the seams is enough.

**Loss** Folded corners pick out the uncovered strip well. Show the solution after that brief comparison, especially when an earlier legal rectangle blocked the finish.

**Brief** Oversized controls. The clue numerals are essential puzzle data.

### Lamplighter — Polish

[Round 4](https://github.com/Joefed98/brain-blitz-duel/tree/eb26a0acb4c879dabf66dc0932625c8319323ca5/docs/design/mockups-dec-2026/logic/round-4/lightup) · [Rules](../../../gameplay/games/lightup.md)

**Keep** Warm paths versus cold empty cells make coverage legible. The two white directions on each bracket still read at 375.

1. The bright centre competes with the hood. In the upper-left Expert bracket the two blocked sides need a solid dark lip so a player can predict an incoming clash.
2. Expert pitches are roughly 40 × 45 at 375. Keep all six taps on one stable hit region, suppress intermediate penalty flashes through a free dot sequence and recalculate only affected rays.
3. At expiry the dark-count chip moves the entire board down roughly 65 px on 390. Reserve its place or use the gap between shortened footer controls.

**Win** Full illumination is a good payoff. Hold the directional arrows for inspection and fade the small wall ticks.

**Loss** “6 still dark” and the dark patch explain the shortfall. Worth a beat if the grid stays put.

**Brief** Live wall ticks follow the rules page but persist into both endings. The paired buttons are about 170 × 52 each.

### Ball Tracker — Polish

[Round 3](https://github.com/Joefed98/brain-blitz-duel/tree/eb26a0acb4c879dabf66dc0932625c8319323ca5/docs/design/mockups-dec-2026/logic/round-3/balltrack) · [Rules](../../../gameplay/games/balltrack.md)

**Keep** The queue is numbered in launch order, right to left. Three chunky Easy paddles grow to a readable nine-marble Expert network in 365 × 510 on the short phone.

1. The selected cyan halo resembles the cyan linked-pair studs. On Expert the studs are about 15 px beside 48 px pivots. Highlight the partner synchronously and move pair markers onto the track.
2. In the lower crossover the gold rail, paddle mount and yellow ball converge in value. Add a dark gap under the bridge. Precompute switch events once per Go and animate from them.
3. Go, Reset and Undo each use about 110 × 52. Limit Undo to uncommitted planning as in the trial. Dim all three during a run. Keep the spent change total when the layout returns.

**Win** The glowing cups account for the arrivals. Worth the final drop, with less bloom so the yellow total stays countable.

**Loss** Red in blue explains the miss. Replay just the responsible switch, then restore the start for another try if time remains.

**Brief** Wide controls and arrows inside blue paddles. Keep direction in the physical lever and put its tip outside the hub.

### Trail — Polish

[Round 3](https://github.com/Joefed98/brain-blitz-duel/tree/eb26a0acb4c879dabf66dc0932625c8319323ca5/docs/design/mockups-dec-2026/logic/round-3/trail) · [Rules](../../../gameplay/games/trail.md)

**Keep** The white boundary dots are precise enough to audit both affected counts. The Expert question mark survives mid-play and the end ring is easy to resume from.

1. Four tinted fractions above Expert compete with the route. The rules page asks for live counts there. Integrate them at the region edges, retaining the paired preview and hidden target. A diagonal through a corner must commit once.
2. The Easy board jumps from 316 square to 382 × 683. At roughly 76 × 137 per step, a diagonal and a vertical flick are too similar. Reduce the stretch and snap to the next cell under the drag.
3. Undo and Reset at the foot look free. Show the two-point cost per removed square before a reset. Update just the path tail and its affected counts.

**Win** The gold route is worth tracing. Keep dots visible over the bright stroke and replay the solution after the round.

**Loss** Dark slots in the untouched squares are less legible than the live endpoint. Hold the last step and first unsatisfied count briefly.

**Brief** The counter row risks becoming the prohibited strip. The roughly 110 × 52 controls could be smaller.

### Loopline — Polish

[Round 3](https://github.com/Joefed98/brain-blitz-duel/tree/eb26a0acb4c879dabf66dc0932625c8319323ca5/docs/design/mockups-dec-2026/logic/round-3/fences) · [Rules](../../../gameplay/games/fences.md)

**Keep** The spare field gives disconnected strokes equal visual weight. Expert’s two ≠ tags read as a pair even at opposite ends.

1. Expert on 375 has about 43 px between horizontal neighbours and 63 vertically. Consecutive edges meet at the same dot. Snap to the nearest segment and preview it before an exclusion is committed.
2. The thin aqua stroke disappears behind a 23 px tag. When touching one, light the remote partner’s rim without drawing it. Preserve the difference between excluded and undecided.
3. The 390 Easy layout stretches last week’s 304 square into 380 × 718. Shorten long vertical gaps and avoid running the bottom line directly over Undo. Batch a drag into one rendered stroke.

**Win** A single gold circuit is a clear end. One trip round it is worth watching.

**Loss** Amber lights on many unrelated endpoints compete with the gold relationship tags. Spend the beat on one actual break.

**Brief** The two roughly 110 × 52 actions are broad. The equality tags belong to edges and are necessary clues.

### Regions — Polish

[Round 3](https://github.com/Joefed98/brain-blitz-duel/tree/eb26a0acb4c879dabf66dc0932625c8319323ca5/docs/design/mockups-dec-2026/logic/round-3/fillomino) · [Rules](../../../gameplay/games/fillomino.md)

**Keep** Heavy givens and lighter entries preserve provenance. At 375 Expert each square has about 46 × 60 available, an improvement over the old 360 px square field.

1. The three linked cells have a tiny = tucked inside the top-left corner. The fixed red two and distant blank are hard to associate. Put the link on the dividing edge and light the three rims together.
2. The bottom Expert pad squeezes eight faces into about 350 px. Each is about 37 × 48. Use the gaps for input and visibly separate erase from 7.
3. The red twos and pink sevens approach each other. Move the seven away from red so a true conflict can stand out. Recalculate connected components after edits, never on the timer.

**Win** The finished shapes carry the result. A gold stud on every square adds noise and earns no extra time.

**Loss** The pale slashes in the remaining holes read like glare. Leave the holes darkened and hold the unfinished equality group.

**Brief** Symbols inside coloured cells, weak colour separation and two roughly 170 × 52 footer buttons. Keep the necessary size numerals.

### Island Link — Polish

[Round 4](https://github.com/Joefed98/brain-blitz-duel/tree/eb26a0acb4c879dabf66dc0932625c8319323ca5/docs/design/mockups-dec-2026/logic/round-4/bridges) · [Rules](../../../gameplay/games/bridges.md)

**Keep** Two full buoy lines and a visibly shorter third make the Expert exception concrete. The small boat gives the calmer sea some life without last week’s clutter.

1. Island values stay fixed. In the Expert loss a mint 5 and brass 1 describe different states but neither tells me the outstanding count as agreed. Count down on the island and retain the original demand on selection.
2. At 375 a roughly 44 px island can sit very close to a double lane. Give taps between nodes to the bridge and drags from a node to its nearest legal neighbour. Keep the 5/5 and 6/6 labels clear of the two left crossings.
3. The dark timber against deep water is hard to split into two rails. Lighten the centre gap. Cache water and spans, then move the cars over them.

**Win** The little cars travelling the actual links justify a short hold. Start them on the last completed span.

**Loss** The sinking boat draws the eye away from 0/1 at the partial reef. Highlight the unspent capacity before revealing the allocation.

**Brief** Buttons near 110 × 52 each could shrink. A changing island face can replace the agreed satisfaction tick at the finish.

### Crowns — Rework

[Round 3](https://github.com/Joefed98/brain-blitz-duel/tree/eb26a0acb4c879dabf66dc0932625c8319323ca5/docs/design/mockups-dec-2026/logic/round-3/queens) · [Rules](../../../gameplay/games/queens.md)

**Keep** Thin cell rules and heavy region edges make the jump from five crowns to twenty comprehensible. Pattern is present for players who need boundaries reinforced.

1. Row, Column and Region above the grid form exactly the prohibited labelled statistics strip. It is also unclear which lines those values describe. Keep one quota by the board and attach live values to the selected row, column and region.
2. On Expert the 375 grid offers about 36 × 51 per cell. Small crosses disappear on pink and lime. Use a distinct recessed empty state for exclusions, with feedback on the finger’s current cell.
3. The gold crowns merge with the yellow top territory and cyan approaches blue below. Strengthen crown silhouettes and show the actual high-contrast option. Cache the region border layer.

**Win** Red jewels appear on every crown, close to the conflict language. One short glint over the last legal pair would say more.

**Loss** Four crowns versus five is visible on Easy. Expert leaves me counting nineteen by hand. Show the underfilled line before fading.

**Brief** Labelled strip, crosses inside filled regions during play and three roughly 110 × 52 controls. Keep actual crowns as the playable objects.

### Round Trip — Polish

[Round 5](https://github.com/Joefed98/brain-blitz-duel/tree/eb26a0acb4c879dabf66dc0932625c8319323ca5/docs/design/mockups-dec-2026/logic/round-5/roundtrip) · [Full set R3](https://github.com/Joefed98/brain-blitz-duel/tree/eb26a0acb4c879dabf66dc0932625c8319323ca5/docs/design/mockups-dec-2026/logic/round-3/roundtrip) · [Rules](../../../gameplay/games/roundtrip.md)

**Keep** Ship **B, Alpine valley**. The blue route separates from the cream roads and the towns have distinct silhouettes. A loses red stops in roofs. C’s numerous white connections compete with the proposed return.

1. The +20 charge at the river’s right edge is remote from the ferry on the left. The six legs already sum to 197 km, so make the waived toll on the 38 km leg explicit. Keep the dotted return cost visible when a leg crosses it.
2. The baseline 375 Expert towns are roughly 30 px discs. Use nearest-town capture with the agreed offset pen. Roads in B look traversable, so mute them further. Preserve distances when fitting a 363 × 505 map and a 378 × 682 map.
3. Finish gains gold on closure. Keep Undo available and warn before reopening. Cache terrain and calculate just the new leg and return during a drag.

**Win** The closed route with return zero is worth tracing after Finish. Do not celebrate an editable closure or imply that any loop is optimal.

**Loss** The unvisited dots and open end explain the miss. Briefly hold the missing link. Auto-submit a closed loop at expiry.

**Brief** Three roughly 110 × 52 actions and a two-number cost bar. Keep cost on the map and attach the return amount to the dashed leg.

### Codebreaker — Rework

[Round 3](https://github.com/Joefed98/brain-blitz-duel/tree/eb26a0acb4c879dabf66dc0932625c8319323ca5/docs/design/mockups-dec-2026/logic/round-3/codebreaker) · [Rules](../../../gameplay/games/codebreaker.md)

**Keep** A free scored probe stands apart from the numbered history, and compact feedback avoids identifying individual positions.

1. Every peg has an interior glyph. Removing these without reworking the palette will collapse red with pink, blue with teal and amber with yellow on Expert. Test eight plain swatches with separated brightness before committing.
2. At 375 Expert ten rows share 407 px. The roughly 40 px history pitch is fine for reading, but the little feedback beads are only about 12 px and the empty sockets about 4 px. Remove empty pinholes and keep exact beads clearly distinct from rings.
3. The eight colour selectors sit directly over eight note targets, about 46 px apart horizontally. A misplaced tap changes the guess. Separate notes and entry, preserving a private way to mark colours outside the peg.
4. The gold Check remains prominent on a solved row. Disable submission once graded and cache each immutable history row.

**Win** Six exact beads prove it, but they occupy a sliver at right. Let the solved row settle into the free probe’s focus, then stop.

**Loss** Five exact matches on the final Expert row are a superb near miss. Worth a beat with the submitted code and the actual answer aligned after play.

**Brief** Interior symbols, tiny state marks, lingering note ticks and crosses, paired labelled tries and target, and broad footer controls. Joe’s brief overrides the trial symbol treatment.

## Pattern

### Gridlock — Ready

[Round 6](https://github.com/Joefed98/brain-blitz-duel/tree/df378a0548309a573bf2110158d85ba8fde4a433/docs/design/mockups-dec-2026/pattern/round-6/unblock) · [Rules](../../../gameplay/games/unblock.md)

**Keep** The marked car stays parked and visible. A green gate at move five teaches the joint objective better than words. The 373 × 538 short layout retains usable lanes even with three goals.

1. At the Expert left gate the lime car and the gold car are close under headlight bloom. Give the two bumpers distinct outer profiles echoed in their gates, preserving the agreed matching cue outside the paint.
2. The bottom 5 / 8 reads as a hard limit. Put Par against 8. The small corner actions improve on last week’s double bar. Cache the asphalt and move only the dragged car.

**Win** Both lanes light with their noses still touching. Worth a short simultaneous pulse before the shortest-route reveal.

**Loss** The horizontal lane lights as if celebrating, while purple is stranded. Hold only the distance from that nose to its gate.

**Brief** No clear breach. Keep matching marks on the gate or silhouette.

### Tessellate — Rework

[Round 6](https://github.com/Joefed98/brain-blitz-duel/tree/df378a0548309a573bf2110158d85ba8fde4a433/docs/design/mockups-dec-2026/pattern/round-6/blockparty) · [Rules](../../../gameplay/games/blockparty.md)

**Keep** The circle and diamond really do span two edges. The player can see why a tile that fits the outline may still be wrong.

1. The lower-left arrow looks like general Undo, explicitly excluded for Tessellate. Rotation and reflection are missing as a recognisable pair. Expose those for the picked piece and keep lifting free.
2. The long white Expert L at lower right has individual squares about 16–18 px at 375. Hitting a prescribed pickup square will be unreliable. Give each piece its own tray area, enlarge on pickup and preserve the grabbed offset.
3. On 390 the Normal board jumps from 384 × 458 to 384 × 712 on success. That stretches the exact fit by 254 px. Leave the pegs fixed. Cache rotated masks and preview a bad edge before release.

**Win** The final socket closure deserves a beat. The expanding board currently overwhelms it.

**Loss** One grey piece and the matching hole say exactly what went wrong. Keep both visible long enough to compare.

**Brief** The stretched finish sacrifices continuity. Keep connectors on seams. No clear separate symbol breach.

### Pipeline — Rework

[Round 6](https://github.com/Joefed98/brain-blitz-duel/tree/df378a0548309a573bf2110158d85ba8fde4a433/docs/design/mockups-dec-2026/pattern/round-6/pipes) · [Rules](../../../gameplay/games/pipes.md)

**Keep** Dry silver, cyan fill and a single red valve make the sequence legible. Expert fits 371 × 538 at 375, around 46 × 49 per pipe.

1. The only two turn-like controls occupy opposite lower corners and look like Undo and Reset. There is no readable equally fast reverse turn. Resolve this before tuning early releases.
2. Dark teal next-layer tiles recede behind silver. Distinguish a capped leak from a dry connected joint and keep the valve countdown separate from expiry. A spill drains and allows recovery.
3. The bottom fraction could mean wet pieces or turns. Identify par there. Compute wet locks per layer before accepting a turn and paint water over cached joints.

**Win** A fully wet network is convincing. Let the last branches fill once, with no extra delay.

**Loss** The blue jet is excellent local feedback but “3s” on the valve at zero on the clock wrongly promises recovery. Hold the leak without a live-looking countdown.

**Brief** No definite decoration breach. The unresolved control scheme is the blocker.

### Chroma Lines — Polish

[Round 6](https://github.com/Joefed98/brain-blitz-duel/tree/df378a0548309a573bf2110158d85ba8fde4a433/docs/design/mockups-dec-2026/pattern/round-6/flow) · [Rules](../../../gameplay/games/flow.md)

**Keep** Solid starts and hollow ends replace last week’s numbered centres. The cyan overpass across red is a genuinely readable two-lane bridge.

1. At Expert’s 13 pairs the lower pink pair approaches violet and the brown approaches orange. Thin hollow terminals are especially vulnerable. Separate lightness and increase ring weight.
2. Nine by thirteen on 375 gives about 41 × 41 per cell. Snap loose ends and warn at the intersection before a completed path is cut. The trial offers Undo and Reset while the shared rule excludes general Undo. Limit recovery to line edits and show the four-point cost per completed pair broken.
3. The 10 / 10 footer counts pairs alone. Preserve a visible unfilled cell or lane even when pairs are complete. Cache glow by path so drawing does not blur the entire grid every frame.

**Win** The red line threading under cyan makes the finish worth seeing. Hold only after both lanes and all cells count.

**Loss** The 9 / 10 gap is useful, but red’s open ends recede on black. Briefly brighten the vacant lane.

**Brief** Expert colour separation is below the brief. The fixed directional signs belong to the board.

### Skid — Ready

[Round 6](https://github.com/Joefed98/brain-blitz-duel/tree/df378a0548309a573bf2110158d85ba8fde4a433/docs/design/mockups-dec-2026/pattern/round-6/iceslide) · [Rules](../../../gameplay/games/iceslide.md)

**Keep** Black pits, the blue ball and distinct round and diamond portals read immediately. The move from a separate direction pad to a 371 × 538 swipe surface helps Expert.

1. The used ice at the right edge resembles a smaller hole. Show the broken outline of the original tile so the decision can be reconstructed after Undo.
2. Normal has roughly 31 px columns at 375. Accept a swipe anywhere and show direction alone before launch. Cache terrain and animate the ball through each bend. Keep an accessible directional alternative.
3. “23 / 27” at the foot suggests a cap. Mark 27 as par.

**Win** The blue ball seated in the exit is sufficient. Keep a little blue visible under the gold so the player can follow the arrival.

**Loss** One tile short is a particularly good loss. A brief pause before replaying the key slide is justified.

**Brief** No clear breach. The portal shapes and forced turns are terrain.

### Heave — Polish

[Round 6](https://github.com/Joefed98/brain-blitz-duel/tree/df378a0548309a573bf2110158d85ba8fde4a433/docs/design/mockups-dec-2026/pattern/round-6/push) · [Rules](../../../gameplay/games/push.md)

**Keep** The paired rooms stay visible at once. The cable from plate to shutter gives the gold crate a job that last week’s yellow box could never explain alone.

1. Parked crates carry a diamond inside their coloured faces. Move it to the exposed floor corners and make the steel feet settle into them. Keep the warning outside a trapped crate.
2. The open door lamps read turquoise against brick, while the closed red ones almost vanish. Show an unbroken opening versus a solid shutter. Highlight the blocking object when a closing push is refused.
3. The bottom 11 / 12 hides both par and the unusual Undo accounting. Label par and show what Undo will cost. Retain swipe and an equivalent direction input. Only update the worker, pushed crate and switches on a step.

**Win** All five marks lighting together is worth a beat. Preserve the one gold crate’s identity through the glow.

**Loss** An unfilled diamond beside the gold crate explains the shortfall. Hold it briefly before replaying the shutter sequence.

**Brief** Symbols on parked coloured crates. The Expert room fits without a second panel.

### Lightbender — Polish

[Round 7](https://github.com/Joefed98/brain-blitz-duel/tree/df378a0548309a573bf2110158d85ba8fde4a433/docs/design/mockups-dec-2026/pattern/round-7/laser) · [Full set R6](https://github.com/Joefed98/brain-blitz-duel/tree/df378a0548309a573bf2110158d85ba8fde4a433/docs/design/mockups-dec-2026/pattern/round-6/laser) · [Rules](../../../gameplay/games/laser.md)

**Keep** Ship **C, Lit exit edges**. Light on the actual outgoing facets keeps the route readable through a beam. B puts chevrons in the glass and A’s bright triangles can be mistaken for another optic.

1. The unlit grey gem in the right middle loses its facing in C. Give it a permanent contrasting bevel. Extend both splitter exits just outside the purple outline so the straight ray and the copy are explicit before Fire.
2. The lower-left arrow on the round 6 board suggests Undo, which the shared rules exclude. Reserve that space for returning an optic. At 375 give roughly 40 px optics a forgiving pickup region with snap to cell.
3. Freeze the previous trace while editing, distinguish it from a fresh shot and precompute branches with a repeated-state stop. Animate a branch only when light reaches the splitter.

**Win** Six lit gems along one safe trace are worth following once. Keep the path visible after the white flash.

**Loss** The lower-right bomb makes the failure clear. Dim Fire when the last dot goes out and retain both branches for diagnosis.

**Brief** A and B rely on interior direction symbols. C best meets the brief. Keep the agreed arrows outside the glass.

### Topsy-Turvy — Rework

[Round 7](https://github.com/Joefed98/brain-blitz-duel/tree/df378a0548309a573bf2110158d85ba8fde4a433/docs/design/mockups-dec-2026/pattern/round-7/gravity) · [Rules](../../../gameplay/games/gravity.md)

**Keep** The striped wall, its axle and the dashed future footprint make a complicated change predictable. Marbles are distinct from empty cups without the old interior marks.

1. Easy shows 1 / 4 and a rotating wall where the agreed level has three marbles and fixed obstacles. Expert shows 1 / 10 where the agreed total is eight. Use the actual levels before judging density.
2. The 10 × 10 tray is presented in 384 × 692 and 369 × 524. A rigid quarter-turn of the tall view would be 308 px wider than its original envelope. Establish a square world and fit the rotating camera before approving the composition.
3. Both Expert switch arrows look alike. Tie a wall turn to the axle and a whole-tray turn to the rim. Show a blocked pending rotation before accepting the next tilt.
4. The dots and fraction at the bottom could mean locked balls, boards or a tilt limit. Label par and separate board progress. Preserve whole-surface swipes and the alternative direction controls.
5. Keep yellow separate from orange beside the striped wall. Simulate to rest, then play the recorded rolls and turns in sequence. Avoid re-lighting the whole tray per frame.

**Win** Six occupied cups explain a board clear. Reserve the longer hold for the last tray and show automatic rolls finishing first.

**Loss** Blue beside its empty cup is a useful near miss. Draw attention to the empty lip so the 5 / 6 cannot be mistaken for the score.

**Brief** No obvious decorative breach. The unsolved rotation and missing state distinctions prevent sign-off.

### Turntable — Rework

[Round 6](https://github.com/Joefed98/brain-blitz-duel/tree/df378a0548309a573bf2110158d85ba8fde4a433/docs/design/mockups-dec-2026/pattern/round-6/rings) · [Rules](../../../gameplay/games/rings.md)

**Keep** The jewels sit opposite matching external pointers. With six wheels, two small pinions and one locked hub the physical hierarchy is still clear.

1. After selecting a wheel there is no obvious left/right pair. The only persistent buttons resemble Undo and Reset. Give a selected gear two distinct reachable commands and keep recovery separate.
2. In Normal mid-play three white arcs compete with the coloured target sectors. Emphasise the driver and light only its direct neighbours. Keep the locked Expert gear visibly coupled when it moves indirectly.
3. On 375 the small hubs reduce ×2 to roughly 12 px of type. Move the ratio onto the fixed mount. Cache brass wheels and rotate sprites by discrete steps to keep teeth sharp.

**Win** The coloured faces show the whole train aligned. Worth a simultaneous settle without washing over the jewel positions.

**Loss** Two lit wheels and two offset ones make the error obvious. A short hold beats another turn.

**Brief** Lock and ratio sit inside hubs. Put them on stationary fittings outside the moving coloured parts.

### Trio — Polish

[Round 6](https://github.com/Joefed98/brain-blitz-duel/tree/df378a0548309a573bf2110158d85ba8fde4a433/docs/design/mockups-dec-2026/pattern/round-6/trio) · [Rules](../../../gameplay/games/trio.md)

**Keep** The cream cards give shape, fill and count room to breathe. Even the 12-card table on 375 offers roughly 110 × 126 per card.

1. The small progress row is critical. Ten circles and six diamonds look like decoration, roughly 9–11 px across. Distinguish the ten-set threshold from six extras with readable figures in the footer.
2. Three selected rims look like a terminal state. Show the one-second correction on the offending feature, keep the table stable, then replace only the three accepted cards. Never end automatically at ten.
3. Fine striped teal and outline teal converge on the small bolts. Widen the stripes and use consistent symbol scale. Cache the small set of faces.

**Win** The top row demonstrates a real set with different counts, shapes, colours and fills. Worth a flash on qualification, then continue.

**Loss** At zero the unchanged table reveals little. Show the most frequently missed feature on the relevant cards after play.

**Brief** Small progress marks and full gold frames on winning cards. The printed features themselves are the puzzle.

### Blueprint — Rework

[Round 6](https://github.com/Joefed98/brain-blitz-duel/tree/df378a0548309a573bf2110158d85ba8fde4a433/docs/design/mockups-dec-2026/pattern/round-6/blueprint) · [Rules](../../../gameplay/games/blueprint.md)

**Keep** The one live projection versus two dormant silhouettes is the right idea. Expert correctly omits the hidden top view and lamp.

1. The 375 Expert base compresses five rows into an isometric diamond roughly 230 px deep. A top face can be only about 40–45 px high and rear cells disappear behind tall columns. Provide an unambiguous way to select an obscured column without exposing a top goal.
2. The view panels change height between start and play. Normal’s build area changes from 367 × 320 to 367 × 355 at 375. Fix the projected tap map before the first cube.
3. Lamp bulbs are about 14 px. Make the whole view the choice and keep it visibly latched after Reset. Explain the difference between a stale silhouette and an empty one through line treatment.
4. The left control looks like global Undo. The local trial mentions it but shared agreed rules exclude it. Keep Remove explicit. Compute silhouettes from the height array when a column changes.

**Win** The gold views make a successful Check unmistakable. Worth a beat with the actual accepted build, including alternative solutions.

**Loss** Orange differences are valuable only on the last checked build. Preserve that snapshot at expiry and distinguish an unchecked draft.

**Brief** The selected height is stamped into a coloured cube. Move the number just above its top face.

### Untangle — Ready

[Round 6](https://github.com/Joefed98/brain-blitz-duel/tree/df378a0548309a573bf2110158d85ba8fde4a433/docs/design/mockups-dec-2026/pattern/round-6/untangle) · [Rules](../../../gameplay/games/untangle.md)

**Keep** Red crossings, solid purple beads and recessed pinned heads do different jobs cleanly. Six beads feel open and even the sixteen-bead version keeps the full 362 × 538 work area on 375.

1. The loose beads are about 32 px across at 375. Use a 44 px pickup area with nearest-centre resolution and keep tap then destination available. Never award a passing zero until release.
2. Near the Expert centre, dots coincide while the count says 52. Keep the exact pair count but brighten just the dragged bead’s incident threads. Recheck those segments during motion and validate the whole layout on release.

**Win** The sudden change to a clean mint network is one of the best endings. Hold it briefly.

**Loss** The two remaining red intersections tell the whole story. Pulse them once, without covering the bead that could fix both.

**Brief** No clear breach. The crossed threads beside the live count describe geometry.

## Word

### Strikeout — Polish

[Round 5](https://github.com/Joefed98/brain-blitz-duel/tree/33767c5b2164ced0772eea05c18c7ac16aaf8384/docs/design/mockups-dec-2026/word/round-5/strikeout) · [Full set R3](https://github.com/Joefed98/brain-blitz-duel/tree/33767c5b2164ced0772eea05c18c7ac16aaf8384/docs/design/mockups-dec-2026/word/round-3/strikeout) · [Rules](../../../gameplay/games/strikeout.md)

**Keep** Ship **A2, Sky enamel**. Pale solved rows stay readable but let the yellow shared consonant own the next action. A1 blooms, and A3 spends yellow on finished words. Share T and the three affected rows are easy to connect.

1. The top keyboard row has ten keys, at most 37.5 px pitch on 375. Solve at bottom right gets about one key. Give it the width of a word and keep the last letter distinct from submission.
2. The Normal board compresses from 446 to 303 px high. The vowel dots at right and strike dots above both look expendable in the same way. Keep the shared total numeric and show local allowances against their rows.
3. Avoid relighting the entire departure board after each guess. Flip only revealed letters on the server reply. Preserve the pending share selection through network delay.

**Win** Five readable words are the reward. One last flip earns the pause. Drop the decorative lights underneath.

**Loss** Zero strikes explains the stop and the holes show partial credit. Allow one quick read of those words before revealing the answer.

**Brief** Small strike lamps, slashes on coloured keys and excessive outlines on selected rows. Keep the shared preview outside the letter faces.

### Forage — Polish

[Round 5](https://github.com/Joefed98/brain-blitz-duel/tree/33767c5b2164ced0772eea05c18c7ac16aaf8384/docs/design/mockups-dec-2026/word/round-5/wordhunt) · [Full set R3](https://github.com/Joefed98/brain-blitz-duel/tree/33767c5b2164ced0772eea05c18c7ac16aaf8384/docs/design/mockups-dec-2026/word/round-3/wordhunt) · [Rules](../../../gameplay/games/wordhunt.md)

**Keep** Ship **A1, Ice glaze**. Dark unused cells, light used cells, coral trace and gold multiplier separate four meanings. A2 brings active coral close to the background and A3 adds glare. FLOWER correctly previews 12 × 1.5 × 2 = 36.

1. A plain bar above the board hides the agreed target and the minimum length is absent. Place the actual target at the end of the bar and the minimum in the word well before tracing.
2. The 365 × 462 short board offers about 61 × 77 per tile. Use the corners for diagonal capture. Retain the small printed values at full contrast and keep gold visible under selection.
3. The little sequence of leaves at the foot cannot explain first qualification versus coverage. Show the lit count there after qualifying. Repaint only the active path and newly banked cells.

**Win** The lit mosaic merits a quick acknowledgement, with play continuing for coverage. Save the flourish for all 36.

**Loss** Replacing dark letters with dashes destroys the missed routes. Leave them readable for one last comparison.

**Brief** No definite violation in A1. Keep values as essential data. Do not use the row of tiny placeholders as the only length cue.

### Lookout — Polish

[Round 5](https://github.com/Joefed98/brain-blitz-duel/tree/33767c5b2164ced0772eea05c18c7ac16aaf8384/docs/design/mockups-dec-2026/word/round-5/wordsearch) · [Full set R3](https://github.com/Joefed98/brain-blitz-duel/tree/33767c5b2164ced0772eea05c18c7ac16aaf8384/docs/design/mockups-dec-2026/word/round-3/wordsearch) · [Rules](../../../gameplay/games/wordsearch.md)

**Keep** Ship **B1, Starlight**. Warm leftovers remain legible through horizontal and diagonal crossings. B2 is too close in hue and B3’s pale bands dominate the letters. Keep the message neutral until the final find.

1. The 375 Normal field contracts from 363 × 499 to 363 × 346 for spacing. Reflow once after the final selection, never during a drag. Preserve straight-line snapping across roughly 36 px columns.
2. In the message at the foot, adjacent gaps can be barely 17 px apart. Use nearest-gap selection and a raised caret preview. Keep Done distinct from the paid Check and show the cost before another attempt.
3. The short Expert sheet packs the message into three lines. Make a boundary at a line wrap selectable. Cache found paths and avoid re-laying the board while moving the caret.

**Win** The readable sentence earns time. Preserve a visible search finish even when the player banks without spacing.

**Loss** Faded unclaimed letters show a missed search, but missing the bonus is a different outcome. Hold the completed grid if all words were found.

**Brief** No clear breach. Length chips are clues below the field. Gold must not give away the answer during search.

### Nucleus — Polish

[Round 4](https://github.com/Joefed98/brain-blitz-duel/tree/33767c5b2164ced0772eea05c18c7ac16aaf8384/docs/design/mockups-dec-2026/word/round-4/wordsmith) · [Rules](../../../gameplay/games/wordsmith.md)

**Keep** The gold centre stays unmistakable in the denser Expert orbit. OCEAN with its value is much easier to verify than counting charges around the old wheel.

1. The dark T reads as permanently unavailable. Keep its letter legible for a free all-letter attempt and show the single refill state independently of the remaining target.
2. Charge dots, pending spend and the infinity mark sit inside the letters’ discs. Move charge state to three rim segments. Preserve a pending segment until acceptance and key the charges to tile identity through Shuffle.
3. The 357 × 386 short wheel has generous taps. Use some of the space between it and the controls for the bank option when out of legal words.

**Win** Zero remaining and the centre lighting are worth a brief stop at target. The extra row of little stars adds nothing.

**Loss** Dimming the mandatory A suggests the player exhausted it. Keep it unlimited and emphasise the remaining 12 instead.

**Brief** Interior symbols, tiny placeholder marks and decorative finish stars. Cache the orbit and rotate only on Shuffle.

### Interlock — Polish

[Round 4](https://github.com/Joefed98/brain-blitz-duel/tree/33767c5b2164ced0772eea05c18c7ac16aaf8384/docs/design/mockups-dec-2026/word/round-4/tilegrid) · [Rules](../../../gameplay/games/tilegrid.md)

**Keep** CAT crossing MAPLE at A makes the required joint self-explanatory. The wood gives loose and placed tiles the same identity.

1. The Expert board fits 369 × 378 at 375, roughly 46 × 47 per cell. The 23-letter tray below fits eight across with faces near 40 px. Enlarge pickup into the gutters and keep a tap alternative to dragging.
2. The turquoise joint sits on the top-right of the letter and resembles a completion tick. Put it in the seam. Never fill Expert joins from private validation before Done.
3. Clear sits beside Done with no hint that only one risks five points. Separate them and keep submitted validation tied to a snapshot.

**Win** An empty tray and golden crossword deserve time to read. Leave the intersections visible.

**Loss** The drawer closes over the unplayed letters and hides how close I came. Keep the rack open and focus the unfilled joint.

**Brief** Cross marks intrude on coloured tiles and persist into the result. The two compact controls improve on the old wide pair.

### Slider — Polish

[Round 5](https://github.com/Joefed98/brain-blitz-duel/tree/33767c5b2164ced0772eea05c18c7ac16aaf8384/docs/design/mockups-dec-2026/word/round-5/wordslide) · [Rules](../../../gameplay/games/wordslide.md)

**Keep** Valid mint rows and locked gold ones give a good reason to look before spending a lock. A lone Reset correctly replaces the previous Undo pair.

1. Three icon-number pairs run above every board. Move locks to the lock rail and put moves against par beside Reset. Keep spent locks spent on confirmation.
2. On 375 Expert the seven letter columns have roughly 46 px each but the lock rail is only about 35 px wide. Give it a full target independent of horizontal swipe starts. Strengthen the two fine cyan links above the slats.
3. The last-row swap is invisible. Indicate the two selected letters by lifting them when only one row remains. Cache each slat and composite linked columns together, skipping locked rows.

**Win** Reading THUNDER through CAPTAIN is the reward. The full gold board earns a brief hold.

**Loss** The dim lower rows leave the protected pair legible. Worth a glance if unresolved letters remain bright enough to study.

**Brief** The labelled numerical strip survives as pictograms. Keep the lock symbols outside the tiles.

### Roundabout — Polish

[Round 4](https://github.com/Joefed98/brain-blitz-duel/tree/33767c5b2164ced0772eea05c18c7ac16aaf8384/docs/design/mockups-dec-2026/word/round-4/letterwheel) · [Rules](../../../gameplay/games/letterwheel.md)

**Keep** The pearl wheel is an inviting input surface. The selected orange slot and instant mint crossing letters connect the two halves well.

1. At 375 Expert the 359 × 346 crossword packs roughly 13 columns into 28 px steps. Use the entire run as a selectable target and disambiguate intersections on a second tap. Free wheel entry must still work.
2. “+3” beside the wheel looks like points. Anchor it to the selected slot’s three unsolved crossings. A repeated or off-grid word needs neutral feedback in the centre before the player tries it again.
3. Expert’s repeated E tiles need stable hit regions through the trace. Cache the grid and redraw only resolved slots. The compact Shuffle is a good use of the lower-left corner.

**Win** All letters turning gold is worth a short read, especially when a crossing supplied the final word.

**Loss** Unsolved slots fade almost into the background. Keep their outlines strong enough to see the remaining pattern. No long hold.

**Brief** No clear breach. The centre compass is dispensable once a word has been entered.

### Swapword — Polish

[Round 4](https://github.com/Joefed98/brain-blitz-duel/tree/33767c5b2164ced0772eea05c18c7ac16aaf8384/docs/design/mockups-dec-2026/word/round-4/swapword) · [Rules](../../../gameplay/games/swapword.md)

**Keep** The six interlocking words fill the screen without a keyboard. The two-way exchange and its affected rows are visible before release.

1. The old legend explained a third ivory state. Here gold means correct and teal means misplaced, yet ivory letters also move. Explain that distinction through the selection state or consistently use teal for every displaced letter.
2. Remaining swaps and the minimum sit as two icon counts along the top. At 375 move the allowance onto the active exchange and retain a compact Par reference. A reverse exchange spends another move.
3. Expert has about 51 px per column on 375. Make the entire letter draggable and highlight both crossing runs before changing either. Reuse the tile faces and animate only the exchanged pair.

**Win** The full gold crossword is worth reading. A short settle on the last two tiles is enough.

**Loss** Tilting loose letters identifies the remaining cycle. Hold it while exposing one shortest repair afterwards.

**Brief** The paired numerical strip and tiny loose fittings under the failed letters detract from the board.

### Word Thief — Rework

[Round 4](https://github.com/Joefed98/brain-blitz-duel/tree/33767c5b2164ced0772eea05c18c7ac16aaf8384/docs/design/mockups-dec-2026/word/round-4/wordthief) · [Rules](../../../gameplay/games/wordthief.md)

**Keep** CART above TRACE with +2 is the best explanation of net growth in the set. The 1.8 s arrival cue preserves uncertainty about the next letter.

1. The bank lacks a readable goal. In Normal the three displayed words sum to 8 against a trial target of 12. Two rows of tiny lights compete with the arrival clock. Show total against target on the bank itself, then switch to extras without stopping input.
2. At 375 the mid-play bank takes 357 × 336 for three entries. Four fit on the win sheet but there is no visible way to retrieve a fifth or sixth reusable word. Keep reachable slots stable when the bank grows.
3. The empty slots show six outlines although REACTOR needs seven. Keep the seventh position evident. Preserve the draft, pool and bank through the short rejected-entry lock.

**Win** Gold rows show the final words but hide how the player earned them. Replay the strongest growth in its slot after time. Qualification alone must not freeze the bank.

**Loss** The locked tray looks like a rejected submission. Keep the earned total and deficit in view. Skip the extra pause on the padlock.

**Brief** The two progress tracks use marks about 5–8 px wide. Replace them with a legible total and one continuous arrival indicator.

## Number

### Counterweight — Polish

[Round 8](https://github.com/Joefed98/brain-blitz-duel/tree/ddc3eba88cf0b61170e3f0cd76d293be0971c0e4/docs/design/mockups-dec-2026/number/round-8/balance) · [Rules](../../../gameplay/games/balance.md)

**Keep** Both beams face the same tray. Last week’s single large beam could never convey the cost of using the 5 on A. The gold and burgundy halves help me scan between them.

1. The 0/13 and Par 5 row above A competes with two more rows of totals. Put hangs and par on the tray, leave torque on the beams and indicate which of the two Normal groups is live.
2. At 375 ten notches get about 35 px apiece. The staggered signs above A help, but the hanging weights splay away from their notches. Snap by notch and preview the destination before spending a hang. Transform one rigid beam and counter-rotate its weights.
3. In Expert the spare looks just like a missing placement. Reserve a separate resting place at confirmation. Keep same-beam movement available at the cap.

**Win** 28 against 28 and 36 against 36 are excellent proof. Settle both beams together briefly and save the full hold for group two.

**Loss** The 7 still in the tray and B at 13 against 36 explain the miss. Worth a beat with the final tilt.

**Brief** Hang and par strip above the playfield. The little torque dots and notches rely on larger adjacent labels.

### Exact — Polish

[Round 8](https://github.com/Joefed98/brain-blitz-duel/tree/ddc3eba88cf0b61170e3f0cd76d293be0971c0e4/docs/design/mockups-dec-2026/number/round-8/target) · [Rules](../../../gameplay/games/target.md)

**Keep** The mint intermediate 7 alongside (4 + 3) × makes the next move clear. Spent tiles stay put. The new two-row operator area is easier to reach than the old split layout.

1. On Expert the working line is only about 355 × 70 at 375. Show how two separate intermediates and all six numbers survive there. Keep results individually selectable, with a second line available before shrinking type.
2. The three dots beside 787 read as an ellipsis. Put the target index there as a fraction. Keep Par in the display.
3. Undo and Clear are each about 125 × 46. Shorten and separate them. The local trial explicitly allows reverting arithmetic for time only. Settle the conflict with the shared Undo rule before wiring the key.

**Win** The gold 175 drops the very calculation worth celebrating. Keep (4 + 3) × 25 and compare it with a shortest expression after play.

**Loss** 175, −25 and 150 over the attempted expression tell the whole story. This earns its pause.

**Brief** Ellipsis-like progress and oversized secondary keys.

### Integer Pyramid — Polish

[Round 7](https://github.com/Joefed98/brain-blitz-duel/tree/ddc3eba88cf0b61170e3f0cd76d293be0971c0e4/docs/design/mockups-dec-2026/number/round-7/numpyramid) · [Rules](../../../gameplay/games/numpyramid.md)

**Keep** Filling the blue 3 in both pyramids and leaving one hole in the tray makes the shared deduction tangible. Seeing both boards is worth sacrificing some of last week’s stone height.

1. Expert still has two differently coloured tray rows associated with the twins. Make it unambiguous that either can draw from the common supply. Keep link colour on sockets and on its source.
2. The board drops from 376 × 570 to 362 × 432. On 375 the tray stones are about 56 × 40 and the expand arrow about 20 across. Accept the entire lower pyramid for enlargement and support tap placement as well as drag.
3. The thin blue path loses contrast over the pink background at lower left. Give it a dark backing. Update both endpoints from one entry and clear it once, even during a swap.

**Win** The filled 49 and 20 peaks are worth seeing together. Give the first pair a quick settle and reserve the longer finish for the second.

**Loss** The empty lower 9 and 20 make the remaining work clear. Keep the intact top half and stop there.

**Brief** Check is about 138 × 46 for a single short word. Trim it. No need for any extra result decoration.

### Checkout — Polish

[Round 7](https://github.com/Joefed98/brain-blitz-duel/tree/ddc3eba88cf0b61170e3f0cd76d293be0971c0e4/docs/design/mockups-dec-2026/number/round-7/checkout) · [Rules](../../../gameplay/games/checkout.md)

**Keep** The dark hatching makes spent wedges obvious at arm’s length. The board keeps the full 375 or 390 diameter and the two small curved arrows reclaim a lot of last week’s button space.

1. On Normal, 81 becomes 24 in the fourth slot. A new player cannot tell if the sequence changed. Keep 81 in the queue and put the remainder next to the dart preview. The ordered targets and allowances are required game information.
2. The double and treble bands are only about 18–22 px deep. Keep the cyan label clear of a left or right thumb all the way round, show the legal finishing band and support sliding outside to cancel. Use polar hit testing against the actual Expert boundaries.
3. At 375 Undo and Reset are about 54 × 48 with similar silhouettes. Put a visible separation between reversing one dart and reopening the whole board. Grey Undo when a finish commits.
4. Expert’s red negative wedges can be mistaken for the standard red rings. Keep minus labels outboard and distinct from the little struck numbers on closed segments.

**Win** Five completed slots earn a short hold. Let the darts clear in order so the finishing throws can be read, then show the minimum route.

**Loss** The dimmed 36 tells me where I stopped. Show the earlier closure only if it provably blocked every continuation. A timeout alone needs no blame.

**Brief** The queue resembles the prohibited numerical strip. Keep the actual targets, remove any surrounding metrics and enlarge the roughly 8 px allowance dots. Joe’s finish rule takes precedence over the older coloured edges.

### Ballpark — Polish

[Round 7](https://github.com/Joefed98/brain-blitz-duel/tree/ddc3eba88cf0b61170e3f0cd76d293be0971c0e4/docs/design/mockups-dec-2026/number/round-7/numline) · [Rules](../../../gameplay/games/numline.md)

**Keep** The long vertical ruler, fixed endpoints and orange handle give a clean spatial answer to an arithmetic question. Place finally leaves the rest of the bottom edge free.

1. The timeout shows four progress lights but five plotted comparisons, just like the completed set. Explain which set is being reviewed and how many of the 15 actually locked. Never plot an unconfirmed fifth answer as scored.
2. The ruler falls from 128 × 634 to 123 × 457. At 375 the usable scale is about 370 px so 3% spans just 11 px either way. Keep the handle offset, with no snap to a dash, and drive only the marker during a drag.
3. The five percentage labels in the sample have generous vertical separation. Nearly equal estimates will collide on the right. Stagger the labels with leaders and preserve the true vertical positions.
4. Place is still about 140 × 46. Move the gained room into a wider safe drag lane at the bottom endpoint.

**Win** Small links from guesses to true positions are worth the time. Label the overall average clearly so it needn’t match the displayed set.

**Loss** The 4.6% could mean a completed but less accurate round. Distinguish expiry with the unfilled places before revealing any answers.

**Brief** Oversized Place face. Keep the progress marks at least 10 px on both sizes.

### Kakuro — Ready

[Round 5](https://github.com/Joefed98/brain-blitz-duel/tree/ddc3eba88cf0b61170e3f0cd76d293be0971c0e4/docs/design/mockups-dec-2026/number/round-5/kakuro) · [Rules](../../../gameplay/games/kakuro.md)

**Keep** The struck 2 and exhausted but intact 6 explain two different zeroes. The roomier keypad and larger clue triangles are a substantial improvement on last week’s dark grid.

1. Mint denotes active runs as well as satisfied clues. On the mid-play 25 row make the selected intersection more emphatic and reserve red for impossible or duplicate runs.
2. At 390 the 384 × 638 Normal grid gives roughly 64 × 106 cells. Keep a clue’s whole triangle tappable even on the 369 × 461 short board. Lift combinations clear of the thumb and cache them by length and total.
3. The ghosted 6 looks disabled. Give a held or tapped exhausted key visible feedback and light only the player’s placements, with no correctness hint.

**Win** The single ring on 6 makes the scarce resource the point of the finish. Worth a short read of the completed runs.

**Loss** The empty end of the 25 row explains the shortfall. Follow with the ringed solution before leaving.

**Brief** No clear breach. The slash distinguishes an excluded key and the ring carries supply information.

## Speed

### Ascend — Polish

[Round 3](https://github.com/Joefed98/brain-blitz-duel/tree/a6c9235f1352cb1eb301e248998f9213591e2bfe/docs/design/mockups-dec-2026/speed/round-3/numhunt) · [Rules](../../../gameplay/games/numhunt.md)

**Keep** Ivory and gold remain distinct across a scattered field. Losing the old Found row buys useful search space without giving away the next number.

1. The cyan arrow at the top can mean a movement direction. On Expert the title Ascend compounds the problem. Give the required “Highest to Lowest” before the round and retain the down arrow in play.
2. Forty discs on 375 leave about 44–47 px per face, with just a couple of pixels between neighbours in clusters. Freeze the tap map across a press and reject presses spanning a shuffle. Animate the discs independently of that map.
3. A 5 s ring next to the arrow reads like time left in the round. Make the shuffle event explicit with the same motion cue on ring and discs. Keep Easy clear of it.

**Win** The sorted gold snake is a satisfying proof of order. Settle once and leave it readable.

**Loss** The loose 86 overlaps 74 as the last three roll away. Keep those three readable in the order still needed. Cut the tumble short.

**Brief** No clear breach. The order reminder belongs before play.

### Don’t Break the Chain — Polish

[Round 4](https://github.com/Joefed98/brain-blitz-duel/tree/a6c9235f1352cb1eb301e248998f9213591e2bfe/docs/design/mockups-dec-2026/speed/round-4/chain) · [Rules](../../../gameplay/games/chain.md)

**Keep** Shape and hue both matter and the whole jewel supplies the shape. Much easier to hunt than last week’s tiny stamped charms.

1. The Normal reverse arrow sits under five brighter objects. It is easy to carry on left to right after a break. Anchor the direction at the next charm and show the restart travelling back to that board’s first link.
2. The sample field repeats the same charms and positions from Easy to Expert and across the Normal direction change. This cannot demonstrate the fresh deals. Check a new layout on every completed cycle and an identical one on retry.
3. Fifty-six links in about 345 px leave only 6 px each. Group the secured boards and draw the live chain at readable scale. Cache the jewellery and update only the deadline ring between taps.

**Win** The clasp and final pendant make a strong ending. Keep the actual link count intelligible as the field gives way to the necklace.

**Loss** Three loose rings resemble a recoverable snap. Freeze the six earned groups at zero and distinguish lapse from wrong pick in the review.

**Brief** Sub-10 px Expert links. The countdown ring is a useful state cue.

### Bonk — Ready

[Round 3](https://github.com/Joefed98/brain-blitz-duel/tree/a6c9235f1352cb1eb301e248998f9213591e2bfe/docs/design/mockups-dec-2026/speed/round-3/whack) · [Rules](../../../gameplay/games/whack.md)

**Keep** Gold hard hat and red brim are distinguishable by silhouette. Seeing both with the 2 s warning is a major improvement over the old “Tap gold” prompt.

1. On Expert the top hats almost touch the preview. Preserve a gutter for the switch so a red brim can never appear to belong to Next. Use each entire burrow cell, about 75 × 92 at 375.
2. The same gold light hits fur, rims and hats. Keep the white edge on the active hat strong. Cache the grass and holes, move clipped characters and timestamp banner changes and taps together.

**Win** Sending the active hats up and crowning the last gopher feels earned at 200. Keep the hit visible first.

**Loss** The mallet hangs beside a hedgehog even though the round ended on time. Leave eligible hats visible with 112 and skip the implied wrong hit.

**Brief** No clear breach. Now and Next identify changing states.

### Tenfall — Polish

[Round 4](https://github.com/Joefed98/brain-blitz-duel/tree/a6c9235f1352cb1eb301e248998f9213591e2bfe/docs/design/mockups-dec-2026/speed/round-4/tendrop) · [Rules](../../../gameplay/games/tendrop.md)

**Keep** 24, the held +1, preview 25 and visible ×2 make the next two taps easy to plan. The signed operators are a real advance over the old bare numbers.

1. The 24 → 50 and Next 35 row plus ten marks over the board takes about 100 px on 390. Keep the equation, move the next target to the incoming queue and separate that queue from live tiles.
2. At 375 the four lanes are 460 px tall. Incoming +7, +4 and ×2 look tappable beside Clear. Use an inlet at the top of the lanes and keep Clear isolated. It currently measures about 115 × 64.
3. The black preview sits directly in the fall path. Offset it away from the thumb and neighbours. Bind the press to the tile ID through motion, cancel on drag-out and show a refused division without consuming it.

**Win** A stack of ten earned totals is a good payoff. Build it quickly from the bottom so 50 caps it.

**Loss** 47 against 50 says more than a falling heap. Leave the three-point gap visible and skip the long collapse.

**Brief** Numerical strip and oversized Clear. The operation signs are the playable values.

### Pull! — Polish

[Round 3](https://github.com/Joefed98/brain-blitz-duel/tree/a6c9235f1352cb1eb301e248998f9213591e2bfe/docs/design/mockups-dec-2026/speed/round-3/clayshoot) · [Rules](../../../gameplay/games/clayshoot.md)

**Keep** The clays finally look big enough to hit. The large foreground disc is about 95 × 55 at 375 and the loaded shells on the gun are a better cue than the old 2/2 text.

1. The advance launch cues sit at the horizon by the traps, far from the shells. Against flags and trees they resemble more shootable clays. Put count and entry sides beside the barrels as agreed, especially for a staggered triple.
2. The white bird nearly vanishes over the cloud. Give it a dark leading edge. Use the same depth order for both drawing and hit testing when a bird crosses a clay.
3. The downward reload gesture begins almost at the bottom edge. Allow a start higher up the barrel and show the 0.6 s lock. Cache the scenery, then draw only moving sprites and the shell changes.

**Win** Splitting the actual last clay into four earns a short follow-through. Keep the pieces recognisable.

**Loss** An intact disc exiting over empty barrels communicates a missed opportunity. Hold only long enough to see it leave.

**Brief** No clear breach. The clay fragments represent the hit.

### Snap — Ready

[Round 4](https://github.com/Joefed98/brain-blitz-duel/tree/a6c9235f1352cb1eb301e248998f9213591e2bfe/docs/design/mockups-dec-2026/speed/round-4/snap) · [Rules](../../../gameplay/games/snap.md)

**Keep** Huge opposing cards with white digits make the red 3 and red 8 an excellent first colour match. The bright rule banner remains readable on the short screen.

1. The overlapping centres suggest the front card owns the tap. Treat the entire visible pair as one action. Restart comparison only once two cards from the new phase have been shown.
2. The caught strip is just large enough for 21 marks, roughly 11 × 20 each at 375. A red slash could mean either miss type. Flash a false tap on the card itself and group errors by rule afterwards. Preload the faces so the scoring window starts on the readable flip.

**Win** 6 and 4 joining a full fan works for a perfect run. Allow gaps on a qualifying 19 too.

**Loss** A broken fan shows missing catches. It cannot explain a fourth false tap on its own. Hold the offending pair under the relevant rule instead.

**Brief** No clear breach. The full-width heading is a rule state, with both cards serving as the target.

### Hundred Metres — Rework

[Round 3](https://github.com/Joefed98/brain-blitz-duel/tree/a6c9235f1352cb1eb301e248998f9213591e2bfe/docs/design/mockups-dec-2026/speed/round-3/sprint) · [Rules](../../../gameplay/games/sprint.md)

**Keep** The dipped runner, tape and −0.32 s communicate the finish mechanic in one picture.

1. There is no indication where to alternate taps. Two equivalent halves of the track could be generous targets but the scene reads like a spectator view. Give each foot a distinct landing response on its side. Suppress the step when a swipe wins.
2. On 375 almost 300 of the available 615 px go to distance, lights and stands. The visible running lane is about 45 px high. Enlarge the runner and near hurdles and spend more width on the approach.
3. The take-off band is on the stadium wall. Place it under the runner, aligned to the actual jump window. The Expert view needs enough advance space to judge two irregular gaps.
4. Near the tape there is no visible start to the last three metres. Mark the dip zone on the lane. Bake the audience and lights together and scroll only the track layers, hurdles and runner.

**Win** The saving beside the line is worth the pause. Keep adjusted time and any ghost finish in sync.

**Loss** 96 m with the tape still ahead is excellent evidence. End on the distance with no second stumble.

**Brief** Too little of the board is devoted to timing the race. No need for instruction copy or large step buttons.

### True Colours — Rework

[Round 4](https://github.com/Joefed98/brain-blitz-duel/tree/a6c9235f1352cb1eb301e248998f9213591e2bfe/docs/design/mockups-dec-2026/speed/round-4/truecolours) · [Rules](../../../gameplay/games/truecolours.md)

**Keep** The fixed answer order helps build muscle memory. A green shell over a blue boot is a very readable direct match.

1. The required matching patterns are missing from the colour treatment. For the red boot and yellow key I need to eliminate red and yellow even when I cannot separate them. Carry distinct material patterns across clues and answer objects without stamping icons on them. Resolve the remaining conflict with Joe’s colour-only preference before build.
2. On Expert the orange word Kite sits between huge objects. Give the ink and meaning equal visual weight. Keep the object key available before the round and test this mixed card within 1.6 s.
3. Seven answer coins are roughly 47 px across at 375. Keep the entire pitch active, clear of the home gesture, and pre-render the faces before starting the timer. Show a wrong choice and whether a match or absence was needed during the lock.

**Win** Lighting the correct lamp is worth a beat. Make an absent-object finish just as explicit by bringing the missing object into the card.

**Loss** The small pointer above the lamp identifies the answer but hides the reason for losing. Show 17 of 18 required beside the last choice.

**Brief** The 20 tiny gold marks above the card are difficult to count. Avoid extra markings inside the coloured objects and settle the pattern requirement.

## Attention

### Double Take — Polish

[Round 3](https://github.com/Joefed98/brain-blitz-duel/tree/ecfb702343e314dbb3f91128a4cec21ff8e7a309/docs/design/mockups-dec-2026/attention/round-3/spotdiff) · [Rules](../../../gameplay/games/spotdiff.md)

**Keep** The lighthouse, birds and boats stay aligned even on Expert. Reclaiming Next picture gives the painted scenes far more presence than last week’s harbour.

1. Each picture falls from 390 × 378 to 375 × 289.5. Expert’s little pennant is about 20 × 7 at 375. Give its colour change more area and check every deal for separate 44 px targets on both images.
2. The top row shows 1/9 and two miss lights about 8 px across. Enlarge the lights and distinguish scene one from scene two without another row. A wrong tap should never hide a find beneath it.
3. One harbour demonstrates the direction. It cannot establish the agreed catalogue expansion. Cache the current pair and decode the next scene before auto-advance, especially if using the proposed 30 settings.

**Win** The lighthouse sweep is a lovely payoff on the second scene. Lose the extra floating stars, which look like new differences. Advance the first scene immediately.

**Loss** The arrows over the bird and lantern do useful work. Rain, lightning and glare obscure exactly what I want to compare. Give the unobstructed reveal the time.

**Brief** Tiny miss lights, thin pennant and confetti-like sky decoration. Tick and cross are on the live feedback sheet. Plain find rings and a miss pulse would also keep them out of play.

### Labyrinth — Rework

[Round 3](https://github.com/Joefed98/brain-blitz-duel/tree/ecfb702343e314dbb3f91128a4cec21ff8e7a309/docs/design/mockups-dec-2026/attention/round-3/maze) · [Rules](../../../gameplay/games/maze.md)

**Keep** The cyan trail against sand makes backtracking legible. Using the full 367 × 607 on the short phone beats giving a whole row to four arrows.

1. On 375 Expert adjacent passages are about 16 px apart with just 10–11 px of sand. A thumb covers several junctions. Show an offset steering method or the agreed joystick. Constrain a drag to legal turns at a fixed movement rate.
2. The gate circles are about 22 px wide. A dark grate and slim arc cannot tell me reliably when a closed gate will open. Give every closed gate a visible time sweep, large enough to compare with its bypass.
3. On Expert the four keys cluster in the lower part of the maze. The count by the bottom-right flag is easy to miss. Enlarge those sockets, put keys in different quarters for the proposed test and give the flag breathing room.
4. Cache the hedges. Only the gates, ball and trail need moving. Measure routes against the same gate clock, including while the player waits.

**Win** The traced route is worth studying. Dozens of flowers hide Expert junctions and look like extra collectibles. Let the completed path stand alone.

**Loss** Thorns closing around the exit suggest a new obstacle. Hold on the last uncollected key and unfinished route instead.

**Brief** Tiny exit indicators and a confetti-like scatter on the winning path. Keep the steering aid compact.

### Bomb Defusal — Rework

[Round 6](https://github.com/Joefed98/brain-blitz-duel/tree/ecfb702343e314dbb3f91128a4cec21ff8e7a309/docs/design/mockups-dec-2026/attention/round-6/bomb) · [Full set R5](https://github.com/Joefed98/brain-blitz-duel/tree/ecfb702343e314dbb3f91128a4cec21ff8e7a309/docs/design/mockups-dec-2026/attention/round-5/bomb) · [Rules](../../../gameplay/games/bomb.md)

**Keep** Ship **A, Action cards** for the clues. The large repeated wire numbers, dotted single arrow and bracketed double arrow offer a consistent way to compare constraints. B miniaturises the whole case six times. C effectively lays out the answer once 2 occupies slot four.

1. A still omits the switch consequence visible on the case. In the round 5 Expert example, cutting 4 also changes wire 6. Show those effects before a cut and keep the numbers fixed when colours change. The order alone is insufficient.
2. The string of dots before a single arrow reads as an ellipsis. Use a continuous single arrow and keep the joined bracket for immediately before. Make a state change visually different from either.
3. On 375 Expert, wires have about 50 px vertical pitch but left indices are about 10 px tall. Enlarge them and make the whole row selectable. The six draft boxes are about 26 × 31. Give rearrangement a larger active area or a clear remove-and-reinsert interaction.
4. The red clock resembles a second typeface. Use the family’s tabular figures. Replay a short action list to derive the panel, so a free reorder and a failed submission both restore the correct switch and colours.

**Win** The stopped green timer is strong proof. Trim the simultaneous circuit glow so the last successful cut remains visible.

**Loss** Zero and the burn communicate expiry. Keep flames brief. A broken rule during play needs its first offending clue and a restored panel, never this ending.

**Brief** Ellipsis-like connectors, tiny slot numbers and a segmented clock that reads as a second font. The numbered wires are required.

### Matchmaker — Polish

[Round 4](https://github.com/Joefed98/brain-blitz-duel/tree/ecfb702343e314dbb3f91128a4cec21ff8e7a309/docs/design/mockups-dec-2026/attention/round-4/pairmatch) · [Rules](../../../gameplay/games/pairmatch.md)

**Keep** The preview now shows 4 or 10 according to the board. The illustrated fruit, animals and sweets are a significant improvement over recoloured geometric cards.

1. At 375 the Expert 365 × 606 field gives about 52 × 76 per card. Carrot and ice cream have almost the same outline. Strengthen the leafy top and make the scoop rounder. Verify the tiny matching pairs without relying on pink versus orange.
2. The centre countdown sits over two cards. Move it into the header until play starts. Keep the preview out of recall history and cache card faces so the flip does not eat into the first turn.
3. The glowing matched edges compete with the cyan first pick. Tone down secured pairs and keep the current pick unique. The next tap during a mismatch must still turn the requested card.

**Win** The two fans show a collection but conceal almost every match. Leave the last two faces visible in place before a very short fold.

**Loss** Hourglasses show the outstanding positions but conceal the pairs. Turn those up once, then distinguish memory mistakes from other misses.

**Brief** Repeated bolts and hourglasses inside coloured backs. Plain patterned backs would make the face-up illustrations stronger.

### Common Ground — Ready

[Round 3](https://github.com/Joefed98/brain-blitz-duel/tree/ecfb702343e314dbb3f91128a4cec21ff8e7a309/docs/design/mockups-dec-2026/attention/round-3/commonground) · [Rules](../../../gameplay/games/commonground.md)

**Keep** The two fish stay recognisable despite the rotation and size difference. The 0.5 lock between the plates and the ring around the rocket explain a wrong tap without prose.

1. The plates shrink from 378 to 297 px. Expert icons like the planet and key approach 35–40 px across. Give both copies a separate 44 px hit area and reject layouts with ambiguous neighbours.
2. The second plate has to become the first without flipping its contents. Move it as one cached layer and consume the triggering tap before enabling the replacement.
3. A lone 8 in the top corner gives no sense of distance to 18 or 24. Show the count against that board’s goal there.

**Win** The paired enlarged fish earn a beat. Keep the final match distinct from the slowest pair in the subsequent review.

**Loss** The cracks imply a destructive mistake when time simply ran out. The matching fish and remaining count are enough.

**Brief** No clear breach. The pictures are the task.

### Three Cups — Polish

[Round 5](https://github.com/Joefed98/brain-blitz-duel/tree/ecfb702343e314dbb3f91128a4cec21ff8e7a309/docs/design/mockups-dec-2026/attention/round-5/cups) · [Rules](../../../gameplay/games/cups.md)

**Keep** The five identical silver cups have clear rims and silhouettes against the violet stage. The stop countdown is directly above the choices.

1. The short view has 615 px available but the stopped cups occupy only about 145 px vertically. Use the upper and lower stage for separate travel paths. Verify full crossings and returning feints with identical shadows at both 30 and 60 fps.
2. At 375 five slots give 75 px each. Hold this map still for the full pick window. Ignore a touch that starts in motion. A 4 in the spotlight alone is a weak stop cue, so change the stage light when input opens.
3. The Easy result has four cups and the start has three. That’s useful progression, but only 12 small lights distinguish one shuffle from the round. Make the current slot visibly different and keep the total earned legible at the end.

**Win** The revealed charge is satisfying. Let the winning cup lift first so I can check my pick even after a fast shuffle.

**Loss** A tipped red cup and the exposed charge tell me both positions. Worth the pause. Wait for all picks or expiry on a shared display.

**Brief** No definite breach. Keep the reveal sparks tethered to the charge.

### Landing Lights — Rework

[Round 5](https://github.com/Joefed98/brain-blitz-duel/tree/ecfb702343e314dbb3f91128a4cec21ff8e7a309/docs/design/mockups-dec-2026/attention/round-5/landing) · [Rules](../../../gameplay/games/landing.md)

**Keep** Bright approach arrows, runway thresholds and paired proximity rings make direction and immediate danger readable. The mid-play Expert view actually stages seven aircraft.

1. The coloured runways all have the same rectangular outline. I cannot pair an aircraft by shape as agreed. Give the approach ends distinct silhouettes, preserve the helicopter pad and keep the colour distinction clear outside the light cones.
2. Expert mid-play already has an orange and a cyan plane close above the terminal. The bodies are roughly 36–43 px across at 375. Show the offset drag, active route and selection priority when two expanded hit areas overlap. Keep shadow and cone out of hit testing.
3. LOW sits over the green plane at lower left without showing how much of the 25 seconds remains. Attach a readable fuel arc and make a double landing visible against the 38 goal.
4. One still cannot establish the two separate traffic peaks. Run the fixed arrivals against the actual path sampler. Cache runway lights and draw aircraft and routes as separate moving layers.

**Win** Floodlighting every runway reads as a safe finish. Keep the last touchdown and earned units visible. Reaching 38 early cannot end a survival run.

**Loss** The fireball signals a crash but erases the aircraft involved. Freeze the two paths at contact before any brief smoke and keep a safe low score distinct.

**Brief** The cluster of parked plane silhouettes at the terminal drops below 10 px in detail. Avoid using those as a counter. No colour-key symbols needed.

## The ten weakest games

Ranked by the cost of getting the core interaction wrong, with the first test I would run before approving each.

1. **Bomb Defusal.** A player could follow every pictured order clue and still misunderstand a switch change. Ask a first-time player to predict the state after cutting 4 and explain which pair must be adjacent.
2. **Topsy-Turvy.** The two switch types, wrong level examples and stretched tray put the physical model in doubt. Show one full Expert quarter-turn, automatic roll and Undo on 375.
3. **Hundred Metres.** Watching the race is obvious. Driving it is obscure. Test the first alternating steps, the first hurdle and the final dip with the stadium decoration hidden.
4. **Blueprint.** A legal column can be hidden behind another. Ask someone to lower a back column on Expert without giving away a projection.
5. **Landing Lights.** Flight matching and selection both weaken at peak traffic. Demonstrate a reroute through a close pair while tracking low fuel and identifying the approach by shape.
6. **Tessellate.** A piece that needs reflection should be solvable without guessing what the curved arrow does. Test that piece from the smallest tray through to a stationary final fit.
7. **Codebreaker.** Its entire eight-colour vocabulary depends on marks that Joe has ruled out. Test a repeat-heavy code with plain pegs and compare the last two rows without tapping.
8. **Labyrinth.** The route is visible but the steering and gate timings are too fine at Expert density. Demonstrate a deliberate wait, a bypass and a reversal on the short board.
9. **Turntable.** Selecting a wheel, predicting the affected gears and choosing a direction are three different decisions. Show a reverse turn through a locked neighbour and a double-speed pinion.
10. **Word Thief.** A good growth preview cannot rescue an unreadable target or an unreachable bank. Show a fifth reusable word, qualification and a subsequent profitable edit in the same timed run.

## Problems that repeat

- **Board growth sometimes buys distortion.** Polypotions makes excellent use of its extra 247 px of Easy rack height at 375. A 38 × 98 Shikaku cell changes perceived distance. Give spare height to the selection preview, clue separation or a safe release gap once extra stretch hurts the task.
- **The easiest thing to tap is often Reset.** Hanoi and Minefield give auxiliary controls nearly half the screen width apiece. Strikeout asks for a ten-key row and Labyrinth asks for steering through a 10 px corridor. Shrink button faces, preserve hit areas and test the closest competing actions together.
- **A bare fraction can hide a scoring rule.** In Skid it looks like a limit, in Heave it conceals the cost of recovery, in Pipeline it might describe the water. Attach the number to the resource or action that changes it. Give the price of Undo before the press. Keep ordered targets such as Checkout’s queue distinct from a dashboard.
- **Colour does too many jobs.** Cyan can mean focus, a connection or a correct answer. Gold can be a goal, a selected tile or a completed one. Compare neighbouring colours under the actual glass, glow and shadows. Use position, silhouette and external edges for state. Codebreaker and True Colours need a separate legibility test before removing redundant cues.
- **The evidence disappears at the best moment.** Exact drops the winning calculation, Matchmaker folds away the pairs and Landing Lights covers the collision. Hold the decisive evidence first. Keep recoverable mistakes, reaching a target with extras left and a terminal loss visually distinct. Untangle’s two red crossings are enough.
- **Static artwork is rarely the performance risk.** It is the combination of a moving target, a clock and an input crossing a state change. Check Ascend through a shuffle, Bonk through a hat switch and Three Cups through a feint at both 30 and 60 fps. Reuse decoded scenery and update only moving or changed elements. Judge input against the state that was visible.

## Do the six categories look like one family?

**Yes at the top of the screen, less so under the thumb.** The dark header, ring timer, strong title and edge-to-edge play area survive the jump from Logic’s grids to Pattern’s machines, Word’s tiles, Number’s instruments, Speed’s action and Attention’s illustrated scenes. The lighthouse and the dartboard should keep their own materials.

I would standardise three things before commissioning more finishes. Use the same position and press feedback for equivalent actions, the same small vocabulary for selected, committed and unavailable states, and the same finish rhythm. Let the decisive move land, let the player read the result on that board, then move on. That would do more for a family resemblance than giving every game the same gold wash.
