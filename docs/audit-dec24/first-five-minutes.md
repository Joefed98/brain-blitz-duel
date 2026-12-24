# Joulz, the first five minutes

**A friend’s link works while the lobby is open.** It took me to an invitation for the right room, with the code, player count and a suggested name. Join room and I agree put me beside Sam. No retyping, account form or detour through Home. A code alone took twice as many taps on site. Alone, I could start Gridlock with one tap but had to work out the objective under time pressure.

### Screenshot strips

Each link opens a full strip, read left to right. The room continues from the lobby in the next strip.

| Journey | 375 × 667 | 390 × 844 |
|---|---|---|
| Sent a code | [Enter code](code-375.jpg) | [Enter code](code-390.jpg) |
| Sent a link | [Open invitation](invite-375.jpg) | [Open invitation](invite-390.jpg) |
| In the room | [First two rounds](room-375.jpg) | [First two rounds](room-390.jpg) |
| Opened alone | [Gridlock](solo-375.jpg) | [Gridlock](solo-390.jpg) |

Also captured [the same invitation before and after start](late-375.jpg), [loading and interrupted play](load-375.jpg) and [Games, Compete, You and Daily](other-390.jpg).

I ran the real app at `de1baace9` on `claude/gameplay-batch-dec22` using the installed Chromium 156 with touch enabled. Each entry started with empty storage in a separate browser context. These are browser viewports, not physical phones. I used local Vite, PostgreSQL with the repository migrations, PostgREST and Supabase Auth. The room used polling without a Realtime service. I opened the invitation path `/duel/XHWW` on the local origin because the public domain would point to a different database. This tests routing and admission, not delivery through a messaging app.

Sam hosted. The two code players stayed for the game. I closed the two link guests after verifying their seats, which let me compare active and absent players. I tapped Ready and tried launches at 375, then let the timer start play without Ready and made no launches at 390. Both reached round two without tapping Continue. In solo play I tried four slides at 375 and opened help at 390. I let both clocks expire. The different boards are separate deals.

## Getting into a game

I counted taps from an actionable Home screen, including focusing a field and excluding keyboard characters, scrolling and the host’s actions. I kept the suggested names. Waiting for a countdown cost no taps.

| Route | What I did | Taps before play |
|---|---|---|
| Home alone | Play → Gridlock countdown | **1** |
| Friend’s code | Join → focus Room code → type four characters → Join → I agree → wait for host | **4** plus typing |
| Friend’s link | Open invitation → Join room → I agree → wait for host | **2** on site, **3** including opening the link |
| Practice timeout | Continue → Play again → new board | **2** |

Ready can shorten the room introduction if everyone taps it. It isn’t required. Neither path asked me to register, verify an email or grant a browser permission. An editable nickname was already supplied. I saw no returning player’s scores or stale room on a clean Home screen.

## What I saw, in order of impact

