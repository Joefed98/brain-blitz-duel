# The fault hunt, 2 January 2027

Scripted players went through the whole app and everything that went wrong was written down, worst first. A production build, a local database with
every migration (202, and 207 for the second lap), real Chromium at phone size (375×667 and 390×844), the processor slowed four times and the line held to 200 KB/s, several at
once on one four-core machine. **Nothing here has been played on a phone.** The players, the sampler and how to run them: `scripts/fault-hunt/`. What a
check can hold: `scripts/fault-hunt-check.tsx`.

## Fixed

| # | What a player felt | How to make it happen | The cause | The fix |
|---|---|---|---|---|
| 1 | “No match this time” the moment “Play placement 2” (or any next ranked match) was tapped | Finish a ranked match, tap for the next one | The tap started two searches from one phone: the page's address changed with it, which started one, and the tap started the other. A player has one place in the queue, so the cancelled search left it for the live one, or met it there | One search is started (`rated.tsx`), and a phone joins only once its last search has left, which also covers Cancel and straight back in (`searchLoop.ts`) |
| 2 | A brand-new player's first page failed and the whole app was drawn again, seconds of nothing | First visit to Home, slow phone | The welcome left Home while React was still starting it (`'routeId'` of nothing, React #520) | The choice waits for Home's first effect (`src/lib/firstOpen.ts`) |
| 3 | A challenge link, the Daily's archive, a tournament or the TV opened to 6–7 s of black | Open `/c/<code>`, `/challenge`, `/daily-archive`, `/tournament` or `/tv` from a link on a slow phone | Every game's code came before the page's first screen | The rounds load when they are needed (`runScreens.tsx`); the opening covers the page's own code, then says what is opening |
| 4 | Ranked's radar was missing for the first search: empty blue, its light off the right edge | Compete, Play placement or Find a match | It measured its places on the screen while the page was still sliding in | It measures them on its own canvas (`SearchRadar.tsx`) |
| 5 | The round's scores dropped 200–290 px while being read, and jumped back up two seconds before the screen moved on | Any room round somebody wins; the second half on a puzzle's time-lapse | The replay arrives a second in and was given no place; the time-lapse then closed by itself | Its place is there from the first frame, and the finished board stays up (`RoundHighlight.tsx`) |
| 6 | The winner's sound twice, 20–60 ms apart, and the drum roll cut off | The final board of any room | Every redraw handed over a new plan, which started its sounds again and stopped the roll | One plan for one result, and a cue that has just played is not played again (`WinnerScene.tsx`, `useRoomMoments.ts`) |
| 7 | Two signed-in players walked on in Prepare to Duel as guests, “Save your progress to make a card”, then changed | Any ranked match | The room's cards were not there yet | The cards the search found stand in until they are (`momentSeat.ts`); the older screen stands them blank |
| 8 | “You beat Sunny Falcon 73” ran off both sides of the screen, and the line under it read “Sunny Falcon 73 0” | Beat a one-game challenge from a friend with a long name | The gold headline is held on one line; the score followed the name | It takes two lines, and the line reads “You 200 – 0 Sunny Falcon 73” (`show.css`, `c.$code.tsx`) |
| 9 | Compete, You and Settings moved 95–460 px as a thumb was on its way | Open each signed in | Panels that wait for the server had no place | The phone keeps the height each had last time (`src/lib/keptRoom.ts`); Settings keeps its Account group's |
| 10 | A ranked round's result moved 94 px | Any ranked round | The match header asked for the match again each round | It starts from what was already read (`ratedApi.ts`) |
| 11 | “PERFECT FIT” across the round's title and off the left edge | A perfect puzzle with a named moment, in Practice | The name stood over the score, which the reveal keeps in a strip at the top left | There it sits under the strip (`signature.ts`) |
| 12 | “Supercharged” lost its last letter beside the score | Score 175 to 189 in an arcade round on a 375 px phone | At the 10 px minimum the word was still about 5 px wider than its place | The letters take a narrower width of the same font there, never a smaller size (`TierReel.tsx`) |
| 13 | A tournament round's title squeezed onto three overlapping lines | Any Score Attack round | “Back to the Score Attack” shared its line | The Daily's own back link, “Event” |
| 14 | “Match my device” ran over its box | Settings, Appearance | Three equal columns | Columns as wide as their words |
| 15 | The same badge again on every tab page | Earn one, then move on inside its four seconds | Each page drew its own, from the start | It carries on from where it was, without its entrance or sound (`BadgeMoment.tsx`) |
| 16 | A guest was Lively Storm 95 in Rooms and somebody else on the Daily, and a challenge came from “Player” | Open both as a guest who hasn't chosen a name; send a challenge | Each page made up a name of its own | One suggestion a phone (`generatedName.ts`) |

