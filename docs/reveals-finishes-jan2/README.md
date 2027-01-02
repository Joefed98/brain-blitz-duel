# Round finishes and answer reveals

The review covers active games from `ACTIVE_PUZZLE_TYPES`, including Practice. The batch at `de9488db01` already includes the Rummy retirement. The signed references are the finish sheets under each game on `claude/signed-pack-dec24` at `cab17b7b1c`.

[The second pass](FOLLOWUP.md) covers the clear view before each finish card, the last puzzle move, and slowed-CPU measurements. All-Rounder, Grappler, Swerve, High Rise, Coral Pop and Outpost use refreshed captures from the newer batch.

## How to read the pictures

Each game folder contains a before and after set. Open the JPEGs at their native CSS viewport of 375 × 667 or 390 × 844. Chromium ran the Practice screen in the local screen harness. These are desktop captures. No device testing.

Open [the comparison gallery](index.html) with the game folders alongside it. In browsers that block local files, serve this directory on localhost. Choose a game, then a width. Select any picture for the original file. The gallery follows catalogue order. The list includes 103 room games and seven Practice-only games.

The local Practice harness uses seeded deals and the game's grade path. For arcade captures it can step through logged inputs to just before the finish, then sample the live canvas. Wins use the game's win outcome, which can occur below 200. The changing play counter during the finish can lag the final grade. The reveal is the submitted loss attempt and displays the stored result. A gold target, distance or time beside the board describes the run.

The starting captures predate each game's edits. The batch and both visual branches moved during this pass, so play art, controls and shared framing can differ. The stills sample the animation at both sizes. They are not frame-locked. A motion change or a light reserved for a near miss can leave the sampled loss unchanged. The stills do not verify frame rate, every deal, a separate Practice record notification or every possible loss.

## Comparing stills

At both sizes the sampled loss is identical for Exact, Checkout, Lookout, Puck Rush and Curl Champ. The new loss details in these games depend on how close the player came or how many throws remained. The captured attempts did not reach those states. A few other images coincide at one size. The notes below describe changes that need motion or a different attempt to see.

## Game notes

| Game | Finish and differences from the signed picture | Answer reveal |
| --- | --- | --- |
| [Kakuro](kakuro/) | The gold wave runs across and down as in the sheet. The last tile now compresses against its lower edge as it lands. Under the loss sweep, a single open square on an otherwise unbroken board gets an inset rim and a short dip. | Cross out a wrong entry beside the returned solution digit on Yours. Count corrected and empty cells in the key. Keep the plain solution view. |
| [Exact](target/) | Keep the keys striking the brass target. Each settles against its bottom edge in return order. Within two of the target the rail catches a second reflection and stays partially lit. | Mark the closest result and target in the two routes. Put the step counts in their headings and remove the repeated row for paired routes. |
| [Integer Pyramid](numpyramid/) | Each stone settles under the next course. In the dusk scene a lone socket on either pyramid lifts once and keeps a rim. | The solution keeps wrong entries crossed out beside their replacements. Explain the gold outlines below the pair. |

The deal, current play art, header and Practice controls differ from the reference sheets. The existing finish clock controls every added movement. Its reduced-motion setting draws the end directly.

## Counterweight, Checkout and Ballpark

These use the same fixed practice deal and grading path. Ballpark's driver also chooses the values on the naming turns. Each comparison uses the current board geometry and the existing shared frame.

| Game | Finish and differences from the sheet | Answer reveal |
| --- | --- | --- |
| [Counterweight](balance/) | The signed pivot light reaches the outer chains last. If one weight would level the beam, its ring expands while the guide reaches the peg. | Ring missing weights and changes of peg on the same scale as well as changes of scale. |
| [Checkout](checkout/) | Each dart flexes about its point on impact. If the final target remains, the two lamps hold more light on the board. | Show the returned route above the player's unfinished darts. Explain when the player threw none on that target. |
| [Ballpark](numline/) | Badges settle with a second small movement. The ruler stays brighter when every mark in the current set is close. | Add the returned numeric values beneath expressions, show direction beside the distance and wrap long labels. |

## Forage, Lookout and Ascend

The word drivers exercise the word checks in the local harness. Ascend taps the numbers in order, with timing relative to the shuffle varying between captures. The clock can ignore a tap on a moving coin. The pictures show the result of each run.

