# Ranked fairness across 108 games

Reviewed `claude/gameplay-batch-dec22` at `580bb7eef`. **Hold rated settlement until the server can distinguish a run from a replay submitted outside its playable time.** Tempo shows why. Two identical perfect performances tied in the round, yet the player who submitted the whole song at the start could win the match on time. A separate issue affects puzzle bonuses even when both submissions arrive at the buzzer.

This is a local review of the code and scoring functions. No live matches, accounts, remote submissions, saved results or fixtures were changed. “Reproduced” below means a local function returned that result. A possible advantage in the game table is a review finding or test to run, not evidence of abuse by a player. The table gives each game’s additional priority after the shared blockers. A solver existing by itself is weak evidence against an individual player.

## What changes a result

### 1. The round deadline and the last accepted answer differ · must fix before ranked · all games

`src/lib/duel/answerWindow.ts:acceptsAnswers` returned false, true, true, false for intro, puzzle, reveal and result on the same active round. It checks phase and round, with no elapsed cutoff. `duel.functions.ts:submitAnswerFn` reads that state, checks for a previous result, then fetches the puzzle and grades. The first stored response wins. This blocks replacing an answer after seeing the result. It leaves no evidence of when an unsubmitted final board was actually completed. `catalogue.ts:roomRevealMs` budgets 9 s for puzzles and 10.5 s for arcade, though phases can advance earlier. These are possible windows, not guaranteed extra seconds.

**Reproduced on Hanoi.** A 33-move solution received three seconds into reveal earned 170. The same grade was available six seconds past the 90 s clock with the phase still marked puzzle. An honest timeout sends the last draft automatically. Someone who can keep thinking could finish instead. A late receipt alone cannot distinguish those cases. Word Thief has an additional overlap. During reveal `checkMovesFn` returns `thiefAfterView` with up to four best words while answers still count. No need for another player's private answer to leak.

**Fix.** Keep an immutable server play start and end. Commit progress while play is open, close new content at the deadline and allow delivery retries of that content. Hold hints, solution art and postgame word lists until the commit window closes. Make the cutoff and first write atomic. Test a lost final packet and a delayed phase transition together. Keep the existing separation of opponents' answers in `answerWindow.ts`.

### 2. A valid replay can finish before its own clock · must fix before ranked · all 53 arcade-clock games

`src/lib/arcade/engine.ts` bounds payloads, order and ticks. `roomGrade.server.ts` applies `brokenLog.ts` on new rated deals. Flagged logs score zero, and an empty run scores zero. Neither check establishes that the ticks elapsed. The early and slow arrival checks in `duel.functions.ts` call `round/wallClock.server.ts` for logging during puzzle only. The time trial allows 2 s early slack and uses a 1.3 multiplier and 15 s allowance on the slow side. A repaired log and a perfect machine-timed log are different cases.

**Reproduced on Tempo** with the repository's existing Normal reference player and a current rated deal. The replay lasted 75 s. All four receipts below gave 200, `flagged=false`, and the same score placement at 74,533 ms. The generic tap validator also accepted 60 consecutive taps in 60 ticks without repair. That is a validator test only. It does not show that mashing wins any particular game.

| Receipt relative to play | Stored ms remaining | Match time used |
|---|---:|---:|
| Start | 78,000 | 0 |
| 1 s | 77,000 | 1,000 |
| Phase clock exhausted | 0 | 75,000 |
| Reveal +3 s | 0 | 75,000 |

**Fix.** Require a server start, bound each committed segment's tick by elapsed play and validate completion against the actual run length, including early crashes, level holds and penalties. Reject impossible timing from ranked settlement pending review. Keep a short measured jitter allowance and retain valid partial play on a stalled phone. Compare timing distributions by action, hold duration and independent target changes. Perfect timing alone cannot prove automation. A paced solver can still produce a legal replay.

### 3. Match time can undo an honest round tie · must fix before ranked · best of N

`round/result.ts` copies `storedMs`. `duel/placeFact.server.ts` uses the replay to place a full arcade score, race finish or survival. `rated/rated.server.ts` also computes a separate time with `roundTimeUsedMs` and `tieRoundFor`. `rated/matchmaking.ts:matchOutcome` uses the sum of those times after wins and total score. **Reproduced** with the tied Tempo round above and two opposite 190–170 results of equal duration. It returned 1–1, 560–560, winner A. A can win on zero elapsed time even though the two round facts are identical. A weak early submission can also save time in an already lost round. This example concerns duel settlement, not a claim about multiplayer placement points.

**Zero-point answers can save match time.** I also compared an empty answer at the opening with no row, using the current rated grade, stored time and `roundTimeUsedMs` for every game. All empty answers scored zero. **84 of 108** used zero match time, including 48 of the 53 arcade-clock games. Snap used 65,875 ms instead of 70,000. The other 23 used the full allowance. For example, a blank Tempo row saved 75 s versus a missing row. `noRun.ts` clears the score but retains the underlying time. `validate.ts:text` permits an empty string here. This can decide an otherwise tied match even without any positive score for the blank round. The table below lists the time saved in each game. This is a grading comparison, not a measured network round trip.

**Fix.** Use a single comparison policy across live and recorded opponents. Treat an unresolved match as a draw or play a fresh decider. If keeping time, compare only equivalent verified objectives, with equal cost for incomplete runs. Check for missing placement facts on recorded opponents. In `makeRecordedMatch` the copied rounds get the log stamp, while live rooms also get the place stamp. Require comparable facts on both sides before using a recording, especially for races and The Storm.

### 4. Client history determines speed and cleanliness · must fix before ranked · timed and draft-scored puzzles

`grade.ts:trustedMsRemaining` limits overclaims with a 1.5 s allowance. A claim beyond the allowance drops straight to receipt time. `latestTapMs` bounds the latest timestamp, with no corresponding evidence for how early the action occurred. `standard/timeline.ts` validates edits, order and the final string. It cannot know whether a draft was omitted. The server records receipt after database reads and a dynamic import, so server delay counts against an honest player too.