| Screen | What the player sees | Smallest useful change |
|---|---|---|
| 1 · Home → Gridlock | “A quick first game” goes straight to a countdown and a board with two marked cars, without telling me that both must be at their gates together. | Replace the subtitle with “Drag both marked cars to their matching gates together” and repeat it during the countdown. |
| 2 · Gridlock help | The rules are inside Game menu → How to play, where the clock keeps running while I read. | Put the first rule on the board before the clock starts and offer untimed help in solo practice. |
| 3 · Orbit introduction → play | “Circle to charge up, then tap to launch” sounds like a gesture, but the rocket circles on its own and tapping the next planet doesn’t aim it. | Show one launch with “Wait until the rocket points at the next planet, then tap anywhere.” |
| 4 · Orbit after a miss | I kept returning to the start with no instruction on what to change and finished with 27 missed flights. | After the first miss, show the launch direction and say “Try tapping earlier or later.” |
| 5 · Orbit result | The winner got 2/200 with 0/40 planets, and the other screen showed 0/200 with the same planet count, even though the goal was to reach the sun. | Explain “Nobody reached the sun. The furthest flight wins, even between planets.” |
| 6 · Round results → Standings | My 2 became 10, and a player who scored zero and two marked “No answer” all received 7 for joint second. | Show “2 game points → 1st → 10 room points” and “Tied players share the higher place” beside the results. |
| 7 · Gridlock timeout and Breakdown | Four moves left me with “0 of 2 cars lined up” but earned 9 points, and Breakdown only repeated “7 % of the way”. | Show “You reduced the shortest solution from 15 moves to 14” and explain that unfinished boards earn up to 130 for that reduction. |
| 8 · Gridlock timeout | The clock still reads 1 while the panel says “60 s of 60”, and Continue doesn’t say whether it starts another timed game. | End the clock at zero, add “Time’s up” and rename Continue to “See solution”. |
| 9 · Invitation after start | “Join the next one when the host plays again” leaves only Home, with no way to tell whether this link will work again. | Say “Ask Sam for the next room link” and offer a practice game while waiting. |
| Rooms after Home → Join | I already chose Join, but I land on “Create a room” above four empty boxes with no cursor. | On this route focus Room code and put the join action first, saving a tap. |
| Rooms → Join | Before I know whether my friend is there, I have to agree to 18+ beta terms covering public names, scores and data collection. | Reuse the invitation preview after the fourth character and show the age restriction before submission. |
| Beta terms from Rooms | My code disappears and the only offered decision is “I agree”, while the invitation offers “Not now” too. | Add the same Not now action and return to the filled form. |
| Room name | A made-up name sits above Create without saying it’s editable or that my friend will see it. | Label it “Your name in this room · change if you like”. |
| Invitation | I see the right code and headcount, but no host name to confirm I’ve found my friend. | Include the host’s room nickname on the preview. |
| Room lookup | The link briefly shows empty placeholders without the code or a visible explanation of what’s happening. | Show “Checking room XHWW” during lookup and keep the code visible on failure. |
| Lobby → Ready | “Waiting for Sam (host) to start” is clear, but five names become “0 of 3 ready” with no explanation of whose tap matters. | Label the count “3 connected” and the timer “Starts automatically, sooner if everyone is ready”. |
| Orbit instructions | “Course 150” and “Speed 50” leave me guessing whether I should rush or just get further. | Say “Distance earns up to 150. Reach the sun for a speed bonus up to 50.” |
| Orbit personal result | “Warming up”, “Slings” and “Missed” appear briefly before the room view takes over, with no explanation of a sling or how it differs from a crash. | Use “Missed planets” and “Moon boosts” and keep the personal result available from the player’s row. |
| Round results → round two | The winner’s replay starts by itself, then Continue counts down through results and standings before Codebreaker starts. | Keep Skip and the next-game preview, but say “Standings in …” and “Codebreaker in …” so waiting feels safe. |
| Gridlock board | “Par 15” and two arrow buttons appear before I know what counts as a move or whether undo costs points. | Use “Fewest moves 15” and label the controls “Undo” and “Reset” with a note that reversed slides don’t count. |
| Gridlock solution | The successful route plays first, so I need to choose Yours to find my own board and Play again gives me a different puzzle. | Label the views “Solution” and “Your attempt” and call the replay action “New puzzle”. |
| Gridlock reward | “First go” and 9/200 give me no star target, and the next countdown still says “No best yet”. | Show what qualifies as a best and the next star target beside the score. |
| Launch → Home | While the opening mark runs I can’t tell if the game is starting or waiting for me. | After a few seconds show “Loading games” and a retry option if startup stalls. |
| Practice loading | “Making a puzzle” gives me nothing to do, no way back inside the app and no indication that a long wait is unusual. | Show the game’s goal while it loads and offer Back after a short wait. |
| Home → Today | Daily Puzzle and Daily Arcade give round counts but leave the one-attempt limit and public name until the next screen. | Add “One try today” to both cards and keep the explanation before Play. |
| Games | “0 / 324”, empty stars and “8 moods” ask me to interpret a progress system before I know what earns one star. | Replace the empty total with a first-star target for the featured game and call the groups “collections”. |
| Compete | Ranked play and tournaments both say they open soon and the selected Rating board initially shows empty rows. | Start on an available Daily and defer Rating until ranked play opens. |
| You | I’m “Player” with a Guest badge and an invitation to save progress before I’ve made any. | Keep the device-save explanation and offer an account after the first result. |
| Interrupted Gridlock request | When I stopped the local server, the app suggested checking my signal and offered both Try again and Play Normal. | Say “Couldn’t load Gridlock” and offer a single Retry with the current difficulty. |
| Daily Puzzle | Play asks for beta agreement after showing a suggested leaderboard name and one attempt, but doesn’t say when the attempt is spent. | Tell me exactly when my attempt starts before I agree. |

### How the waits affected the session

On the successful cold development runs, my stopwatch from navigation through capturing Home read about 84 seconds at 375 and 29 seconds at 390. Play to the countdown took about 189 seconds on each. That leaves little of five minutes for the game. These timings include local compilation, simultaneous test sessions and capture overhead. They do not estimate production speed or a difference between screen sizes. I continued past five minutes to see the results. The interrupted request was a separate server restart. Daily also sat on “Loading the daily” during that run and opened on a fresh visit.

### What brought me back

**Solo** gave me a useful animated solution and one prominent Play again action after Continue. I took it twice across the two sessions. The new boards changed from par 15 to 10 and 13 to 14. A short tip tied to my previous move would make that next attempt more useful.

**With a friend**, the room carried me into Codebreaker automatically. The winner’s replay, exact places and named next game gave me reasons to stay. I could see who won before I could explain why. The lobby’s “points by place each round” helped once I saw the standings.

## Five changes for a stranger’s first session

1. Teach Gridlock’s two-car goal before the timer, with one example drag and untimed access to the rules.
2. Focus the code field from Join and confirm the room and host before asking for beta agreement.
3. Demonstrate one Orbit launch and give an aiming tip after the first miss.
4. Explain the result using the player’s actual attempt, including partial distance or moves saved, then show how place converts to room points.
5. Make the next action explicit at timeout, with “See solution”, “New puzzle” and a named countdown to the next room game.