| Game | Finish and differences from the sheet | Answer reveal |
| --- | --- | --- |
| [Forage](wordhunt/) | The last letter of the newest trace carries a larger spark. A lone unlit tile keeps its outline under the night wash. | Pair the count with the word, show target and lighting progress immediately and stop substituting zero for missing figures. Limit the recap to three finds and two misses to fit the short screen. |
| [Lookout](wordsearch/) | The last route has a longer gold trace. A single missed path keeps its underline when paths are available. | Put missed words first, label the message and leave space for the word list below the board. |
| [Ascend](numhunt/) | The last tap sends a wider flash through its coin. A single remaining coin holds a warm halo as the line settles. | Identify the next coin on the final layout and give the count left alongside its number. |

## Logic boards

The Practice harness uses each game's round-end driver on seed 41. The loss and reveal use the same attempt. Dashed marks show missing moves on the player's own board.

| Game | Finish | Answer reveal |
| --- | --- | --- |
| [Island Link](bridges/) | Lift both islands on the final span higher. Let the last available crossing send out broader, longer ripples. | Draw missed lanes with heavier round dots. |
| [Loopline](fences/) | Enlarge the peg where the loop closes. Keep the two open ends lit longer on a single chain. | Distinguish missing segments with short round dashes. Shorten the clue and stroke labels. |
| [Regions](fillomino/) | Bake a small rebound into the landing of each group. Hold the hatch on a single gap. | Cross out a wrong entry beside its correction and shorten the region and stroke labels. |
| [Crowns](queens/) | Compress each crown as it lands. Leave more light if a single crown is missing with no clashes. | Enlarge the outline of a missing crown. |
| [Lamplighter](lightup/) | The lamp that starts the wave rises further. A single dark square holds its pool of blue light. | Strengthen the missing lamps and dashed outlines. |
| [Tents and Trees](tents/) | Add a squash and rebound to the lantern wave. Hold the cool light longer over a final free pitch. | Thicken the missing tents' dashed silhouettes. |
| [Shikaku](shikaku/) | Let each tile settle after its turn. Dim the board less when just one clue has no box. | Raise the correct outlines over misplaced tiles and deepen their ink. |
| [Trail](trail/) | The last stone bounces back into its socket. Keep the route brighter one step short. | Brighten and enlarge missed numbers and shorten the path facts. |
| [Hanoi](tower/) | The glow expands as the final ring lands. A cap stays on the single stray ring longer. | Pair the rings on gold with their total. Keep the move comparison and shortest route together. |
| [Polypotions](tubes/) | Corks compress and lift as they reseat. The last unsorted colour holds its glint. | Put used and allowed pours on the same line above the illustrated route. |
| [Box Six](sudoku/) | Land the flying digits with a slight compression. Soften the dusk for one blank with no errors. | Underline missed solution digits in red so they stand apart from correct entries. |

For the following logic games the driver requests Easy. The local grader sees the submitted moves. In Colour Flood, the outlined move marks the first place where the two paths differ. Other routes can also make par.

| Game | Finish | Answer reveal |
| --- | --- | --- |
| [Mosaic](nonogram/) | Raise the centre of each row a little higher. Keep the picture brighter with a row and column unmatched. | Mark the same omissions on both grids, gold on the solution and outlined on the attempt. |
| [Round Trip](roundtrip/) | Expand the home rays as the route closes. Hold the last return leg steady and soften the broken lights on longer gaps. | Shorten the open route label and keep the best distance alongside. |
| [Colour Flood](flood/) | Slow successive ripples from the flood front. Let the last dry patch hold a larger bead of light. | Mark the first different move on both colour strips. |
| [Ball Tracker](balltrack/) | Widen the last cup's rings on a win. Keep the wood lighter with one mixed or unlit cup. | Name the configuration shown before stepping through the last miss. Pair the best count with the number of marbles. |
| [Minefield](minesweeper/) | Grow a pulse from the final uncovered square. Delay the shadow on the last safe square. | Put correct flags and all flags together for comparison. |
| [Codebreaker](codebreaker/) | Hold the last clasp's spark longer and leave a shelf one peg short more visible. | Keep the full rack for comparison and shorten the caption below the code. |
| [Safe Cracker](safe/) | Let the door ease back slightly at the hinge. Soften the dimming when a single dial spins. | Keep the number of free clues with the count. Never draw a fabricated zero code. |

[One Match](onematch/) uses the normal deal and the round-end driver's played input logs. The first bomb sends out a broader glow. One bomb left standing keeps the wood brighter. A white dot marks the start of the player's chain and a gold ring marks a winning start on missed boards. I used the game's existing art for this game. It has no finish folder in the December signed pack.

## Word boards

These use the game's existing word and move checks. The drivers can restore an in-progress Practice attempt from the local screenshot fixtures before playing the last moves. Timing and stored grades can vary across captures.

