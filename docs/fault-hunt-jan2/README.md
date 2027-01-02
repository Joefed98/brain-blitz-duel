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
| 7 | Compete, You and Settings moved 95–460 px as a thumb was on its way | Open each signed in | Panels that wait for the server had no place | The phone keeps the height each had last time (`src/lib/keptRoom.ts`); Settings keeps its Account group's |
| 8 | A ranked round's result moved 94 px | Any ranked round | The match header asked for the match again each round | It starts from what was already read (`ratedApi.ts`) |
| 9 | “PERFECT FIT” across the round's title and off the left edge | A perfect puzzle with a named moment, in Practice | The name stood over the score, which the reveal keeps in a strip at the top left | There it sits under the strip (`signature.ts`) |
| 10 | A tournament round's title squeezed onto three overlapping lines | Any Score Attack round | “Back to the Score Attack” shared its line | The Daily's own back link, “Event” |
| 11 | “Match my device” ran over its box | Settings, Appearance | Three equal columns | Columns as wide as their words |
| 12 | Two signed-in players walked on in Prepare to Duel as guests, “Save your progress to make a card”, then changed | Any ranked match | The room's cards were not there yet | The cards the search found stand in until they are (`momentSeat.ts`); the older screen stands them blank |
| 13 | The same badge again on every tab page | Earn one, then move on inside its four seconds | Each page drew its own, from the start | It carries on from where it was, without its entrance or sound (`BadgeMoment.tsx`) |
| 14 | A guest was Lively Storm 95 in Rooms and somebody else on the Daily, and a challenge came from “Player” | Open both as a guest who hasn't chosen a name; send a challenge | Each page made up a name of its own | One suggestion a phone (`generatedName.ts`) |
| 15 | “You beat Sunny Falcon 73” ran off both sides of the screen, and the line under it read “Sunny Falcon 73 0” | Beat a one-game challenge from a friend with a long name | The gold headline is held on one line; the score followed the name | It takes two lines, and the line reads “You 200 – 0 Sunny Falcon 73” (`show.css`, `c.$code.tsx`) |

## For another session

| Whose | What a player feels | How to make it happen |
|---|---|---|
| Live games (`claude/live-consolidation-dec30`) | “Nobody’s finished yet” in the strip above “You’re done”, with “1 of 2 finished” under it | Be first to finish a puzzle round on a tall phone. `src/lib/live/ticker/tracker.ts`, `rest()`: it counts the others only. “Nobody else has finished yet” once you are done would be true |
| App pace (`codex/app-pace-jan1`) | More than 12 s of the opening | A first visit, processor slowed four times, 200 KB/s |
| App pace | Data and battery spent on music nobody hears | Settings, Music off: the music files are still fetched and looped silently (`src/lib/sound.ts`) |
| App pace | A reveal's body empty for one to two seconds under its score | Any round on a slowed phone: the board's code comes after the page |

## Still open

| What a player feels | How to make it happen | Why it is open |
|---|---|---|
| “Mixed” never deals a Number game in a challenge, and Number stands unlit beside the other six | Challenge a friend | `STANDARD_CATEGORIES` leaves Number out. Adding it changes what is dealt: Joe's decision |
| The scores move up as an arcade replay folds into its slim bar | Any arcade round somebody wins | The slim bar with Watch is Joe's own pick (3 Dec 2026): Joe's decision |
| No way to leave a room while a round is being played; the game menu has none, only the room menu between rounds | Any room round | It looks meant: Joe's decision |
| Compete still moves the first time a phone ever opens it | A signed-in player's first visit | The phone has no height to remember yet |
| Several game sounds at once after a stutter | A slowed phone: Storm's warning and bolt, Three Cups' swap, Wavefront's march | Seen only when frames bunch up on the slowed machine; the sim is right. To be heard on a phone first |
| The finishing list moves about 30 px as a round closes | Any room, when the last player finishes | Small; the heading over it takes a second line |