### The second lap: Joe's three answers

| # | What a player felt | The fix |
|---|---|---|
| 17 | “Mixed” never dealt a Number game in a challenge, and Number stood unlit beside the other six | Mixed is every category, in new challenges only; so is “Puzzles only”, without the arcade games. A challenge already sent, and a room saved before, deal as they did (`categories.ts`) |
| 18 | The scores moved up as an arcade replay folded into its slim bar | The replay keeps the tallest place it has had, and the slim bar rests at its foot (`RoundHighlight.tsx`, `ReplaySlot`) |
| 19 | No way to leave a room while a round was being played | “Leave this game” in the game's menu, asked first. The round counts as unfinished for the one who leaves; the others play on, the host's place included; the last one out closes the room; a ranked match says it is a loss (`leaveRound.tsx`, `leaveRoomFn`) |
| 20 | On a two-player final board the scores squashed as the play of the game arrived and stretched again as it ended | Found while proving 18. The rows keep one height from the start, and the room to spare is the replay's. The rows are shorter than before on a tall phone (`results-final.css`) |

### The second lap: touches that were thrown away

What a move does, costs and scores is as it was: these are only how a finger reaches a game. Every one was made to happen with a real browser's own touches where
`touch-check` is named; the others were read in the code and put right there.

**The six from the ranked review** (`docs/ranked-review-jan2/README.md` on `claude/ranked-review-jan2`, point 8)

| Game | What was thrown away | Now |
|---|---|---|
| Gemstone | A swipe made while gems fall | Kept, and played as they settle |
| Circuit Duel, Moon Climb | The second thumb while the first is down | The newest finger plays; the older one's lift lets go of nothing. The cause was the stage itself (`ArcadeCanvasStage.tsx`), which followed one finger and ignored the rest |
| Blockzone | The flick in a stroke that slid first | A stroke can slide and then drop |
| Wavefront | A drag that starts high on the screen | It steers from anywhere |
| Slipstream | A slowish swipe, read as the sprint | A slide across is a swipe however slow; a thumb that settles first is the sprint; one thumb can swipe while the other sprints |

All six are played by `touch-check`, which fails on each with the code as it was.

**The same kind of fault, found in other games**

| Game | What was thrown away | Now |
|---|---|---|
| Every game with plain buttons (keypads, number keys, answer tiles) | Two thumbs that overlap: a phone gives a click for neither | Each is a tap, in the order they landed (`useTwoThumbTaps.ts`) |
| Every grid that is drawn or painted on (`GridDrag.tsx`) | A second finger joined or ended the first one's stroke; a touch the phone took was played as a release; a held piece followed any finger | One stroke, one finger; a new finger takes over only from a tap; a taken touch puts things back |
| Breaker | The other thumb's tap to let the ball go | Counts while the first thumb drags |
| Coral Pop | A shot let go while the last bubble flies | Leaves as it lands |
| Spacewalk | A swipe was read only as the finger lifted, and lost if made during a hop | Taken as it is made; one during a hop is hopped on landing |
| Meteor | An older finger's drift turned the ship | The newest finger steers |
| Tight Fit, Hit Me | The second thumb | Each thumb plays |
| Pinball | A held flipper lost as the other thumb pulls the plunger | Thumbs pass between the two |
| Night Shift | A tap a little inside a wall | Goes to the open tile beside it, up to a third of a tile |
| One Bolt, The Storm, Tilt, Downhill, Landing Lights, The Divide, Fragile, Grappler, Outpost | The second thumb | The newest finger plays |
| Free Cell, Summit, Mahjong Solitaire, Five Hands, One Match | A tap that slid a little; a second thumb's tap | A slide of a thumb's slip is a tap; a card being dragged keeps its finger |
| Pull!, The Divide, Vertigo | A slid tap; a slanted flick; a tap just before landing | Each counts |
| Iron Wall, Crazy Golf, Curl Champ, Cue Ball | A pull the phone interrupted was fired or stuck; a finger already down as the balls stopped did nothing | It is dropped cleanly; the finger takes hold as they stop |
| Apex | The stick let go above its old top edge | It steers there |
| Rally | A resting second finger pulled the paddle back | The newest finger leads |
| Forage, Roundabout | The second thumb, letters skipped by a fast swipe, a slid tap, the last letter of a flick | All count |
| Swapword, Interlock, Integer Pyramid | The second thumb, and taps that slid | Both count |
| Nucleus | Letters tapped while the last word is being checked | They start the next word |
| Checkout, Ballpark | The second finger's dart; a drag begun while the last answer is held | Both count |
| Tessellate, Blueprint | A tap that slid 8 to 16 px | A tap |
| Chroma Lines, Mosaic, Loopline, Trail, Labyrinth | Squares skipped or corners cut by a fast stroke; the second finger | Every square passed is read; one stroke, one finger |
| Shikaku, Regions | A taken touch laid a rectangle; a fast stroke could undo a solved board | Neither |
| Island Link, Round Trip, Lightbender, Untangle | Slid taps; any finger moved or ended the drag; a taken touch spent a move | One finger; nothing is spent |
| Skid, Topsy-Turvy | A swipe made while the board still moves | The newest is kept and played as it comes to rest |
| Heave, Safe Cracker, Turntable, Minefield | A short swipe that was neither swipe nor tap; a slanted swipe; the second thumb; a press that slipped | Each counts |