| Game | Finish | Answer reveal |
| --- | --- | --- |
| [Nucleus](wordsmith/) | Stretch the rays from the centre before settling them. Let a sliver of the sun show through the eclipse within three points of the target. | Show the figures immediately, with up to three long finds and two missed words below the orbit. |
| [Interlock](tilegrid/) | Compress the dominoes as they land. Highlight the last open crossing on a loss. | Outline open crossings. Compare tiles in words and placed tiles with the full rack. |
| [Roundabout](letterwheel/) | Give the hub a more pronounced burst. Pick out the empty slots with one word outstanding. | Underline missing letters and separate words left to find from invalid guesses. |
| [Strikeout](strikeout/) | The last stop on the rail holds a spark. Shutters pause over a row one letter short. | Underline unseen letters. Show the result alongside the words immediately. |
| [Swapword](swapword/) | Rebound on the last swap and sink the two loose letters more slowly if only a pair remain. | Identify letters in the wrong word and show the swap comparison immediately. |

## Timed boards and races

For the following sets the local harness can also resize a running board for its second picture. The game and the round stay the same across that resize. The shared frame changed at the merge of `claude/one-style-jan2`, so some pairs also show differences outside the game. All timings belong to the existing round clock.

| Game | Finish | Answer reveal |
| --- | --- | --- |
| [Who Blows First](blowfirst/) | Send the sparks from the actual last bomb. Keep the blast tighter with one left. Stop the backdrop on a still finish. | Explain the gold last beat and the zero on a blast. |
| [Tenfall](tendrop/) | Give the falling tile a short rebound. Keep the light on the final uncleared tile longer. | Compare the total with the target and actions with par. |
| [Don’t Break the Chain](chain/) | Let the centre gem overshoot its seat. Keep more of the chain lit in the last tenth. | Separate late and wrong taps. |
| [Bonk](whack/) | Lead the curtain call with a higher jump. Leave a warmer stage for one escape. | Shorten the hit streak label and explain the two colours. |
| [Snap](snap/) | The two halves swing past their stops and settle back. Keep the glow stronger on a single miss. | Identify the average reaction time. |
| [Hundred Metres](sprint/) | Lift the broken tape with the runner. Give the stretch from 95 m a lighter dusk. | Put the finish distance next to the distance run. |
| [True Colours](truecolours/) | Let the cards spring back as they settle. Hold the light one mark below the goal. | Put correct cards and the finish goal on one line. |
| [Word Thief](wordthief/) | Let the bank glint settle back. Bring up the second vault light one point short. | Name the chain and show up to three missed words. |
| [Pull!](clayshoot/) | Give the final clay a rising arc from its last position. Delay nightfall for one missed clay. | State hits and misses next to the shot pattern. |
| [Fragile](fragile/) | Drop the ring slightly before it rises. Slow the blackout with one globe left. | Shorten the peak load figure. |

## Attention

| Game | Finish | Answer reveal |
| --- | --- | --- |
| [Double Take](spotdiff/) | Open the sunrise rays wider as they rise. Keep the harbour brighter with one difference left. | List missed differences first, strengthen their dashed rings and identify the hidden find. |
| [Labyrinth](maze/) | Let the blossoms overshoot as they open. Slow dusk beside the exit flag. | Give the gold route a thicker stroke and shorter gaps. |
| [Three Cups](cups/) | Pulse the charge as the beams meet. Leave more light on a neighbouring pick. | Show the actual pick and answer on the table before the optional replay. Distinguish no pick from a wrong pick. |
| [Bomb](bomb/) | Put the strongest light on the last wire or button. Keep the order visible longer one step short. | Condense the best step count and failed tries. |
| [Pairs](pairmatch/) | Lift each card on the return wave. Soften the dimming with one pair outstanding. | Show the final pair and streak figures at once. |
| [Common Ground](commonground/) | Get the rim light to the winning pair sooner and strengthen it one pair short. | Show the unanswered pair with its shared symbol, or the slowest match after reaching the goal. |
| [Landing Lights](landing/) | Sweep runway lights further out as the last plane lands. Let dusk fall more slowly in the last tenth of the flight. | Show actual incident counts or collision time. Remove the local calculation of a points deduction. |

## Pattern

