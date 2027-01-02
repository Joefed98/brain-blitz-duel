# The fault hunt, 2 January 2027

Scripted players went through the whole app and everything that went wrong was written down, worst first. A production build, a local database with
every migration (202), real Chromium at phone size (375×667 and 390×844), the processor slowed four times and the line held to 200 KB/s, several at
once on one four-core machine. **Nothing here has been played on a phone.** The players, the sampler and how to run them: `scripts/fault-hunt/`. What a
check can hold: `scripts/fault-hunt-check.tsx`.

## Fixed

| # | What a player felt | How to make it happen | The cause | The fix |
|---|---|---|---|---|
| 1 | A brand-new player's first page failed and the whole app was drawn again, seconds of nothing | First visit to Home, slow phone | The welcome left Home while React was still starting it (`'routeId'` of nothing, React #520) | The choice waits for Home's first effect (`src/lib/firstOpen.ts`) |
| 2 | A challenge link, the Daily's archive, a tournament or the TV opened to 6–7 s of black | Open `/c/<code>`, `/challenge`, `/daily-archive`, `/tournament` or `/tv` from a link on a slow phone | Every game's code came before the page's first screen | The rounds load when they are needed (`runScreens.tsx`); the opening covers the page's own code, then says what is opening |
| 3 | Ranked's radar was missing for the first search: empty blue, its light off the right edge | Compete, Play placement or Find a match | It measured its places on the screen while the page was still sliding in | It measures them on its own canvas (`SearchRadar.tsx`) |
| 4 | The round's scores dropped 200–290 px while being read, and jumped back up two seconds before the screen moved on | Any room round somebody wins; the second half on a puzzle's time-lapse | The replay arrives a second in and was given no place; the time-lapse then closed by itself | Its place is there from the first frame, and the finished board stays up (`RoundHighlight.tsx`) |
| 5 | The winner's sound twice, 20–60 ms apart, and the drum roll cut off | The final board of any room | Every redraw handed over a new plan, which started its sounds again and stopped the roll | One plan for one result, and a cue that has just played is not played again (`WinnerScene.tsx`, `useRoomMoments.ts`) |
| 6 | Compete, You and Settings moved 95–460 px as a thumb was on its way | Open each signed in | Panels that wait for the server had no place | The phone keeps the height each had last time (`src/lib/keptRoom.ts`); Settings keeps its Account group's |
| 7 | A ranked round's result moved 94 px | Any ranked round | The match header asked for the match again each round | It starts from what was already read (`ratedApi.ts`) |
| 8 | “PERFECT FIT” across the round's title and off the left edge | A perfect puzzle with a named moment, in Practice | The name stood over the score, which the reveal keeps in a strip at the top left | There it sits under the strip (`signature.ts`) |
| 9 | A tournament round's title squeezed onto three overlapping lines | Any Score Attack round | “Back to the Score Attack” shared its line | The Daily's own back link, “Event” |
| 10 | “Match my device” ran over its box | Settings, Appearance | Three equal columns | Columns as wide as their words |
