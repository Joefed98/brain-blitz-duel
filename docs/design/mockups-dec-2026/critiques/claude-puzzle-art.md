# Puzzle mockups: independent design review

This covers the mid-play screens of all 60 puzzle games at 390 × 844, on Easy and Expert where both exist. I had not seen the earlier rounds. It judges artwork, layout, controls and readability. It leaves out rules, scoring, the shared header, the win and loss animations and the performance boxes. No mockup or game code was changed, and nothing here has been seen on a real phone.

## 1. Summary

**25 of the 60 games need a change. 35 do not.** None needs a new design: every fix below stays inside the signed look. There are 36 points in all: 21 Art, 9 Readability, 4 Controls, 2 Layout.

| Category | Games | To change | Sheet |
|---|---|---|---|
| Number | 6 | 2 | [number sheet](claude-puzzle-art/sheet-number.jpg) |
| Pattern | 12 | 6 | [pattern sheet](claude-puzzle-art/sheet-pattern.jpg) |
| Speed | 8 | 3 | [speed sheet](claude-puzzle-art/sheet-speed.jpg) |
| Word | 9 | 3 | [word sheet](claude-puzzle-art/sheet-word.jpg) |
| Attention | 7 | 4 | [attention sheet](claude-puzzle-art/sheet-attention.jpg) |
| Logic | 18 | 7 | [logic sheet](claude-puzzle-art/sheet-logic.jpg) |

What I saw more than once:

- **Flat stickers on rendered boards.** The board is painted with care, then an icon or marker is laid on top in a flat, stock style: Common Ground, Lightbender, Tessellate, Skid, Topsy-Turvy, Pull!.
- **Expert is weaker than Easy.** The look holds on Easy, then crowds or breaks when more is added: Strikeout, Counterweight, Labyrinth, Colour Flood, Tents and Trees, Ball Tracker, Hanoi.
- **Shadows cut square, or in the wrong place.** Heave, Tents and Trees, Pipeline, Hundred Metres.
- **The main button does not stand out.** In Interlock and Codebreaker it is no stronger than Clear, and in Strikeout it is one more keyboard key.
- **Colour carries the meaning alone.** Landing Lights and Codebreaker, where the rules also ask for shapes or symbols.
- **One shared button fault in the word games.** The Clear, Done, Enter and similar buttons show two vertical seams through the face and a ragged edge. I saw it in Interlock, Word Thief, Lookout, Strikeout and Nucleus. It is one piece of art to fix, so I have not counted it against each game.

![Seams in the shared word-game buttons](claude-puzzle-art/shared-word-buttons.jpg)

## 2. Games that need a change, worst first

File paths are under `docs/design/mockups-dec-2026/` on the branch named for each category in section 3.

### 1. Common Ground

Attention. Looked at: `attention/round-3/commonground/commonground.png`

- **Art.** The pictures are flat stickers with thick white borders, sitting on a carefully painted porcelain plate. They are not a family either: some have faces and shine, others (key, banana) are bare, and whiskers and antennae poke through the white border. **Fix:** Redraw every picture as one set, painted and glazed like the plate, with one line weight and one level of detail, and no white border.

![Common Ground: close-up](claude-puzzle-art/commonground.jpg)

### 2. Pipeline

Pattern. Looked at: `pattern/play-fixes/pipes/sheet.png`

- **Art.** The bends and junctions are flat grey discs on pipes that are properly shaded. The shading and the shadow also swap sides halfway along the same pipe, so straight runs look like two pieces that do not match. **Fix:** Draw real elbow, tee and cross joints in the same steel, all lit from one side with one shadow direction.

![Pipeline: close-up](claude-puzzle-art/pipes.jpg)

### 3. Strikeout

Word. Looked at: `word/round-6/strikeout/sheet.png`

- **Art.** On Expert the little box of vowel lamps is drawn twice, a small one over a tall one, and it cuts the lamps in half. **Fix:** Draw one box that is tall enough for the number of lamps on that level.
- **Controls.** Solve is how you win a row, but it is small yellow text on an ordinary dark key beside M. **Fix:** Give Solve its own filled yellow key, clearly stronger than the letter keys.

