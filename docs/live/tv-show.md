# The TV game show

2 January 2027. What a room's television shows, so that a room feels like a live show everybody is in. Joe signed the look on
25 December 2026: round 3 on `claude/tv-show-mockups-dec24` (PR 896). **Nothing has been seen on a TV or a phone yet.**

**It is off.** With it off, and in every room it isn't for, the TV, the phones and the room are what they were.

## Switching it on

Three things have to be true, and each is off or shut by itself:

| | Where | Who it lets in |
|---|---|---|
| The show is in the build | `JOULZ_LIVE_HOSTS=1` in front of the deploy brings it with everything else live ([go-live.md](go-live.md)); `JOULZ_TV_SHOW=1` is the show alone (`scripts/tv-show/plugin.ts`). The repo's `TV_SHOW_ENABLED` stays `false` | Nobody yet |
| The live server's show channel | `bash scripts/live-server.sh joulz.uk on show` | Nobody yet |
| The door | The one row of `live_door` ([go-live.md](go-live.md), boxes B and C) | Rooms hosted by an account on its list |

**The door is the live rounds' own.** Opening it for live Rally opens it for the show, if the show is in the build, and shutting it shuts
both, within 5 seconds and with no deploy. Without the second, the show still works: it asks every two seconds, like the TV today, but live
scores come with each answer and puzzle progress doesn't come at all.

The build must print `[tv-show] the TV game show is in this build`. The test address has it on already (`TEST_SWITCHES`); its own door has to be
opened the same way.

## What it shows

Each screen starts from the room's own clock (`phaseStartedAtMs`), never from when the news came. A TV that comes late, or comes back, is
where the room has got to.