| Game | Finish | Answer reveal |
| --- | --- | --- |
| [Gridlock](unblock/) | Widen the flare where the open lanes cross and the gate signal when the car stops one bay short. | Speed up long routes so the last move is visible. Shorten the gate tally. |
| [Tessellate](blockparty/) | Settle the last piece with a slight recoil. Bring the lamp to the remaining cutout sooner with up to four squares open. | Distinguish gaps, different placements and first tries. |
| [Pipeline](pipes/) | Spread the returning water pulse over neighbouring joints. Delay the dimming with one pipe unconnected. | Put the target, connected count and open ends under the solution. |
| [Chroma Lines](flow/) | Give the marbles a stronger spring and soften the shadow with one open pair. | Show joined pairs and empty squares under the solution. |
| [Skid](iceslide/) | Compress the ball on landing. Widen the light near the exit. | Thicken the gold solution path. |
| [Heave](push/) | Give the last crate the highest hop. Let dusk fall more slowly over a single empty mark. | Show your crate count under the solution. |
| [Light](laser/) | Expand the rings from the gems. Leave more light when a single gem is dark. | Show your gems and shots under the solution. |
| [Topsy Turvy](gravity/) | Give each ball a second, smaller bounce. Keep the last empty cup brighter. | Pace the optional par replay by route length. |
| [Turntable](rings/) | Let the gears turn further past their stops and slow the dimming for one misaligned wheel. | Put turns beside par after a compact alignment count. |
| [Trio](trio/) | Let the tiles rock back onto the felt. Keep the felt brighter one set short. | Compare trios found against the goal. |
| [Trio](trio/) | Let the tiles rock back onto the felt. Keep the felt brighter one set short. | Compare trios found with the goal. Below goal, highlight a remaining trio on the final table instead of showing a timing chart. |
| [Blueprint](blueprint/) | Strengthen the light where it strikes the towers. Pick out a lone missing square with a wider pool. | Compare the player's cube count with par. |
| [Untangle](untangle/) | Spread the light around the winning pins. Widen a lone knot's ring. | Keep the move label consistent alongside par. |
| [Tight Fit](tightfit/) | Extend the rays as the cave opens. Slow the fracture on a last-wall crash. | Add the wall count and a key to gold outlines above the crystal and turns. |

## Cards and tiles

| Game | Finish | Answer reveal |
| --- | --- | --- |
| [Free Cell](freecell/) | Lift the returning cards into their columns. Dim the felt more slowly with four or fewer cards left. | Put moves and par in the same order and label progress against the full deal. |
| [Summit](tripeaks/) | Make the last peak shine brightest. Slow the shadow with two cards left. | Compare stock turns with par in the same format as Free Cell. |
| [Five Hands](fivehands/) | Give the chips a higher arc and keep the fourth made hand brighter on a miss. | Show made and unmade hands and the column picked. Remove the extra score count from the table. |
| [Mahjong Solitaire](mahjong/) | Spring the last pair open in the rays. Hold the light on a single pair left. | Count the remaining pairs beside the progress strip. |

## Arcade boards

