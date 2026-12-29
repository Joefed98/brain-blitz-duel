# App speed and flow, 24 Dec 2026

Before and after for `claude/app-speed-flow-dec24`. "Before" is `claude/gameplay-batch-dec22` at `9524cbd68`. Both are
production builds on one machine, measured with `bun scripts/speed/flow-timing.ts <part>`: Chromium, a local database and
Realtime stand-in, 100 ms and 750 KB/s. The processor is slowed 4 times unless a line says otherwise. These are not phone
timings.

## What a player waits for

| Path | Before | After |
|---|---|---|
| Games tab, first visit | 4,438 ms | 1,017 ms |
| Games tab, second and third visit | 1,620 and 1,480 ms | 436 and 311 ms |
| Compete, first and second visit | 536 and 123 ms | 149 and 91 ms |
| You, first and second visit | 368 and 126 ms | 147 and 72 ms |
| Home, coming back to it | 231 to 282 ms | 168 to 190 ms |
| Daily Arcade, Play to its first intro | 3,689 to 3,867 ms | 1,684 to 1,804 ms |
| Create a room to its lobby (full-speed processor) | about 5.7 to 5.9 s | 2.6 s |
| A word sent, until it shows | 361 to 535 ms | 101 to 214 ms, as sent |
| Cold open: cover gone but Play not ready | 329 to 651 ms | 0 ms |

Play, from a game's page to the 3-2-1 and to the arena (which includes the 3 second count):

| Game | Before | After |
|---|---|---|
| Hover | 3,390 / 6,305 ms | 636 / 3,706 ms |
| Roofbound | 3,479 / 5,878 ms | 1,146 / 3,834 ms |
| Gridlock | 2,946 / 6,481 ms | 591 / 4,130 ms |
| Forage | 3,437 / 6,696 ms | 696 / 4,354 ms |
| Meteor | 2,806 / 5,872 ms | 720 / 3,740 ms |

After the buzzer (two phones in one room, full-speed processor, Lookout): your score showed 838 to 868 ms after time ran
out, now 439 to 522 ms (with the processor slowed 4 times, the reveal shows 528 to 732 ms after the room moves, before
831 to 1,073 ms); the results screen said "No answer" for the other player for 150 to 210 ms while their score was read,
now never. The lengths of the reveal, results and standings are the server's and are unchanged. GO to the arena in a
room is not quicker: 461 to 726 ms now, 410 to 662 ms before.

## For a follow-up session: causes in files other sessions held

None of these is fixed here. Line numbers are at `b2126efee`. Each game's own rules, scoring and stored data stay as
they are, and the server stays the only judge of a word.

1. **Word games that lock while a word is checked.** A sent word already shows at once as sent, from the shared wrapper
   (`src/components/duel/PendingWords.tsx`); these are the games' own waits behind it.
   - **The board locks until the server answers.** Nucleus, `src/components/puzzles/WordsmithPuzzle.tsx`: `busy` is set
     at 185 and stops the next word (176), taps (259), keys (273, 290) and the ring and buttons (430, 481, 486, 487).
     Interlock, `src/puzzles/tileGrid.tsx`: `checking` is part of `frozen` (318), so no tile moves during Done (395)
     while every word is asked about. Lookout's message, `src/puzzles/wordSearch.tsx`: `checking` turns off the message
     boxes and Check (381, 430, 488). To do: let the player start the next word or move while the check runs. Nucleus
     spends discs per word, so words must still be sent one at a time and in order. In Interlock and Lookout a changed
     board must drop the old answer (`tileGrid.tsx` already does, at its `placedRef` test).
   - **Nothing locks, but the board shows nothing of its own until the answer.** Forage,
     `src/components/puzzles/WordHuntPuzzle.tsx` 375 to 380 clears the traced path before asking; Roundabout,
     `src/puzzles/letterWheel.tsx` 561, and Lookout's words, `src/puzzles/wordSearch.tsx` 254 do the same with the
     trace. Slider, `src/puzzles/wordSlide.tsx` 322 asks about each row by itself, and the shared wrapper shows nothing
     there because the player sends no word. To do: keep the path, or mark the row, as waiting, and take it back if the
     word is refused.
2. **The Games tab builds every tile at once.** `src/components/games/GamesCatalogue.tsx` 234 to 243 (Shelves) and 246
   to 259 (All) map every game to a full tile on the first render, on screen or not. The first visit still takes
   1,017 ms with the processor slowed 4 times. To do: build the shelves on screen first and the rest just
   after, with their space held so nothing moves. Search, `openAllAt` (jump to a family) and the checks that count tiles
   need every tile there in the end.