![Strikeout: close-up](claude-puzzle-art/strikeout.jpg)

### 4. Checkout

Number. Looked at: `number/round-7/checkout/checkout.png`

- **Art.** Strips of grey mesh run across the dartboard at several heights. They show most on the cream sectors and look like a printing fault, not sisal. **Fix:** Rebuild the board texture as one even sisal grain with no overlapping strips.

![Checkout: close-up](claude-puzzle-art/checkout.jpg)

### 5. Lightbender

Pattern. Looked at: `pattern/round-8/laser/sheet.png`

- **Art.** The beam passes straight through a solid brick block, on mid-play and on Expert, although blocks are meant to stop it. **Fix:** Take that block off the beam path in the picture, or draw it as clear glass if light is meant to pass.
- **Art.** The bombs are the round cartoon bomb with a lit fuse, and the light source is a plain gold lump. Both look borrowed from another game beside the cut gems and mirrors. **Fix:** Keep them as a bomb and a light source, but redraw both in the crisp cut glass and metal of the gems and mirrors.

![Lightbender: close-up](claude-puzzle-art/laser.jpg)

### 6. Counterweight

Number. Looked at: `number/play-fixes/balance/balance.png`

- **Art.** Easy has fine brass chains with weights hanging straight down. On Expert the chains turn into stiff sticks at odd slants, so the weights look propped up instead of hanging. **Fix:** Keep the real chains on every level and hang each weight straight below its hole, using shorter and longer chains to fit the weights in.
- **Readability.** Because the sticks slant, it takes a second look to see which hole each Expert weight belongs to, and that number decides its pull. **Fix:** Straight chains fix most of this; also light the number plate of every hole in use.

![Counterweight: close-up](claude-puzzle-art/balance.jpg)

### 7. Colour Flood

Logic. Looked at: `logic/play-fixes/flood/mid-play.png`

- **Art.** The paint pots are dark, murky glass while the tiles are bright and glossy, so the pot colours do not match the tiles they paint: dull olive for yellow, dark ruby for hot pink. **Fix:** Fill each pot with exactly the colour of its tile.
- **Layout.** On Expert the pot rims are cut off flat, and the move count is squeezed against the B label at the bottom. **Fix:** Show the pots whole, and move the count and par to their own line above the board, as in the other Logic games.

![Colour Flood: close-up](claude-puzzle-art/flood.jpg)

### 8. Tessellate

Pattern. Looked at: `pattern/round-9/blockparty/sheet.png`

- **Art.** The joints are flat cyan rings and yellow diamonds stuck over the edges of glossy, moulded tiles. They read as warning labels, not as parts that plug together. **Fix:** Mould a raised stud and a sunken socket into the tile edge, in the same glossy plastic, keeping the two shapes and colours.

![Tessellate: close-up](claude-puzzle-art/blockparty.jpg)

### 9. Labyrinth

Attention. Looked at: `attention/play-fixes/maze/maze.png`

- **Readability.** On Expert the gate badges and the ball are wider than the paths. A badge covers the hedges around it, so you cannot tell which passage it closes. **Fix:** Draw each gate as a small bar across its own passage, with the timer ring set off to one side.
- **Readability.** The four key markers by the exit are tiny, overlap each other and sit on the hedge. **Fix:** Move the key count out of the maze to a clear row of four beside the board.

![Labyrinth: close-up](claude-puzzle-art/maze.jpg)

### 10. Skid

Pattern. Looked at: `pattern/play-fixes/iceslide/sheet.png`

- **Art.** The exit is the standard "log out" icon on a gold tile, which looks like an app button dropped on the ice. **Fix:** Make the exit an object in the scene, such as a gold hatch or gate set into the ice.
- **Art.** Cracked ice is a dark blue square with a white scribble, so it reads as a different tile and not as ice about to break. **Fix:** Draw the cracks into the pale ice itself.

![Skid: close-up](claude-puzzle-art/iceslide.jpg)