| Reproduced on rated stamps | What the player gets | Correction |
|---|---|---|
| Hanoi, same 33 moves | 200 and placement at 0 ms at the opening. A claimed 45 s finish received at 46,500 ms earns 200, at 46,501 earns 199 and a later place. | Timestamp ingress first. Require progress consistent with the move count. Use continuous latency correction and tie within clock uncertainty. |
| Round Trip, 11 towns, receipt at 74 of 75 s | The best loop with all joins simultaneous at zero scored 200, placed at zero, with zero repairs. At 70 s it scored 178. Reversing the loop gave the same results. Town order alone scored 175 early against 153 late, close to a careful optimum. | Require credible travel between distinct joins, time the committed closure and weight route quality above a quick arbitrary circuit. Keep reverse tours equivalent. |
| Box Six, same correct grid at timeout | No history scored 150. A single final snapshot scored 170. A wrong draft followed by the solution earned 150. The same partial grid scored 63 dated at zero and 58 near expiry. | Award clean and early credit only on continuous, acknowledged legal edits. For missing history apply one neutral policy, including disconnects. |

**Opening and timeout comparison.** I then graded a valid solution witness for each game below at opening with one snapshot, at timeout with no timeline and at timeout with one final snapshot. The opening result in all 15 was 200 with placement at zero. No animation, search, traversal or manipulation time was required by the grader. A witness is a local correctness fixture. These tests do not imply that the private solution was sent to the player.

| Games | Timeout without history | Timeout with one snapshot | Why it matters |
|---|---:|---:|---|
| Tents and Trees, Lamplighter, Shikaku, Trail, Island Link, Kakuro, Regions, Mosaic, Chroma Lines, Tessellate | 150 | 170 | The same final content gets another 20 points from a history too short to establish clean play. Require a plausible sequence for the bonus. |
| Hanoi, Gridlock, Heave, Polypotions, Skid | 170 | 170 | The solution is enough for efficiency credit here. A legal move list can be submitted before a person could complete it. Validate action cadence, server elapsed time and undo costs. |

I used the current corner-lamp encoding for Lamplighter and expanded Heave's push witness into the actual walk with shutters. The raw bulb list and the raw push witness are not equivalent to these on-screen actions and did not solve the boards.

**Also reproduced** with the same final answer and receipt at timeout for each of Nucleus (two accepted words), Forage (15 paths) and Lookout (six words and correct spacing). Dating the only draft at zero instead of expiry moved **each score from 170 to 200**. The 200 placement still recorded the end of the clock. See the first qualifying draft in `wordPlay/nucleus.server.ts`, `forage.server.ts` and `lookout.server.ts`. Matchmaker's existing memory sweep earned 200 with placement at zero, before the six-second preview ended, against 170 at timeout. Enforce the preview and flip intervals independently of the final list.

The Box Six path is `logicDec22/grade.server.ts:boxVariedGame`. The same file reads draft history for tents, bulbs, path edits, bridges, rectangles and picture cells. Audit every bonus that pays for mistakes avoided, early parts or limited attempts. For a game that only needs a final solution, remove rewards that require an unobserved history.

### 5. Knowing the deal before play · must fix before ranked for hidden information

`useDuel.ts` fetches released puzzles one round at a time from intro. The held list protects later rounds. The current `secrets.ts:splitPuzzle` removes private fields, but the public object often already describes what must be remembered, discovered or reacted to. In the sample, Double Take's private differences were absent while its painted scene listed the six changes by name. Matchmaker sent every card, Three Cups sent starts and swaps, Snap sent cards and flip times, and Hundred Metres sent GO and hurdles. Minefield's `minesBoard` and the stock games in `arcade/cards` build hidden layouts locally. This is stronger evidence than the mere presence of a seed for an open board.

**Fix.** Release only neutral examples and shared assets during intro. Release open boards at a synchronized start after readiness. For hidden games keep future state on the server, send only visible changes and bind choices before revealing outcomes. Check what is in the rendered scene, accessibility text, asset names and preload requests as well as the nominal answer field. A timed memory preview can always be recorded. If capture defeats the task, use a format that still requires decisions after preview.

**Art, sound and load order.** `src/routes/duel.$code.tsx` preloads the current and next game by type. That can signal a genre or game, with no separate proof of an answer in load order. `src/puzzles/beat.tsx` uses a fixed intro still, picks the live track from the deal and substitutes synthesized timing cues until audio decodes. Track identity can cue a memorized chart. Late audio can disadvantage rhythm players. Preload equivalent assets, align the first audible and visible cue with play, offer an equivalent visual beat and measure cold starts. No packet capture, physical audio latency or exhaustive side-channel test was performed.

### 6. Feedback without committed attempts · must fix before ranked

`duel.functions.ts:checkMovesFn` enforces participation, a rate limit and phase checks. `moves.server.ts:checkPuzzleMoves` evaluates the supplied history against the stored puzzle. The final grade replays the history submitted at the end. I found no persistent prefix comparison here. Strikeout, Swapword, Codebreaker and Safe Cracker can give feedback about guesses or clues that do not survive into the scored history. Word Thief gates the feed by server time, but still needs a consistent attempt history. The Bomb Defusal feedback branch requires `bombInstant`, absent on the sampled deal.

**Fix.** Store accepted actions and their verdicts per player and round before returning feedback. Accept idempotent retries, keep legal undo as an action, reject divergent prefixes and grade the stored sequence. Compare latency for repeated checks on slow links. Do not charge a network retry as a guess.

### 7. A new room can deal an old board · must fix before ranked for repeated tests

`rated/rated.server.ts:createDealtMatchRoom` uses a fresh room seed with empty recent lists. `unseenDeals` excludes seen room origins and a Daily with the viewer's own attempt. `recordedRefusal` checks owner, age, uses, version, level and flags. These are useful protections. They do not compare board content across independently drawn rooms, Practice, Daily and recordings from another owner.