## For another session

| Whose | What a player feels | How to make it happen |
|---|---|---|
| Live games (`claude/live-consolidation-dec30`) | “Nobody’s finished yet” in the strip above “You’re done”, with “1 of 2 finished” under it | Be first to finish a puzzle round on a tall phone. `src/lib/live/ticker/tracker.ts`, `rest()`: it counts the others only. “Nobody else has finished yet” once you are done would be true |
| App pace (`codex/app-pace-jan1`) | More than 12 s of the opening | A first visit, processor slowed four times, 200 KB/s |
| App pace | Data and battery spent on music nobody hears | Settings, Music off: the music files are still fetched and looped silently (`src/lib/sound.ts`) |
| App pace | A reveal's body empty for one to two seconds under its score | Any round on a slowed phone: the board's code comes after the page |

### For the arcade difficulty session (`claude/difficulty-arcade-jan2`): these change what the sim does, so each needs a new stamp

| Game | What a player feels | Where |
|---|---|---|
| Orbit | After a slip, taps do nothing for two thirds of a second, and nothing says so | `orbitRace.ts`, `s.hold` (`OR.recover`): the tap is dropped; one in its last moments could be kept, as a tap on the way out of a black hole is. **Fixed 2 January inside orbitRev 22** (not yet dealt): one in the last 6 of its 24 ticks goes as the hold ends |
| Spacewalk | A swipe made in the wait before a crossing is lost, so the first hop often needs two | `crossCargo.ts`, `waiting` (and `crossPaused` in `cross.tsx`, which throws them away on purpose): one made in the last moments could go as the crossing opens. **Fixed 2 January on crossRev 20**: one in the last 10 of the wait's 60 ticks does, after a hit too |
| Flightpath | An arrow let go a moment before full draw isn't shot: it goes back to the start | Done inside bullRev 13: from 15 of the draw's 22 ticks a lift shoots, at the dot |
| Apex | A push tapped while braking does nothing, though the button is lit | `racing.ts:786`, `s0.pedal >= 0`. **Fixed 2 January inside racingRev 7** (not yet dealt): the push is kept, its button lit, and goes as the brake is let go |
| Fission | A shot fired while the last is still in the air is lost | `burstFusion.ts`, `s.shots.length === 0`. Done inside burstRev 19: one asked for in the beam's last 10 ticks follows it |
| Crazy Golf | A putt pulled while the ball still rolls is lost, with the pull drawn | Done in the stage: the pull is drawn, and played, from the moment the ball lies still |
| Hover (hoverRev 17, in the base since 31 December; not a touch) | Just after a crash, while the ship can't be hurt, meeting a long wall throws it up to 124 px to the wall's other side in one tick, sometimes several ticks running | `hoverSkim.ts`, `touch`: “Never through a long wall: out by its nearer side”. arcade-play-check part 5 of 5 fails on it (44 px, limit 24), and is right to |

