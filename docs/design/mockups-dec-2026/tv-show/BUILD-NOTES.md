# The TV show: build notes

25 December 2026. **Joe has passed [round 3](round-3/README.md) as drawn.** These notes are for the session that builds it. Rounds 1 and 2 are superseded: where a picture of theirs is still used here, it's because round 3 didn't redraw that screen, and it says so.

**Nothing is built yet, on purpose.** The build is a separate session, once the live server work is merged. No app code is in this folder.

**In one line:** each player is a stack that rises as they score, every stack is on one scale that starts at zero, and Captain Joulz calls a fact you could check.

Where the facts come from:

- The app: `claude/gameplay-batch-dec22` at `646167f1`.
- The show channel: `claude/wonderful-noether-14h8w2` at `baf680dd`. It holds everything on `claude/live-server-stage1-dec24` and is newer. **The channel is written there, and switched off.**
- Numbers marked **code** exist in one of those today. Every other number is my proposal.
- Nothing here has been seen on a real TV or phone, or timed on one.

**Contents**

1. [What ships when](#1-what-ships-when)
2. [Rules that hold on every screen](#2-rules-that-hold-on-every-screen)
3. [The evening, screen by screen](#3-the-evening-screen-by-screen)
4. [Moves used more than once](#4-moves-used-more-than-once)
5. [Light](#5-light)
6. [Sound and the Captain](#6-sound-and-the-captain)
7. [2, 6, 8 and 16 players](#7-2-6-8-and-16-players)
8. [A cheap TV](#8-a-cheap-tv)
9. [The show channel](#9-the-show-channel)
10. [Decisions](#10-decisions)
11. [Not drawn, wrong or missing](#11-not-drawn-wrong-or-missing)

---

## 1. What ships when

| Build | What it is | Needs |
|---|---|---|
| **1. The set** | Every main screen in round 3's look: waiting, line-up, title, live round, puzzle, last ten, time's up, reveal, standings, dark final, winner. The Captain's facts as captions. The round winner's replay inside the reveal | Works on today's 2-second asking. **Quicker, and with puzzle rings, once the show channel is switched on.** Same screens either way. Four small app changes, below |
| **2. The big moments** | Somebody brilliant, the round revealed sooner, reactions from phones, the TV making the pairing code | The channel on, and the additions in section 9 |
| **3. Pictures** | Live game pictures, head-to-head tables, the best moment, the interval | Section 9, plus the hold-back rule on the server |
| **4. Party Night** | The vote, teams, a party game in the middle of the screen | The party games themselves |

**Build 1's four app changes:**

1. Phones stay on "Your run" after a round while a TV is on (decision 3a). **Hide the switch to "Room" too:** a player can tap across by hand today, and one tap spoils it for the sofa.
2. With a TV on, only the host can skip (decision 9).
3. Phones learn that a TV is on even when it's muted. With the channel on they already do (`readRoomTv`). Without it, today's check only counts a TV with its sound on (**code**, `tvSounding`).
4. The TV's view also says who the host is, for "Priya's room".

### The round 2 extras

Round 3 didn't redraw these. All of them would need its look.

| Extra | First build? | Why |
|---|---|---|
| 1. Walk-ons | **Leave out** | The room gives the line-up 6 seconds (**code**). Eight walk-ons need 24 |
| 2. Dressed stacks | **Leave out** | Round 3's calm comes from plain stacks. The winner's screen already shows the top three's cards |
| 3. The sofa joins in | **Leave out** | The reactions now arrive (section 9). Where they sit on this set hasn't been drawn |
| 4. Stories | **Keep two: the streak and the rivalry** | They become the Captain's facts: "Three rounds won in a row", "Level again, for the third time". Both come from tonight's stored scores |
| 5. The interval | **Leave out** | The room has no slot for it, it slows the evening, and it needs pictures |
| 6. The ending | **Keep the app's four awards.** Leave out awards for all, the poster and one-tap "same again" | All new work. The host's Play again does the job |
| 7. Light and sound | **Keep both, in round 3's quieter form**, with no crowd | Sections 5 and 6 |
| 8. The tie-break | **Leave out** | It changes who wins, and will be rare |
| The final, lit | **Build 4**, with Party rooms | See 3.17 |

---

## 2. Rules that hold on every screen

1. **The stage is 1920 × 1080, scaled whole** (**code**, `TV_STAGE_W`). Nothing under 28 px at 1080p. No text cut with "…".
2. **Each beat starts from the server's `phaseStartedAtMs`**, not from when a message arrives. A TV that joins late shows where the beat has got to. It never plays the start again.
3. **The news lands in the first 3 seconds** of a beat. Results and standings can end early, so anything later must be safe to lose.
4. **One thing moves at a time:** the stacks, then the words, then the Captain's line.
5. **Never on the TV:** an answer, a puzzle someone is still solving, points in a live puzzle, chat, settings, anything about an account.
6. **Hidden players stay hidden.** `tvCardsFn` sends no card for an under-18 or anyone who opted out. They get their colour and initial everywhere, the winner's screen included.
7. **The stored score wins.** Live numbers are only for show. At the reveal a stack takes the stored score, lower or higher, with no sound and no comment.
8. **Nobody is laughed at.** No sound, light or line for a mistake, a fall in the order or last place.
9. **Reduced motion:** keep every colour and number, drop every slide, and use the 600 ms cross-fade alone, as now (**code**).
10. **Rated and tournament rooms show nothing live** (**code**). Every round looks like a puzzle with an empty ring, and a tick when someone's home.
11. **The logo always has its bolt.**

### How a stack is built

| Part | Rule |
|---|---|
| **Scale** | **One for every stack on screen, starting at zero.** Twice the points is twice the height. Its top is the leader's total when the round began, plus a full 200. In round 1 that's 200 |
| **When it changes** | Only while the stacks are off screen: at the round's title. The live round, last ten, reveal and standings of one round all share a scale. The winner has its own |
| **Solid part** | What the player had when the round started |
| **Lighter block on top** | This round, after a 5 px gap taken out of the block, so the height stays exact |
| **`+118`** | This round's points, just above the block, in a pale version of the player's colour |
| **Badge** | The player's avatar in a ring of their colour, on top. No avatar: their initial |
| **White number** | The total, live points included, on one line under the floor |
| **Name** | Under the total, in the player's colour |
| **Colour** | `PLAYER_COLOURS` (**code**), graded darker towards the floor. The 32 run from near-white to deep blue, so check the numbers against each |
| **Order** | First to last when the round began. Fixed until the standings |

**What a true scale costs:** late in the evening the stacks look close, because they are. The totals and the Captain's line carry a tight finish. Don't stretch the gaps to help.

**A Placings room is different, and it's now the default.** New rooms have scored by place since 24 December (**code**, `DEFAULT_SCORING_MODE`): 10 points for first with five to eight players, 15 with nine or more, 5 with four, 3 with three, 1 with two. Every round 3 picture shows Total score.

- **What's decided** (decision 8): the block shows the points a player would get if the round ended now. The scale's top is the leader's total plus the points for first place.
- **What that does:** a stack moves only when two players swap places. For most of a round nothing would rise, which is the thing Joe passed the show for. **I'd change it: see decision 16.**

### Where things sit

`source/r3.mjs` holds every position. The main ones, in stage pixels:

| | Up to 4 | 5 to 8 | 9 to 16 |
|---|---|---|---|
| Stacks, live | x 52 to 1032 | 52 to 1136 | 52 to 1476 |
| Stacks, puzzle and final | 52 to 1868 | The same | The same |
| Stacks, reveal and standings | From 424 | From 392 | From 392 |
| Top of the scale above the floor | 470 | 480 | 510 |
| Stack width | 70% of its slot, 190 at most | 80% of its slot | 80% of its slot |
| Badge, live | 104 | 88 | 62 |
| Total, live | 58 px | 46 px | 32 px |
| Name | 38 px, one line | 32 px, two steps | 28 px, three steps |
| Pictures, live | Two, 388 × 738 | Two, 334 × 738 | One, 344 × 738 |

- **Floor line** at y 766, on every stack screen but the final, where it's 800.
- **Header** at y 38: logo, then where we are, then the clock, then `live`. The room code sits at the right.
- **The Captain's line** at y 950, 46 px, `#6BEBFF`. In play his visor is beside it, 88 px, lit when he's speaking. Between rounds he stands at the left, about 680 high.

---

## 3. The evening, screen by screen

How to read each block:

- **Room phase** is the app's own phase and its length.
- **Needs** is what the TV must be sent. *Now* means today's TV gets it. *Channel* means the show channel carries it. *New* means nothing does.
- **Fresh** is the longest gap I'd accept between it happening and the room seeing it.
- **Motion** times run from the start of the beat, in milliseconds.

**The lengths below are for rooms with the new moments** (`moments:1`, every room started since they were signed off). Rooms started before keep their old lengths. The server sends when each phase is due (`phaseDueAtMs`), so read that and don't copy the numbers.

### How fresh things really are

| | Today, asking every 2 s | On the channel |
|---|---|---|
| **A phase that ends on its timer** | About 0.2 to 0.7 s | About 0.25 s |
| **A phase that ends early** | Up to 2 s | About 0.25 s |
| **Somebody finishes** | Up to 2 s | About 0.25 s |
| **Live scores** | One a second up to 4 players, one every 2 s at 8, **one every 4 s at 16** | One a second each at any size, passed on twice a second: 1.5 s at worst |
| **How far through a puzzle** | Never | As it changes, twice a second at most |

The channel's figures are its own plan's and code's, from a simulated clock.

### 3.1 Pairing · *not redrawn*

![Pairing](key/1080/pair.webp)

*Round 1's picture, on round 1's set. Build it on the slate, in round 3's type. The next picture is [paired](key/1080/paired.webp).*

| | |
|---|---|
| **Room phase** | None: the TV has no room yet |
| **Needs** | Build 1: nothing new. The phone makes a code and someone types it on the TV with a remote (**code**). *New, build 2:* the picture's way round, where the TV shows its own code and a host claims it |
| **Fresh** | 1 s from Connect to the TV changing |
| **Phones** | Host, build 1: the code to type. Build 2: [Connect a TV](phones/p01_connect.webp). Everyone else: nothing |
| **Motion** | On pairing: 600 cross-fade to the room |
| **Sound** | A browser plays nothing until somebody taps. Keep today's Sound on button here, big enough for a remote |

### 3.2 Waiting for players

![Waiting](round-3/frames/01-lobby.webp)

[4](round-3/key/lobby4.webp) · [8](round-3/key/lobby8.webp) · [16](round-3/key/lobby16.webp) players

| | |
|---|---|
| **Room phase** | `waiting`, no limit, then a 3 s countdown. Then "room starting", 1.6 s, or 0.6 when the same people play again |
| **Needs** | *Now:* names, colours, cards, room code. *New:* whose room it is, and who has tapped ready |
| **Fresh** | 2 s |
| **Phones** | Host: [who's ready, and the controls](phones/p02_host.webp). Everyone: their lobby, as now |
| **On screen** | Badges only, no stacks: nobody has a score yet. The QR panel is the one panel in the show |
| **Captain** | "7 in, 1 to come". **Without a ready flag, build 1 says "7 in"** and lights every badge |
| **Motion** | Someone joins: badge drops 340, name fades 160 after it. Several at once: 120 apart. Ready: half light to full, 300. The Captain has his back to us and turns as the room starts, a 200 cross-fade |

### 3.3 Walk-ons · *not in the first build, not redrawn*

[Round 2's picture](round-2/extras/walk1.webp). A new phase before the line-up, first show of the night only: 3 s a player up to eight, then four at a time. Phones: "You're on" for that player, today's screen for the rest. It needs each player's celebration at TV size, and everything loaded before the first one starts.

### 3.4 The line-up

![Line-up](round-3/frames/02-line-up.webp)

[4](round-3/key/line4.webp) · [8](round-3/key/line8.webp) · [16](round-3/key/line16.webp) players

| | |
|---|---|
| **Room phase** | `starting`, 6.0 s. **2.5 s when the same people play again** (**code**) |
| **Needs** | *Now:* cards, names, tiers. The "Crowns master" line at four players needs checking against what the card carries. If it isn't there, show the tier alone |
| **Fresh** | Cards load during the lobby |
| **Phones** | Prepare to Duel, as now |
| **Motion** | A card every 80 from 520, each 360 long, out at 5,650 (**code**, `LINEUP`). Sixteen are up by 2,080. The Captain's line at 2,600. **In the short one:** every card at 200, his line at 700, out at 2,150 |
| **Captain** | "Eight players, six rounds, 200 points in each". In a Placings room: "Eight players, six rounds, 10 points for first" |

### 3.5 The round title, and the wait for ready

![Round title](round-3/frames/03-title.webp)

| | |
|---|---|
| **Room phase** | `round_title`: **3 s in round 1, 1.2 s after that, 4 s for the final**. Then `intro`, up to 33 s: 30 to tap ready and a 3 s count (**code**) |
| **Needs** | *Now:* round, category, times. **The game's name only arrives with `intro`.** *New:* who's still reading the rules, and the "Ali's best is 184" line. Leave that line out of build 1 |
| **Fresh** | 250 ms for the phase. 1 s for who's ready |
| **Phones** | The rules and Ready, as now. Build 2 could add [Call it](phones/p04_call.webp) |
| **Motion** | `round_title`: "Round 5 of 6" and the category land at 200, 340 long. That's all 1.2 s has room for. `intro`: picture slides in 420, name lands 340 at 200, goal line fades 160 at 600, the Captain raises his arm at 900, his line at 1,200. Count-in: each number 340 in, hold, 120 out |
| **Picture** | The app now plays each game's own demo here. Put it in the picture box |
| **Captain** | "35 points between first and second, 200 to play for" |
| **Watch out** | The frame shows it all at once. The room can't: see decision 6 |

### 3.6 The live round: an arcade game

![Live round](round-3/frames/04-live.webp)

[4](round-3/key/live4.webp) · [8](round-3/key/live8.webp) · [16](round-3/key/live16.webp) players · [stacks rising, 14 seconds](round-3/stacks-rising.mp4)

| | |
|---|---|
| **Room phase** | `puzzle`, for the game's own time |
| **Needs** | *Now and channel:* live scores for arcade games that send one, points at risk, the clock, who has finished. *New:* a finished player's last live score kept (decision 18). *Build 3:* the pictures |
| **Fresh** | Scores 1.5 s. Finished 500 ms. The clock needs no messages |
| **Phones** | [Only the game](phones/p05_play.webp). A player who has finished sees the live standings, as now |
| **Motion** | Rise 400, easing (.2, .8, .2, 1). On today's slower feed, 800. The numbers count with it. A new score during a rise carries on from where it is. Flare: 120 up, 600 down, once a second a stack at most. The Captain's number changes as it counts |
| **Finished** | Tick on the badge. The stack holds, and doesn't dim until the last ten |
| **Points at risk** | Not drawn. In Charge & Bank, draw them as an outline above the block, no number |
| **Pictures** | Build 1 has none, so spread the stacks across the whole width, as a puzzle does. In build 3 a picture stays 5 s at least and changes by an instant cut |
| **A game that sends no live score** | Treat it as a puzzle |
| **Captain** | "27 points between first and second". Section 6 lists the rest |

### 3.7 The live round: a puzzle

![Puzzle](round-3/key/puz8.webp)

[4](round-3/key/puz4.webp) · [8](round-3/key/puz8.webp) · [16](round-3/key/puz16.webp) players

| | |
|---|---|
| **Room phase** | `puzzle` |
| **Needs** | *Now:* who has finished. *Channel:* how far along each player is, 0 to 1 |
| **Fresh** | 1 s |
| **On screen** | **A ring round each badge fills up.** No block and no `+N`: a block would read as points. The stacks don't move. No number for the ring, ever |
| **Phones** | Only the puzzle |
| **Motion** | Ring fills 600. Home: ring turns cyan 300, tick lands 340 |
| **Coverage** | The channel takes the puzzle's own goal line ("3 of 8"). **A puzzle whose goal line doesn't count sends nothing**, so its ring stays empty until the player's home. Somebody should list which those are before build 1 |
| **Asking every 2 s** | Rings stay empty, then fill and tick when the player's home |
| **Captain** | "2 finished, 6 still solving" |

### 3.8 The live round: head to head · *build 3, not redrawn*

[Round 2's picture](round-2/key/h2h6.webp). Tables of two playing each other on the live server.

| | |
|---|---|
| **Room phase** | `puzzle` |
| **Needs** | *New:* who meets whom, points at every table, a ticket to watch the ones on show |
| **Fresh** | Points 300 ms |
| **Phones** | Only the match |
| **In round 3's terms** | Stacks as in any live round, all on one scale. Each pair stands side by side, with a wider gap between pairs. The one or two pictures are the closest tables |
| **Before building** | It needs a drawing: see decision 20 |

### 3.8b The whole room on one field · *build 3, never drawn*

New since these notes were first written: up to 16 players run one Hundred Metres together, and **the TV can already get a ticket to watch it** (**code**, off). It sends places, points and finishes once a second and at each finish, and final times to show beside the scores. The TV runs the race itself and draws it 0.4 s behind.

I'd give the race the full width above, and the badges in a row below in place order, with no stacks until the reveal. It needs a drawing too.

### 3.9 Somebody does something brilliant · *build 2*

![Brilliant](round-3/frames/05-moment.webp)

| | |
|---|---|
| **Room phase** | `puzzle`. A 5 s cut away from the live screen |
| **Needs** | Every player's live total since the round began. The TV can keep that itself from the channel's scores, and work out the places. Nothing new is needed but the picture |
| **What counts** | A climb of two places or more within 15 s, or a new leader |
| **Fresh** | 1.5 s from the climb to the cut |
| **Limits** | Twice a round at most, 15 s apart, never in the last ten, never in a puzzle. Not with four players or fewer: too few places to climb |
| **Phones** | Only the game |
| **On screen** | **Places, not points.** On a true scale, lines of points lie almost flat. The climber's line is thick and their name is white |
| **Motion** | Instant cut. Lines draw left to right, 900. The climber's thickens 200 at 900. The Captain's line at 1,100. Cut back at 5,000 |
| **Captain** | "8th to 6th in 11 seconds" |
| **Without the picture** | The chart takes the full width. At 16, show nine places round the climber |

### 3.10 The last ten seconds

![Last ten](round-3/frames/06-last-ten.webp)

[4](round-3/key/last4.webp) · [8](round-3/key/last8.webp) · [16](round-3/key/last16.webp) players

| | |
|---|---|
| **Room phase** | The end of `puzzle` |
| **Needs** | *Now:* clock, finished, live scores |
| **Fresh** | The clock never waits for a message. Finished 500 ms |
| **Phones** | The game's own last ten |
| **Motion** | At ten: the slate goes warm red over 600. Each number lands 200, holds, goes 120. A finished stack dims over 300. At zero everything holds still for 400 |
| **On screen** | The number takes the top right, the pictures shrink below it. With no pictures, keep the stacks where they are and put the number over the space at the right. So in build 1 the stacks move aside at ten: slide 420 |
| **In a puzzle** | The same, with rings |
| **Captain** | Silent at 8 or fewer, his visor unlit. At 9 or more: "12 still running", because there's no room for it beside the number |

### 3.11 Time's up, while phones show the answer · *never drawn*

| | |
|---|---|
| **Room phase** | `reveal`: "Round over" first, 1.1 s in round 1 and the last round, 0.6 s between. Then 10.5 s for arcade games, 9 s for the rest (**code**) |
| **What happens today** | Phones open on "Your run", then slide to "Room", which shows who's ahead. The TV has no scores until the next phase, so the phones give the result away first |
| **Build 1** | The set stays as it was at zero. The red fades back to slate over 600. "Round over", then "Your answer's on your phone". The Captain walks on. **Phones stay on "Your run"**, with no switch to "Room" |
| **Build 2** | The TV reveals the round here, if decision 3b is a yes. The blocks land from 4.5 s, which frees the next 8 s for the best moment |
| **Needs, build 2** | *New:* the round's stored scores once every result is in |
| **Captain** | "8 in. Your answer's on your phone" |

### 3.12 The reveal

![Reveal](round-3/frames/07-reveal.webp)

[4](round-3/key/reveal4.webp) · [8](round-3/key/reveal8.webp) · [16](round-3/key/reveal16.webp) players

| | |
|---|---|
| **Room phase** | `result`, up to 8 s (**code**) |
| **Needs** | *Now:* stored round scores in order, a race's final times, and the winner's replay |
| **Fresh** | 250 ms, with the scores in the same message |
| **Phones** | [Your own numbers](phones/p07_round.webp), as now |
| **Motion** | 0: this round's blocks sink into their stacks, 300. 600: they rise again with the stored score, lowest first, 340 each. Gap: 260 up to 4 players, 200 up to 8, 90 up to 16. Then 400 of nothing, then the winner's. The others go a step darker as it lands. The Captain's line follows, 200 later |
| **All landed by** | 1,680 with 2 players, 2,200 with 4, 2,480 with 6, 2,880 with 8, 2,940 with 16 |
| **The picture** | The round winner's replay, in rooms of up to eight (**code**, `tvReplayFn`, `TV_REPLAY_UPTO`). None at 9 or more, as drawn |
| **Nobody scored** | No blocks, no picture. "Nobody got that one" |
| **Captain** | "181, the round's best by 18" |

### 3.13 The best moment · *build 3*

![Best moment](round-3/frames/08-best-moment.webp)

| | |
|---|---|
| **Room phase** | `result`, once the reveal has moved into `reveal` (decision 3b) |
| **Needs** | One stored run, the moment's tick, and a line saying what it was |
| **What exists** | `src/lib/replay/moments.ts` weighs moments for about 50 arcade games. Few are near misses, so "0.2 s to spare" isn't something Vertigo reports today |
| **Fresh** | Loaded before the beat starts. If it isn't ready, skip it |
| **Phones** | Their numbers, as in 3.12 |
| **Motion** | Before, now and after slide in 420. Half speed for 4 s. The number lands on the moment itself. The Captain applauds at the end |
| **Limits** | Every other round at most |

### 3.14 The interval · *not in the first build, not redrawn*

[Round 2's picture](round-2/extras/int1.webp). A new 10 s phase, once, after the middle round, in rooms of four rounds or more. Three awards, 3.2 s each. Phones: today's screen, and Skip for the host.

### 3.15 Standings

![Standings](round-3/frames/09-standings.webp)

[4](round-3/key/stand4.webp) · [8](round-3/key/stand8.webp) · [16](round-3/key/stand16.webp) players

| | |
|---|---|
| **Room phase** | `standings`, up to 10 s. **If first place changed hands, a lead-change moment comes first:** 2.0 s the first time, 0.9 s after that (**code**). None in round 1, a knockout or a rated match |
| **Needs** | *Now:* totals, places, last round's places |
| **Fresh** | 250 ms, totals in the same message |
| **Phones** | Your place and the gap to the next player, as now. Only the host sees Continue |
| **Lead change** | *Not drawn.* The stacks stay in the old order. The new leader's stack brightens 300, their badge gets a gold 1 at 300. The Captain: "Ali leads, by 4". Then on into the standings |
| **Motion** | From the end of any lead change. 0: blocks melt into their stacks, leaving a thin line where they started, 400. 500: the Captain changes pose. 700: every stack slides to its place at once, 420. 1,300: place numbers fade in, last to first, 60 apart. At 16 use 40. 2,200: climb arrows, 160. 2,500: the Captain's line |
| **Nobody moved** | Skip the slide |
| **Captain** | "11 points between first and second", or a story |

### 3.16 The twist: underdog's pick · *when the app switches it on*

![Twist](round-3/frames/10-twist.webp)

| | |
|---|---|
| **Room phase** | Its own: 10 s to choose, 5.2 s for the wheel and the hold (**code**). Built and switched off (`ROOM_FORMATS_ON`), and the TV doesn't know about it |
| **Needs** | *New:* who is choosing, the three categories, the seconds left, then the choice. **Never the three games** |
| **Fresh** | 250 ms from the tap to the card turning |
| **Phones** | The chooser: [three cards](phones/p08_pick.webp). Everyone else: who's choosing |
| **Motion** | The other stacks fade 300 and the underdog's slides to its place 420. Cards turn face down one by one, 340 each, 120 apart. Chosen: the other two go 200, the chosen one grows 420 and turns 340 |
| **Captain** | "195 points off the lead" |
| **Without it** | Go from the standings to the final's title |

### 3.17 The final

![Dark final](round-3/frames/11-final.webp)

[4](round-3/key/final4.webp) · [8](round-3/key/final8.webp) · [16](round-3/key/final16.webp) players

| | |
|---|---|
| **Room phase** | `puzzle` in the last round, then `reveal`, then `result` for 3.5 s (**code**). Nobody's score is out until the winner is announced |
| **Needs** | *Now:* the clock and who has finished. **Nothing else may be sent.** The channel already holds everything else back |
| **Fresh** | Finished 500 ms |
| **Phones** | The game, then [their own score](phones/p09_home.webp) |
| **On screen** | **Every stack is the same height, with no totals**, so nobody can work anything out. In play they're dark |
| **Motion** | As the clock starts, the slate goes dark over 1,200, the stacks slide to one height 420 and the numbers go. "Lights out" lands 340 at 1,200. Home: that stack lights 300, its tick lands 340. When everyone's in, hold for a second, then "Scores are in" |
| **Captain** | "3 home, 5 still out there" |

**A Party room's final is lit unless its host turns that off.** Joe told the live server session so on 25 December, and it's written there (`lastRound.ts`), behind a switch that's off. So:

- A Classic room, a rated match and a tournament keep the dark final above.
- A lit final is the ordinary live round, 3.6 or 3.7, titled "The final". Round 3 hasn't drawn it. [Round 2 did](round-2/extras/lit.webp).
- That room's results screen shows the last round's scores for 3.5 s. The standings still wait for the winner.
- **The catch:** if the stacks carry the night's totals, the room can see who has won at the buzzer. See decision 17.

### 3.18 The tie-break · *not in the first build, not redrawn*

[Round 2's picture](round-2/extras/tie.webp). About 30 s, only if first place is level. Phones: the two play, everyone else picks a side. Until then level scores are split as now, and the Captain says so: "Level on points. Sam was quicker".

### 3.19 The winner

![Winner](round-3/frames/12-winner.webp)

[4](round-3/key/win4.webp) · [8](round-3/key/win8.webp) · [16](round-3/key/win16.webp) players

| | |
|---|---|
| **Room phase** | `winner_reveal`: 6.3 s for 2 players, 8.65 s for 4, 9.55 s for 6, 10 s for 7 or more, and a second more if it's close (**code**) |
| **Needs** | *Now:* final standings and cards |
| **Fresh** | 250 ms. Every score must be on the TV before the count starts |
| **Phones** | Their own winner reveal, as now, at the same second. Then [their result](phones/p12_win.webp) |
| **Motion** | **The app's own timing (`scenePlan`), drawn as stacks.** For eight: fourth and below rise in four steps of 450. The top three's places appear, 900. Third rises and is named, 1,000. The top two rise together, unnamed, 2,000, or 3,000 if it's close. Second stops. First goes on for 700. Silence for 1,000. **At 7,400 the winner's card drops 340**, "Sam wins" lands and the slate goes gold over 2,000. Second is named 1,400 later. Confetti for 4 s, then still |
| **Scale** | Its own: the winner's total is about 320 px high, so the top three's cards fit on top |
| **Differs from the picture** | The picture is the last moment. **Until the name drops, the top two are plain grey**, or their colours would give it away |
| **Captain** | "Won by 24, from 11 behind" |

### 3.20 The ending

*Round 3 didn't redraw it. [Round 2's awards](round-2/extras/awards.webp) · [the poster](round-2/extras/poster.webp) · [on the phones](round-2/extras/phones.webp).*

| | |
|---|---|
| **Room phase** | `finished`. No time limit |
| **Needs** | *Now:* what the app's four awards need. *Later:* an award for everybody, the poster, who has tapped Same again |
| **Fresh** | 1 s |
| **Phones** | Build 1: the results and Play again, as now |
| **Motion** | The winner holds for 6 s. In build 1 the four awards then come up under the stacks, one every 400 |
| **It ends when** | The host plays again or closes the room. After ten minutes the screen dims to 60% |

### 3.21 If the TV drops, or there isn't one

*Round 3 didn't redraw it. [Round 1's picture](key/1080/lost.webp).*

| | Asking every 2 s | On the channel |
|---|---|---|
| **The TV notices** | After three tries fail. It says "Connection lost, trying again" at the top (**code**) | At once if the line closes, within 25 s if it goes quiet. It goes straight back to asking every 2 s (**code**) |
| **Phones take the room's sounds back** | After 10 s | **After about 40 s of silence.** Joe chose that over ever hearing a sound twice |

- **Keep the last picture up** with that line, and keep trying. After 20 s with no answer, show the full TV lost screen.
- **Phones:** in build 1 they still show every screen themselves, so nothing has to be handed over. A phone that's playing sees no change at all.
- **When the TV comes back** it starts from the beat the room is on.
- **From build 2**, if phones start saying "Look up", they must drop that and show their own title, standings and winner as soon as the TV is gone.

### What phones show, on one page

| Moment | Build 1, TV on | Later |
|---|---|---|
| Waiting | The lobby. Host: controls | |
| Line-up | Prepare to Duel | "Look up" |
| Title | Rules and Ready | Call it |
| Live | The game | |
| Finished early | The live standings, or waiting | Reactions. The app sends them already, small |
| Time's up | **Your run, and it stays there** | "Look up", with 3b |
| Reveal | Your numbers | |
| Standings | Your place. **Only the host has Continue** | |
| The final | The game, then your own score | |
| Winner | The winner reveal, at the same second | "Look up" until the name drops |
| End | Results, Play again | Award, poster, Same again |

---

## 4. Moves used more than once

`--jz-ease` for anything arriving, `--jz-ease-out` for anything leaving. Nothing bounces: a landing goes 2 px past and settles (**code**, `SHOW_SETTLE_PX`).

| Move | Length, ms | From |
|---|---|---|
| Change of beat, cross-fade | 600 | **code** `TV_MOMENT_FADE_MS` |
| Slide | 420 | **code** `SHOW_SLIDE_MS` |
| Drop and land | 340 | **code** `SHOW_DROP_MS` |
| Words fade in, out | 160, 120 | new |
| Stack rising in play | 400 (800 when asking every 2 s) | as in the clip |
| Flare | 120 up, 600 down | as in the clip |
| Puzzle ring filling | 600 | new |
| A stack dims or lights | 300 | new |
| Captain changes pose | 200 cross-fade between stills | new |
| Slate changes colour | 600. Dark 1,200. Gold 2,000 | new |

Only move and fade things: `transform` and `opacity`. A stack's rise is its body sliding up from behind the floor line, not its height changing. The puzzle ring is the one exception.

---

## 5. Light

Round 3 has no beams, no tinted set for each category and no light sweeping about. It's one slate with a soft light at the top, and four changes all night:

| When | The slate | The stacks |
|---|---|---|
| Everything else | `#435068` at the top centre, to `#2A364D`, to `#182132` at the edges | Full colour. In the lobby, half light until ready |
| Reveal | The same | The round's winner full, the rest 30% darker |
| Last ten | Warm red mixed in, a third darker | Finished ones about half as bright |
| Dark final | About 70% darker | 84% darker until each player's home |
| Winner | Gold at the top: `#7A6236` to `#3C3834` to `#1B2231` | Full |

- **Make these tokens before building.** `design-lint` won't take loose colours. The app's own shared slate (`jz-results-bg`) is already behind today's TV and is close to this one: start from it.
- **The category's colour** shows in two places: the word on the title, and the edge of its picture.
- **Gold** is for first place, the winner and the logo's bolt.
- **Nothing flashes** more than once a second, anywhere. The last ten doesn't pulse.
- [Round 2's lighting sheet](round-2/extras/light.webp) no longer applies.

---

## 6. Sound and the Captain

### Sound

The TV takes the room's music, voices and room sounds from the phones once somebody taps Sound on. Phones keep their own game's sounds (**code**, `tvSoundGate.ts`).

| Beat | Music | Sting | Quiet on purpose |
|---|---|---|---|
| Waiting | `lobby_loop` | `player_joined` | |
| Line-up | `music_prepare` | `room.prepare` | |
| Title | `music_round_title`, then `intro_loop` | `room.round.N` | The count-in |
| Live | The game's own | None | |
| Brilliant | Carries on | Climb: **new** | |
| Last ten | Fades out over 600 | `warning_tick` | **Only the clock** |
| Time's up | `music_reveal` | None | |
| Reveal | `standings_loop`, low | Block landing: **new**. Round's winner: `round_won` | 400 ms before the winner's block |
| Standings | `standings_loop` | First place: **new**, only if the leader changed | |
| Dark final | Wind: **new** | A soft tick when a player's home: **new** | **Everything but the wind** |
| Winner | `music_winner`, then `podium_loop` | `room.winner` | **1 s before the name** |

- **Every sound goes through the TV's own record** (`src/lib/tv/tvOnce.ts`), under its round and event, so it plays once however often the TV is told. Reactions and combos carry an id for that.
- **No crowd** in build 1 (decision 1).
- **The announcer keeps the calls the TV plays today**: "Prepare to duel", the round, "Time's up", a new leader, "The winner is". They're the only voice in build 1 (decision 2).
- The final's own fast music gives way to the wind on the TV.

### The Captain's facts

**His line is always something you could check on the screen.** Never "it's heating up". Everything he needs is already in what the TV is sent, apart from the ones marked.

| When | The fact | Falls back to |
|---|---|---|
| Waiting | "7 in, 1 to come" *(ready flag: new)* | "7 in" |
| Line-up | "Eight players, six rounds, 200 points in each" | |
| Title, round 1 | "200 to play for" | |
| Title, later | "35 points between first and second, 200 to play for" | "Level at the top, 200 to play for" |
| Live | "27 points between first and second", counting as it changes | "Level at the top" |
| Live, one player left | "7 finished, 1 still running" | |
| Puzzle | "2 finished, 6 still solving" | |
| Brilliant | "8th to 6th in 11 seconds" | "Kit takes the lead" |
| Reveal | "181, the round's best by 18" | "Two on 181, the round's best" |
| Lead change | "Ali leads, by 4" | "Ali draws level" |
| Standings | "11 points between first and second" | "Level at the top" |
| Standings, a story | "Three rounds won in a row" · "Level again, for the third time" | The gap |
| Twist | "195 points off the lead" | |
| Dark final | "3 home, 5 still out there" | |
| Winner | "Won by 24, from 11 behind" | "Won by 24" |

- **One line at a time.** In play the wording changes every 8 s at most. The number inside it is live.
- **In a Placings room** the same facts count points by place: "3 points between first and second".
- **One is singular:** "1 point between first and second".
- **Captions only.** The 112 lines written for round 2 have no numbers in them, so they can't do this. [host.md](host.md) keeps them. See decision 19.
- **Poses in build 1:** five of the [twelve](round-2/poses.webp). 11 waiting, 3 for the line-up and the reveal, 6 the title, 7 the standings, 10 the winner. Plus his visor. Pose 9, applause, waits for the best moment.

---

## 7. 2, 6, 8 and 16 players

Round 3 drew 4, 8 and 16. **2 and 6 aren't drawn.** These are the rules they follow.

| | 2 | 6 | 8 | 16 |
|---|---|---|---|---|
| **Sizes** | The four-player ones | The eight-player ones, wider slots | As drawn | As drawn |
| **Names** | One line | Two steps. One line if every name fits its own slot at 32 px | Two steps | Three steps, 28 px |
| **On a live stack** | Badge, `+N`, total, name | The same | The same | The same, at 28 px |
| **Live pictures, build 3** | Two, always these two players | Two: whoever's climbing, whoever's close | Two | One: whoever just climbed, or the leader |
| **Puzzle and final** | Full width, two wide stacks near the middle | Full width | Full width | Full width |
| **Brilliant moment** | None | Yes | Yes | Yes, nine places round the climber |
| **Last ten** | Captain silent | Silent | Silent | "12 still running" |
| **Winner's replay at the reveal** | Yes | Yes | Yes | No |
| **Reveal lands by** | 1.7 s | 2.5 s | 2.9 s | 2.9 s |
| **Winner** | Two cards, no small stacks | Three cards, three stacks | Three cards, five stacks | Three cards, thirteen stacks |
| **Line-up** | Two cards | One row | One row | Two rows of eight |

**Which size a room gets:** up to 4, 5 to 8, 9 to 16.

- **Placings with two players** pays 1 for a win and 0 for a loss, so the total is games won. In a six-round match the scale is 6 at most. Decision 16 matters most here.
- **Somebody leaves:** their stack dims and stays until the standings. Then it goes to the end, marked "Left".
- **Somebody goes quiet:** their badge dims. *New:* the TV is only told once they've missed two rounds, so today nothing shows before that.
- **Level on points:** the same height, and they share the place number.
- **On zero:** the badge sits on the floor line, with 0 beneath it. At 16 in a Placings room that's common: 11th and below earn nothing.
- **Knockout:** a player who's out moves to the end, unlit, with "Out in round 3". Not drawn.
- **Long names:** never cut. All sixteen of [16 letters](round-3/names-16.webp) fit at 28 px or bigger, a few in narrower letters.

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

So **most built-in TV browsers are below what the app asks for**. Some of it may still draw. I haven't tried one.

**What I'd do:** build the show as its own light page with its own plain stylesheet: no layers, `color-mix()`, `:has()` or container queries, and code built for Chrome 85. Round 3 is flat shapes, so it needs none of them. The show channel asks for nothing newer than a plain `WebSocket`. Until that's proved, promise a laptop or an up-to-date stick (decision 5). Check first on Joe's own TV.

### What it must handle

Targets to test against, not measurements.

| | Must hold on a cheap TV |
|---|---|
| Stacks | 16 rising at once, 30 frames a second or better |
| Messages | One every 2 s on average, eight in a second at most (the channel's own limit) |
| Pictures, build 3 | One, at 30 frames a second, or a still |
| Memory for images | Under about 60 MB unpacked. Load only the Captain's poses the next beat needs |
| First load | Under 3 MB, sounds aside |
| Four hours on | No slow growth |

### What steps down, and in what order

Use the app's own test for a slow screen (**code**, `lowEnd.ts`), which now also counts a screen that has crawled for the last three seconds. Never step back up during a show.

| Step | What goes |
|---|---|
| 0 | Nothing |
| 1 | The soft glow round a block, confetti from 60 pieces to 20 |
| 2 | One picture, not two, in 2D or at 30 frames a second |
| 3 | No live pictures. Stacks go full width. Replays become a still |
| 4 | Drawn at 1280 × 720. Flares become a plain colour change |

- **What never goes:** the stacks and their rise, the clock, the Captain's line, and the winner's name landing on time.
- **The glow is a blur in my drawings.** Build it as a soft picture behind the block instead: a live blur on 16 stacks is the dearest thing on this set.
- **The Captain is still pictures**, never a live 3D model.
- **Edges:** some TVs crop the picture. Everything drawn sits at least 36 px in. Offer "Fit to screen" on the pairing page.
- **Sleep:** ask the browser to stay awake while a room is on. Nothing does today.
- **Burn-in:** the logo and code sit still all night. Dim them to 60% after two minutes on one screen.
- **Remotes:** every button must work with arrows and OK. There are two: Sound on and Leave.

---

## 9. The show channel

**For the live server session.** When these notes were first written the channel didn't exist, so this section was a wish list. It's now built and switched off, on `claude/wonderful-noether-14h8w2` (`docs/live/server-plan.md` section 13, and `src/lib/live/show/`). This is what the show takes from it, and what's still missing. **Nothing here stops build 1.**

### What it already gives the show

| The show needs | The channel | Good enough? |
|---|---|---|
| Everything, on joining | The whole view comes first | Yes |
| Phases, with the results in the same message | The app's own view, about 0.25 s after a change | Yes |
| Live scores | One a second from each phone at any size, passed on twice a second at most | **Yes.** I'd asked for four a second. One is enough with a 400 ms rise |
| Points at risk | With the score | Yes |
| How far through a puzzle | A share, never a number | Yes, for puzzles whose goal line counts |
| Who's home | In the view | Yes. The dark final uses only this |
| Combos | Third and fourth milestones, 10 s apart a player | Not needed: round 3 has no place for them |
| Reactions | Checked by the app, one a second a player, marked small in play | Build 2 |
| A room on one field | Places, points, finishes, and the TV's ticket to watch | Build 3 |
| Whether a TV is on, for phones | `readRoomTv`, muted or not | Yes. Build 1's third app change uses it |
| Falling back | Straight to asking every 2 s | Yes. That's build 1 without the channel |

### What's still missing

| # | What | For | Who could add it | Fresh |
|---|---|---|---|---|
| 1 | **A finished player's last live score.** `tvFeed.ts` drops it when they finish. Round 3 keeps the stack standing | Build 1 | The TV's own store: keep the last one it was sent. Nothing changes on the wire. **Needs decision 18 first** | |
| 2 | **Whose room it is** | Build 1 | The app's view | |
| 3 | **Who's ready**, in the lobby and before a round. The view has no such field, and a phone's "moved" doesn't fire for it | Build 1 if it's easy, else 2 | The app's view, and the phone's "moved" | 1 s |
| 4 | **Who has gone quiet.** The view only knows someone who has missed two rounds | Build 2 | The app's view | 5 s |
| 5 | **The round's scores during `reveal`** | Build 2, if 3b is a yes | The app's view, once every result is in | 250 ms |
| 6 | **The TV's own pairing code** | Build 2 | The app and the channel: a connection with no room yet, then "you belong to room X" | 1 s |
| 7 | **The twist** | When it's switched on | The app's view | 250 ms |
| 8 | **Head-to-head tables:** who meets whom, points, over, and a watch ticket for each table on show | Build 3 | The live server. Its plan still lists both as to do | 300 ms |
| 9 | **Live arcade pictures, held back** | Build 3 | The live server, below | |
| 10 | **Call it:** one name a player a round | Later | The channel | 1 s |

### What the show promises back

1. The TV only listens. It never sends a score, a choice or a command.
2. It draws `far` as a ring and never as a number.
3. A result on screen always comes from the view, never from a live score.
4. Every sound goes through `tvOnce`.
5. It works with the channel off, slow or gone.

### Rules to keep as they are

- Nothing live in a rated or tournament room, or in a dark final.
- Everything held back is held back **on the server**. A TV is a web page and anyone in the room can open it.
- Seats, never accounts.

### Pictures of an arcade game · *build 3*

Joe's rule: never a live puzzle, and an arcade picture only once it can help nobody. Each game is one of three kinds:

| Kind | Hold it back until | Example |
|---|---|---|
| **By the clock**: the same thing happens to everyone at the same second | Everyone still playing has passed that second. In practice, about a second | Targets on a timer |
| **By place**: a course everyone runs at their own speed | The slowest player still running has passed that spot | Vertigo, Downhill |
| **By the deal**: a board or a hand | Everyone's home | Cards |

- Follow already streams a player's inputs to a finished player's phone. **It holds nothing back**, because only finished players may watch. A TV is seen by everybody.
- So the server keeps each input until its turn. **Never send it early marked "don't show yet".**
- One slow player can hold back a course game all round. Then there's no picture and the stacks take the width.
- **Tables sharing one deal:** a two-seat match takes its seed from the round's own puzzle (`ticket.server.ts`), so a table that's ahead would show the others what's coming. Keep the shared deal and hold the picture back.

### Cost

The channel's plan puts a 45-minute show at $0.0044 at most, with 16 players. Pictures would add to that and haven't been priced.

### Questions for that session

1. Joe's yes to decision 7 and the plan's "live scores are dropped as each player finishes" disagree. If he picks the first, is there any reason not to keep it in the TV's own store?
2. Can `ready` join the view and the phone's "moved" cheaply?
3. How many puzzles send `far` today? I counted about a dozen files that report progress to the goal line, not every puzzle.

---

## 10. Decisions

The numbers stay as they were, so references still work.

### Decided

| # | Decision | Joe's answer |
|---|---|---|
| **Look** | Round 3, as drawn | **Yes, 25 December.** Rounds 1 and 2 are superseded |
| **1** | May the TV have a crowd? | **Not in the first build.** Then try it on the TV alone, once, with friends in the room |
| **2** | What does the Captain sound like? | **Captions only in the first build.** The announcer keeps the calls the TV already plays. What comes after is open again: decision 19 |
| **3a** | Do phones stop giving away the order before the TV has it? | **Yes, in the first build** |
| **4** | The Captain's twelve poses | **Yes to all twelve** |
| **5** | Which screens do we promise will work? | **A laptop, or a stick with an up-to-date browser**, until the light page is proved |
| **7** | May a finished player's stack keep its last live score? | **Yes, in ordinary rooms.** But see decision 18 |
| **8** | What does a stack show in a Placings room? | **The points you'd get if the round ended now.** But see decision 16 |
| **9** | Does a TV stop people skipping beats? | **Yes. With a TV on, only the host can skip** |

**Also settled:** one scale from zero. A fact, never a vague line. The bolt beside the logo. No live points in puzzles. Never a live puzzle picture. The Captain on stage between rounds and a visor in play. A Classic room's final is dark. A Party room's is lit unless its host turns that off.

### Open, and build 1 needs an answer

| # | Decision | My recommendation |
|---|---|---|
| **16** | **What do live stacks show in a Placings room, now it's the default?** Decision 8 was made when most rooms added up scores. As decided, a stack moves only when two players swap places, and in a race game the TV can't tell the places from the scores | **This round's score, from zero to 200, with everyone starting level.** The stacks rise all round, as in the clip. At the reveal they change to the night's points and the points for the round land on top. Total score rooms stay as drawn |
| **18** | **When a player finishes, does their stack keep its live score?** You said yes to me (decision 7), and round 3 shows it. The live server's plan, which carries your name and the 25th, drops live scores as each player finishes | **Keep it.** The room has just watched it climb, and it's plainly a live number until the reveal. Without it a finished player's block vanishes |

### Open, for later builds

| # | Decision | My recommendation |
|---|---|---|
| **3b** | May the TV reveal the round while phones show the answer? | **Yes, in build 2.** It makes room for the best moment and makes no phase longer |
| **6** | May the TV know the game's name before the phones? The gap is now 1.2 s in most rounds, 3 s in the first | **No.** Anyone can open a TV page. Split the title in two, as 3.5 describes. It's what the app does today |
| **10** | The interval: once, or every round? | **Once, after the middle round** |
| **11** | May a face-off replace the split on time? | **Yes, for first place only**, in ordinary rooms. It changes a rule, so it needs a stamp |
| **12** | Who is the sofa? | **Players who've finished or are out.** That's what the channel already allows. Guests would need a way in and somebody able to remove them |
| **13** | Does Call it score points? | **No.** People would play the vote instead of the game |
| **14** | The poster: whose name and picture may be shared? | **First names and colours by default, hidden players as their colour and initial.** Worth a word with your adviser first |
| **15** | How do the show and a party game share the screen? | **Theirs above, 1920 × 944. The Captain's line below**, where round 3 already puts it. Their stand-ins for the host and captions give way to these |
| **17** | In a Party room's lit final, do the stacks show the night's total? The room would see who has won before the winner's screen | **No. Show the final's own score, from zero**, as in decision 16. Every score is live and the winner is still news |
| **19** | How does the Captain ever speak, now his lines carry numbers? | **Leave him as captions** until you've had one real evening with it. If he needs a voice then, record the numbers 0 to 200 and about twenty short phrases |
| **20** | What gets drawn before it's built? | **Head to head and the whole room on one field**, one picture each, just before build 3. Look at everything else in section 11 on the first working version |

---

## 11. Not drawn, wrong or missing

**Not drawn in round 3.** Joe asked for no more drawing, so these are described above and need a look on the first working version:

- **A Placings room.** It's the default, so look at this first.
- Time's up, while phones show the answer (3.11). It's up for about ten seconds every round.
- The lead change at the start of the standings.
- The live round with no pictures, which is what build 1 has.
- 2 and 6 players, and every size but 4, 8 and 16.
- The wait for ready, and "Scores are in".
- Pairing, TV lost, and the ending: older pictures on older sets.
- The phones. Theirs are round 1's, and still show round 1's stage.
- A lit final, head to head, the whole room on one field, and round 2's extras.
- Somebody who has left, gone quiet or is out.

**Where the build should differ from a picture:**

- The winner: the top two are grey until the name drops.
- The title: the game's name comes after the round's.
- The lobby: "7 in", until the TV knows who's ready.
- "Ali's best is 184", "Crowns master" and "0.2 s to spare" need facts the TV isn't sent. Leave them out until it is.

**Faults elsewhere:**

- **Live scores may blink in rooms of eleven or more, when the TV asks every 2 seconds.** Phones there send too slowly for the 2.5 s the TV waits before dropping someone (**code**, `liveHz` and `STALE_MS`). I read this in the code and haven't seen it. **The channel fixes it for the TV.** Without the channel, the TV should hold the last score instead.
- **The Captain's left hand comes out blue** when it's open or relaxed. Its shading points the wrong way in the model on `claude/looks-foundations-dec24`. I corrected it in these pictures only.

**What changed since these notes were first written:**

- Round 3's look, scale, rings, places chart and facts replace round 2's stretched gaps, clear boxes, running totals, written lines, beams and tinted sets.
- New rooms score by place. The first notes said Total score was the default. It isn't any more.
- Titles, line-ups and standings have new lengths, and there's a "Round over" and a lead-change moment.
- The show channel exists.
- A Party room's final is lit by default.

**Not checked:** a real TV, a real phone, real speed, real sound levels, or any of the repo's checks.