**Reproduced** using Normal `dealOne` with bank seeds 1–100 and `dealRounds` with 101–200, seeded randomness per draw and no recent exclusions. Compared exact ordered row and column clues for Mosaic and givens plus cages for Box Six. Mosaic had 22 distinct practice boards, 24 distinct room boards and **89 of 100 room draws** already in the practice sample. Box Six had 90, 93 and **20 of 100** respectively. These deterministic samples do not estimate production rates. Tempo deliberately uses the day's rotation for rooms and Daily, and allows track selection in Practice. `beatSong.ts` fixes a chart per track and level.

**Fix.** Track content identity across modes for every participant, including equivalent mirrors where meaningful. Separate rated pools or enlarge them when unseen deals run out. For recorded opponents carry the source identity across copies, including Practice. Avoid scoring a repeat as a fresh test. Rehearsal is fine in a published fixed-course competition with equal preparation.

### 8. Real time, refresh rate and rejoining · should fix

`arcade/clock.ts` excludes the first frame wait. `battery.ts:arenaFrame` parks hidden draws. Tempo queues an input for a sim tick and caps catch-up at 12 ticks a frame, retaining debt. A local two-second accumulator model using the engine constants ran 120 ticks at 30, 60 and 120 Hz. The largest batch was 2, 1 and 1 respectively. A 200 ms stall can cover 12 ticks without showing the intermediate positions. A 120 Hz display does not double the score clock. Earlier visual feedback, skipped cues and queued inputs can still change real performance.

The duel route keeps drafts and stage state under the round key, retries a send and automatically sends at timeout. A reload does not reset the server phase. A replayed opening or a lost local history could still help or hurt within that phase. I did not reproduce an unlimited pause, a second stored score or a universal preview reset. Persist the last acknowledged tick, preview status, consumed hints and penalties server-side. Resume at that state against the original deadline. Test hide, reload and reconnect during preview, mid-drag and at expiry, including across devices. Cancel unresolved pointer holds on focus loss.

Pointer coordinates can be equivalent while targets differ physically. A mouse leaves the target visible, a thumb covers it, and a large board increases effective precision. Use world-space hit regions, equivalent aim previews, input buffering and visible focus. Compare error and completion distributions by input type, viewport, frame pacing and audio readiness before changing ranked thresholds. Treat these comparisons as calibration, never as grounds to penalize an individual.

## Game-by-game review

Each row names the public deal or skill at risk, what a player could experience and the next correction or test. **M** means must fix before ranked. **S** means should fix. **Minor** covers presentation issues with no demonstrated score effect, such as advance genre hints from loading. The shared deadline applies to every row. A † marks the 53 games that also use the arcade clock, including five games outside the arcade category. A legal move sequence alone does not identify a human. For the S rows, the risk is generally predicted from the rules and supplied state. The local results above are the measured exceptions.

The IDs link this review to the corresponding entry in `src/lib/duel/registry.ts`. For the sampled deal, the stamp column gives a game revision when present, excluding common clock, placement, grade and replay stamps. A dash means no game-specific revision selected for display. “Time saved” compares a blank opening answer to no submission in the best-of-N tie calculation, in seconds.

### Word (9)

| Game and ID | Sample stamp | Time saved | Priority | What the player could see | Fix or test |
|---|---|---:|---|---|---|
| Nucleus (`wordsmith`) | `wordsmithRev 8` | 100 | M | A backdated draft added 30 points. A dictionary search can reach the centre-letter target before a person has read the ring. | Commit word order and first-seen times. Test repeats and spelling variants against the same dictionary. |
| Interlock (`tilegrid`) | `tileGridRev 6` | 100 | S | A crossword optimizer can place the shared tiles and crossings as one layout. A small rack makes manual swaps slower. | Check tile identity and every intersecting run, allow equivalent fills and measure drag errors. |
| Slider (`wordslide`) | `wordSlideRev 8` | 100 | S | A search can optimize rotations around padlocks. The current Slider grader counts valid rows, a useful protection for alternate words. | Replay locks and compare par against the shortest valid finish, including alternate rows. |
| Forage (`wordhunt`) | `wordHuntRev 8` | 100 | M | A backdated draft added 30 points. Grid search finds paths and golden coverage quickly. Delayed dictionary replies can leave a genuine last word pending. | Commit each path and timestamp the word at ingress and finish judging outstanding paths at expiry. |
| Lookout (`wordsearch`) | `wordSearchRev 8` | 120 | M | A backdated draft added 30 points. Straight-line scanning finds the hidden list and leftover message. A duplicate occurrence could make a valid trace look wrong. | Commit each drag. Enumerate all occurrences in the final grid and accept equivalent endpoints or discard ambiguous boards. |
| Roundabout (`letterwheel`) | `wheelRev 7` | 100 | S | An anagram list can fill the fixed slots. A dictionary word absent from the crossword may be a reasonable alternate. | Distinguish legal extras from misses and verify unique crossing fills per board. |
| Strikeout (`strikeout`) | `strikeoutRev 10` | 100 | M | A player could learn letters or vowels through feedback that never consumes a final strike. | Commit each accepted guess and preserve the strike and vowel budgets across reload. |
| Swapword (`swapword`) | `swapwordRev 9` | 120 | M | Tile verdicts can inform a shorter submitted swap history. A different valid dictionary fill needs a stated rule. | Persist swaps before marks, prove the intended repair unique or allow equivalent valid fills. |
| Word Thief (`wordthief`) | `thiefRev 2` | 0 | M | The live feed is server paced, but best words can appear while reveal submissions still count. | Close the round before giving suggestions and replay against committed letter availability. |

### Number (6)