High Rise (skylineRev 16) and Grappler (swingRev 24) already keep an early tap: nothing to do there.

## Still open

| What a player feels | How to make it happen | Why it is open |
|---|---|---|
| Compete still moves the first time a phone ever opens it | A signed-in player's first visit | The phone has no height to remember yet |
| Several game sounds at once after a stutter | A slowed phone: Storm's warning and bolt, Three Cups' swap, Wavefront's march | Seen only when frames bunch up on the slowed machine; the sim is right. To be heard on a phone first |
| The host's menu between rounds still has no Leave | Any room, between rounds, as the host | It was made so and a check holds it there (link-join-check). During a round it is now there |
| A touch that is still lost | Apex: a thumb on the unlit push button may not steer. Curl Champ: a finger already down as the aim begins. Round Trip: a very fast drag can jump a town. Minefield: a press of 300 to 380 ms with a second finger landing in it. Blueprint: a sideways slide of 16 to 28 px. Nucleus: Enter while the last word is being checked | Small, or the fix risks a throw nobody meant |
| The finishing list moves about 30 px as a round closes | Any room, when the last player finishes | Small; the heading over it takes a second line |

## What was played

| Journey | On what | How it ended |
|---|---|---|
| First visit: a puzzle, an arcade game, reduced motion, offline, sign-up (a guest becomes a player) | Earlier builds | Clean |
| A room of 2, six puzzle rounds and a rematch: reload, line lost, app in the background, rotated, back, a second tab | The last build but one | To the end. Places and totals the same on both phones and as stored |
| A room of 4 (three phones, a player with no screen, the TV), total points, a rematch with the host gone | The last build but one | To the end. Totals as stored |
| A room of 8 (three phones, five without screens), a rematch with the host gone | An earlier build | To the end. Same board on two phones |
| A room of 16 (two phones, fourteen without screens, the TV), six rounds | An earlier build | To the final board, the same on both phones. Its rematch wasn't played |
| Ranked: search, match, refresh in a round, result, next match | The last build but one | To the next match's first round |
| The Daily (puzzle and arcade), a tournament of five games, a friend challenge, the shop and a purchase with coins, settings | Earlier builds; the arcade Daily and a first visit also on the last | To the end |
| Practice with a challenge, sent and answered (a puzzle and an arcade game) | The last build (puzzle), the one before (arcade) | To the end |
| Every page as a guest and as a member, light theme, phone on its side | The last build but one for the last two | Every page drawn; nothing cut off |
| Second lap. A room of 3, four arcade rounds: the host leaves by the game's menu in round 2, the other two play on | Its first build | To the end. The host is out with nothing scored for that round; the others' totals as stored, the same on both phones |
| Second lap. A room of 2, three arcade rounds, for the replays and the final board | Its second build | To the end. The scores held still through every replay; totals as stored |
| Second lap. Two overlapping thumbs on Forage, Roundabout, Swapword, Nucleus, Interlock, Integer Pyramid, Loopline and Checkout; a fast stroke on Mosaic and Chroma Lines (`scripts/fault-hunt/thumbs.ts`) | Its first build | Every touch counted |
| Second lap, again on the merge with the batch's latest. The room of 3 whose host leaves in round 2; two overlapping thumbs on Forage, Roundabout, Swapword and Nucleus | Its third build | To the end. 124 and 94 on both phones, as stored; the scores held still in both replay folds; every touch counted |
| Second lap, on the latest merge. A room of 2, three arcade rounds, for the final board | Its last build | To the end. 81 and 63 on both phones, as stored; the scores, rounds and figures never moved as the play of the game came and went |

“Build” in the rows not marked “Second lap” means the first lap's. A board won by forfeit, which is laid out the same way now, was never played.

Two to sixteen players, but never more than three real browsers in a room: the others joined and answered through the same server functions. The pass
showed “The pass is coming”, which is what it says to everyone. “Every kind of game” means every category and group, not every one of the games: the
rooms dealt 35 of them. Low battery mode was played as Battery saver, in one round with the sound off, not a whole room.

Things that look like faults and are the script's: a run its hands could not have made scored 0 by the server; a tournament result “under review”.

## The checks run for the second lap (this machine, 2 January)

