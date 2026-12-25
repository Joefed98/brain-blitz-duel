# Platform rules


**Decisions and evidence**

**Agreed** · Update this record after each game and each later amendment. Keep one entry per identity. Split at each game heading, carrying its category, local markers and all eleven headings together. Keep both shared sections as common references. Record dates and evidence, retain worked exceptions and take unresolved decisions to Joe individually.

**Agreed** · The first 19 puzzle decisions were reviewed individually. The delegated pass covered 41 more, including Pull!’s agreed direction. The adopted review keeps those designs with the amendments recorded here. Timing, content batches, balance trials and shortlist ratings still need testing.

**Agreed** · This record combines the 29-game working copy, earlier Arcade log, 20 December handover and available decisions through 22 December. The original Windows log was unavailable for line-by-line comparison. The recovered decisions cannot establish completeness against that log. Preserve any additional decisions if it becomes available. Later agreements take precedence.

**Agreed** · The reviewed [catalogue](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/src/lib/duel/catalogue.data.ts) and [retirement list](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/src/lib/duel/catalogue.ts) cover the retained games plus Flash. Earlier signed galleries remain dated evidence. Moving source links and archived report copies are pinned to the reviewed snapshot. Historical play and bot results are context only. Deployment and human feasibility still need verification.

**Agreed** · Design references include the supplied Puzzle Twists list, [player instructions](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/src/lib/duel/instructions.ts), [difficulty settings](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/src/lib/levels/gameLevels.ts), [first gallery decisions](https://github.com/Joefed98/brain-blitz-duel/blob/6e0f8b9454ac0a0b2fa64b2839ab62542859aaa9/docs/mockups/puzzle-twists-dec-2026/README.md) and [second gallery proposals](https://github.com/Joefed98/brain-blitz-duel/blob/6e0f8b9454ac0a0b2fa64b2839ab62542859aaa9/docs/mockups/puzzle-twists-dec-2026/ROUND-2.md). Later decisions in each entry take precedence. The designs here have not been playtested as a set.

**Competition and endings**

**Agreed** · Every scored performance has an absolute maximum of 200. Identical deal and difficulty use the same individual scoring across modes. Distinguish individual score, round position and competition result. No hidden overflow to break ties. Direct duels can use their own win condition.

**Agreed** · Parallel games use matching seeds, challenges and opportunities. Choices may change subsequent states. Replay player inputs on the server. Measure elapsed simulation time, never packet arrival. Timing validation, disconnections and latency tolerances still need specification.

**Agreed** · Keep precision until the final score. Round once using the game’s specified rule. Reserve 200 for meeting all full-credit conditions. A guaranteed 200 ends that run after committed actions resolve. An untouched run earns zero.

**Agreed** · Race order takes priority. Respect explicit win conditions such as survival or a live duel. In ordinary scored games the earliest verified 200 wins a tie at 200. Below 200, prefer earlier elapsed completion only if both players completed an objective that immediately ends play and speed is an intended scoring skill. Otherwise draw. Equal verified times draw. Continuous play without a completion time draws on equal scores.

**Agreed** · Forage, Word Thief, Trio and Lookout can continue after qualification. Use first qualification for speed points only. Nucleus ends at target and Blueprint ends on a successful Check. Keep the elimination procedure below.

**Agreed** · Build all seven Arcade races with simultaneous starts on identical courses. Hover, Apex, Downhill, Moon Climb, Orbit, Grappler and Vertigo start with the progress strip and feed, with reliable checkpoint gaps where available. Use verified elapsed time including penalties, followed by each game’s unfinished progress rule. Preserve Hundred Metres’ distinct event score, Roofbound’s no-ghost rule and Slipstream’s separate drafting format.

**Agreed** · Label recordings as recordings. Add non-contact live ghosts when supported. No obstruction or route disclosure. A display-only ghost can use the same scoring version. Review versioning again if it affects play or exposes a route.

**Agreed** · No opponent can end another player’s parallel run. Rooms continue until all finish or the timer expires. Optional early exit and spectating need safe rules, particularly for puzzles. Physical ghosts must never give away solutions, routes or obscure play. Compact opponent milestones belong in the event feed.

**Agreed** · Rooms support up to 16. Position points by default, cumulative individual points optional. The exact table, equal placement awards and overall leaderboard ties still need decisions.

**Agreed** · Position points once given never change. If a player leaves, earlier rounds stay as they were scored, later rounds pay by the table for the players the game started with, and the leaver earns nothing more. A round score of 0 earns no position points and takes no place, the same as sending no answer; an untouched phone isn’t detected. Rooms started from 25 December 2026 (Joe, 25 December).

**Agreed** · Ranked uses rounds won only. Drawn rounds count as played without a win. If level after the scheduled rounds, play one decider. Use the Joulz category as the primary tiebreak pool, superseding the earlier restriction to the match categories. Retain the existing advance random selection and pre-match reveal. Ensure an eligible, unplayed choice remains available. A drawn decider means a drawn match. How bans apply to the Joulz pool and what to do if it is empty remain open.

**Agreed** · Practice and Daily use individual scores. Score Attack and open events on identical schedules, including open Weekend Cups, use cumulative performance. Whole-field percentage elimination keeps cumulative scores through cuts. Group and bracket stages use position points that reset on qualification.

**Agreed** · At a qualifying cutoff, tied players play the same extra game for the available places. Only players still tied across the line continue with different eligible games until settled. For two players and one live place, use a watched live duel from the eligible category, falling back to parallel play there. Asynchronous events use scored tiebreaks. Decide the fallback if the eligible pool is exhausted.

**Agreed** · Practice offers any difficulty, stars, personal bests and repeat attempts. Daily uses one shared deal. Rooms use a short code and can mix categories. Joulz games primarily serve as Room finales and Ranked tiebreaks. A Room finale can be scheduled even when the standings are not tied. Its weighting remains open.

**Agreed** · Ranked is the headline rated 1v1 mode with overall and per-game ratings. Keep parallel play, attacks between independent boards and shared play within the appropriate modes. Draft and bans still need detailed rules.

**Agreed** · Keep score, time and major rival events compact on phones. Avoid duplicate panels and minor play-by-play updates. The optional TV can show live standings, progress, significant plays, results and answer reveals.

**Agreed** · Common Ground (Attention), Snap (Speed), Trio (Pattern) and True Colours (Speed) are also available through Cards & Board in Practice and Rooms. Keep the same identity, gameplay, scoring, progress and records in both categories. Give each game only one chance in a draw even when both categories are selected. Nine listings here, five reviewed once.

**Agreed** · The [combined build’s catalogue](https://github.com/Joefed98/brain-blitz-duel/blob/8b4fba8aa63985c8c986169c7b3a31e3671ec3ab/src/lib/duel/arcadeGroups.ts) includes Circuit Duel temporarily. Its agreed home is Joulz. Ball Tracker belongs to Logic. Five games remain in the Strategy roster.

**Agreed** · The master plan also lists Pulse Runner and Trap and Run as prototype ideas, with Live Wire and Arc for later live play. Final selection depends on testing. Do not count a game twice.

**Agreed** · Mode fit is a testing shortlist. Priority and Strong favour comparative tests, Candidate and Test require evidence on a specific risk, and Reserve stays outside the first Ranked selection. A Joulz tiebreak rating concerns the decider pool. Daily and Practice use the verified score. Show meaningful rival progress without giving away answers. Delay fixed-sequence reveals until everyone has acted or the window closes.

**Trial** · Aim for roughly 12–16 Ranked games across Arcade and Puzzles. The roster remains open.

**Inputs, versions and validation**

**Agreed** · **Inputs and timing** — Tap also means mouse click. Drag works by touch or mouse. Keep controls outside the play area where possible, with **Trial** 44-pixel touch targets or an enlarged selection view for dense boards. Use the same timings on both. Ignore cancelled or repeated input. Stop accepting new actions at expiry. Resolve an already committed deterministic action once, including simultaneous results, before grading. Animations never grant more input time. No clock resets on retries.

**Agreed** · Easy teaches. Normal introduces every core mechanic. Hard and Expert combine decisions, reduce safe routes and demand better execution. Keep physics and essential information consistent. Recheck Normal in Meteor, Hover, Spacewalk and Pinball. Difficulty ladders in slash-separated lists run from Easy through Normal and Hard to Expert.

**Agreed** · Revise each game for Practice, Daily, parallel Rooms, applicable Ranked rounds and tournaments. Give every independently dealt rule set and each gameplay change a new version. Preserve historical grading and replay rules. Remove universal Overcharge with each revised version and update that game’s help, results and scoring text together. General copy cleanup can follow. Preserve deliberate game-specific powers such as Overdrive.

**Agreed** · For every banked deal, or before accepting generated content, verify one legal server replay earning all 200 points together under the real input and clock limits. Constrain pace and simultaneous actions with human recordings where available. For hidden information use only clues available at the time. A solution replay alone cannot establish human feasibility.

**Agreed** · Joe tests feel and repeatability before release. Compare novice, practised, expert and repetitive play in beta. Measure completion, perfect scores, ties, recovery, control parity and device effects. Check simultaneous events, expiry and rounding. No check changes without Joe seeing the exact proposal. Any future Codex work opens draft PRs only and never merges.

**Agreed** · For the five staged designs, demonstrate 200 on Stage 1 and have Joe play it before Stage 2. Give each stage its own gameplay version and verify it separately. Count distinct tested content only. Recolours and difficulty variants do not add subjects. Measure repeat exposure before competitive rotation.

**Agreed** · After gameplay, complete a visual, sound and animation pass. Compare every build screenshot alongside Joe’s signed mockup. Return mismatches with the expected appearance, proportions and usable phone space. Retain signed art and layout references for High Rise, Gemstone, Breaker, Shikaku, Mosaic, Minefield and Box Six. Their old gameplay layers are superseded. Obtain Joe’s replacement reference for changed elements before judging those screenshots. High Rise should show an upright tower with visible supports.

**Agreed** · After polish, build the real-time server. First shared-physics prototypes are Rally and Puck Rush. Proposed expansion covers Cue Ball and Curl Champ, Blockzone effects, then racing. Blockzone is the first effects-based priority. Ranked includes interactive formats where appropriate. No separate Versus queue.