| Game and ID | Sample stamp | Time saved | Priority | What the player could see | Fix or test |
|---|---|---:|---|---|---|
| Counterweight (`balance`) | `balanceRev 6` | 90 | S | A partition search can allocate the shared tray across all scales at once. | Replay each hang and return by piece ID. Accept equal torque from any legal arrangement. |
| Exact (`target`) | `exactParRev 2` | 75 | S | An arithmetic solver can deliver a short expression immediately. Duplicate tile values make reuse checks important. | Consume tile instances and intermediates once. Test distinct expressions reaching the same target. |
| Integer Pyramid (`numpyramid`) | — | 120 | S | Joint solving sees both trays. A discarded failed check could improve a clean result. | Commit each linked check and allow permutations of identical bricks where inventory permits. |
| Checkout (`checkout`) | `checkoutRev 5` | 90 | S | A route table can choose efficient wedges across all targets without the player's planning time. | Replay busts and remaining inventory across stages and accept all legal checkouts. |
| Ballpark (`numline`) | `numlineRev 2` | 90 | S | A computed coordinate beats manual placement, especially on a short screen. | Use the same world rounding and give touch a magnified indicator. Compare near-boundary errors. |
| Kakuro (`kakuro`) | `kakuroRev 4` | 120 | M | One snapshot gained 20 points at timeout. Run combinations narrow the supply quickly. A legal alternate fill could lose partial credit against a stored grid. | Verify edit history. Count solutions with the supply constraint and grade complete sums and reuse independently. |

### Speed (8)

| Game and ID | Sample stamp | Time saved | Priority | What the player could see | Fix or test |
|---|---|---:|---|---|---|
| Ascend (`numhunt`) | `ascendRev 2` | 0 | M | The public spots and layouts reveal the future search task. A sorted sequence can look like fast taps. | Reveal changes as they occur and validate movement time between distant targets with input-specific data. |
| Don’t Break the Chain (`chain`) | `chainDepthRev 5` | 45 | M | The published cycles and boards let an automated player anticipate rule changes and keep perfect rhythm. | Release the current cycle only and check cadence across reversals and board changes. |
| Bonk † (`whack`) | `whackRev 8` | 60 | M | The seed determines pop timing and hat targets. A perfectly selective clicker avoids every decoy. | Send bounded spawn windows and check reactions relative to the first visible target, including rule flips. |
| Tenfall † (`tendrop`) | `tenRev 9` | 90 | M | The public stage list and seed let a planner prepare all ten exact hits in advance. | Commit one stage before disclosing the next and check transition holds. |
| Pull! † (`clayshoot`) | `clayRev 15` | 60 | M | Seeded trajectories let a pointer lead targets with perfect precision while a thumb obscures the bird. | Limit future trajectories, check shot spacing and compare miss and occlusion rates. |
| Snap (`snap`) | `snapRev 2` | 4.125 | M | Public cards, rules and flip times turn perception into a timetable. The 150 ms attribution floor and bounce handling still permit regular responses. | Release cards by phase and test repeated minimum-latency runs and wrong taps at boundaries. |
| Hundred Metres (`sprint`) | `sprintRev 2` | 0 | M | GO and hurdle distances are public. A metronome can maintain alternating steps despite the mash and rhythm penalties. | Withhold GO until the cue, commit steps and test sustained low jitter separately from fast tapping. |
| True Colours (`truecolours`) | `trueColoursRev 2` | 0 | M | The answer array is private but the whole card sequence is present. The 200 ms floor limits instant taps without proving recognition. | Send one card at a time and bind its response before revealing the next. |

### Attention (7)

| Game and ID | Sample stamp | Time saved | Priority | What the player could see | Fix or test |
|---|---|---:|---|---|---|
| Double Take (`spotdiff`) | `spotRev 6` | 60 | M | Painted change names disclose what to find in both scenes. The smaller panel also demands finer taps. | Flatten matched assets without change identifiers, equalize fetches and check hit regions at the smallest width. |
| Labyrinth (`maze`) | `mazeRev 8` | 60 | S | A route planner sees the walls and gates. Gate timing is checked, but a whole interval between gates can be traversed with little evidence of motion. | Check consecutive steps and speed throughout the route, preserving legal waits at gates. |
| Bomb Defusal (`bomb`) | `bombVersion 4` | 75 | S | Ordered constraints can be solved before touching the panel. Retry and restore delays matter on the six-step game. | Record restores and validate every satisfying sequence against the rules, including equivalent independent steps. |
| Matchmaker (`pairmatch`) | `pairRev 6` | 96 | M | All cards are in memory through the six-second preview and beyond. The flip order carries no proof of time spent memorizing. | Prevent preview restarts, enforce flip and mismatch holds and use post-preview decisions resistant to recording. |
| Common Ground (`commonground`) | `commonGroundRev 2` | 0 | M | Both card sets and future intersections are available. A response floor still permits perfectly consistent symbol choices. | Send one comparison at a time and time it from a shared visible cue. |
| Three Cups (`cups`) | `cupsRev 2` | 0 | M | Starts and swap paths determine where the charge ends. Skipped animation frames hurt someone following the cups. | Deliver moves progressively, keep identical visible swap intervals and record pick windows across reconnect. |
| Landing Lights † (`landing`) | `landingRev 2` | 75 | M | The arrivals array gives future conflicts away. A large pointer surface makes precise paths easier. | Stream a common lookahead and resample paths in world units with the same clearance rule. |

### Logic (18)

