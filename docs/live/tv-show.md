# The TV game show

2 January 2027. What a room's television shows, so that a room feels like a live show everybody is in. Joe signed the look on
25 December 2026: round 3 on `claude/tv-show-mockups-dec24` (PR 896). **Nothing has been seen on a TV or a phone yet.**

**It is off.** With it off, and in every room it isn't for, the TV, the phones and the room are what they were.

## Switching it on

Three things have to be true, and each is off or shut by itself:

| | Where | Who it lets in |
|---|---|---|
| The show is in the build | `JOULZ_TV_SHOW=1` in front of the deploy (`scripts/tv-show/plugin.ts`). The repo's `TV_SHOW_ENABLED` stays `false` | Nobody yet |
| The live server's show channel | `bash scripts/live-server.sh joulz.uk on show` | Nobody yet |
| The door | The one row of `live_door` ([go-live.md](go-live.md), boxes B and C) | Rooms hosted by an account on its list |

**The door is the live rounds' own.** Opening it for live Rally opens it for the show, if the show is in the build, and shutting it shuts
both, within 5 seconds and with no deploy. Without the second, the show still works: it asks every two seconds, like the TV today, but live
scores come with each answer and puzzle progress doesn't come at all.

To deploy it with live Rally, both flags go in front of the same command:

```bash
JOULZ_LIVE_HOSTS=1 JOULZ_TV_SHOW=1 bash scripts/deploy-local.sh <the secrets file>
```

The build must print `[tv-show] the TV game show is in this build`. The test address has it on already (`TEST_SWITCHES`); its own door has to be
opened the same way.

## What it shows

Each screen starts from the room's own clock (`phaseStartedAtMs`), never from when the news came. A TV that comes late, or comes back, is
where the room has got to.

| The room | The TV | For |
|---|---|---|
| Lobby | The code, the QR, everybody in as they come | |
| Prepare to Duel | The line-up: everybody's card | 6 s; 2.5 s when the same people play again |
| Round title | The round and its category, what it is worth, the gap at the top | 5 s |
| Instructions | The game's picture and name | |
| Play, a game with live scores | The stacks rise as points come. A finished player's locks where it is, with a tick | |
| Play, a puzzle | The stacks stand, and a ring round each badge fills with progress | |
| The last ten seconds | The number, across the screen | 10 s |
| Answer reveal | Time's up: who is in, and "Your answer's on your phone" | 8 s, after the phones have handed in |
| Race lanes | Every score climbs from the floor at one pace, so the best lands last | 6 s |
| Round results | The round's stored scores, and the winner's own run beside them (up to eight players) | 5 s |
| A change at the top | Who leads, and by how much | 2 s, or 0.9 |
| Standings | The stacks melt together and slide to their new order; places, who climbed, the gap | 8 s |
| The last round of a match | In the dark: who is home, no score | |
| Winner | Drum roll, third, second, first, then the table to stay | The room's winner reveal |

Joe's two decisions: in a room that counts **Placings** the stacks are the round's live points in play, and points for places only at the
standings. A **finished** player's stack locks at its score and is marked.

Anything else a room can do (a tie-break, a draft) has no signed screen, and is the TV as it was. A live match of two keeps its court and its result,
as on the TV today, with the show round them.

## Rules it keeps

- It only watches. It sends nothing but that its sound is on, as the TV always has.
- Before a round has ended it is told no stored score and no answer. The lanes' scores come with the reveal, at the moment the phones get theirs.
  In the last round of a match or a tournament it is never told them.
- Every figure after a round is the stored one. In play they are the phones' live points, as on the phones' own live standings.
- A player who finished before the TV came is marked finished with no score, because nobody tells it one.
- No text is cut: a name narrows, then closes up, then goes down to 28 px, and with sixteen players the names stand on three steps or four.

## The code

| | |
|---|---|
| `src/lib/tv/show/model.ts` | What is on the screen at a moment: pure |
| `src/lib/tv/show/facts.server.ts` | What the TV is told beside its usual view |
| `src/lib/tv/show/door.server.ts` | Which rooms have it |
| `src/components/tv/show/` | The set, drawn at 1920 × 1080 and scaled whole |
| `scripts/tv-show/compare.ts` | Every screen beside its signed sheet |

The live server isn't changed. The app lets a room use the channel where it is on for everybody, or where the room has the show.

## Checks

- `tv-show-check`: the switch, the door, the pace, what the TV is told, places, the words. No browser.
- `tv-show-screens-check`: every screen with 2, 4, 6, 8 and 16, at both sizes, with the longest names and with no movement.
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

Every difference:

| Screen | Signed | Built | Why |
|---|---|---|---|
| All | Nothing at the bottom right | "Sound on", until it is pressed | A browser plays nothing until somebody presses something |
| All | Older, plainer badges and card art | The app's own of today | They were redrawn after the sheets |
| Lobby | "7 in, 1 to come", one badge dim | "8 in", all lit | The TV isn't told who is ready |
| Line-up, 4 | "Crowns master" over the tier | The tier | The card doesn't carry it |
| Title | A picture of a game being played | The game's own poster | Live pictures are a later build |
| Title | "Ali's best is 184" | Not there | The TV isn't told it |
| Title | The game's name from the start | The category for 5 s, then the name | The room keeps the game back until the phones have it |
| Live, last ten | One or two players' games | Not there. In play the stacks use the whole floor, as in a puzzle; in the last ten that space is empty | Live pictures are a later build |
| Round board | A picture of the winner's game | The winner's own stored run, playing | |
| Dark final | The dark stacks slightly lighter | Slightly darker | The players' own colours, dimmed |
| Winner, 4 | "Sam wins" a little larger | A little smaller | So the longest name never touches the third card's place |
| Winner, 16 | Names on three steps, the long ones squeezed | On four, when any is longer than 12 letters | So none goes under 28 px |
| Winner | Confetti in the air | It falls and comes to rest, in other places | It moves |

**Screens with no signed sheet**, drawn to match, for Joe to see: two and six players (the stacks stand closer, in the middle), the category before the
game's name, time's up, the race lanes, the change of lead, "Scores are in" before a hidden final, and the drum roll.

**Signed but not in this build,** because the room or the channel has nothing for them yet: live game pictures, somebody brilliant, the best moment, the
interval, the lit party final, who is ready, and points at risk. The phones are as they were: none of the notes' changes to what a phone shows
while a TV is on (sections 1 and 3a) is made.