### 11. Landing Lights

Attention. Looked at: `attention/play-fixes/landing/landing.png`

- **Readability.** Only colour links a plane to its runway. The rules ask for matching colours and shapes. **Fix:** Put one simple shape on each runway arrow and the same shape on its planes.
- **Layout.** The score sits in the corner where planes fly in, so on Expert the 17 lies on top of a flight trail. **Fix:** Move the score out of the flying area, or put it on a small solid plate.

![Landing Lights: close-up](claude-puzzle-art/landing.jpg)

### 12. Codebreaker

Logic. Looked at: `logic/play-fixes/codebreaker/mid-play.png`

- **Controls.** Check is the main action, but it sits last of three identical blue buttons. Its switched-off state is only slightly paler than Clear. **Fix:** Make Check gold when the row is full and clearly faded until then, with Lift and Clear quieter beside it.
- **Readability.** The rules ask for pegs marked with symbols, but here they differ only by colour. **Fix:** Cut a simple symbol into each peg, the same in the tray and on the board.

![Codebreaker: close-up](claude-puzzle-art/codebreaker.jpg)

### 13. Tents and Trees

Logic. Looked at: `logic/play-fixes/tents/mid-play.png`

- **Art.** The round trees have their tops sliced off flat, and every tree shadow ends in a hard square corner at the edge of its cell. **Fix:** Draw the whole tree crown and let the shadow fade softly past the cell edge.
- **Art.** The Expert hedges look like strings of glass beads, so they do not read as something that blocks the way. **Fix:** Redraw them as short clipped hedges in the same leaf style as the trees.

![Tents and Trees: close-up](claude-puzzle-art/tents.jpg)

### 14. Topsy-Turvy

Pattern. Looked at: `pattern/round-10/gravity/sheet.png`

- **Art.** The Expert extras look pasted on. The turning wall has flat, uneven black stripes, and the gravity switch is a neon green arrow on a black strip, while the tray, blocks and marbles are fully rendered. **Fix:** Render the turning wall and the switch in the same painted wood and brass as the tray, keeping the stripes and arrows as inlays.

![Topsy-Turvy: close-up](claude-puzzle-art/gravity.jpg)

### 15. Interlock

Word. Looked at: `word/round-4/tilegrid/sheet.png`

- **Controls.** Done submits the board, but it is a dull khaki that sinks into the wood, while Clear is the brighter button. **Fix:** Swap the ranking: Done in strong gold, Clear in a quiet wood tone.

![Interlock: close-up](claude-puzzle-art/tilegrid.jpg)

### 16. Heave

Pattern. Looked at: `pattern/round-6/push/sheet.png`

- **Art.** The worker stands in a grey rectangle with hard edges, because the shadow has been cut off square. **Fix:** Replace it with one soft shadow that follows the worker.

![Heave: close-up](claude-puzzle-art/push.jpg)

### 17. Mosaic

Logic. Looked at: `logic/play-fixes/nonogram/mid-play.png`

- **Controls.** Undo and Reset are the same arrow, mirrored, so Reset looks exactly like Redo. A tap on it could wipe a long solve. **Fix:** Use the words Undo and Reset, as most of the other Logic games do.

![Mosaic: close-up](claude-puzzle-art/nonogram.jpg)

### 18. Forage

Word. Looked at: `word/round-6/wordhunt/sheet.png`

- **Readability.** The bar for the word-value target has no number at all, so you cannot tell how far there is to go. **Fix:** Print the points so far and the target at the end of the bar.
- **Readability.** The value of the word you are tracing is small red text on blue. It is the number that helps you decide, and red looks like a penalty. **Fix:** Show the word and its value larger, in one clear plate, and use gold or white for the value.

![Forage: close-up](claude-puzzle-art/wordhunt.jpg)

### 19. Pull!

Speed. Looked at: `speed/round-3/clayshoot/sheet.png`