Passed, browser checks (those marked “part” in parts, as CI runs them): touch-check (new, 10 of 10; its cases fail on the code as it was),
arcade-play parts 1 to 4 of 5, no-clock-ui, touch-highlight, practice-flow, demo-intro, landscape, help-scroll, desktop-fairness, arcade-device-bottom
part 1 of 8, bottom-clearance part 1 of 8, battery, nav, link-join, challenge, replay-play, replay-board, live-rally-screen and the others below.

Passed: account-screens, analytics-events, app-moments, arcade-fx, arcade-review-fixes, arcade-self-replay (all 865 entries, five runs each; 780 of them
also at forty), arcade-tuning-a, -g1 and -g2, attention-overhaul, attention-redesign-ladder, badges, badges-screens, bastion-overhaul, beat-hold,
breaker-ladder, breaker-standard, cards-board-overhaul, cards-drag, category-pool, ci-shards, circuit, circuit2, circuit3, clayshoot-agreed, cross17, cross18,
cross19, cross-ladder, curling-levels, curling-overhaul, depth-letterwheel, depth-swapword, depth-tilegrid, design-lint, desktop-buttons, divide3,
downhill, duel-start, event-ticker, fault-hunt (50), fivehands-draft, follow, freecell-costs, fx, game-controls, game-motifs, grappler-race, haptics,
header-line, header-overcharge, hitme, hud-bands, hud-channel, identity-screens, instant-replay, iron-wall-3d, iron-wall-view, live-judge, logic-dec22,
logic-levels, matchup, blockfall, meteor-drum, minefield-logic, moments-decisions, moon-blockzone, moon-gestures, moon-race, nightshift, nightshift-heist,
no-side-effect-imports, nucleus-play, number-completion, onebolt, onematch-200, orbit-rev3-replay, pattern-demos, pattern-logic-oct14,
pattern-logic-pictures, pattern-overhaul-demos, pattern-redesign-unblock, pinball, pinball11 to 13, pinball-ladder, placing-screens,
play-control-clearance, pool-v9, presentation-geometry, public-ids, puzzle-surface, race-strip, racing-levels, racing-v6, rally17, rally-ladder,
rally-tempo-redesign, ranked-ghost, rated-play, rated-screens, rated-sign-of-life, reliability-rooms, removed-games, replay-flow, replay-sound,
results-meter, retirement, reveal-palette, reveal-score, room-practice-parity, room-settings, room-viewport, round-end, score-bug, seasons-screens,
security-authority, security-rooms, security-trials, server-functions, server-input, share, show-kit, skyline-overhaul, slipstream, slipstream-v2,
sound-controls, sound-review-fixes, speed-levels, speed-overhaul, strategy-overhaul, swing-overhaul, tap-mapping, the three-* set (curling, downhill,
minigolf, outpost, pool, racing, rally, tilt), thumb-row, tightfit, tilt-rev12, untangle, vertigo-race, vertigo-roll, wavefront19, wavefront-phone,
word-completion, word-demos, word-overhaul, word-star; types (`tsc --noEmit`).

Passed beside the puzzles' touch fixes. Word: word-polish, word-redesign, puzzle-input-tuning, depth-wordsmith, wordsmith-levels, wordsmith-variable,
forage-play, forage-verdict, forage-clock, wordhunt-levels, depth-wordhunt, roundabout-play, letterwheel, letterwheel-levels, swapword, swapword-play,
swapword-levels, interlock-play, tilegrid-levels, tile-grid-word-count. Number: number-pyramid, number-pyramid-partial, number-overhaul-equation-pyramid,
number-levels-equation-pyramid, number-overhaul-checkout-kakuro, number-levels-checkout-kakuro, number-overhaul-measure-numline,
number-levels-measure-numline, number-ballpark-bulls, number-redesign. Attention: attention-demos, -levels, -pattern, -play, -redesign and -rework. Pattern:
pattern-attention-speed-review-fixes, tessellate-joins, pattern-redesign-blockparty, -flow, -gravity, -gravity-browser, -iceslide, -laser and -push, pattern-overhaul-blockparty,
-blockparty-levels, -unblock, -unblock-levels, -flow, -flow-levels, -gravity, -gravity-levels, -iceslide, -iceslide-levels, -laser, -laser-levels, -push and -push-levels, push-plate, rings5, tiles-rings, gridlock-joint,
blueprint, blueprint-kept, blueprint-checked, chroma-lanes, gravity4, iceslide-portals, laser, laser-log, laser-tower-maze, lightbender-glass,
nonogram-pair-flood, push-walk, skid-save, topsy-line, topsy-switch, tubes-safe-bomb. Logic: logic-1-steps, -agreed-b-legacy, -art, -current, -deadline, -demos,
-overhaul-1, -overhaul-2, -polish and -review-fixes, bridges, depth-labyrinth, fences, fillomino, loopline-agreed, onematch, onematch-polish, roundtrip,
roundtrip-agreed, roundtrip-200, shikaku-lightup, trail, trail-excursion, turntable-gears, turntable-trains, turntable-turns, untangle-legal.