3. **Compete forgets its boards.** `src/components/leaderboards/CompeteBoards.tsx` 35 starts `loaded` empty on every
   visit and 41 empties it on every change of board, so a board the player has just seen loads again from nothing. To
   do: keep the last answer for each board (by board and account, cleared on sign-out) and show it while the fresh one
   arrives, as `src/lib/tournaments/tournamentsApi.ts` now does for the hub.
4. **The move from intro to puzzle is asked for only once the intro is over**, so GO shows before the player can act
   (audit finding 2; 461 to 726 ms here, 3,850 ms in the audit). `src/routes/duel.$code.tsx` 818 asks when `INTRO_MS`
   has passed, and `src/lib/duel/duel.functions.ts` 1097 to 1098 refuses before that and stamps the start with the time
   of the request. To do:
   - Server: accept the ask up to about 2.5 s early (inside the 3 s count, when nothing can change the start any more)
     and stamp the puzzle's start at the intro's start plus `INTRO_MS`, through `moveTimedPhase`
     (`src/lib/data/rooms.server.ts` 374), which is guarded on the stamp. Keep the `round_started` event and
     `game_started` record that follow the move, once each.
   - Phone: keep the intro while the time is before the puzzle's start, let the second phone step in after about 1 s,
     read the room once about 700 ms before GO if no change has arrived, and hold GO behind a connecting state if there
     is still none.
   - A room will then be in `puzzle` with a start in the future. Check each reader of that phase:
     `src/components/tv/TvScreen.tsx` 230, 293 and 367, `src/lib/tv/tvShow.ts` 66, `src/lib/tv/tv.server.ts` 188,
     `src/lib/live/liveStandings.ts` 93 and 98, `src/lib/round/receipt.ts` 86, `src/lib/rated/rated.server.ts` 970 and
     987, `src/lib/duel/duel.functions.ts` 1122 and 1251. An answer sent before the start must earn no extra time.
   - This changes when a round starts on the server, so it needs Joe's yes and the round, clock and security room
     checks. The session on `claude/practice-flow-fixes-dec24` owns finding 2: see what it did first.

## First play of each game: what comes down before Ready

A game opened for the first time, with a full-speed processor and three pages open at once (one alone is quicker). "Round" is
code, art, first sounds and the deal that had arrived when Ready could be pressed, in KB. "Music" is what music had taken
from the same connection by then. A round never waited for its music to finish; music shared the line with what it did wait
for. Now music starts once the round's own files are in, and fades in over 1.2 s if the round is already on. No sound file
changed. Ready still waits up to 4 s for the game's first sounds, the existing rule that a first sound is never silent.