| The room | The TV | For |
|---|---|---|
| Lobby | The code, the QR, everybody in as they come. Whoever hasn't said they're ready is dim: "7 in, 1 to come" | |
| Prepare to Duel | The line-up: everybody's card | 6 s; 2.5 s when the same people play again |
| Round title | The round and its category, what it is worth, the gap at the top | 5 s |
| Instructions | The game's picture and name. Where the game can be drawn live, a run of it playing | |
| Play, a game with live scores | The stacks rise as points come. A finished player's locks where it is, with a tick. Beside them, up to two of the [games being played](#live-pictures) | |
| Play, somebody climbs two places within 15 s, or takes the lead | Somebody brilliant: their game, and everybody's places as lines with theirs thick. From five players, twice a round at most | 5 s |
| Play, a game whose points can still be lost (Charge & Bank) | Points at risk: a dashed block on top of the stack until they are banked | |
| Play, a puzzle | The stacks stand, and a ring round each badge fills with progress | |
| The last ten seconds | The number, across the screen, over the two closest games | 10 s |
| Answer reveal | Time's up: who is in, and "Your answer's on your phone" | 8 s, after the phones have handed in |
| Race lanes | Every score climbs from the floor at one pace, so the best lands last | 6 s |
| Round results | The round's stored scores, and the winner's own run beside them (up to eight players) | 5 s |
| Round results, every other round at most | [The best moment](#the-best-moment) at half speed, in the board's place | 5 s |
| A change at the top | Who leads, and by how much | 2 s, or 0.9 |
| Standings | The stacks melt together and slide to their new order; places, who climbed, the gap | 8 s |
| Standings of the middle round | Then [the interval](#the-interval): three awards | 10 s more |
| The last round of a match | In the dark: who is home, no score | |
| Winner | Drum roll, third, second, first, then the table to stay | The room's winner reveal |

Joe's two decisions: in a room that counts **Placings** the stacks are the round's live points in play, and points for places only at the
standings. A **finished** player's stack locks at its score and is marked.

Anything else a room can do (a tie-break, a draft) has no signed screen, and is the TV as it was. A live match of two keeps its court and its result,
as on the TV today, with the show round them.

**The Captain is the host.** His 33 lines stand where the fact stands, for a few seconds, and only when a figure on the screen bears them out
(`src/lib/tv/show/captain.ts`). Each is from the show's script or the app's own commentary. None was made up for this.

## Live pictures

Thirteen games have them: **Tempo, The Storm, Iron Wall, Charge & Bank** (the whole room at one moment) and **Hover, Roofbound, Grappler, Moon
Climb, Orbit, Vertigo, Downhill, Slipstream, Apex** (a course). In 3D where the game is. No puzzle, board or hand is ever shown, nor anything in the last round, a
rated room or a tournament, nor a round played on the live server, which has its own view for the TV.

The rule that no phone or person in the room can learn from the TV what is coming:

1. A phone says its own run in pieces, about once a second, over the show channel. Only its inputs: the TV replays them.
2. The live server holds a piece back until **everybody still playing has passed that moment** and, on a course, that place.
3. Only televisions are sent pieces. Phones never are.
4. What a phone sends isn't trusted: 20 messages a second at most, 4,000 characters in one, 400,000 kept for a player in a round. Past that it has
   no more pictures.

So a picture is a little behind the play. Somebody slow or silent holds everybody's back, and there may be none in a round; somebody finished or
away holds back nobody. A page that is reloaded in the middle of a run has no picture until the next one. `src/lib/live/show/heldRuns.ts`
holds the rule, so **the live Worker has to be deployed again for the pictures**; without that the show is as it was before them.

A screen that can't keep up gives up one picture and the glow, then the rest. The scores never wait for a picture.

## The best moment

Two seconds of the round winner's stored run at half speed, between how it was before and after, with what it was and when. At most every other
round, never the last, and never the finish itself. Its run is asked for as the answers show, when the round is over for everybody and the
phones may see it too, and made out of sight while the lanes land the scores.

The round board stands instead when the run has no such moment, the game has no run (puzzles), the picture isn't ready in time, the TV came late,
or it can't keep up. Apex, Downhill, The Storm, Iron Wall and Puck Rush have no moments of their own in their stored runs, so they always have
the board.

## The interval

Once, in a game of four rounds or more, after the middle round's standings: **Fastest start** (the best score of round one), **Biggest climb** (the
most places gained; with none of two or more, the biggest round) and **Closest call** (the smallest gap between a round's best two). All from
stored results; one with nothing to say is left out.

It takes the room ten seconds, so it is settled when the host starts: a room with the show on a TV then gets the token `interval:1`
(`momentTimings.ts`), and the server, the phones and the TV all count the same longer standings. A room without it has its usual times. The
host's Continue ends it. If the TV goes in the middle of a game, the room still waits those ten seconds unless the host goes on.

## What the phones do

Only while the show is on the room's TV, and back to normal when it goes:

- The lobby says who is ready, and a guest has "I'm ready". The room doesn't wait for it: the host starts when they like.
- After a round they stay on "Your run". The way to "Room" is hidden, as the TV is saying it.
- Only the host has Continue. The others are told what comes next, and when.

## Rules it keeps

- It only watches. It sends nothing but that its sound is on, as the TV always has.
- Before a round has ended it is told no stored score and no answer. The lanes' scores come with the reveal, at the moment the phones get theirs.
  In the last round of a match or a tournament it is never told them.
- Every figure after a round is the stored one. In play they are the phones' live points, as on the phones' own live standings.
- A game being played is shown only as far as everybody still playing has got (above).
- A player who finished before the TV came is marked finished with no score, because nobody tells it one.
- No text is cut: a name narrows, then closes up, then goes down to 28 px, and with sixteen players the names stand on three steps or four.

## The code

| | |
|---|---|
| `src/lib/tv/show/model.ts` | What is on the screen at a moment: pure |
| `src/lib/tv/show/facts.server.ts` | What the TV is told beside its usual view |
| `src/lib/tv/show/door.server.ts` | Which rooms have it |
| `src/lib/live/show/heldRuns.ts`, `pictured.ts` | What of a run may be shown, and which games |
| `src/lib/tv/show/best.ts`, `interval.ts`, `awards.server.ts` | The best moment, and the interval |
| `src/components/tv/show/` | The set, drawn at 1920 × 1080 and scaled whole |
| `scripts/tv-show/compare.ts` | Every screen beside its signed sheet |

The live server's own part is `src/lib/live/show/`: `heldRuns.ts` for the pictures, the rest as it was. The app lets a room use the channel where it is on for everybody, or where the room has the show.

## Checks

- `tv-show-check`: the switch, the door, the pace, what the TV is told, places, the words. No browser.
- `tv-show-screens-check`: every screen with 2, 4, 6, 8 and 16, at both sizes, with the longest names and with no movement.
  And the best moment and the interval as they run.
- `tv-show-phones-check`: the phones with no TV, with the show, and after it has gone.
- `tv-show-room-check`: whole games of 2, 8 and 16 from lobby to winner: the real app's answers, the real live Worker, the real `/tv` page, and a line
  that drops in the middle.

What no check here can say: how it looks across a room, how a cheap TV's browser keeps up, how it sounds, and how fast the real network is.

## Beside the signed sheets

Each pair has the signed sheet on the left and the built screen on the right, both drawn from the signed evening's own figures.

| Players | 1920 × 1080 | 1280 × 720 |
|---|---|---|
| 4 | [pairs](tv-show/pairs-4-1920x1080.webp) | [pairs](tv-show/pairs-4-1280x720.webp) |
| 8, and the title | [pairs](tv-show/pairs-8-1920x1080.webp) | [pairs](tv-show/pairs-8-1280x720.webp) |
| 16 | [pairs](tv-show/pairs-16-1920x1080.webp) | [pairs](tv-show/pairs-16-1280x720.webp) |
| Screens with no signed sheet | [pictures](tv-show/undrawn-1920x1080.webp) | [pictures](tv-show/undrawn-1280x720.webp) |

The phones, beside the signed ones: [pairs](tv-show/phones.webp).

Every difference:

| Screen | Signed | Built | Why |
|---|---|---|---|
| All | Nothing at the bottom right | "Sound on", until it is pressed | A browser plays nothing until somebody presses something |
| All | Older, plainer badges and card art | The app's own of today | They were redrawn after the sheets |
| Line-up, 4 | "Crowns master" over the tier | The tier | The card doesn't carry it |
| Title | A picture of a game being played | The same where the game can be drawn live; the game's poster for the others | A puzzle being played would say too much |
| Title | "Ali's best is 184" | Not there | The TV isn't told it |
| Title | The game's name from the start | The category for 5 s, then the name | The room keeps the game back until the phones have it |
| Live, last ten | One or two players' games | The same in thirteen games. In the others the stacks use the whole floor, as in a puzzle | See "Live pictures" |
| Best moment | "0.2 s to spare", "Three others stopped at that gate" | When in the run, what it was, and the round's own fact | No game records either |
| Interval | "3.8 s to the first gap", "One edge" | Scores and places | The same |
| Interval | A game being played for each award | The same for games with a stored run; the poster for a puzzle or a board | |
| Round board | A picture of the winner's game | The winner's own stored run, playing | |
| Dark final | The dark stacks slightly lighter | Slightly darker | The players' own colours, dimmed |
| Winner, 4 | "Sam wins" a little larger | A little smaller | So the longest name never touches the third card's place |
| Winner, 16 | Names on three steps, the long ones squeezed | On four, when any is longer than 12 letters | So none goes under 28 px |
| Winner | Confetti in the air | It falls and comes to rest, in other places | It moves |

On the phones (the signed ones are rounds 1 and 2's drawings, so their look is the app's own of today):

| Screen | Signed | Built | Why |
|---|---|---|---|
| The host's lobby | No code, no Share, no settings; rows for the TV's sound, the Captain and letting the TV go | The lobby as it is, with who is ready | The code and the settings are still needed on a phone. Sound is the TV's own button |
| A guest's lobby | Their badge, name and colour, and "I'm ready" | The same, with the room's code, settings and players round it | They're still needed there |
| After a round | One card: the score, the place, tonight's total, "look up first" | The app's own "Your run", then its own boards with no Continue but the host's | The notes ask for what a phone leaves out (sections 1 and 3a), not for a new screen |

**Screens with no signed sheet**, drawn to match, for Joe to see: two and six players (the stacks stand closer, in the middle), the category before the
game's name, time's up, the race lanes, the change of lead, "Scores are in" before a hidden final, and the drum roll.

**Signed but not in this build:** who is still reading the rules, a player's own best on the title, "Crowns master" on the line-up, and the lit party
final (party rooms show their last round their own way).