| Game | Finish | Answer reveal |
| --- | --- | --- |
| [Gemstone](matchup/) | Let gems dip below their seats on landing. Hold the tray with one colour left. | Show collected versus required beneath each unfinished colour. |
| [Breaker](breaker/) | Push the ring beyond the brick's edge and ease it back. Let three or fewer surviving bricks linger. | Compare broken gold bricks with those dealt. |
| [Pinball](pinball/) | Pop the lane letters as they light. Keep the lamps brighter with four letters. | Show the letters lit out of five beside called ramps and combos. |
| [Coral Pop](bubble/) | Bounce the landing on the reef. Start the chest lights earlier with one left. | Name the cleared percentage beside the reef, pops, drops and shots. |
| [Tempo](beat/) | Bring the wave across the lanes sooner. Hold the notes with one or two misses. | Put perfect notes against all notes and keep the timeline key. |
| [Spacewalk](cross/) | Give the astronaut a large hop then a smaller one. Slow the fade one delivery short. | Show deliveries against five and on-time arrivals against deliveries. |
| [Wavefront](wavefront/) | Expand the blast at the boss. Draw out the wreckage in the last fleet stage. | Compare cleared waves against five. |
| [Roofbound](flip/) | Give the runner a spring on landing and hold the fire in the last tenth of the escape. | Pair the remaining distance with stumbles. |
| [Rainbow Bridge](inkbridge/) | Carry the captain over the arc and slow the final drop on a close miss. | Compare coins collected, bridges within target and perfect plucks in one row. |
| [Tilt](tilt/) | Light the rim earlier and hold its glow on the last maze. | Put each completed maze time beside par. |
| [Gold Rush](goldrush/) | Spread the gold up the shaft sooner. Strengthen the cyan around an unbanked load. | Separate banked gold, cargo still aboard and gold lost in transit. |
| [Past Lives](pastlives/) | Expand the rings and hold the final life longer before fading. | Compare lives completed and cells collected against their totals, with shields. |
| [Return to Sender](sender/) | Start the ship response sooner and leave the domes visible on a partial defence. | Summarise ships sunk, returns and surviving domes beside the final defence. |
| [Rally](rally/) | Bring the table lights forward on a win and slow the drain late in the round. | Show lives left against starting lives with finishes and gold returns. |
| [Cue Ball](pool/) | Lift the winning ball sooner. Hold the ball in the jaws on a narrow miss. | Keep the foul count and remove the locally calculated penalty. |
| [Puck Rush](puckrush/) | Stagger the rink lights earlier and hold the ice one goal short. | Show goals against shots and how many missed. |
| [Vertigo](vertigo/) | Carry the roll through the gate sooner and delay the fade on the last section of road. | Give the percentage reached beside the course and fall marks. |
| [Moon Climb](ricochet/) | Advance the summit beat and suspend the fall near the top. | Pair the height reached with the tower goal. |
| [Fission](burst/) | Accelerate the victory pulse and hold the cannon in the last wave. | Compare waves cleared with all five. |
| [The Storm](storm/) | Tighten the clearing wave and hold the cause of a late hit on screen. | Put missed gold and close calls beside the storm timeline. |
| [Charge & Bank](chargebank/) | Bring the surge forward and draw out the discharge close to target. | Keep the bank, surges and unbanked losses with the chart. |
| [Circuit Duel](circuit/) | Light the winning route earlier and slow the collapse near full charge. | Keep the route and burn count visible at both heights. |
| [The Divide](divide/) | Sweep light across captured land sooner and hold a large surviving area. | Compare the captured share with target and show loops and cuts. |
| [One Bolt](onebolt/) | Stagger the hall lights more tightly and delay the fade in the last hall. | Compare halls and robots with totals and show what remained. |
| [All-Rounder](allrounder/) | Spring off the vault mat and compress on landing. Look back up at a cleared bar on a losing meet. Hold event icons and the mark count until the card. | Frame the athlete on the mat. Line up each event, the mark and stored points out of 40. |
| [Hit Me](hitme/) | Space the winning lights across the table and keep the fleet visible with one ship left. | Compare ships cleared with the fleet, lives left and exact hits. |
| [Iron Wall](bastion/) | Stagger the collapsing defences and hold a late breach before the dust takes over. | Shorten armour and tank labels so the counts fit under the battlefield. |
| [Night Shift](nightshift/) | Carry the alarm or escape through the last floor at different speeds. | Keep escaped floors and sightings with the last room. |
| [Swerve](swerve/) | Speed the home flight and hold the approach when close. | Show the ship in the recorded course, with the remaining distance, hits and boosts. |
| [Meteor](snake/) | Send the light through the tail earlier and slow the collapse on a late hit. | Put impacts beside skims and keep gold stars separate. |
| [Orbit](orbit/) | Sweep sunlight further across the planets and slow the dusk one stop from home. | Show the planets still to go and the actual count immediately above the flight path. |
| [High Rise](skyline/) | Bring the tower lights forward and delay the fall one floor short. | Show level floors and balanced pairs on the new tower. Compare height with the target on earlier towers. |
| [Outpost](outpost/) | Run the signal across the valley sooner and hold the last wave on defeat. | Identify the wave alongside the valley result. |
| [Hover](hover/) | Carry speed through the line and slow the last tenth of a missed approach. | Show power skips alongside skips and crashes. |
| [Curl Champ](curling/) | Bring the house lights in sooner and leave the last stone visible longer. | Compare counting stones with throws, takeouts and closest distance in centimetres. |
| [Apex](racing/) | Change the camera distance from the finishing car. | Show clean sectors against all sectors alongside the speed and race figures. |
| [Grappler](swing/) | Bring the finish forward on the rope and hang longer on a late drop. | Count catches and show the fraction left beside the route. |
| [Crazy Golf](minigolf/) | Spread the light from the cup faster and linger if one hole remains. | Keep stroke counts visible on unfinished holes, marked ×. |
| [Downhill](downhill/) | Shorten the winning glide and let the skis run on when close to the line. | Show missed gates and the time they cost, including a clean run. |
| [Blockzone](blockfall/) | Turn the rows gold in a tighter wave. Stretch the last compression on a close score. | Compare cleared lines and biggest clear with cascade lines. |
| [Flightpath](bullseye/) | Settle the target sooner and widen the flash on a nine or better. | Group the actual rings by end, with X for the centre and a dash for unshot arrows. |
| [Flail](flail/) | Resolve the winning throw earlier and hold a last remaining target. | Put the best throw beside total throws. |
| [Slipstream](slipstream/) | Settle the winning rider sooner and extend an outsprinted finish. | Separate rivals beaten from repeated passes. |