| Game and ID | Sample stamp | Time saved | Priority | What the player could see | Fix or test |
|---|---|---:|---|---|---|
| Box Six (`sudoku`) | `sudokuRev 3` | 120 | M | A single clean snapshot recovered 20 points. The grader compares to the stored solution. The Normal uniqueness sample passed. | Verify edit continuity and keep the cage-aware uniqueness proof for every bank revision. |
| Hanoi (`tower`) | `towerRev 3` | 0 | M | A complete 33-move sequence placed at zero. The move list proves legality alone. | Require timed legal transitions and retain the last acknowledged peg state. |
| Polypotions (`tubes`) | `tubesRev 4` | 0 | M | A full solution placed at zero elapsed time. A search can avoid bad pours and resets. An omitted undo could make a run appear efficient. | Check elapsed moves. Persist pours, vial use, undo and reset in the move budget, including after reload. |
| Safe Cracker (`safe`) | `safeRev 1` | 75 | M | Clue values can be learned in a history that need not match the final key expenditure. | Commit slip openings and failed combinations before returning values. |
| Mosaic (`nonogram`) | `mosaicRev 1` | 120 | M | One snapshot gained 20 points at timeout. Repeated pictures can be recognized instantly. The grade also depends on a clean history. | Separate picture pools including mirrors and verify edits. Keep clue uniqueness checks. |
| Colour Flood (`flood`) | `floodRev 4` | 0 | S | Blind cycling finished one of 24 trials in standard-logic-check. The current two-front game rewards planning both corners. | Benchmark cycling on current Normal boards and score actual territory and moves. Reject trivial deals. |
| Minefield † (`minesweeper`) | `minesRev 9` | 90 | M | The local board contains mines even where the player sees unopened squares. A perfect safe-square sequence needs no deduction. | Keep mines private and reveal the newly opened frontier after a committed choice. |
| Tents and Trees (`tents`) | `tentsRev 1` | 90 | M | One snapshot gained 20 points at timeout. A clean final camp can conceal earlier wrong tents. A layout also has to leave routes to gates. | Commit changes and check matching, spacing, counts and gate access together. |
| Shikaku (`shikaku`) | `shikakuRev 1` | 90 | M | One snapshot gained 20 points at timeout. A completed partition can omit wrong rectangles made along the way. | Verify each scored edit and independently check exact coverage, area and one clue per rectangle. |
| Lamplighter (`lightup`) | `lampRev 1` | 90 | M | One snapshot gained 20 points at timeout. A final lamp layout can hide costly earlier placements. | Preserve lamp and dot transitions, check brackets and conflicts, and accept all legal lighting. |
| Ball Tracker (`balltrack`) | `btRev 12` | 0 | S | A planner can model the whole course and try switch settings before launch. | Commit the setup before running and check every occupied switch and release time. |
| Trail (`trail`) | `trailRev 1` | 120 | M | One snapshot gained 20 points at timeout. A final numbered path can omit backtracking. Canonical tile credit relies on uniqueness under crossing rules. | Record rewinds and count valid paths with all regional counts and crossings. |
| Loopline (`fences`) | `fencesRev 2` | 0 | S | A loop solver can propagate clues and ties. A second disjoint loop must never count as a finish. | Check one connected cycle and all ties independently, then compare alternative solutions. |
| Regions (`fillomino`) | `fillominoRev 4` | 0 | M | One snapshot gained 20 points at timeout. A solver can infer region sizes from links. Equal neighboring sizes can merge unexpectedly for a human. | Verify edit history. Recompute connected components and links and prove uniqueness under the displayed rules. |
| Island Link (`bridges`) | `bridgesRev 2` | 90 | M | One snapshot gained 20 points at timeout. Clean history affects credit. A solver can plan a connected network with reefs before the first visible link. | Commit bridge edits and verify multiplicity, crossings, reefs and connectivity. |
| Crowns (`queens`) | `queensRev 2` | 0 | S | Constraint search can find placements quickly. Identical crowns can be entered in many equivalent orders. | Verify final region and line totals and adjacency, and preserve actual reversals if penalized. |
| Round Trip (`roundtrip`) | `roundTripRev 2` | 0 | M | A zero-duration loop placed first. The easy town-order circuit came within three points of the late optimum. | Verify elapsed movement and rebalance distance against speed. Keep the reverse-tour regression. |
| Codebreaker (`codebreaker`) | `codebreakerRev 2` | 0 | M | A sequence of marks need not appear in the final eight-try history. An honest player spends real tries. | Append each guess before returning beads and rings, including guesses that use repeated colours. |

### Pattern (12)

| Game and ID | Sample stamp | Time saved | Priority | What the player could see | Fix or test |
|---|---|---:|---|---|---|
| Gridlock (`unblock`) | `unblockRev 6` | 60 | M | A full solution placed at zero elapsed time. Search can park all target cars simultaneously. Short swipes can select the wrong car on a small board. | Check elapsed moves. Validate every slide and gate occupancy, allow alternative parking orders and add a preview. |
| Tessellate (`blockparty`) | `blockRev 5` | 60 | M | One snapshot gained 20 points at timeout. A placement solver can finish rapidly. Partial credit tied to one arrangement may undervalue another viable packing. | Verify edit history. Check extendability across legal poses and connector matches, including alternate complete tilings. |
| Pipeline (`pipes`) | `pipesRev 6` | 120 | S | Connectivity can be optimized before play. A visually joined board can still be waiting for water at timeout. | Separate the last legal rotation from display delay and verify fill time with the same layer clock. |
| Chroma Lines (`flow`) | `flowRev 5` | 75 | M | One snapshot gained 20 points at timeout. Path search can use every wall, bridge and one-way cell in advance. Alternate routes could lose progress against one witness. | Verify edit history. Verify direction, crossings and coverage and count full solutions with those same constraints. |
| Skid (`iceslide`) | `slideRev 6` | 90 | M | A full solution placed at zero elapsed time. A shortest-path search can track thin ice and portals exactly. A player waiting for the ball animation loses time. | Check elapsed moves. Validate broken-ice state through undo and buffer the next legal slide consistently. |
| Heave (`push`) | `pushRev 5` | 120 | M | A full solution placed at zero elapsed time. A planner can minimize pushes including the gold crate and gates. Moving a crate home early can be a dead end. | Check elapsed moves. Test reachable progress against final-position credit and validate pushes from the actual player position. |
| Lightbender (`laser`) | `alogRev 1` | 60 | S | Enumerating mirror and splitter placements can beat manual aiming. A fork drawn early would reveal an unseen branch. | Replay inventory and beam travel, test branch visibility frame by frame and accept every valid layout. |
| Topsy-Turvy (`gravity`) | `gravityRev 10` | 120 | S | One tilt may move several marbles. A planner can minimize joint moves over all boards. | Use joint-state par, enforce board transition timing and allow alternative shortest sequences. |
| Turntable (`rings`) | `ringsRev 6` | 60 | S | Linked turns admit short computed solutions. Touching a neighboring ring costs a real move. | Validate gear coupling and provide a ring selection preview before committing. |
| Trio (`trio`) | `trioRev 2` | 0 | M | The deck reveals later replenishments. Search can choose triples to set up future claims. | Reveal only the table and replace tiles after committed valid triples. Test tie times after the goal. |
| Blueprint (`blueprint`) | `blueprintRev 2` | 0 | S | Different stacks can cast identical shadows. A solver can optimize cube count even when a player matches every projection. | Grade all displayed projections and stated limits independently of the stored stack. Test hidden-height alternatives. |
| Untangle (`untangle`) | `untangleRev 2` | 0 | S | Geometry search can clear crossings without hand precision. Coincident beads or collinear edges need explicit treatment. | Reject overlaps and zero-length edges, keep pins fixed and test near-touch cases at every scale. |

