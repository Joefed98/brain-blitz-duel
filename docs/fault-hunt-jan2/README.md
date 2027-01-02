# The fault hunt, 2 January 2027

Scripted players went through the whole app and everything that went wrong was written down, worst first. A production build, a local database with
every migration (202), real Chromium at phone size (375×667 and 390×844), the processor slowed four times and the line held to 200 KB/s, several at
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

### The second lap: touches that were thrown away

What a move does, costs and scores is as it was: these are only how a finger reaches a game. Every one was made to happen with a real browser's own touches where
`touch-check` is named; the others were read in the code and put right there.

SECONDLAP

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
| Orbit | After a slip, taps do nothing for two thirds of a second, and nothing says so | `orbitRace.ts`, `s.hold` (`OR.recover`): the tap is dropped; one in its last moments could be kept, as a tap on the way out of a black hole is |
| Spacewalk | A swipe made in the wait before a crossing is lost, so the first hop often needs two | `crossCargo.ts`, `waiting` (and `crossPaused` in `cross.tsx`, which throws them away on purpose): one made in the last moments could go as the crossing opens |
| Flightpath | An arrow let go a moment before full draw isn't shot: it goes back to the start | `flight10.ts`, `up && s.drawV < FP_FULL` |
| Apex | A push tapped while braking does nothing, though the button is lit | `racing.ts:786`, `s0.pedal >= 0` |
| Fission | A shot fired while the last is still in the air is lost | `burstFusion.ts`, `s.shots.length === 0`. One shot at a time is the game; one asked for in its last moments could follow it |
| Crazy Golf | A putt pulled while the ball still rolls is lost, with the pull drawn | `minigolf.ts`, `s.phase === MG_AIM` |

High Rise (skylineRev 16) and Grappler (swingRev 24) already keep an early tap: nothing to do there.

## Still open

| What a player feels | How to make it happen | Why it is open |
|---|---|---|
| Compete still moves the first time a phone ever opens it | A signed-in player's first visit | The phone has no height to remember yet |
| Several game sounds at once after a stutter | A slowed phone: Storm's warning and bolt, Three Cups' swap, Wavefront's march | Seen only when frames bunch up on the slowed machine; the sim is right. To be heard on a phone first |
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

Two to sixteen players, but never more than three real browsers in a room: the others joined and answered through the same server functions. The pass
showed “The pass is coming”, which is what it says to everyone. “Every kind of game” means every category and group, not every one of the games: the
rooms dealt 35 of them. Low battery mode was played as Battery saver, in one round with the sound off, not a whole room.

Things that look like faults and are the script's: a run its hands could not have made scored 0 by the server; a tournament result “under review”.

## The checks run (this machine, 2 January)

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