- **Art.** The gull is a flat paper cut-out between solid 3D huts, trees and clays. The launch markers on each side are flat ovals too. **Fix:** Model the gull and markers with the same light and shading as the clays.
- **Art.** The shell counter is a pair of flat icons pasted on the gun barrel. **Fix:** Show the shells as real cartridges in the open breech, or move the counter off the gun.

![Pull!: close-up](claude-puzzle-art/clayshoot.jpg)

### 20. Ball Tracker

Logic. Looked at: `logic/play-fixes/balltrack/mid-play.png`

- **Readability.** On Expert the bars that link two switches are the same gold as the rails and cross behind other switches, so they look like extra track. **Fix:** Draw the links as thin dashed lines in another colour, matching the small badges on the linked switches.

![Ball Tracker: close-up](claude-puzzle-art/balltrack.jpg)

### 21. Three Cups

Attention. Looked at: `attention/play-fixes/cups/cups.png`

- **Art.** The cups look like steel bollards. A hard white strip runs down each one and stops short of the base, which does not match the soft spotlight above. **Fix:** Give the cups a clear rim and a softer metal sheen lit from above.

![Three Cups: close-up](claude-puzzle-art/cups.jpg)

### 22. Minefield

Logic. Looked at: `logic/play-fixes/minesweeper/mid-play.png`

- **Art.** The flag has a thick black pin with a ball on the end and a small pale flag, so from a distance the black shape reads first and looks like a mine. **Fix:** Use a thin pole and a larger, solid red flag, without the ball.

![Minefield: close-up](claude-puzzle-art/minesweeper.jpg)

### 23. Hanoi

Logic. Looked at: `logic/play-fixes/tower/mid-play.png`

- **Readability.** Expert has twelve rings, and neighbouring sizes differ by only about 5 pixels. Across two posts it is hard to see which ring is larger. **Fix:** Use the full width of each post for a bigger step between sizes, or put a small size number on each ring.

![Hanoi: close-up](claude-puzzle-art/tower.jpg)

### 24. Hundred Metres

Speed. Looked at: `speed/round-5/sprint/sheet.png`

- **Art.** The runner's shadow lands well below the feet, over the line into the next lane. The runner seems to float, or to be in a different lane from the hurdle. **Fix:** Bring the shadow up under the feet, inside the same lane as the hurdle.

![Hundred Metres: close-up](claude-puzzle-art/sprint.jpg)

### 25. True Colours

Speed. Looked at: `speed/play-fixes/truecolours/sheet.png`

- **Art.** The mug and the flask are plain filled outlines, and the mug handle is a solid lump. The boot, kite, key, lamp and shell beside them have inner lines and highlights. **Fix:** Give the mug and flask the same inner lines and highlights, and open up the handle.

![True Colours: close-up](claude-puzzle-art/truecolours.jpg)

## 3. No change

These 35 games are good to build as drawn.

- **Number** (`codex/number-directions-dec26`, 4): Ballpark, Exact, Integer Pyramid, Kakuro.
- **Pattern** (`codex/pattern-directions-r1`, 6): Blueprint, Chroma Lines, Gridlock, Trio, Turntable, Untangle.
- **Speed** (`codex/speed-directions-dec26`, 5): Ascend, Bonk, Don't Break the Chain, Snap, Tenfall.
- **Word** (`codex/word-directions-dec26`, 6): Lookout, Nucleus, Roundabout, Slider, Swapword, Word Thief.
- **Attention** (`codex/attention-round-one`, 3): Bomb Defusal, Double Take, Matchmaker.
- **Logic** (`codex/logic-round-one-dec`, 11): Box Six, Crowns, Island Link, Lamplighter, Loopline, Polypotions, Regions, Round Trip, Safe Cracker, Shikaku, Trail.

Word Thief, Lookout and Nucleus are in this list apart from the shared button fault in section 1.

One question outside the review: Lightbender shows an Undo button, while `docs/gameplay/shared-puzzle-rules.md` says never to add a general Undo to Lightbender. Worth settling before it is built.

## 4. What would lift the whole set most