### Arcade (48)

| Game and ID | Sample stamp | Time saved | Priority | What the player could see | Fix or test |
|---|---|---:|---|---|---|
| Hover † (`hover`) | `hoverRev 16` | 93 | S | A controller can time thrust through narrow gaps and boosts with no visual delay. | Check race end ticks, boost costs and queue behavior after a dropped frame. |
| Swerve † (`swerve`) | `swerveRev 4` | 60 | S | A planner can align rock breaks and shard collections far in advance. | Limit future field disclosure and compare steering precision by device. |
| High Rise † (`skyline`) | `skylineRev 15` | 60 | S | Periodic releases can center floors more consistently than visual judgment. | Test fixed-period taps against skilled play and vary timing only with clear shared cues. |
| Swish † (`bintoss`) | `binRev 12` | 60 | S | Repeatable launch vectors plus visible bucket calls permit precomputed bounces. | Reveal one call at a time and normalize drag length and release precision. |
| Flightpath † (`bullseye`) | `bullRev 11` | 60 | S | The wind list lets an aimer compensate before each shot appears. | Release current wind only and give touch a non-occluding sight. |
| Gemstone † (`matchup`) | `matchupRev 16` | 90 | S | A search can know refill cascades before swapping and plan chest drops. | Keep unseen refills private and require swaps after the busy interval. |
| Breaker † (`breaker`) | `brkRev 16` | 90 | S | A controller can anticipate ball intercepts and track multiple balls between draws. | Compare paddle travel with legal controls and test catch-up while multi-ball is active. |
| Pinball † (`pinball`) | `pinRev 13` | 90 | S | Frame-perfect flippers exploit deterministic rebounds. Two fingers and one mouse may have different simultaneous control. | Provide equivalent bindings, test simultaneous holds and sample rapid reversals. |
| Mahjong Solitaire † (`mahjong`) | `mahjongRev 6` | 120 | S | Search can prioritize bridge releases and avoid dead ends before the player can inspect the layers. | Reveal only visible tile faces and verify both tiles free at each removal. |
| Home Run † (`homerun`) | `homerunRev 9` | 117 | S | A batter that knows pitch timing can hit without reading the flight. | Release pitches individually and compare contact offsets over many pitches. |
| Top Bins † (`freekick`) | `freekickRev 10` | 90 | S | Simulated shots can optimize curl against a known wall and keeper. | Verify path limits and make the aim guide and drag resolution equivalent. |
| Apex † (`racing`) | `racingRev 6` | 96 | S | A rehearsed line can minimize steering losses through both laps. Missing frames hide turn cues. | Use the same finish tick for race and rating, and measure steering under stalls. |
| Free Cell † (`freecell`) | `freecellRev 8` | 120 | S | A solver can optimize the visible 40-card deal and submit a near-minimum route. | Compare move count and duration, verify free-space capacity and accept alternative legal paths. |
| Summit † (`tripeaks`) | `tripeaksRev 8` | 60 | M | The seed indexes the deal including face-down cards and stock. A planner can conserve draws and extend runs. | Reveal stock and covered cards only as play exposes them, with server-owned draw order. |
| Five Hands † (`fivehands`) | `fiveHandsRev 5` | 90 | M | The player sees the current and next pair. A planner with the whole deck can optimize the five rows and final column. | Preserve the intended preview only and commit each pick and square before advancing. |
| Crazy Golf † (`minigolf`) | `golfRev 7` | 90 | S | All holes and pars arrive together. Simulated trajectories can optimize later holes early. | Release holes in order and normalize aim resolution for short drags. |
| Cue Ball † (`pool`) | `poolRev 9` | 90 | S | A long mouse drag can aim precisely without hiding the cue ball. A physics search can plan the next leave. | Compare angular steps, fouls and legal black-ball finishes at different scales. |
| Curl Champ † (`curling`) | `curlRev 7` | 120 | S | A search can optimize stone placement against seeded opposition. The sampled deal allows 31 s of pauses for red throws. Counting these as user delay would penalize honest play. | Verify release limits and keep slide and pause time equivalent on the server. |
| Blockzone † (`blockfall`) | `blockfallRev 6` | 90 | S | A solver can plan connected clears using pieces beyond the intended preview. | Keep future bag entries private and enforce lock and repeat timings. |
| Ringer † (`alleyroll`) | `alleyRollRev 4` | 60 | S | A release timed to rotating cups can repeat the best angle more reliably than a finger. | Test repeated vectors across all nine rolls and cap aim precision equally. |
| Puck Rush † (`puckrush`) | `puckRev 3` | 60 | S | A scripted striker can predict keeper gaps and release on a tick boundary. | Verify recovery between shots and measure input lag at the goal mouth. |
| Vertigo † (`vertigo`) | `vertigoRev 3` | 0 | S | Precision steering can follow a short gate route without the player's overcorrections. | Bind steering changes to ticks and test finish ordering after collisions. |
| Touchdown † (`touchdown`) | `touchdownRev 2` | 75 | S | A planner can conserve fuel through exact thrust pulses between pads. | Verify fuel at each landing and compare short-pulse control across inputs. |
| The Reactor † (`reactor`) | `reactorRev 2` | 60 | S | A controller can watch every gauge at once and resolve alarms before attention can shift. | Check overlapping actions against control availability and test alarm visibility on small screens. |
| Outpost † (`outpost`) | `outpostRev 2` | 120 | S | A wave planner can pre-position defenses for threats still offscreen. | Reveal the intended warning horizon and verify economy and cooldowns at each action. |
| Rally † (`rally`) | `rallyRev 17` | 60 | S | A controller can keep blue alive while timing gold attacks without dividing attention. | Ensure both actions are available on each device and test impossible concurrent moves. |
| Coral Pop † (`bubble`) | `bubbleRev 16` | 90 | S | Bounce prediction and known future colors let a planner cut roots in few shots. | Limit the queue to the visible preview and equalize trajectory guides. |
| Tempo † (`beat`) | `beatRev 16` | 75 | M | The same chart is trainable in Practice and Daily. A reference run earned 200 at the opening and won a synthetic match tie. | Enforce elapsed ticks, use verified tie time and isolate unseen ranked charts. |
| Meteor † (`snake`) | `snakeRev 18` | 60 | S | A path planner can enclose stars without tail collisions and steer between renders. | Bound direction changes by movement steps and test queued turns under catch-up. |
| Spacewalk † (`cross`) | `crossRev 18` | 90 | S | A schedule-aware courier can select gaps before traffic enters view. | Limit future traffic to a fair sight distance and validate lane changes at crossings. |
| Moon Climb † (`ricochet`) | `ricoRev 10` | 0 | S | Rehearsed wall contacts can turn a one-frame release into a race win. | Validate the summit tick and give equivalent buffering to touch and keys. |
| Wavefront † (`wavefront`) | `wavRev 19` | 90 | S | Automated tracking can prioritize formations and the mothership without visual search. | Test fire holds against tapping and audit aim changes at new spawns. |
| Iron Wall † (`bastion`) | `bastionRev 8` | 60 | S | A controller can switch tanks and defend the wall instantly across five waves. | Enforce turret motion and cooldowns and measure target-switch time. |
| Roofbound † (`flip`) | `flipRev 16` | 60 | S | A repeated gate sequence rewards tick-perfect changes more than reacting on a stalled screen. | Check changes against gate visibility and preserve identical cue lead times. |
| Rainbow Bridge † (`inkbridge`) | `inkRev 19` | 120 | S | Precisely sampled strokes can guide the coin while a coarse touchscreen leaves gaps. | Resample traces in world space and enforce ink use independently of pointer frequency. |
| Fission † (`burst`) | `burstRev 18` | 90 | S | Forward simulation can optimize splits and fusions across each wave. | Limit future wave information and check chain and action timing against the replay. |
| Orbit † (`orbit`) | `orbitRev 21` | 0 | S | Planets and holes are public. An optimizer can time transfers and shortcuts before launch. | Commit checkpoint choices and use verified arrival time even on skipped planets. |
| Grappler † (`swing`) | `swingRev 22` | 0 | S | Exact release ticks can preserve momentum through a known jungle course. | Test hold and release windows under frame drops and check the finish tick on reconnect. |
| Tilt † (`tilt`) | `tiltRev 15` | 90 | S | Simulated direction changes can guide several marbles precisely. Joystick and key transitions differ. | Equalize attainable vectors, dead zones and reversal latency. |
| Downhill † (`downhill`) | `downhillRev 3` | 0 | S | A planner can deliberately miss a gate if a shortcut saves more than its two-second cost. | Compare optimal bypass and legal routes per course and use penalized time throughout. |
| Slipstream † (`slipstream`) | `slipstreamRev 2` | 75 | S | A planner can anticipate pack movement and keep an ideal drafting line. | Compare pack contact and steering delays across frame rates and test finish ordering. |
| Gold Rush † (`goldrush`) | `goldrushRev 3` | 90 | S | Known loot and distances permit an optimal depot route with no exploration. | Limit unseen loot information and credit only deliveries made by the verified deadline. |
| Rummy Rush † (`rummy`) | `rummyRev 2` | 90 | M | The local stock order lets a player select draws knowing future melds and turn par. | Reveal only legal draw choices and commit each discard before the next card. |
| Night Shift † (`nightshift`) | `shiftRev 2` | 105 | S | A planner can predict patrol gaps and choose a safe route across all floors. | Reveal patrol cues at the intended horizon and check pickup and escape order. |
| The Storm † (`storm`) | `stormRev 2` | 90 | S | An automated dodger can anticipate threats and survive longer. Survival outranks score, so even one timing discrepancy matters. | Compare verified survival ticks on both sides and exclude unobserved time. |
| Charge & Bank † (`chargebank`) | `bankRev 2` | 60 | S | Foreknowledge of warnings can remove the intended risk of waiting to bank. | Keep future warning outcomes private and benchmark periodic banking against active judgment. |
| Circuit Duel † (`circuit`) | `circuitRev 2` | 75 | S | A path planner can avoid used wire and maintain the pulse with near-perfect turns. | Enforce turn limits, check reuse and compare input buffering around corners. |
| The Divide † (`divide`) | `divideRev 2` | 60 | S | An area optimizer can close deep loops while anticipating threats to the trail. | Verify enclosure and exposure at each tick and test repeated tiny loops against meaningful captures. |

