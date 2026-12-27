# Twelve games after the hundredth deal

**Joe, back Past Lives, Return to Sender and Hit Me first.** In each, a player can explain a loss by pointing to an earlier choice they would now make differently. Keep Stampede and Who Blows First out of competitive draws in their current form. In one, taking your hands off the phone pays. In the other, the best tactic skips most of the maths.

**Evidence.** Design review against gameplay-batch-dec22 at `ef82be091`. None of the six remote heads `claude/new-games-[a-f]-dec27` was visible at review time. All numbers below describe the sketches or explicitly proposed tests. Sources were the pitches, boards, Expert mockups and playable pages from [#986](https://github.com/Joefed98/brain-blitz-duel/pull/986) (`stage-2`), [#1003](https://github.com/Joefed98/brain-blitz-duel/pull/1003) (`new-games-dec26-b`) and [#1005](https://github.com/Joefed98/brain-blitz-duel/pull/1005) (`stage-2c`). Where the pitch and play differ I judge what plays.

I played all twelve via scripted pointer gestures in Chromium at 390 × 844, stepping the frame clock on Normal seed 1. These are targeted plays, including deliberate mistakes. I also ran the sketch simulations directly for the comparisons below. No human timing study, physical phone test or production replay proof. Round 100 is a design forecast.

| Normal seeds 1–20, full runs | Mean / 200 | Range |
|---|---:|---:|
| Past Lives, steer straight at nearest remaining cell each tick, no pathfinding | 20.4 | 2–65 |
| Flail, repeat a radius 65 circle at 0.12 radians per tick | 68.6 | 38–110 |
| Stampede, no input at all | 87.35 | 40–125 |
| Who Blows First, scan every 15 ticks starting at tick offset 5, cut the first live slot that crosses its limit next beat | 200 | 200–200 |

**Competitive bar.** A server replay reaching 200 on every dealt seed is the entry requirement. Then check whether a learned shortcut also gets there, whether the winning input has room for a human thumb, and whether experts still separate on fresh deals. Use the [puzzle standard](../../scoring-standard.md) where applicable (150 finished, up to 50 extra, unfinished capped at 130). Sketch splits below diagnose incentives. In [Score Attack](../../tournaments/README.md) everyone gets the same five games once and total time breaks score ties. An automatic wait, exposed solution or unavoidable restart matters there.

## Past Lives

**Highest ceiling.** The last cell is also your next starting position. A good player dodges the crossing. A great one chooses the exit and even the timing of that crossing several lives earlier. That is the signature. Keep the sketch's cell-triggered restart over the pitch's ten-second loop. On my first route a straight drag stuck against a horizontal bar after one cell. The cost of a poor line is already high before another runner appears.

**Make foresight possible.** Show just the next-life cell nearest the player at that instant as a hollow ring when two current cells remain. Now I can finish beside it or deliberately start farther away to avoid my returning path. Cost is one more symbol and a little less surprise. Teach an open loop on Easy, put a shortcut through a shared choke on Normal, then put successive exits on opposite sides. Keep some future dots on Expert instead of cutting the horizon from 34 ticks on Normal to zero. Cost is more visual traffic, so show dots only for imminent crossings.

**200 and the deal.** Ghosts stop at the end of their recording. Waiting out short recordings and burning a shield to delete a troublesome ghost both work. Keep the 45-second full-speed cutoff and all shields for 200 only on deals proved clean within it. Normal asks for 60 pickups in that time. In a room, replay the offending numbered ghost at contact so a death teaches something. Ranked needs a spread between the nearest-cell floor and clean finishes. In a tournament I'd happily watch two different solutions to the same choke. Show the first route over the last at reveal, at the cost of a busier replay.

## Return to Sender

**Very high ceiling.** A good player saves the city. A great one sets the well off-axis so the outgoing tangent will meet a moving parent, then decides whether a second catch would ruin the shot. My first catches released harmlessly. In a separate seed-1 sweep, placing the well at (240, 300) after 133 ticks and holding 89–98 ticks killed the sender by tick 360. The other holds from 10 through 120 missed. That ten-tick window is the game.

**Make the release readable.** Draw a short outgoing tangent from each captive missile once it turns friendly at 1.2 radians. Stop the line well short of the target. Cost is a line per missile and a little less estimation. Teach one moving parent, then two crossing colours, then a heavy target where a full lap doubles ordinary damage. Make Expert ask whether to intercept a threat or wait for a shared release before the 125-tick snap.

**200 and the deal.** A moving well can sweep a friendly missile into a ship while still held. Test awarding the 50 return points only on released shots. Keep held kills for survival. Cost is explaining two kinds of kill, so use a single release flash. Full marks should need every credited return, every ship and all three domes. In rooms, a desperate interception still reads as a save. Ranked needs the flagship exception spelled out (two home hits can earn credit even with a different finisher). In a tournament the double return is the highlight, provided the player can see the tangent clear of their thumb.

## One Bolt

**High ceiling, harsh entry.** The signature is lifting to surrender steering just when a dome demands accuracy. Good players line up glass. Great players take the tight corner while slow and leave a straight exit for the fast end. In hall one my repeated straight launches went between the robots and fizzled twice for zero. No dome was involved.

**Give the first miss a lesson.** Put the first plain robot on the launch line, then offer a close turn or a long diagonal to the second. That spends one free hit and one less opening choice. On Normal, place a dome on the diagonal. On Hard, put a post beyond it so the player must re-grip. On Expert, offer a two-dome line that leaves a bad exit. The strike travels 1.7× as fast for 1.5× drain, so even empty straights favour lifting. A bounce costs 14% and a hit restores 50%. Those numbers already support route decisions.

**200 and the deal.** Keep first-go credit and the 50-second Normal target across six halls, subject to replay. Reject layouts cleared by launching straight and bouncing unattended. In a room, four spares spent on one hall means missing the best material. Try advancing after the second failure with best partial credit and no first-go or finish speed. Cost is a new failure state. Ranked should reward recovery without paying twice for the same robots. A tournament needs a clean line through every hall with realistic re-grip time, especially after the last dome.

## Hit Me

**Very high ceiling.** Seed 1 opens 10, 6, 10, 10, 5. Park 16, distribute the tens and the five can cash the original lane. Fire 16 now and it only deals one. My round-robin flicks left three jammed hands. A good player avoids busting. A great one preserves a useful low total in the lane about to fill, while leaving a ten open for an ace and its cross-lane damage. The hand is both ammunition and a queue.

**Fix the perverse reward.** A five-ship 21 counts once towards sixteen, just like a single kill. A player chasing 200 should often split waves into singles. Test the same 50 points for sixteen ships destroyed by 21s, counting splash kills once. Cost is one more distinction between damage and kills, and naturals get stronger. Compare with a player who fires everything at 12 and one who dumps cards into quiet lanes every nine ticks.

**200 and the deal.** Teach the 12/17/20 damage steps through one-, two- and three-hit hulls. Then overlap a heavy lane with a tempting natural elsewhere. Expert should change which lane needs reserving. Require all ships, the revised quota and full lives. Rooms need the current and next card clearly separated. Ranked needs a finite-pack exhaustion rule before card 157 (stop dealing and let held shots resolve, costing one end state). For Score Attack, verify each deck against its spawn schedule and check that fast disposal cannot win on time alone.

## One Match

**Best pure puzzle.** A good solver traces arrows. A great one works backwards from a bomb that only becomes reachable after its blocker disappears. Normal seed 1 had no unpointed start. Lighting the first occupied square took 3/9 for 8 points. The unique sweep starts at row 5, column 3 and crosses two cleared gaps in six beats. That changing line of sight earns its place beside Fission.

**Make time causal.** Keep the loose quarter-turn on Hard. On Expert accept boards only when removing a slow fuse changes which start or rotation wins, or makes the winning route fail. Consider a board where one branch clears a blocker while a delayed side branch is still burning. Without the delay the side shot dies on the blocker. Cost is fewer valid deals and a visible two-beat tell, with no new gesture. Easy can teach a fork, Normal a disappearing blocker. Keep the existing filter against the sole unpointed answer.

**200 and the deal.** Five clean boards each need 60% of the 17-second fuse left for full speed, just 6.8 seconds of thought apiece. The supplied perfect player reads the stored winner. Time people solving unseen boards before trusting that par. In rooms, credit a near sweep but keep incomplete runs below a finish. Ranked should test highest-arm guesses and keep solutions server-side. In a tournament, count decision time only for speed wherever possible. Long successful chains play out at 15 ticks per beat plus 45 of rest. Charging for the spectacle would punish the solver. Cost is separating burn time from thinking time.

## Tight Fit

**Moderate ceiling today.** On the first Normal wall, left then spin fitted at par. Holding for more than 14 ticks gives 4.5× approach speed. The next wall replaced the crystal. Good players recognise a projection, great ones find the minimum turn sequence and charge early. With only one or two turns on Normal, repeated recognition soon does most of the work. Trial rotations are cheap enough to rescue a pass even after losing par.

**Play two walls with one crystal.** Show the second hole in miniature. Make two orientations cast the first shadow, with only one leaving a one-turn exit through the second. This gives the game a recognisable question about hidden depth. Easy stays single. Normal ends with one pair, Hard mixes pairs with singles, Expert sometimes rewards an extra turn before wall one. Cost is a preview, persistence across a seam and explaining why par belongs to the pair. Reset after a pair to contain errors.

**200 and the deal.** Replace independent clean checks on pairs with the shortest combined path. Prove it across legal orientations. Keep the 48-second speed target only if that still leaves inspection time. In rooms the first hole should still pay even if the second fails. Ranked needs pairs where the obvious front face actually loses a turn. For Score Attack, test solutions at ordinary swipe cadence. The sketch accepts a new turn during an eight-tick animation, so blind input bursts can outrun the picture.

## Swallow the Sun

**Medium ceiling with one outstanding moment.** For twelve short steering bursts my radius grew from 9 to 12.18 on dust and still showed zero worlds. Chasing the nearest edible dot is mostly housekeeping. A good player follows the size ladder. A great player parks just outside a giant, steals enough mass to reverse the encounter, then cuts inside. On Normal the skim band is 0.55 of your radius plus three. The transfer depends on time in it, so sitting beside the stationary sun can do the exciting part for you.

**Pay for moving around the rim.** Try giving full strip rate only while covering fresh arc around a larger body, with four visible quarters that fade as used. Give stationary contact a quarter rate. Easy introduces a still giant, Normal a moving one, Hard two overlapping skim bands, Expert a choice of approach to the sun around a valuable last world. Cost is tracking a ring per target and explaining why hovering slows. Test the ring on the sun alone first.

**200 and the deal.** The stage-two strategy recommends leaving stragglers. The score requires all 37 worlds and the sun by 38 seconds. Eating the sun ends play immediately. Move full world credit to 34/37 for a trial, so an expert can choose three skips. Cost is a less literal counter and a risk of easier caps. Rooms get a spectacular ending but a 70-point cliff on contact. In Ranked, compare the spiral sweep with an early skim route on every seed. Score Attack needs both routes timed, or everyone will learn the same opening and race the zoom.

## Flail

**High physical ceiling, middling decisions.** The ball that comes back through your own ship is the signature. My circle collected 38 wreckage points in about 13 seconds with all four shields and no big swing. A good player winds up past the Normal armour threshold of 9.5. A great one baits a dash into a mine's 92-unit blast while staying outside the 62-unit danger zone and leaving space for the return. That choice is better than another wave of followers.

**Stop rewarding a pause.** Four kills linked by gaps under 40 ticks score one big swing. Eight uninterrupted kills still score one because the counter checks equality with four. Two groups of four separated by a timeout pay twice. Credit every fourth linked kill instead, retaining six credits for 30. Cost is almost zero in controls, but the label needs to say groups of four and dense waves get easier. Audit a fixed circle again before easing armour.

**200 and the deal.** Teach release space on Easy, make Normal's first self-hit risk follow a visible rebound, then alternate armoured fronts with flank dashes and mines. Expert should make reversal profitable. Full shields, six groups, and every enemy by 52 seconds are a serious ask when even the supplied best script finished only 4/100 Normal runs. Rooms need a clear distinction between a mine and self-hit. Hold Ranked until active reversals consistently beat circles. A tournament final lives or dies on whether a player can read the returning ball through the explosion.

## Who Blows First

**Low ceiling after the trick.** Seed 1 opens with 64 climbing by 6 and 11 falling by 1. My right tap jammed the slot and advanced the whole rack. Left was safe. The generator always puts the larger, earlier opening value on the left. Worse, I can ignore order entirely. Check whether a falling value is at most its step or a rising value plus its step reaches 100. That alone earned all 80 safety, 90 nerve and 30 clean points on every Normal test. Expert hides plates, but observing the last change restores much of the trick.

**Make the player reserve the next cut.** Randomise opening sides at no teaching cost. On Normal introduce one outlined pair per eight bombs where the first tap must nominate the earlier bomb two beats before it blows. Lock the choice, then cash it on the last beat for full nerve. Try 30 of the 90 nerve points on correct nominations. Hard mixes rising and halving pairs, Expert offers two close deadlines with plates visible. Exclude ties from nominations. Cost is a second tap, a lock indicator and a rule for what happens if the rack jumps. Preserve the nomination on a jump and lose only the timing credit if it explodes.

**200 and the deal.** Good players recognise an imminent limit. Great ones would forecast the pair while continuing to service the rack. In rooms, keep the hot Easy tell and demonstrate the jump before stakes rise. Ranked should require that the threshold-only script can no longer cap. In a tournament a perfect route must allow for three cuts on a beat plus the new nominations. Reject overlaps that reduce this to a tapping race.

## Stampede

**Weakest competitive deal.** One slight drag and a long lift gave me 31 from eight on a +12/+11 gate, exactly optimal with four each side. Any nonempty split gives the same result. On +20 versus ×3, send one to addition and everyone else to multiplication whenever both sides are accessible and the cap doesn't bind. The arithmetic collapses to a handful of habits. The pack fans automatically, collects recruits and respawns at five after a wipe. One untouched run scored 125.

**Make the split a commitment.** Put a visible capacity on one gate. With 12 runners and a ×3 lane that takes four, overflow is lost. Put +6 opposite. Four and eight give 26, three and nine give 24, five and seven give 25. Show the projected counts. Easy teaches one cap, Normal puts a saw on the better exit, Hard lets that group stay on its side until the saw, Expert previews the next gate before the groups reunite. Cost is a capacity number, an overflow rule and eventually two moving groups. Start with the cap alone.

**200 and the deal.** Good players collect both bonuses. Great ones should give up a runner now to keep six through a saw. That conflicts with 100 points for locally best gates. Score those linked gates on survivors after the obstacle, with a reachable optimum over tight and spread formations. The sketch samples tight positions every two units. Cost is a more complex par calculation and delayed feedback. Require steering on each leg before it pays and retest a token tap followed by idle play. That adds an eligibility rule players must see. Rooms can enjoy the wall spectacle. Ranked should wait until passive runs are near zero. A tournament cannot defend a one-runner margin at 999 without a readable count and a demonstrably reachable split.

## Fragile

**High ceiling, highest phone risk.** Four alternating rack flicks, then no saves, gave 15/40 for concurrency with zero banked and two smashed. Full globes pass through others, yet still count towards the best continuous four seconds. A good player saves the lowest globe. A great one deliberately delays a bank to accelerate the next fill, staggers apexes and predicts where the ring will be. The decision to add another globe is the signature.

**Pay for completing the juggle.** Test four 10-point awards for banking a globe that spent at least one second filling in a group of four on Normal. Mark eligibility with a small rim. Only unfinished globes count towards that second. Cost is a per-globe memory and one more cue, but a launch dump earns nothing and there is a reason to rebuild the group. Easy uses three. Normal adds the moving ring, Hard asks for five, Expert should vary the timing of ring passes before shrinking it further.

**200 and the deal.** Eighteen banks, four qualifying globes and no breaks in 60 seconds would reward sustained control. A single stroke can flick multiple globes, so compare repeated vertical sweeps with aimed saves. In rooms, make the first crack unmistakable before the second hard collision destroys the globe. Ranked needs a physical small-phone test of the radius-plus-15 catch allowance. I would withhold tournament play until a missed save can be distinguished from the thumb obscuring its target. A trail on the last flick costs a little clutter and makes that verdict inspectable.

## Bring It Down

**High potential, too much of the problem solved by the deal.** I chained the first two falls with ordinary swipes. The generator places each next tower within 93% of the previous height and keeps homes clear of even the boosted line along that route. Good players follow neighbours. Great players should decide which of two rocking towers can wait and whether 1.28× reach is worth the risk. The planted path rarely demands that extra reach from an ordinary tower.

**Require one long link.** In a middle block, place a gap beyond normal height plus the 13-unit hit allowance but inside boosted reach. For a 120-unit tower, try 145. Verify no other one-charge route skips it. Easy teaches the chain, Normal gives that gap with a 122-tick rocking window and a 70-tick lean cycle. Hard offers two live branches. Expert puts a home beyond the short target so an unnecessary boost is dangerous. Cost is a reach cue and a pause in the rhythm, with no extra control.

**200 and the deal.** Keep the 110/50/20/20 split for towers, charges, homes and time. Two charges buy three of ten for a block. That is a useful fallback. Check the 52-second Normal par after mandatory waits. The last rocking tower falls automatically after 66 ticks when alone, so check whether doing nothing can hit a home. Rooms get the clearest shared near miss of the set. Ranked needs a gap between route readers and nearest-neighbour swipers. Score Attack should use blocks with multiple plausible starts and a safe, human-timed single-charge proof.

## Ranking for Joe

Ranked by the strength of the repeat decision in the current design, then by how fairly the sketch rewards it. Each row is the first change I would test in isolation.

| Rank | Game | Single highest-impact change |
|---:|---|---|
| 1 | Past Lives | Preview one next-life cell when two remain. |
| 2 | Return to Sender | Draw the short release tangent once a missile is yours. |
| 3 | Hit Me | Count ships killed by 21s instead of qualifying shots. |
| 4 | One Match | Require a slow fuse that changes the solution on Expert. |
| 5 | One Bolt | Put a first hit on the launch line ahead of a route fork. |
| 6 | Bring It Down | Require one boosted reach on the one-charge path. |
| 7 | Fragile | Award concurrency only on a qualifying bank. |
| 8 | Flail | Credit every fourth kill in a continuous combo. |
| 9 | Tight Fit | Carry one crystal through two visible holes on a shared par. |
| 10 | Swallow the Sun | Make fresh arc around the sun power the skim. |
| 11 | Who Blows First | Reserve a cut two beats ahead to earn full nerve. |
| 12 | Stampede | Cap one lane so the split amount matters. |