1. **Draw every marker in the material of its board.** Exits, bombs, joints, switches and pictures should be made of the same stuff, under the same light, as the board they sit on.
2. **Draw Expert first.** Settle the art and spacing at the busiest level, then relax it for Easy, so nothing has to shrink, slant or overlap to fit.
3. **Use one button order everywhere.** One strong main button (Done, Check, Enter, Solve, Fire), quieter Undo and Reset, and the same sign for the same action in every game. Today Undo and Reset are words in some games, two different arrows in others and mirrored arrows in Mosaic.
4. **Use one light and one soft shadow.** Pick a single light direction for all rendered games, and never let a shadow be cut off at the edge of a cell.

---

## 5. Second look: is the direction itself right?

This part steps back from the finish and judges the designs themselves. I set the mid-play screen of all 60 side by side. For the 45 games that have one, I also compared the 390 px live capture on the `codex/joulz-independent-art` branch, taken in mid December. The other 15 have no live picture there, so test 4 could not be judged for them. I judged from still pictures and have not run anything on a phone.

**Five games are named: two I am sure about, three are worth a second look.** For the other 55 the direction is right.

| | Game | Fails | Confidence |
|---|---|---|---|
| 1 | Strikeout | Simpler, Joulz, Against today's game | Sure |
| 2 | Chroma Lines | Joulz, Against today's game | Sure |
| 3 | Forage | Fit, Joulz | Worth a second look |
| 4 | Trail | Simpler, Against today's game | Worth a second look |
| 5 | Three Cups | Simpler | Worth a second look |

### 1. Strikeout

**Fails:** Simpler, Joulz, Against today's game. **Confidence:** sure.

**What I see.** Electric blue and bright yellow cover the whole screen, inside a riveted cabinet with bulbs. Yellow has six jobs at once: letters found, rows a shared letter would affect, vowels left, strikes left, the chosen key and the main button. The game is about reading five half-finished words together, and here the machine is louder than the words. Next to the other word games it looks like a different app. The live game is plainer and quicker to read: cream letters, grey blanks, a dark keyboard and a clear gold Solve.

**Direction instead.** Go back to letter tiles on a deep, quiet blue, with no cabinet and no bulbs. Use cream for letters found, a dark empty slot for blanks and one accent colour only for the rows a shared letter would affect. Keep the good idea from the mockup, all five rows large and lined up on the left, and bring back the gold Solve.

![Strikeout: mockup beside the live game](claude-puzzle-art/direction-strikeout.jpg)

### 2. Chroma Lines

**Fails:** Joulz, Against today's game. **Confidence:** sure.

**What I see.** Flat coloured dots and neon lines on pure black. It could be any join-the-dots app, while most of the set is made of real materials. `DESIGN.md` also says a puzzle's background is never near-black. The live game has two things this lost:

- **A small mark on every marble.** Expert has ten colours, including two greens and a blue beside a purple, and colour is now the only way to pair them. The code notes that Joe asked to keep these marks on the older dots, in November.
- **A visible socket for every square.** You must fill the whole board, but here an unfilled square looks the same as empty background.

**Direction instead.** Marbles set in a dark indigo tray, each with its mark, and a shallow socket in every square. A line should look like a coloured cord or glass tube laid in the sockets, so filled and unfilled squares are obvious. Keep the large board, the hollow ring for the end of a one-way route and the clear bridges. Save the glow for the line being drawn.

![Chroma Lines: mockup beside the live game](claude-puzzle-art/direction-flow.jpg)

### 3. Forage

**Fails:** Fit, Joulz. **Confidence:** worth a second look.

**What I see.** White tiles on an ice-blue screen under a black header, where nearly every other game sits on a deep background. `DESIGN.md` says game screens stay dark, even in the light theme. Ice also has nothing to do with foraging, and the pink path and the seedlings in the win picture belong to a different idea. The tile states themselves work: navy is still to light, white is lit.

**Direction instead.** Keep the tile logic and turn the scene round: a dark woodland floor or deep green field, dim tiles to start with, and warm cream tiles once lit. Lighting the board would then feel like lighting something, and the seedlings would belong.

![Forage: mockup beside the live game](claude-puzzle-art/direction-wordhunt.jpg)