## Grader correctness and evidence limits

A canonical answer is safe only if uniqueness was proved for exactly the constraints on screen. I ran `countKillerSolutions` on all 100 Normal Box Six entries in all four orientations (400 checks) and `countNonoSolutions` on both orientations of the 16 Normal Mosaic pictures (32 checks including symmetric repeats). All returned one. I found no wrong accepted finish in those samples. The Box Six verdict in `logic.server.ts:gradeSudokuGrid` compares blanks to the stored digits, so keep this check in the release gate. Mosaic likewise compares to a stored picture.

Other useful controls include Chroma Lines rewalking the paths, Tessellate checking pose and connector fit, Slider checking valid rows, and Round Trip scoring the actual loop. A substituted solution is not automatically an error. No exhaustive all-game claim is warranted. For each new bank, count distinct outcomes under displayed constraints and compare the grader against all witnesses plus near-misses with a single violated constraint. Include repeated tile values, mirrors, alternative paths, illegal inventory reuse and disconnected components. Test unfinished credit separately. A canonical prefix can underpay a different valid route even when both complete routes pass.

## Local verification

I reconciled the non-retired catalogue against `GAME_DISPLAY_NAMES` and the full registry. For each of the 108 active IDs I exercised an individual Normal round via `dealRounds` with seed 261226, the same seed for the random wrapper per ID, empty recent keys and the default Gridlock fallback in lieu of a database row. I applied `stampPlaceRev` and `stampLogRev`, inspected `splitPuzzle` and graded an empty reveal receipt through `gradeRoomAnswer`. All 108 scored zero. Tempo uses the rotation for the day of the run. The scoring probes reused stored local solution witnesses or the repository's reference players where available. They test what the grader accepts, not how often ordinary players produce it. The phase, match, bank and frame probes above were separate local comparisons. No probes are part of the branch.