Run again on the merge with the batch's latest (the puzzle levels' second lap included): fault-hunt, touch, blockzone-soft, security-authority, server-input,
replay-flow, replay-board, results-meter, rated-screens, link-join, design-lint, nucleus-play, word-overhaul, wordsmith-levels, fragile, fragile-pace,
minefield-logic, category-pool, challenge, ci-shards, no-side-effect-imports, server-functions, public-ids, room-settings, moon-blockzone, ranked-accept,
room-viewport, fx, room-16, event-ticker and the types. On the merge before that one: depth-wordsmith, wordsmith-variable, minefield-blast, fragile-polish,
room-moments, room-moment-timings, placing-screens, show-kit, analytics-events and security-rooms. The rest ran before both.

Failed, and the same on the batch without this work; nothing was changed to hide them:

- **arcade-play part 5 of 5**, Hover only: a real fault, in the table for the arcade difficulty session.
- **arcade-lowend**: its own server has a 4 GB limit and the app now needs nearly 7, so no game loads. Given a bigger one, Tilt, Ink Bridge, Grappler and
  Orbit keep their speed on a slowed phone, but Tilt turns its effects down a level at normal speed. This machine has no graphics card, so see it on a phone.
- **number-word-review-fixes**, 2 lines: Forage's round end no longer says “1 word” and “2 words”.
- **celebrations**, `lobby3` only: the lobby says “About 12 min” where the recording says 13, since the puzzle levels' second lap.

blockzone-soft failed 1 of 77 on a line the batch had since changed; with Joe's yes (2 January) the check reads the new line, and passes.

no-clock-ui passes on a warm server only: its own takes over 90 seconds to make the first deal here. demo-intro's Hanoi, Flail and All-Rounder timed out in
the whole run and passed alone.

Not run: the full suite, the other parts of arcade-device-bottom and bottom-clearance, theme and no-wrap.

## The checks run for the first lap (this machine, 2 January)

Passed: fault-hunt-check (new, 10 of 10), app-moments, badges, badges-screens, account-screens, challenge, ci-shards, compete-strip, daily, design-lint,
event-feed, feel-combo, first-impressions, first-impressions-screens, game-identity, game-motifs, identity-everywhere, identity-screens, instant-replay,
journeys-fixes, leaderboards-ui, link-join, nav, no-side-effect-imports, practice-challenges, profile-pages, public-ids, rated-multi, rated-play,
rated-screens, rated-sign-of-life, reliability-ranked, replay-access, replay-board, replay-flow, replay-play, replay-sound, results-meter, reveal-beat,
room-moments, room-moment-timings, rooms-tv-fixes, security-fixes, server-task, share, show-kit, signature-beat, sound-controls, sound-moments,
sound-on-demand, tournaments-screens, tv, tv-connect, voice-lines, winner-name-fit, you-page; no-wrap and theme on the 54 settings, tournament and Compete
screens; first-paint and welcome in parts (below); types (`tsc --noEmit`).

nav-check and replay-board-check failed once on faults this work had made (a guest's id turned into text; the kept place named as a replay): both put
right and run again. welcome-check part 2 of 3 (the offline lesson at 390 px) and first-paint-check part 1 of 2 failed while the machine was busy and
passed alone; welcome's fails the same way on the batch without this work. theme-check's 305 draws all passed, but its three
parts ended on the machine's limit of file watchers (six servers open at once); a smaller set of 10 screens run alone finished clean. No limit was changed and no assertion removed.

Not run: the full suite, and theme and no-wrap on the other screens.
