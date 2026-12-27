# Joulz · Number, Speed and Pattern

Draft follow-up for **after #813 deploys**. Leave this out of the current batch.

The change covers 25 dealt games at `8bbfab94a`. I cross-checked the names, catalogue and registry and excluded retired and practice-only games. **Nothing was tried on a phone.**

I compared the play screens, finishes and performance boxes with the signed pack at `cab17b7b1`. The four columns in each sheet show before and after at 375 × 667, then before and after at 390 × 844. Open a game name to see its sheet. The linked notes describe earlier design decisions. Where the batch has since changed the deal, the live deal takes precedence. Integer Pyramid now deals one linked pair.

The boards keep their existing centring and level sizing. Four rows of Number controls moved up 4 px for clearance. The lowest measured button edge was 16 px from the bottom across the 50 sampled layouts. I found no clipped ellipses in those samples. No symbols were added to coloured pieces.

A gold or cyan reflection ties each performance box to the scene. Wins light the scene behind the score and losses shade it more deeply. I kept the existing finish choreography, result breakdowns and timing so the player still sees the deciding move and the recorded result. All changes use CSS and canvas paint with one game identifier on the box. No new baked artwork was needed. Rules, generators, hit dimensions, scoring, clocks, stamps, check assertions and `bun.lock` are unchanged.

## How to review

I played the practice boards in Chromium at both sizes with scripted taps, drags and swipes. Number sheets replay the same captured board markup with each stylesheet and motion paused. Other sheets show live frames, so timed runs can differ. The smaller captures use Easy and the larger ones use Expert where the recipe provides those levels.

I also previewed wins at 390 and losses at 375 using temporary end states and sample scores. Those previews check appearance only. They don't establish that both outcomes were earned for every game. For Checkout I completed the winning throws at both sizes because a forced win on an unfinished board rendered blank. The temporary browser hooks and sample results are excluded from the patch.

### Number

| Before and after | What to look for | Signed differences |
|---|---|---|
| [Counterweight](balance.jpg) | Drop a weight and watch the chain take the load. Matching torques light the bars. The peg distances and tilt still follow the instrument. | [Notes](../../build-dec-2026/differences/balance.md) |
| [Exact](target.jpg) | Look for the diagonal glint on unused brass keys and the pressed face. Spent keys stay dark so the expression is easy to trace. | [Notes](../../build-dec-2026/differences/target.md) |
| [Integer Pyramid](numpyramid.jpg) | Watch linked bricks land and settle. Wrong sums have a red wash at the edges. I kept the dealt tray counts because they vary by level. | [Notes](../../build-dec-2026/differences/numpyramid.md) |
| [Checkout](checkout.jpg) | Check the double shadow under the board and the red aim ring outside a wedge. The hit map and dart flight stay aligned. | [Notes](../../build-dec-2026/differences/checkout.md) |
| [Ballpark](numline.jpg) | Hold the orange slide against the steel and look at the named pins. The ruler scale stays put to preserve logged positions. | [Notes](../../build-dec-2026/differences/numline.md) |
| [Kakuro](kakuro.jpg) | Look at the ivory bevels against the green felt, then enter a conflicting digit. The square Easy cells take precedence over the older tall picture. | [Notes](../../build-dec-2026/differences/kakuro.md) |

### Speed

| Before and after | What to look for | Signed differences |
|---|---|---|
| [Ascend](numhunt.jpg) | Find a number and compare the gold rim with the red error light. The moving rows and warning arrows keep their original timing. | [Notes](../../build-dec-2026/differences/numhunt.md) |
| [Don’t Break the Chain](chain.jpg) | Press a charm and watch its shadow tighten against the cloth. A missed link has a red rim. The route and reversal cues stay intact. | [Notes](../../build-dec-2026/differences/chain.md) |
| [Bonk](whack.jpg) | Watch the active hat light the fascia at a change and on a win. The holes and hats retain their collision sizes. | [Notes](../../build-dec-2026/differences/whack.md) |
| [Tenfall](tendrop.jpg) | Compare the total after a clear and an overshoot, then press Clear. The tile queue and landing guide stay in place. | [Notes](../../build-dec-2026/differences/tendrop.md) |
| [Pull!](clayshoot.jpg) | Fire and reload to see the barrel recoil, recovery and chamber shadows. The clay sizes follow the judged circles even where the drawing shows larger clays. | [Notes](../../build-dec-2026/differences/clayshoot.md) |
| [Snap](snap.jpg) | Catch a pair, then miss one. Both matched cards light up, while a wrong tap lights the new card alone. The turn timing stays fixed. | [Notes](../../build-dec-2026/differences/snap.md) |
| [Hundred Metres](sprint.jpg) | Watch the shadow under the runner’s feet fade at take-off and return on landing. The stride and hurdle windows are unchanged. | [Notes](../../build-dec-2026/differences/sprint.md) |

### Pattern

| Before and after | What to look for | Signed differences |
|---|---|---|
| [Gridlock](unblock.jpg) | Compare the edge of the parking lot with the lights under marked cars and open gates. The bays keep their square proportions on Easy. | [Notes](../../build-dec-2026/differences/unblock.md) |
| [Tessellate](blockparty.jpg) | Pick up a piece and compare the shadows under the loose blocks and holder. Rotate and flip remain beside the piece. | [Notes](../../build-dec-2026/differences/blockparty.md) |
| [Pipeline](pipes.jpg) | Press a dry joint, then a wet one. Check the wall light on a win. The valve and long-press controls stay in place. | [Notes](../../build-dec-2026/differences/pipes.md) |
| [Chroma Lines](flow.jpg) | Join a pair, then look for the remaining open endpoints at time-up. The marbles stay free of symbols. | [Notes](../../build-dec-2026/differences/flow.md) |
| [Skid](iceslide.jpg) | Watch the cool reflection in motion and the tighter shadow at a stop. The collision response stays on the original slide path. | [Notes](../../build-dec-2026/differences/iceslide.md) |
| [Heave](push.jpg) | Look below the wooden crates as they move across the floor. The longer shadow falls away from the light, with the runners still grounded. | [Notes](../../build-dec-2026/differences/push.md) |
| [Lightbender](laser.jpg) | Fire a beam and compare lit gems and struck bombs. The mirrors now cast a short shadow without moving the beam. | [Notes](../../build-dec-2026/differences/laser.md) |
| [Topsy-Turvy](gravity.jpg) | Look under the dial arrow and the marbles in the home cups. The colour-only homes and tilt directions stay unchanged. | [Notes](../../build-dec-2026/differences/gravity.md) |
| [Turntable](rings.jpg) | Turn a gear and follow its teeth across the deeper shadow on the wooden deck. Gear positions and links stay fixed. | [Notes](../../build-dec-2026/differences/rings.md) |
| [Trio](trio.jpg) | Compare the gold selection edge, pressed ivory and red error rim. The tile faces retain the pattern information needed for play. | [Notes](../../build-dec-2026/differences/trio.md) |
| [Blueprint](blueprint.jpg) | Press a view lamp and check the cast shadows and last missed square. I kept the projection and camera so taps still meet the stacks. | [Notes](../../build-dec-2026/differences/blueprint.md) |
| [Untangle](untangle.jpg) | Lift a bead and put it back. Its contact shadow gives way to a wider cast shadow instead of both appearing at once. | [Notes](../../build-dec-2026/differences/untangle.md) |