**Local Bun checks** used `bun scripts/<name>.ts`. The names below include the check suffix. Each timeout was 300 seconds. No threshold, fixture, script or lockfile was edited.

| Result | Checks and observations |
|---|---|
| Pass | `arcade-input-check`, `room-practice-grade-check` (45,492 comparisons, all 108 active games covered), `standard-scoring-check`, `timing-check`, `rated-matchmaking-check` |
| Pass | `snap-agreed-check`, `sprint-agreed-check`, `truecolours-agreed-check`, `roundtrip-agreed-check`, `tower-agreed-check`, `standard-word-check`, `standard-attention-check`, `attention-play-check`, `tap-mapping-check` |
| Pass with local PostgreSQL | `rated-broken-log-check` (214 passed) and `place-rule-check` (202 passed). Initial runs skipped the database sections. Both were rerun using the installed PostgreSQL 17 binaries. |
| Pass, reduced scope | `arcade-self-replay-check 1` (one run per entry, 629 current and legacy entries), `arcade-standard-check beat minesweeper fivehands rummy tripeaks landing` (1,658 checks), `logic-dec22-check sudoku nonogram` (3,596 checks) |
| Fail | `standard-logic-check` — Box Six slow 188 vs 178 expected, half 63 vs 65, half with wrong digit 58 vs 60. The current revision check above passed. Reconcile the older examples with the intended stamp. |
| Fail | `standard-number-check` — Exact slow 182 vs 179 expected. Verify par, clock and example against the version under test before using that baseline. |
| Fail | `standard-pattern-check` — Heave expected revision 3 and got 4, plus help and intro mismatches. The sampled bank-backed room used revision 5. Verify era selection and copy separately. |
| Timeout | `arcade-self-replay-check` at default depth, unrestricted `arcade-standard-check`, unrestricted `logic-dec22-check`, `desktop-fairness-check`. No full pass inferred from subsets. |

**What the control tests tell us.** In `attention-play-check` all 240 Bomb Defusal deals had one order, with 78 independently enumerated. The no-clue player defused 4 of 60 Normal panels. Tapping through Common Ground reached the goal on 2 of 25 Normal deals. Each comparison pair had one shared picture. These are useful blind-play baselines, without evidence they outperform skilled play. Three Cups moved as far as 0.70 slots per frame at 30 fps versus 0.36 at 60. Replay equivalence alone misses that perceptual difference.

**Minor — Bonk.** The mapping check covered 1,910 drawn targets, including 16 report-only holes. All enforced centers and outside-edge checks passed. Bonk's intentional whole-cell box still hit up to 20 px above the drawing. A player can hit visible empty space. Make the playable cell visible and check neighboring misses before shrinking touch targets. The check exercises some historical revisions, including earlier Tempo charts. It does not certify every current device or replace the timed-out browser comparison.


## Games I would hold out of ranked

**All 108 while the common deadline and match-time defects remain.** Keep Practice available. Reopen only after the last accepted state is bound to the server clock, late retries cannot add moves, and the same performance receives the same result against live and recorded opponents. For the 53 † games also require replay duration to fit the actual play window. Preserve historical stamps and stored results.

**After those shared fixes, keep these 44 games out** until their M findings above have regression tests. For each, show that the unfair case no longer earns the advantage and an honest slow-device run still grades correctly.

- **Word** — Nucleus, Forage, Lookout, Strikeout, Swapword, Word Thief.
- **Number** — Kakuro.
- **Speed** — Ascend, Don’t Break the Chain, Bonk, Tenfall, Pull!, Snap, Hundred Metres, True Colours.
- **Attention** — Double Take, Matchmaker, Common Ground, Three Cups, Landing Lights.
- **Logic** — Box Six, Hanoi, Polypotions, Safe Cracker, Mosaic, Minefield, Tents and Trees, Shikaku, Lamplighter, Trail, Regions, Island Link, Round Trip, Codebreaker.
- **Pattern** — Gridlock, Tessellate, Chroma Lines, Skid, Heave, Trio.
- **Arcade** — Summit, Five Hands, Tempo, Rummy Rush.