| Game | Round KB before | Music KB before | Ready s before | Round KB after | Music KB after | Ready s after |
|---|---:|---:|---:|---:|---:|---:|
| **Average** | **3,029** | **984** | **6.6** | **1,548** | **4** | **3.0** |
| Apex | 3,523 | 1,154 | 7.4 | 2,143 | 95 | 4.2 |
| Ascend | 2,732 | 694 | 5.7 | 1,141 | 0 | 2.4 |
| Ball Tracker | 2,832 | 829 | 6.0 | 1,271 | 0 | 2.7 |
| Ballpark | 2,741 | 637 | 5.7 | 1,148 | 0 | 2.2 |
| Blockzone | 3,322 | 1,332 | 7.5 | 1,771 | 0 | 3.3 |
| Blueprint | 2,684 | 636 | 5.8 | 1,091 | 0 | 2.1 |
| Bomb Defusal | 2,736 | 650 | 5.9 | 1,966 | 0 | 3.4 |
| Bonk | 3,390 | 1,271 | 7.3 | 1,941 | 0 | 3.3 |
| Box Six | 2,759 | 773 | 5.9 | 1,167 | 0 | 2.4 |
| Breaker | 3,329 | 1,329 | 7.4 | 1,821 | 0 | 3.7 |
| Charge & Bank | 3,263 | 1,188 | 7.1 | 1,682 | 0 | 3.1 |
| Checkout | 2,788 | 766 | 6.0 | 1,203 | 0 | 2.4 |
| Chroma Lines | 2,744 | 725 | 6.0 | 1,153 | 0 | 2.5 |
| Circuit Duel | 3,263 | 1,185 | 7.2 | 1,679 | 0 | 2.9 |
| Codebreaker | 2,685 | 587 | 5.5 | 1,091 | 0 | 2.3 |
| Colour Flood | 2,768 | 669 | 5.9 | 1,177 | 0 | 2.3 |
| Common Ground | 2,689 | 517 | 5.5 | 1,097 | 0 | 2.1 |
| Coral Pop | 3,358 | 1,191 | 7.4 | 1,938 | 0 | 3.6 |
| Counterweight | 2,773 | 708 | 5.8 | 1,184 | 0 | 2.4 |
| Crazy Golf | 3,392 | 1,250 | 7.6 | 1,940 | 18 | 3.6 |
| Crowns | 2,682 | 623 | 5.5 | 1,089 | 0 | 2.1 |
| Cue Ball | 3,432 | 1,241 | 7.5 | 1,890 | 0 | 3.6 |
| Curl Champ | 3,325 | 1,330 | 7.5 | 1,799 | 40 | 3.4 |
| Don’t Break the Chain | 2,753 | 659 | 5.7 | 1,166 | 0 | 2.7 |
| Double Take | 2,734 | 667 | 5.7 | 1,152 | 0 | 2.2 |
| Downhill | 3,255 | 1,289 | 7.6 | 1,786 | 27 | 3.4 |
| Exact | 2,743 | 688 | 5.9 | 1,149 | 0 | 2.2 |
| Fission | 3,311 | 1,351 | 7.5 | 1,821 | 0 | 3.4 |
| Five Hands | 3,466 | 1,252 | 7.7 | 2,792 | 0 | 4.8 |
| Flash | 2,731 | 621 | 5.5 | 1,145 | 0 | 2.2 |
| Flightpath | 3,316 | 1,263 | 7.5 | 1,878 | 0 | 3.4 |
| Forage | 2,771 | 760 | 6.1 | 1,180 | 0 | 2.4 |
| Free Cell | 3,458 | 1,216 | 7.6 | 2,016 | 0 | 3.5 |
| Gemstone | 3,388 | 1,264 | 7.4 | 1,844 | 0 | 3.5 |
| Gold Rush | 3,270 | 1,396 | 7.5 | 1,741 | 0 | 3.3 |
| Grappler | 3,363 | 1,324 | 7.5 | 2,373 | 0 | 4.1 |
| Gridlock | 2,809 | 778 | 6.0 | 1,217 | 0 | 2.4 |
| Hanoi | 2,829 | 754 | 6.3 | 1,237 | 0 | 2.9 |
| Heave | 2,744 | 686 | 6.2 | 1,943 | 0 | 3.4 |
| High Rise | 3,334 | 1,305 | 7.5 | 2,645 | 0 | 4.9 |
| Home Run | 3,317 | 1,311 | 7.6 | 1,924 | 147 | 3.9 |
| Hover | 3,314 | 1,336 | 7.5 | 1,816 | 0 | 3.4 |
| Hundred Metres | 2,731 | 706 | 5.6 | 1,138 | 0 | 2.2 |
| Integer Pyramid | 2,753 | 749 | 5.9 | 1,158 | 0 | 2.2 |
| Interlock | 2,768 | 763 | 6.3 | 1,174 | 0 | 3.8 |
| Iron Wall | 3,351 | 1,314 | 7.4 | 2,051 | 0 | 3.5 |
| Island Link | 2,797 | 817 | 6.0 | 1,204 | 0 | 2.3 |
| Kakuro | 2,737 | 754 | 6.0 | 1,144 | 0 | 2.2 |
| Labyrinth | 2,714 | 647 | 5.9 | 1,134 | 0 | 2.3 |
| Lamplighter | 2,732 | 659 | 5.7 | 1,138 | 0 | 2.2 |
| Landing Lights | 3,305 | 1,293 | 7.7 | 1,808 | 0 | 3.2 |
| Lightbender | 2,788 | 680 | 6.2 | 1,987 | 0 | 3.7 |
| Lookout | 2,760 | 751 | 5.8 | 1,166 | 0 | 2.4 |
| Loopline | 2,726 | 781 | 6.0 | 1,132 | 0 | 2.3 |
| Mahjong Solitaire | 3,413 | 1,269 | 7.6 | 1,923 | 0 | 3.6 |
| Matchmaker | 2,727 | 620 | 5.7 | 1,143 | 0 | 2.4 |
| Meteor | 3,311 | 1,332 | 7.4 | 1,804 | 0 | 3.4 |
| Minefield | 3,398 | 1,282 | 7.4 | 1,865 | 0 | 3.6 |
| Moon Climb | 3,361 | 1,323 | 7.4 | 1,832 | 0 | 3.3 |
| Mosaic | 2,763 | 889 | 6.3 | 1,960 | 0 | 3.8 |
| Night Shift | 3,321 | 1,285 | 7.6 | 1,742 | 0 | 3.5 |
| Nucleus | 2,763 | 713 | 5.9 | 1,174 | 0 | 4.0 |
| Orbit | 3,613 | 1,119 | 7.5 | 2,256 | 0 | 3.7 |
| Outpost | 3,264 | 1,182 | 7.3 | 1,694 | 0 | 3.2 |
| Pinball | 3,354 | 1,314 | 7.5 | 1,864 | 0 | 3.5 |
| Pipeline | 2,843 | 765 | 5.9 | 1,251 | 0 | 2.3 |
| Polypotions | 2,948 | 779 | 6.5 | 1,207 | 0 | 2.8 |
| Puck Rush | 3,264 | 1,178 | 7.1 | 1,685 | 0 | 3.1 |
| Pull! | 3,332 | 1,324 | 7.7 | 1,971 | 0 | 3.6 |
| Rainbow Bridge | 2,414 | 2,273 | 7.5 | 1,019 | 0 | 7.3 |
| Rally | 3,295 | 1,362 | 7.5 | 1,774 | 0 | 3.5 |
| Regions | 2,758 | 727 | 5.8 | 1,165 | 0 | 2.3 |
| Ringer | 3,318 | 1,289 | 7.6 | 1,769 | 0 | 3.3 |
| Roofbound | 3,349 | 1,314 | 7.4 | 1,966 | 0 | 3.5 |
| Round Trip | 2,685 | 609 | 5.6 | 1,093 | 0 | 2.1 |
| Roundabout | 2,767 | 813 | 5.9 | 1,173 | 0 | 2.4 |
| Rummy Rush | 3,492 | 1,194 | 7.4 | 1,944 | 0 | 3.3 |
| Safe Cracker | 2,805 | 729 | 6.1 | 1,214 | 0 | 2.7 |
| Shikaku | 2,733 | 646 | 5.7 | 1,139 | 0 | 2.2 |
| Skid | 2,790 | 899 | 6.6 | 1,198 | 0 | 2.5 |
| Slider | 2,743 | 678 | 6.4 | 1,151 | 0 | 3.3 |
| Slipstream | 3,309 | 1,332 | 7.6 | 1,805 | 0 | 3.4 |
| Snap | 2,682 | 668 | 5.7 | 1,088 | 0 | 2.2 |
| Spacewalk | 3,347 | 1,323 | 7.4 | 1,783 | 0 | 3.2 |
| Strikeout | 2,729 | 675 | 5.7 | 1,135 | 0 | 2.3 |
| Summit | 3,479 | 1,232 | 7.6 | 2,012 | 0 | 3.7 |
| Swapword | 2,762 | 732 | 5.9 | 1,164 | 0 | 2.3 |
| Swerve | 3,267 | 1,157 | 7.2 | 1,687 | 0 | 3.3 |
| Swish | 3,328 | 1,299 | 7.4 | 2,687 | 0 | 4.6 |
| Tempo | 3,291 | 1,320 | 7.4 | 1,777 | 0 | 3.4 |
| Tenfall | 3,371 | 1,296 | 7.5 | 1,954 | 0 | 3.3 |
| Tents and Trees | 2,735 | 727 | 5.7 | 1,142 | 0 | 2.2 |
| Tessellate | 2,744 | 749 | 5.9 | 1,151 | 0 | 2.2 |
| The Divide | 3,263 | 1,091 | 7.4 | 1,684 | 0 | 3.0 |
| The Reactor | 3,252 | 1,163 | 7.1 | 1,670 | 0 | 3.3 |
| The Storm | 3,265 | 1,153 | 7.2 | 1,686 | 0 | 3.1 |
| Three Cups | 2,680 | 536 | 5.4 | 1,088 | 0 | 2.0 |
| Tilt | 3,404 | 1,257 | 7.4 | 1,902 | 0 | 3.4 |
| Top Bins | 3,317 | 1,334 | 7.5 | 2,732 | 147 | 5.0 |
| Topsy-Turvy | 2,769 | 703 | 5.8 | 1,179 | 0 | 2.5 |
| Touchdown | 3,319 | 1,286 | 7.4 | 1,742 | 0 | 3.3 |
| Trail | 2,726 | 712 | 5.9 | 1,133 | 0 | 2.1 |
| Trio | 2,680 | 560 | 5.4 | 1,087 | 0 | 2.2 |
| True Colours | 2,687 | 589 | 5.7 | 1,095 | 0 | 2.1 |
| Turntable | 2,717 | 662 | 5.7 | 1,125 | 0 | 2.2 |
| Untangle | 2,681 | 573 | 5.7 | 1,089 | 0 | 2.0 |
| Vertigo | 3,265 | 1,225 | 7.3 | 1,690 | 0 | 3.3 |
| Wavefront | 3,344 | 1,327 | 7.4 | 1,958 | 0 | 3.5 |
| Word Thief | 2,685 | 593 | 5.5 | 1,092 | 0 | 2.2 |
