# The TV show: build notes

24 December 2026. Joe has passed [round 2](round-2/README.md) as the direction. These notes turn its pictures into something a build session can work from. No app code is in this folder.

**Hold on the look (25 December 2026):** Joe prefers Codex's cleaner layouts to round 2, so there is a [round 3](round-3/README.md), waiting for his view. If he passes it, the look, the stack scale, the puzzle box, the brilliant moment and the Captain's lines below all change. The data, phones, sound and decisions stay.

**In one line:** each player is a stack that rises as they score, Captain Joulz hosts, and the first version runs on today's data, with nothing needed from the live server.

- Facts about the app were read from `claude/gameplay-batch-dec22`, the branch this one sits on.
- Facts about the live server were read from `claude/live-server-stage1-dec24` at `68636c2b`.
- Nothing here has been seen on a real TV or phone, and nothing has been timed on one. Numbers marked **code** exist in the app today. Every other number is my proposal.

**Contents**

1. [What ships when](#1-what-ships-when)
2. [Rules that hold on every screen](#2-rules-that-hold-on-every-screen)
3. [The evening, screen by screen](#3-the-evening-screen-by-screen)
4. [Moves used more than once](#4-moves-used-more-than-once)
5. [Lighting](#5-lighting)
6. [Sound](#6-sound)
7. [2, 6 and 16 players](#7-2-6-and-16-players)
8. [A cheap TV](#8-a-cheap-tv)
9. [What I need from the show channel](#9-what-i-need-from-the-show-channel)
10. [Decisions](#10-decisions)
11. [Not drawn, wrong or missing](#11-not-drawn-wrong-or-missing)

---

## 1. What ships when

| Build | What it is | Needs |
|---|---|---|
| **1. The set** | Every main screen on the new set: waiting, line-up, title, live round, last ten, reveal, standings, dark final, winner. Stacks move in arcade rounds. The Captain in captions. The winner's replay inside the reveal | Today's `tvViewFn`, `tvCardsFn`, `tvReplayFn` and live topic. Nothing from the live server. Three small app changes: tell phones a TV is on even when it's muted, let only the host skip (decision 9), and stop the phones giving away the result (decision 3a) |
| **2. The show channel** | Scores and phases as they happen, boxes that fill in puzzles, the brilliant moment, the sofa, the right pairing direction | Section 9 |
| **3. Pictures** | Live game pictures, head-to-head tables, the best moment on its own screen, the interval | The channel, plus the hold-back rule on the server |
| **4. Party Night** | The vote, teams and the strip under a party game | The party games themselves |

### The round 2 extras

| Extra | First build? | Why |
|---|---|---|
| 1. Walk-ons | **Leave out** | The room gives the line-up 6 seconds (**code**). Six walk-ons need 18. Every celebration also has to be redrawn at TV size. The line-up already shows everyone's card |
| 2. Dressed stacks | **Leave out** | A number has to stay readable over every card art in the shop, and nobody has checked them all. The winner's screen shows the top three's cards anyway. In build 2, dress the standings. Never dress stacks in play |
| 3. The sofa joins in | **Leave out** | It needs the channel, a limit on each sender, and a decision on who counts as the sofa |
| 4. Stories | **Keep two: the streak and the rivalry** | Both can be worked out from tonight's stored scores. The TV remembers each round as it goes, and one that joined late skips the story. "Leads the series 7 to 5" and "Jo's best game" need history the TV isn't sent, so they wait |
| 5. The interval | **Leave out** | There is no slot for it in the room's timing, and it slows the evening. It also needs pictures |
| 6. The ending | **Keep the awards the app already has. Leave out awards for all, the poster and one-tap "same again"** | The app has four awards (Perfectionist, Fastest Finger, Comeback Kid, So Close). A different one for each of 16 players is new work. So is the poster. Today the host's Play again does the job |
| 7. Light and sound | **Keep the lighting. Keep the sound without a crowd** | The light is what makes one set feel like five places, and it's a colour and a fade. The crowd breaks a standing rule: see decision 1 |
| 8. The tie-break | **Leave out** | It changes who wins, needs a new game phase, and will be rare |
| The final, lit | **Leave out** | It's a Party room setting, and it needs pictures |

---

## 2. Rules that hold on every screen

1. **The stage is 1920 × 1080, scaled whole** (**code**, `TV_STAGE_W`). A 720p screen shows the same picture smaller. Nothing is under 28 px at 1080p.
2. **Phones and TV start each beat from the server's `phaseStartedAtMs`**, not from when a message arrives. A TV that joins a beat late shows where the beat has got to. It never plays the start again.
3. **The news lands in the first 3 seconds.** Results and standings end early once everyone taps Continue or the host taps Next (**code**), so anything after 3 seconds must be safe to lose.
4. **One thing moves at a time.** The stacks move, then the words, then the Captain.
5. **Never on the TV:** an answer, a puzzle someone is still solving, points in a live puzzle, chat, settings, anything about an account. The underdog's three games stay face down.
6. **Hidden players stay hidden.** `tvCardsFn` already sends no card for an under-18 or anyone who opted out. They get their colour and their initial everywhere, including the winner's screen, a walk-on, an award and the poster.
7. **The stored score wins.** Live numbers are only for show. At the reveal the stack takes the stored score. If it's lower than the live one, the stack drops to it quietly: no sound, no line.
8. **In build 1 phones keep today's screens.** The "Look up" screens below are build 2, except the one fix in 3.11. A phone already learns that a TV is on, but only if the TV's sound is on (**code**, `tvAttachedFor`). It needs to know either way.
9. **Nobody is laughed at.** No sound, light or line for a mistake, a fall in the order or last place.
10. **Reduced motion:** keep every colour and number, drop every slide and drift, and use the 600 ms cross-fade alone, as now (**code**).
11. **Rated and tournament rooms show no live scores** (**code**). They get the puzzle layout for every round: empty boxes, and a tick when someone's home.

### How a stack is built

| Part | Rule |
|---|---|
| Foot number | The running total, live score included, so number and height always agree |
| Height | Worked out from the total, with the gaps stretched. **Fix the scale when the round starts** and hold it to the end: the bottom is just under last place's total, the top is first place's total plus 200. Otherwise a stack would shrink when somebody else scored |
| Block on top | This round. `+148` in an arcade round, a clear box in a puzzle |
| Coin | The player's avatar in their colour. If it's missing, their initial |
| Name | Under the stack, always in the player's own colour. Lit as a tag when they're on air |
| Colour | `PLAYER_COLOURS` (**code**), body graded darker towards the foot. The 32 run from near-white to deep blue, so check the number on every one |
| Order | Fixed for the whole live round. It changes only at the standings |

In a **Placings** room the total is points by place, 15 a round at most, so a live `+148` means nothing there. There the block shows the place points a player would get if the round ended now, so it can shrink (decision 8). The TV works that out from the live scores it already gets. In a puzzle the box stays clear, as in any other room.

### Where things sit

The scripts that drew the frames hold every position: `source/d.mjs` (the twelve and the key screens), `source/e.mjs` (the extras) and `source/lib2.mjs` (the set, the stack, the Captain). The main ones, in stage pixels:

| | 2 players | 3 to 8 (drawn at 6) | 9 to 16 (drawn at 16) |
|---|---|---|---|
| Stack width, live | At each edge | 126, one every 163 | About 70, one every 84 to 93 |
| Floor line | 900 | 900 | 880, names on two lines |
| Pictures, live | Two, 500 × 760 | Two, 390 × 760 | One, 420 × 740 |
| Totals, live | Biggest | 42 px | 28 px |

At 7 and 8 players the 163 step doesn't leave room for two pictures. Narrow it to 126, or drop to one picture. I'd drop to one.

---

## 3. The evening, screen by screen

How to read each block:

- **Room phase** is the app's own phase and its length today.
- **Needs** says what the TV must be sent. *Now* means today's TV already gets it.
- **Fresh** is the longest gap between it happening and the room seeing it.
- **Motion** times run from the start of the beat, in milliseconds.

Today's TV asks every 2 seconds, and again 150 ms after a phase is due (**code**), so in build 1 a beat usually starts close to on time, and up to 2 seconds late when a phase ends early.

### 3.1 Pairing

![Pairing](key/1080/pair.webp)

*Drawn in round 1, on round 1's set. Rebuild it on the round 2 set. The next picture is [paired](key/1080/paired.webp).*

| | |
|---|---|
| **Room phase** | None: the TV has no room yet |
| **Needs** | Build 1: nothing new. **Today it runs the other way round:** the phone shows a code and someone types it on the TV with a remote. The picture needs the TV to be given its own code, a new one every 10 minutes, and told when a host claims it |
| **Fresh** | 1 s from tapping Connect to the TV changing |
| **Phones** | Host: [Connect a TV](phones/p01_connect.webp), six boxes for the code. Everyone else sees nothing |
| **Motion** | Code drops in one letter at a time, 60 apart. On pairing: 600 cross-fade to the room, and the Captain walks on at 700 |
| **Sound** | Browsers play nothing until somebody taps. Keep today's Sound on button on this screen, big enough for a remote |

### 3.2 Waiting for players

![Waiting](round-2/frames/01-waiting.webp)

[2](round-2/key/lobby2.webp) · [6](round-2/key/lobby6.webp) · [16](round-2/key/lobby16.webp) players

| | |
|---|---|
| **Room phase** | `waiting`, then a 3 s countdown. No limit on waiting |
| **Needs** | *Now:* names, colours, cards, room code. *New:* who has tapped ready |
| **Fresh** | 1 s to light a stack. 2 s is fine in build 1 |
| **Phones** | Host: [who's ready, and the controls](phones/p02_host.webp). Everyone: [that's you up there](phones/p03_ready.webp), with their colour and I'm ready |
| **Motion** | Arrival: stack rises 420, coin drops 340 at 200, name fades 160 at 400. Several at once: 120 apart. Ready: the stack goes from half light to full over 300. The Captain has his back to us and turns when the last player is ready: a 200 cross-fade between two poses |
| **If it's a long wait** | The light drifts across the wall, 40 seconds a pass. The Captain says one line a minute at most |

### 3.3 Walk-ons · *not in the first build*

![Walk-on](round-2/extras/walk1.webp)

[Another](round-2/extras/walk2.webp)

| | |
|---|---|
| **Room phase** | A new one, between the lobby and `starting`. 3 s a player up to eight, then four at a time: 24 s at most |
| **Needs** | Running order, each player's card, frame, name colour and celebration, and one line of history |
| **Fresh** | All of it before the first walk-on starts. Phase changes within 250 ms |
| **Phones** | The player who's on: "You're on", full screen in their colour, one buzz. Everyone else: "Look up". The host has Skip |
| **Motion** | Per player: art wipes in 300, card rises 420 at 100, name lands 340 at 400, celebration 700 to 2,400, out 200 at 2,800 |
| **When** | The first show of the night only |

### 3.4 The line-up

![Line-up](round-2/frames/02-line-up.webp)

[2](round-2/key/line2.webp) · [6](round-2/key/line6.webp) · [16](round-2/key/line16.webp) players

| | |
|---|---|
| **Room phase** | `starting`, 6.0 s (**code**) |
| **Needs** | *Now:* cards, names, tiers. *Later:* the "7 to 5" on the two-player screen |
| **Fresh** | Cards loaded during the lobby. Nothing changes during the beat |
| **Phones** | "Look up". No second copy of the line-up |
| **Motion** | Title at 100, then a card every 80 from 520, each 360 long, fading out at 5,650 (all **code**, `LINEUP`). Sixteen are all up by 2,080. The Captain's line at 2,600 |

### 3.5 The round title, and the wait for ready

![Round title](round-2/frames/03-title.webp)

[A puzzle's title](round-2/key/title-puzzle.webp) · [the count-in, from round 1](key/1080/count.webp)

| | |
|---|---|
| **Room phase** | `round_title`, 3.0 s, then `intro`, up to 33 s: 30 to tap ready and a 3 s count (**code**) |
| **Needs** | *Now:* round, category, start and end. **The game's name arrives only when `intro` begins**, 3 seconds after the title starts. *New:* who's still reading the rules. *Later:* the "one to watch" line |
| **Fresh** | 250 ms for the phase. 1 s for who's ready |
| **Phones** | The rules and Ready, as now. Build 2 adds [Call it](phones/p04_call.webp): pick who takes this one, for bragging only |
| **Motion** | In `round_title`: the wall takes the category's colour over 600, the round number lands at 200. As `intro` opens: the picture wipes in from the right 420, the name lands 340 at 200, the goal line fades 160 at 600, the Captain raises his arm at 900. Then hold. Count-in: each number 340 in, hold, 120 out |
| **Watch out** | The frame shows everything at once, but the room can't: the name is held back on purpose until phones have it. Either split the beat as above, or let the TV have the name at the title. See decision 6 |

### 3.6 The live round: an arcade game

![Live round](round-2/frames/04-live.webp)

[2](round-2/key/live2.webp) · [6](round-2/key/live6.webp) · [16](round-2/key/live16.webp) players

| | |
|---|---|
| **Room phase** | `puzzle`, for the game's own time |
| **Needs** | *Now:* live scores for arcade games that send one, the clock, who has finished. *New:* the last live score of a player who has finished. *Build 3:* the pictures |
| **Fresh** | Scores 500 ms. Finished 500 ms. Clock from the server's time, no messages |
| **Today** | Each phone sends 1 score a second with up to 4 players, about 0.7 with 6 and 0.25 with 16 (**code**, `liveHz`). So at 16 a stack moves once every 4 seconds |
| **Phones** | [Only the game](phones/p05_play.webp). Players who have finished can look up, or [cheer](phones/p06_cheer.webp) in build 2 |
| **Motion** | Rise: 400 on the channel, 800 on today's slower feed. The number counts with it. A new score during a rise carries on from where it is, never from the start. Flare: 120 up, 600 down, at most once a second a stack. Picture cut: instant, with the name tag lighting over 120. A picture stays at least 5 s |
| **Without pictures** | Build 1 has none. Spread the stacks across the whole width, as the puzzle screen does |

### 3.7 The live round: a puzzle

![Puzzle](round-2/key/puz6.webp)

[2](round-2/key/puz2.webp) · [6](round-2/key/puz6.webp) · [16](round-2/key/puz16.webp) players

| | |
|---|---|
| **Room phase** | `puzzle` |
| **Needs** | *Now:* who has finished. *New:* how far along each player is, 0 to 100, and the order they finished |
| **Fresh** | Progress 1 s. Finished 500 ms |
| **Today** | No puzzle sends its progress. Each one has to say what "half done" means, and some can't honestly say it |
| **Build 1** | Boxes stay clear, then fill and tick when the player's home. That already works on today's data |
| **Phones** | Only the puzzle |
| **Motion** | Fill rises 600. Home: fill 300, tick lands 340, the stack flares once. Headline changes ("Priya's home") by a 200 cross-fade |
| **Never** | Points, or a picture of anyone's board |

### 3.8 The live round: head to head · *build 3*

![Head to head](round-2/key/h2h6.webp)

[2](round-2/key/h2h2.webp) · [6](round-2/key/h2h6.webp) · [16](round-2/key/h2h16.webp) players

| | |
|---|---|
| **Room phase** | `puzzle` |
| **Needs** | Who plays whom, points at every table, and the game itself for the tables on show |
| **Fresh** | Points 300 ms. Picture: whatever the live server gives a watcher, today about 150 ms behind play |
| **Phones** | Only the match. A player whose match is over can cheer |
| **Motion** | A goal fills one fifth of the box: 300, with a flare. A big table swaps by an instant cut, never while a point is being scored. "Match point" fades in over 160 and stays |
| **At 16** | One big table and seven small duels, numbers only. The big one goes to the closest match, and moves when that match ends |
| **Odd numbers** | Somebody sits out, or plays a stand-in. That's the live server's "who meets whom", and it isn't settled there yet |

### 3.9 Somebody does something brilliant · *build 2*

![Brilliant](round-2/frames/05-brilliant.webp)

| | |
|---|---|
| **Room phase** | `puzzle`. A 5 s cut away from the live screen |
| **Needs** | A trigger, and every player's live totals since the round began |
| **What counts** | A climb of two places or more, a new leader, or the best score anyone in the room has had in this game |
| **Fresh** | 1 s from the climb to the cut |
| **Limits** | Twice a round at most, 15 s apart, never in the last ten seconds, never in a puzzle |
| **Phones** | Only the game. The player isn't told: they're busy |
| **Motion** | Instant cut. Lines draw left to right 900. The climber's line thickens 200 at 900. Headline lands 340 at 700. Beam on their stack 300 at 900. Captain's line at 1,400. Cut back at 5,000 |
| **Watch out** | Here the stacks stand in order of score so the lines can meet them. That's a separate shot, so cut to it. Don't slide the live stacks into this order |

### 3.10 The last ten seconds

![Last ten](round-2/frames/06-last-ten.webp)

| | |
|---|---|
| **Room phase** | The end of `puzzle` |
| **Needs** | *Now:* clock, finished, live scores |
| **Fresh** | The clock never waits for a message. Finished 500 ms |
| **Phones** | The game's own last ten |
| **Motion** | At ten: the wall goes red over 600 and the Captain's line goes. Each number lands 200, holds, goes 120. The wall pulses once a second, 15% brighter for 200. A finished stack dims over 300. At zero: everything holds still for 400 |
| **Differs from the picture** | It shows four games at once. Build it with two at most, and one on a cheap TV: four live games is the heaviest screen in the show at the worst moment to stutter |

### 3.11 Time's up, while phones show the answer

*No round 2 picture. I missed this one: see section 11.*

| | |
|---|---|
| **Room phase** | `reveal`, 10.5 s for arcade games and 9 s for everything else (**code**) |
| **What happens today** | Phones open on "Your run", then slide to "Room", which shows who's ahead. The TV gets no scores until the next phase, because a slow phone can still hand in an answer. **So with three or more players the phones give away the result before the TV does** |
| **Build 1** | The set stays as it was at zero, the wall light comes back over 600, the Captain walks on and says one line. Words: "Time" and "Your answer's on your phone". Every stack is in, none has moved. **Phones stay on "Your run"** and don't slide to "Room" while a TV is attached (decision 3a) |
| **Build 2** | Let the TV reveal the round *here*. Phones show Your run, then "Look up" instead of sliding to Room. The TV lands the blocks from 4.5 s, which frees the next 8 s for the best moment. No phase gets longer. See decision 3b |
| **Needs, build 2** | The round's stored scores as soon as every player's result is stored, or at 4 s, whichever is later |

### 3.12 The reveal

![Reveal](round-2/frames/07-reveal.webp)

[2](round-2/key/reveal2.webp) · [6](round-2/key/reveal6.webp) · [16](round-2/key/reveal16.webp) players

| | |
|---|---|
| **Room phase** | `result`, up to 8 s (**code**). In build 2, the second half of `reveal` |
| **Needs** | *Now:* stored round scores in order, and the winner's replay |
| **Fresh** | 250 ms for the phase. Scores must arrive with it, not after |
| **Phones** | [Your own numbers](phones/p07_round.webp): round, place, how far to the next player. They wait until the TV has landed the winner's block |
| **Motion** | 0: this round's blocks lift off, 300. 600: they come back with the stored score, lowest round first, each 340 with a 2 px settle and never a bounce. Gap between them: 500 for 2 players, 260 for 6, 90 for 16. Then 400 of nothing, then the winner's. Six are down by 2,650, sixteen by 2,700. Winner's beam 300, headline lands 340. Captain's line at 3,000 |
| **The picture** | The app already replays the round winner's run at this moment in rooms of up to eight (**code**, `tvReplayFn`, `TV_REPLAY_UPTO`). Put it in the picture box. That covers most of the best-moment beat in build 1 |
| **Nobody scored** | No winner, no beam, no picture. "Nobody got that one" and straight on |

### 3.13 The best moment · *build 3*

![Best moment](round-2/frames/08-replay.webp)

| | |
|---|---|
| **Room phase** | `result`, once the reveal has moved into `reveal` |
| **Needs** | One stored run, the moment's tick, and a line saying what it was |
| **Fresh** | Loaded before the beat starts. If it isn't ready, skip the beat |
| **What exists** | `src/lib/replay/moments.ts` already weighs moments for about 50 arcade games, and the replay path is there. Only the round winner's run is read today, and few of those moments are near misses. "Under the gate as it closed, 0.2 s to spare" isn't something Vertigo reports |
| **Phones** | "Look up" |
| **Motion** | Before, now and after slide in 420. Plays at half speed for 4 s. The caption lands on the moment itself. The Captain applauds at the end, a 200 cross-fade |
| **Limits** | Only when a moment is worth it, and at most every other round |

### 3.14 The interval · *not in the first build*

![Interval](round-2/extras/int1.webp)

[Biggest climb](round-2/extras/int2.webp) · [closest call](round-2/extras/int3.webp)

| | |
|---|---|
| **Room phase** | A new one, 10 s, once, after the middle round. Rooms of four rounds or more |
| **Needs** | Three awards worked out from the rounds so far, and a still or a run for each |
| **Fresh** | Ready before it starts |
| **Phones** | "Look up", or a chance to put the kettle on. The host has Skip |
| **Motion** | Three pictures, 3.2 s each. Each wipes across 420, name lands 340 at 200, number counts 600 at 500 |
| **Limits** | Never in the same break as the best moment |

### 3.15 Standings

![Standings](round-2/frames/09-standings.webp)

[2](round-2/key/stand2.webp) · [6](round-2/key/stand6.webp) · [16](round-2/key/stand16.webp) players · dressed, for build 2: [standings](round-2/extras/ownstand.webp)

| | |
|---|---|
| **Room phase** | `standings`, up to 10 s (**code**) |
| **Needs** | *Now:* totals, places, last round's places |
| **Fresh** | 250 ms for the phase, with the totals in the same message |
| **Phones** | Your place and the gap to the next player, and Continue |
| **Motion** | 0: blocks melt into their stacks, leaving a thin line, 400. 700: every stack slides to its new place at once, 420. 1,300: place numbers fade in, last to first, 60 apart. 1,500: climb arrows, 160. 1,800: the gap counts up, 600. 2,600: the Captain's line. 3,200: a story, if there is one |
| **Stories** | [Rivalry](round-2/extras/story1.webp), [streak](round-2/extras/story2.webp), [a best game coming next](round-2/extras/story3.webp). One a phase at most. The streak shows at the reveal, the rivalry here, the best game at the title |
| **Nobody moved** | Skip the slide and go straight to the numbers |

### 3.16 The twist: underdog's pick · *when the app switches it on*

![Twist](round-2/frames/10-twist.webp)

| | |
|---|---|
| **Room phase** | Its own: 10 s to choose, then 5.2 s for the wheel and the hold (**code**). It's built and switched off (`ROOM_FORMATS_ON` is false), and the TV doesn't know about it |
| **Needs** | Who is choosing, the three categories, the seconds left, then the choice. **Never the three games** |
| **Fresh** | 250 ms from the tap to the card turning |
| **Phones** | The chooser: [three cards](phones/p08_pick.webp). Everyone else: "Look up. Shout if you like" |
| **Motion** | Beam on the underdog 600. Cards turn face down one by one, 340 each, 120 apart. Chosen: the other two drop away 200, the chosen one grows 420 and turns 340 |
| **Without it** | Go from the standings to the final's title |

### 3.17 The dark final

![Dark final](round-2/frames/11-final.webp)

[2](round-2/key/final2.webp) · [6](round-2/key/final6.webp) · [16](round-2/key/final16.webp) players · [lit, for a Party room later](round-2/extras/lit.webp)

| | |
|---|---|
| **Room phase** | `puzzle` in the last round, then `reveal`, then `result` for 3.5 s (**code**). Nobody's score is out until the winner is announced |
| **Needs** | *Now:* the clock and who has finished. **Nothing else may be sent**, not even an order that hints at a score |
| **Fresh** | Finished 500 ms |
| **Phones** | The game. Then [your score, and keep a straight face](phones/p09_home.webp) |
| **Motion** | Lights go out over 1,200 as the clock starts. All stacks go to one height, so the order of the night isn't a clue. The Captain's one line at 1,500. Home: that stack lights 300 and its tick lands 340. When everyone's in, hold for a second. "Scores are in", 160 |
| **Order of ticks** | Showing who finishes when is allowed today, and it's most of the fun |

### 3.18 The tie-break · *not in the first build*

![Tie-break](round-2/extras/tie.webp)

| | |
|---|---|
| **Room phase** | New. About 30 s, only if first place is level |
| **Needs** | A rule change, a short game with a fair sudden end, and backing taps from everyone else |
| **Fresh** | 300 ms for each shot. Backing 1 s |
| **Phones** | The two: the game. Everyone else: pick a side |
| **Motion** | Two beams 600. The others' stacks slide to the side they back, 420. A miss: that beam goes out, 300 |
| **Until then** | Level scores are split by total time, as now. The winner's screen says so: "Level on points. Sam was quicker" |

### 3.19 The winner

![Winner](round-2/frames/12-winner.webp)

[2](round-2/key/win2.webp) · [6](round-2/key/win6.webp) · [16](round-2/key/win16.webp) players

| | |
|---|---|
| **Room phase** | `winner_reveal`: 6.3 s for 2 players, 9.55 s for 6, 10 s for 16, and a second more if it's close (**code**) |
| **Needs** | *Now:* final standings and cards |
| **Fresh** | 250 ms for the phase. All the scores must be on the TV before the count starts |
| **Phones** | "Look up" until the name drops, then [their own result](phones/p12_win.webp) |
| **Motion** | **Keep the app's timing (`scenePlan`), and draw it as stacks.** For six: fourth and below rise in turn, 450 each. The top three's places appear, 900. Third rises and is named, 1,000. The top two rise together, both unnamed, 2,000, or 3,000 if it's close. Second stops. First goes on for 700. Silence for 1,000. The winner's card drops 340 and the wall goes gold over 2,000. Second is named 1,400 later. Confetti for 4 s, then still |
| **Differs from the picture** | The picture is the last moment of this. Until the name drops, the top two are plain grey stacks, or their colours would give it away |

### 3.20 The ending

![Awards](round-2/extras/awards.webp)

[The poster](round-2/extras/poster.webp) · [on the phones](round-2/extras/phones.webp)

| | |
|---|---|
| **Room phase** | `finished`. No time limit |
| **Needs** | *Now:* the four awards the app has. *Later:* one for everybody, the poster, who has tapped Same again |
| **Fresh** | 1 s for each "same again" |
| **Phones** | Build 1: the results and Play again, as now. Later: your award, the poster to save or share, Same again |
| **Motion** | The winner holds for 6 s. Awards come up one every 400, last place first. Sixteen take two screens of eight, 8 s each. Then the poster drops 340 and stays. Each player who's in lights up, 300 |
| **It ends when** | Everybody's in and it starts again, or the host closes the room. After ten minutes the light drops to the waiting level |

### 3.21 If the TV drops, or there isn't one

![TV lost](key/1080/lost.webp)

| | |
|---|---|
| **TV can't reach the room** | It holds the last picture for 10 s, then shows this and keeps trying |
| **Room loses the TV** | After 10 s without hearing from it (**code**), phones take back their own sounds and show the [title](phones/p10_lost.webp), [standings](phones/p11_stand.webp) and [winner](phones/p12_win.webp) themselves. Nobody has to tap anything |
| **Mid-round** | Nothing changes on a phone that's playing. Not even a message |
| **TV comes back** | Within 10 s: it carries on from the beat the room is on. Later than that: it takes over at the next round title, as the picture says, and phones go quiet again |

---

## 4. Moves used more than once

Use the app's own easing: `--jz-ease` for anything arriving, `--jz-ease-out` for anything leaving. Nothing bounces: a landing goes 2 px past and settles (**code**, `SHOW_SETTLE_PX`).

| Move | Length, ms | From |
|---|---|---|
| Change of beat, cross-fade | 600 | **code** `TV_MOMENT_FADE_MS` |
| Slide | 420 | **code** `SHOW_SLIDE_MS` |
| Drop and land | 340 | **code** `SHOW_DROP_MS` |
| Words fade in, out | 160, 120 | new |
| Number counting, small | 600 | **code** `--jz-dur-count` |
| Stack rising in play | 400 (800 on today's feed) | new |
| Flare | 120 up, 600 down | new |
| Beam on a stack | 300 | new |
| Captain changes pose | 200 cross-fade between stills | new |
| Captain walks on | 420 slide, then the line 200 later | new |
| His visor while he talks | Two levels, following the recording's loudness. Steady if there's no voice | new |
| Wall changes colour | 600. Lights out 1,200. Gold 2,000 | new |

Only move and fade things: `transform` and `opacity`. A stack's rise is its body sliding up behind the floor line, not its height changing.

---

## 5. Lighting

![Lighting plan](round-2/extras/light.webp)

| Beat | Wall | Stacks | Moves |
|---|---|---|---|
| Waiting | Slate, low | Half light until ready, then full | A slow drift, 40 s a pass |
| Line-up | Slate, a beam in each player's colour | Full | Beams come up with the cards |
| Title | The category's colour | Not on stage | One change, 600 |
| Live | The category's colour, steady | Brightest thing on screen, with the pictures | A flare when a stack scores |
| Last ten | Red, about 40% darker | Finished ones dim | One pulse a second |
| Reveal | The category's colour | The winner's in a white beam, the rest a step down | The beam |
| Standings | Slate, a little brighter | Full. First place in a soft gold beam | Still |
| Twist | Slate, down by half | Only the underdog's | The beam |
| Dark final | About 80% darker | Out, until each player's home | A stack lighting |
| Winner | Gold, the only time all night | First in the one gold beam | Up in 2 s, then still |

- **Set colours:** wall `#33415F` to `#28344F` to `#1F2A43`, floor `#26324E` to `#171F33`. That's the app's shared slate, one step lighter. Make them tokens before building: `design-lint` won't take loose colours.
- **Gold** is for first place and the winner only, as DESIGN.md says.
- **Safety:** nothing flashes more than once a second, anywhere.
- **Cost:** every light is a coloured layer that fades. No blur that has to be worked out on each frame.

---

## 6. Sound

![Sound plan](round-2/extras/sound.webp)

The TV already takes over the room's music, voices and room sounds from the phones once somebody taps Sound on. A phone keeps its own game's sounds (**code**, `tvSoundGate.ts`).

| Beat | Music | Sting | The Captain | Quiet on purpose |
|---|---|---|---|---|
| Waiting | `lobby_loop` | `player_joined` | One line a minute | |
| Line-up | `music_prepare` | `room.prepare` | One | |
| Title | `music_round_title`, then `intro_loop` | `room.round.N` | One | The count-in |
| Live | The game's own | None | Two at most | |
| Brilliant | Carries on | Climb: **new** | One | |
| Last ten | Fades out over 600 | `warning_tick` | None | **Only the clock** |
| Time's up | `music_reveal` | None | One | |
| Reveal | `standings_loop`, low | Block landing: **new**. Round's winner: `round_won` | None if he has just spoken | 400 ms before the winner's block |
| Best moment | None | None | He applauds, silently | **Nothing at all** |
| Standings | `standings_loop` | First place: **new**, only if the leader changed | One | |
| Dark final | Wind: **new** | None. A soft tick when a player's home | One, at the start | **Everything but the wind** |
| Winner | `music_winner`, then `podium_loop` | `room.winner` | One | **1 s before the name** |

- **New sounds to make:** climb, block landing, first place, wind, and a soft tick for home. Under a second each, apart from the wind. The rest exist.
- **The sheet draws low music under the last ten seconds and the words say only the clock.** Go with the words.
- **The final has its own fast music today** (`music_final_round`). On the TV the wind replaces it, and with the TV's sound on, the phones leave the music to the TV.
- **Rules for his lines:** no names, no numbers, five a round at most, never two within 20 seconds (**code**, `COMMENTARY_GAP_MS`), never the same one twice in a room until its set has run out. The triggers are in [host.md](host.md).
- **Captions always show**, with or without a voice. They go up 200 before he speaks and stay for at least 2.5 s.

**A correction.** Round 1 said the app's 28 commentary lines have no recordings. That's wrong: 25 have been recorded since 5 December and three haven't. They're in the announcer's voice, not a Captain's, so they can't simply become his. The TV also plays the announcer's calls today: "Prepare to duel", the round number, "Time's up" and "The winner is". See decision 2.

**The crowd.** The plan has a crowd of about thirty. Joe's rule of 5 December took crowd sounds out of rooms (`docs/sound-cues/joe-sound-list.md`), and the round 2 brief asked for one. I missed that when I drew it. The first build has no crowd. See decision 1.

---

## 7. 2, 6 and 16 players

| | 2 | 3 to 8 | 9 to 16 |
|---|---|---|---|
| **Live stacks** | One at each edge, wide | Left half | Three quarters, thin |
| **On a stack** | Total, `+N`, name | Total, `+N`, name | Total and name only. Names on two levels |
| **Live pictures** | Two | Two, or one at 7 and 8 | One, moving round |
| **Who gets a picture** | Both, always | The two best stories: whoever's scoring, whoever's close | Whoever just climbed. If nobody did, the leader |
| **In the middle** | The gap in points | Nothing | Nothing |
| **Puzzle** | Two big stacks and the gap | Full width | Full width, tick only, no "Home" |
| **Head to head** | One table | Up to three tables. Two big at 7 and 8 | One big, seven small |
| **Reveal** | Loser's block, then the winner's | One by one, 260 apart | One by one, 90 apart |
| **Winner's replay** | Yes | Yes | No: `TV_REPLAY_UPTO` is 8 |
| **Standings** | The gap, very large | The gap, large | The gap as a headline |
| **Winner** | Two cards | Three cards, the rest as stacks | Three cards, thirteen small stacks |
| **Walk-ons, later** | 6 s | 9 to 24 s | Four at a time, 9 to 12 s |
| **Awards, later** | One screen | One screen | Two screens of up to eight |

- **Somebody leaves:** their stack dims and keeps its place and its number until the standings. Then it goes to the end with "Left".
- **Somebody's away:** the coin dims after 15 s (**code**, `DISCONNECT_MS`). No words, no sound.
- **Two players level on points** stand at the same height and share the place number.
- **Knockout rooms:** a player who's out keeps a low stack at the end, unlit, with "Out in round 3". Not drawn.
- **Long names** take two lines, never "…". The longest I drew is Bartholomew_Smit at 16 players. It fits at 28 px in narrow letters.
- **Fewer than two on stage:** the show waits on 3.2.

---

## 8. A cheap TV

### First problem: the browser, not the speed

The app is styled with Tailwind 4, which [needs Chrome 111 or newer](https://tailwindcss.com/docs/compatibility). The browser built into a TV is often older, and is usually fixed for the life of the set:

| Model year | Samsung ([its own table](https://developer.samsung.com/smarttv/develop/specifications/web-engine-specifications.html)) | LG ([its own table](https://webostv.developer.lge.com/develop/specifications/web-api-and-web-engine)) |
|---|---|---|
| 2021 | Chrome 76 | 79 |
| 2022 | 85 | 87 |
| 2023 | 94 | 94 |
| 2024 | 108 | 108 |
| 2025 | 120 | I couldn't find it |

So **most built-in TV browsers in people's homes are below what the app asks for**. Some of it may still draw. I haven't tried one.

**What I'd do:** build the show as its own light page with its own plain stylesheet. Don't use layers, `color-mix()`, `:has()` or container queries, and have the build output code for Chrome 85. The set is flat shapes, so it doesn't need them. Until that's proved, promise "a laptop on a cable, or a streaming stick with an up-to-date browser", and show today's "This screen couldn't connect" line on anything older. Check first on Joe's own TV.

### What it must handle

These are targets to test against, not measurements.

| | Must hold on a cheap TV |
|---|---|
| Stacks | 16 moving at once, smoothly, 30 frames a second or better |
| Pictures | One, at 30 frames a second, or a still |
| Layers that fade | Six at a time |
| Memory for images | Under about 60 MB, unpacked. The Captain's poses are the biggest part: load the two the next beat needs, not all twelve |
| First load | Under 3 MB, sounds aside |
| Four hours on | No slow growth. Drop pictures and sounds when a beat ends |

### What steps down, and in what order

Use the app's own test for a slow screen (**code**, `lowEnd.ts`): when 70% of frames over 2 seconds take longer than 20 ms, go down one step. Never step back up during a show.

| Step | What goes |
|---|---|
| 0 | Nothing |
| 1 | The drift on the wall, the shine on the floor, soft shadows, confetti down from 60 pieces to 20 |
| 2 | One picture, not two, in 2D or at 30 frames a second |
| 3 | No live pictures at all. Stacks go full width, as in a puzzle. Replays become a still |
| 4 | Drawn at 1280 × 720. Flares become a plain colour change |

**What never goes:** the stacks and their movement, the clock, the captions, the change of light for each beat, and the winner's name landing on time.

- **3D is off at step 2 and below**, and on any TV without WebGL 2. The app already falls back to its 2D drawing when 3D can't run.
- **The Captain is twelve still pictures, never a live 3D model.**
- **Edges:** some TVs crop the picture. Everything drawn sits at least 36 px in. Offer "Fit to screen" on the pairing page for a set that crops more.
- **Sleep:** nothing in the TV page stops a laptop from dimming today. Ask the browser to stay awake while a room is on.
- **Burn-in:** the logo and the code sit still all night. Drop them to 60% after two minutes on one screen.
- **Remotes:** every button must work with arrows and OK. There are only two: Sound on and Leave.

---

## 9. What I need from the show channel

**For the live server session.** I read `docs/live/server-plan.md` and the files under `workers/live` and `src/lib/live/field` at `68636c2b`. I found no show channel written down there yet, so this is a list of needs. How you build it is yours. The field names are only for talking about it.

### Why a match can't do it

Today's object is one match: two seats, one round. A show is one *room*, for hours, across every round, most of which aren't live matches. So I think this is one object a room, alongside the matches.

### What it carries

| # | To the TV | When | Fresh | Notes |
|---|---|---|---|---|
| 1 | **Everything, once** | On joining or rejoining | 1 s | Room, players, phase, scores so far, who's home, and the server's time. A TV must be able to start from this alone at any point in the evening |
| 2 | **Phase** | On each change | 250 ms | Phase, round, start time, end time, and the results that go with it *in the same message*. An early end counts as a change |
| 3 | **Live score** | As it changes, up to 4 a second a player | 500 ms | Arcade games only. Batch the room into one message |
| 4 | **Progress** | As it changes, up to 1 a second | 1 s | Puzzles only, 0 to 100. **Never points** |
| 5 | **Home** | Once a player | 500 ms | With the finishing order and time. The only thing sent in a dark final, besides phases |
| 6 | **Last live score** | Kept after a player finishes | | So their stack stands where it was. Today the TV forgets it |
| 7 | **Away and back** | On change | 2 s | |
| 8 | **Ready** | On change | 1 s | In the lobby and before each round |
| 9 | **Moments** | When one happens | 1 s | Who, what, server time. The server should decide a climb or a new leader, so the TV and the phones agree |
| 10 | **Tables** | At the start of a head-to-head round, then every point | 300 ms | Who meets whom, the points, match point, over. **For all eight tables, on this one connection**, so the TV needs a watching connection only for the tables it shows |
| 11 | **Twist** | On change | 250 ms | Who chooses, categories, time left, the choice. Never the three games |
| 12 | **Cheers and calls** | Twice a second at most, added up | 1 s | "Ali, 4", not four messages |
| 13 | **Pairing** | Once | 1 s | "This TV now belongs to room X" |

| # | From a phone | Limit |
|---|---|---|
| 14 | Score or progress, and home | 4 a second |
| 15 | Cheer: which player, which of the allowed reactions | 1 a second. Only from a player who's finished or out. **No typed words** |
| 16 | Call it: which player | One a round, can be changed until the count-in |
| 17 | Backing, for a tie-break | One, can be changed |

The host's controls go through the app as now, not through here.

### Rules it must keep

1. **The TV only listens.** It never sends a score, a choice or a command.
2. **Nothing that could help a player still playing.** Hold it back on the server, not on the TV: the TV is a web page, and anyone in the room can open it.
3. **Never store or grade from it.** Results still come from the app's own replay.
4. **Rated and tournament rooms:** phases, home and tables only. No live scores, progress or moments.
5. **A dark final:** phases and home only, unless a Party room has asked for it lit.
6. **Seats, never accounts.** Colours and cards keep coming from the app, which already leaves out players who are hidden.
7. **It's never needed.** If it's off or down, the TV goes back to asking every 2 seconds, and the show still works as build 1.
8. **A number on every message**, so a TV that misses one knows and asks for everything again.
9. **After a deploy or a restart** the TV rejoins by itself and starts from item 1. No countdown is needed: nothing waits for the TV.

### Tickets

`liveTicketFn` gives none to a watcher, and none in a room of more than two. The match object already accepts a "watch" ticket, refuses it in the last round, and gives the watcher seat -1. That part is what the TV needs. I'd ask for:

- **A TV ticket**, given to the display when a host pairs it. It lasts as long as the pairing (12 hours today) and can be cancelled from the host's phone.
- **A watch ticket for each table on show**, given to the TV without a seat.
- **Tickets in rooms of more than two**, once who meets whom is settled.

### Pictures of a head-to-head match

The server sends inputs, not positions, so the TV runs the game itself and draws it, as a phone does. Two things to settle:

- **A watcher is sent the match's seed and all its inputs.** Your plan's cheating notes already weigh keeping the seed on the server. A TV page is one more place it can be read.
- **If every table in a room shares one deal, a table that's ahead shows the others what's coming.** That matters for falling blocks and for a rack of balls. It may not for Rally or Puck Rush. **As written, they would share it:** `ticket.server.ts` takes the seed from the round's own puzzle. So either a table that's ahead is held back like any arcade picture, or each table gets its own deal, which goes against "rooms are identical for every player".

### Pictures of an arcade game · *build 3*

Joe's rule: never a live puzzle, and an arcade picture only once it can help nobody. That needs each game to be one of three kinds:

| Kind | Hold it back until | Example |
|---|---|---|
| **By the clock**: the same thing happens to everyone at the same second | Everyone still playing has passed that second. In practice, about a second | Targets that appear on a timer |
| **By place**: a course everyone runs at their own speed | The slowest player still running has passed that spot | Vertigo, Downhill |
| **By the deal**: a board or a hand | Everyone's home | Cards |

- The parts exist: Follow already streams a player's inputs to a finished player's phone, a second at a time and 1.5 s behind. **But Follow doesn't hold anything back**, because only finished players may watch. A TV is seen by everybody.
- So the server has to keep each input until its turn. **Never send it early with a "don't show yet" mark.**
- One slow or stuck player can hold back a course game for the whole round. Then there's no picture, and the stacks take the width. That's fine.

### Size

Today's limit is a shared budget of about 500 messages a second for every room together, which is why scores slow down as a room grows. One object a room gets round that. By your plan's prices, 16 phones sending 4 a second for a whole 45-minute show would cost **about $0.006 at most** beyond what's included. Real shows would be well under, since nobody sends between rounds.

### Order I'd like it in

1. Items 1, 2, 5, 6 and 8. This alone fixes the lag between beats.
2. Item 3, then 9.
3. Item 13 and the TV ticket.
4. Items 4, 12, 15 and 16.
5. Items 10 and 11, and watch tickets.
6. Pictures.

### Questions for you

1. One object a room, or can your room object from Wave 0 carry this?
2. Who tells the object that a phase has changed? Phases change in the app's own database today, so either the app calls the object or the object asks.
3. Can a phone hold this connection and a match's connection at the same time without hurting the match? If not, matches should pass their points across on the server.
4. Several tables in one round: one shared deal, held back, or a deal each? I'd keep it shared and hold it back.

---

## 10. Decisions

The numbers stay as they were, so references elsewhere in these notes still work.

### Decided

Joe said yes to all of these as recommended, on 24 December 2026.

| # | Decision | Joe's answer |
|---|---|---|
| **1** | **May the TV have a crowd?** The 5 December rule removed crowd sounds from rooms. The round 2 sound plan has one | **Not in the first build.** Then try it on the TV alone, once, with friends in the room. Real people are the crowd |
| **2** | **What does the Captain sound like?** Nothing is recorded in his voice. 25 announcer lines exist | **Captions only in the first build.** The announcer keeps the calls the TV already plays, as a voice off stage, and the Captain's caption waits until it has finished. Record his 112 lines once they've been read in a real room. Then the announcer goes quiet |
| **3a** | **Do phones stop giving away the order before the TV has it?** After each round they slide to "Room", which shows who's ahead | **Yes, in the first build.** No slide to "Room" while a TV is attached |
| **4** | **The Captain's [twelve poses](round-2/poses.webp)** | **Yes to all twelve.** The first build needs seven of them: 2, 4, 6, 7, 8, 10 and 11. Applause waits for the best moment |
| **5** | **Which screens do we promise will work?** See section 8 | **A laptop, or a stick with an up-to-date browser**, until the light page is proved on a real set |
| **7** | **May a finished player's stack keep its last live score?** Today the TV shows a tick and no score until the results | **Yes, in ordinary rooms.** Everyone has just watched it climb. Without it, a finished player's stack would fall |
| **8** | **What does a stack show in a Placings room?** | **The points you'd get if the round ended now.** A block can shrink there. That's the drama of it |
| **9** | **Does a TV stop people skipping beats?** Results and standings end early when everyone taps Continue | **Yes. With a TV on, only the host can skip.** Otherwise the fastest thumbs cut the show |

**Also settled, so don't reopen:** A's layout with B's stacks and colour. No live points in puzzles. Never a live puzzle picture. The final is dark, and a Party room may light it. The Captain on stage between rounds and a visor in play.

### Still open

| # | Decision | My recommendation |
|---|---|---|
| **3b** | **May the TV reveal the round while phones show the answer?** | **Yes, in build 2.** It makes room for the best moment and makes no phase longer |
| **6** | **May the TV know the game's name 3 seconds before the phones?** | **No. Split the title in two**, as 3.5 describes. A TV page can be opened by anyone |
| **10** | **The interval: once, or every round?** | **Once, after the middle round.** Not in the first build |
| **11** | **May a face-off replace the split on time?** | **Yes, for first place only**, and only in ordinary rooms. Not in the first build. It changes a rule, so it needs a stamp |
| **12** | **Who is the sofa?** Only players who've finished or are out, or guests who never joined? | **Players only to start.** Guests need a way in, a limit, and somebody able to remove them |
| **13** | **Does Call it score points?** | **No.** People would play the vote instead of the game |
| **14** | **The poster: whose name and picture may be shared?** | **First names and colours by default, and hidden players as their colour and initial.** Worth a word with your adviser before under-18s' names go on something made to share |
| **15** | **How do the show and a party game share the screen?** The party session drew stand-ins for the host, stage and captions | **Theirs in the middle, 1920 × 944. Ours in a 136 px strip below**, as in round 1. Their stand-ins give way to these |

None of these holds up the first build. Decision 6 only confirms what the app does today. Each of the rest can wait for the build that needs it.

---

## 11. Not drawn, wrong or missing

**Not drawn in round 2.** Joe asked for no more rounds, so these are described above and need a look at the first working version:

- Time's up, while phones show the answer (3.11). It's on screen for about ten seconds every round.
- The wait for ready after the title, and "Scores are in" at the end of the final.
- Pairing, paired, pause and TV lost, on the round 2 set. Round 1's are on the old one.
- A player who has left, or is out in a knockout room.
- A Placings room.
- 3, 4, 5, 7 and 8 players, and everything from 9 to 15.
- The phones on the round 2 set. Their pictures of the stage are round 1's.

**Where the build should differ from a picture:**

- The last ten seconds: two games at most, not four.
- The winner: the top two are plain until the name drops.
- The title: the game's name comes 3 seconds in.

**Faults elsewhere:**

- **Live scores may blink in rooms of eleven or more, today.** With 16 players a phone sends a score every 4 seconds, but the TV and the race strip drop anyone not heard from for 2.5 (**code**, `liveHz` and `STALE_MS`). I read this in the code and haven't seen it happen. It would make a stack fall and rise, so check it before build 1.
- **The Captain's left hand comes out blue** when it's open or relaxed. Its shading points the wrong way in the model on `claude/looks-foundations-dec24`. I corrected it in these pictures only.

**Corrections to earlier notes:**

- Recorded commentary: 25 of 28 lines, not none.
- Best moments: about 50 arcade games already mark theirs. I'd said most don't. What's missing is near misses and fast starts.
- The party games README says new rooms use Placings by default. In the code I read, the default is Total score (`DEFAULT_SCORING_MODE`).

**Not checked:** a real TV, a real phone, real speed, real sound levels in a room, or any of the repo's checks.