### 4. Trail

**Fails:** Simpler, Against today's game. **Confidence:** worth a second look.

**What I see.** Every square fades from colour to grey and back, so 49 squares make 49 soft stripes behind the path. The fixed numbers take the colour of their own region and sink into it. The cyan path is also close to the green and blue regions. The rules page says to keep the stone tiles and the distinctive numbers. The live game has both, and its cream numbers stand out at once.

**Direction instead.** Matte stone tiles with one flat, quiet tint for each region, so the dashed borders do the work. Put the fixed numbers back on cream stones that belong to no region. Choose a path colour that no region uses. Keep the region counters and the white crossing dots, which are clear.

![Trail: mockup beside the live game](claude-puzzle-art/direction-trail.jpg)

### 5. Three Cups

**Fails:** Simpler. **Confidence:** worth a second look.

**What I see.** A theatre suits a cup trick, but the theatre gets the space and the cups do not. They are about a fifth of the screen's height, and the floor in front and behind is empty. On Expert, five cups fill the width with almost no gap. The rules say every path must be traceable, and a row this tight leaves no clear room for two cups to pass. I have only seen stills, so check a real five-cup swap before deciding.

**Direction instead.** Look down on a round table from a higher angle, with the cups spaced in a shallow arc. Swapping cups can then pass one in front and one behind, with a gap you can see. Keep the spotlight and a hint of curtain at the top edge, and let the table fill the rest.

![Three Cups: Easy and Expert](claude-puzzle-art/direction-cups.jpg)

### Tests that no game clearly fails

- **Sameness.** No two games are so alike that a player would mix them up. The closest pair is Roundabout and Nucleus, both rings of round letters on a starry background, but Roundabout's crossword tells them apart.
- **Wear.** Nothing here is a novelty that would tire on its own.
- **Buildable.** I see nothing that must be drawn live and is clearly too heavy, as long as scenery, wood, metal and cloth are saved as pictures. Two things to try early on a mid-range phone: long glowing lines (Chroma Lines, Trail, Lightbender) and the light beam in Three Cups. Double Take is a different kind of risk: its rules aim for 30 painted scenes with 24 possible changes each, all at the quality of this one harbour. That is a lot of painting, so prove a second scene before promising the look.

### The five strongest designs

1. **Turntable.** The gears explain the rule. You can see that turning one will turn its neighbours, and the brass makes you want to try it.
2. **Blueprint.** Front, side and top drawings above a model you build. The look and the puzzle are the same idea, with nothing added.
3. **Gridlock.** You know what every piece does before reading a rule. The cars are handsome, the car to free is obvious and Expert stays clear.
4. **Slider.** Letters on brass drums show that a row rolls round, and the locks say what is fixed. It improves the live game without losing its character.
5. **Island Link.** Water, rope bridges and numbered islands, and nothing else. It is the best example of how little scenery a puzzle needs.

What they share: the thing you touch is the picture, the background is quiet, and each colour has one job.

### What would make the set feel more like one app

1. **Give colours one meaning across the word games.** Mint is a solved row in Slider and a found word in Roundabout, but a letter in the wrong place in Swapword. Gold means correct in Swapword and is an ordinary main button elsewhere. Pick one colour each for solved, selected and misplaced.
2. **Never rely on colour alone.** Bring back the marks the live game has on Chroma Lines marbles and Polypotions layers. Both mockups dropped them.
3. **Show progress in one place and one style.** Moves and par appear as a dark pill at the top (Logic), plain figures at the foot (Pattern) and small symbols at the top (Word). One style in one place would do more for the family feel than any change of artwork.
4. **Keep the background deep and let the pieces carry the light.** Most of the set already does this, which is why Strikeout and Forage stand out. Pull!, whose bright sky is the game, is a fair exception.
5. **Stop stretching Easy boards to fill the phone.** Crowns, Mosaic, Lamplighter, Tents and Trees and Pipeline have tall, narrow squares on Easy, which look pulled out of shape. Keep squares close to square and give the spare space to the background.
