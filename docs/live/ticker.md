# The in-game event ticker

Signed Dec 2026 ("standing still"; draft PR 959, `docs/design/mockups-dec-2026/competitive/` on
`claude/competitive-mockups-dec25`). Built 25 Dec 2026. A 30 px strip of its own between the live header and the game says
what the other players are doing: name, verb, thing. It works in rooms and in ranked matches, on phones. A
computer's game screen has its own side panels and no ticker.

It is display only. It listens and never writes: no sim, input log, grade, score or stamp knows it exists.

## How it moves

- Lines sit side by side, the newest at the right. The row stands still, and steps one place left (280 ms) only when a line
  lands. The oldest fades (180 ms) once there isn't room for all of it, or after six seconds with nothing new behind it.
- Your own lines are gold and go first. Lines come in at least 0.6 s apart. With more than three waiting, the plain finishes
  join: "Jo and 3 more finished".
- Where no line is, the strip shows your place and the gap that matters ("2nd of 16", "5 behind Sol"), or how many are done.
- Reduce Motion: lines appear and go in place. Nothing moves.
- Text is 12 px, 13 px at rest, and never under 10. A line is shown whole or not at all.
- Where the ticker shows, it says who has finished, so the "finished" ping's strip steps aside. The ping's sound stays.

## What it says

`src/lib/live/ticker/rules.ts`. Only what phones send today is read, and a line shows only when what arrived can mean nothing
else. Older rounds, whose points differ, say nothing.

| Line | Games | Read from |
|---|---|---|
| took the lead | every arcade game | the live scores, once a lead has lasted long enough for everyone to have been heard |
| finished | every game | the stored result (`submitted_round`) |
| is out | Breaker, Rally, Wavefront, Fission, Meteor, Spacewalk, Pinball, High Rise, Swerve, Outpost | the player's own stored result, sent as `o` in their next packet |
| lost the base; was struck down; crashed two planes | Iron Wall; The Storm; Landing Lights | the same |
| reached the final sprint | Hover | position; rooms only |
| started the last lap | Apex | position; rooms only |
| is near the finish | Grappler, Vertigo | progress; rooms only |
| is near the summit | Moon Climb | progress; rooms only |
| reached the last checkpoint | Orbit | progress; rooms only |
| banked a big haul | Gold Rush | one rise of the score |
| built 30 floors | High Rise | the score |

A game with no room for the strip (below) shows none of these.

The games retired on 31 Dec 2026 say nothing of their own; their lines are commented out in `rules.ts` for a return.

Swish and Ringer are read from how far a score rose between two packets. In a big room packets are four seconds apart and most
rises could be made more than one way, so those two lines appear mostly in rooms of up to four. A sent moment would fix that.

"Is out" sends no new moment from a game. The phone's own stored result already says how the run ended; its race packet carries
one flag, `o: 1`, from then on. A run that ended within three seconds of the clock only finishes.

## What it never tells

`src/lib/live/ticker/tracker.ts`, proved by event-ticker-check.

- **A room's last round** is dark: no channel opens. The strip says only who has finished.
- **A ranked match's last fifth** (the ghosts' own rule, `ghostQuietFrom`): nothing about the other player, a finish included.
  The strip reads "Scores hidden until you both finish". The ping's strip and sound are quiet too.
- **A finished player's score** is held until the reveal. Their readings stop counting the moment they finish. No line is made by
  passing them, and from the first finish the resting text is how many are done, not a place.
- No answers: nothing about a puzzle but who has finished.
- A recorded ranked rival sends no packets. Their line comes from the score the header already shows, hidden when that is.

## Room

Since 2 Jan 2027 a ranked 1v1 on a phone or tablet draws its own score bar, whose one event line says what the ticker would
(`docs/rated/score-bar.md`); the strip is for ordinary rooms and for 4 and 8 players.

The strip is 30 px of its own, so the game under it gets 30 px less. It shows only where nothing played or tapped gets any smaller
for it (`src/lib/live/ticker/room.ts`). Measured 25 Dec 2026 with the game's clock stopped, the same instant with and without
the strip, in a room of 16 with 16-character names at 375 x 667 and 390 x 844.

**19 of the 108 games have the room:** Blueprint, Breaker, Checkout, Chroma Lines, Crowns, Flightpath, Free Cell, Gold Rush, High Rise, Lamplighter, Moon Climb, Mosaic, Night Shift, Pipeline, Puck Rush, Shikaku, Swapword, Tents and Trees, Trail.

In Safari with its bars showing (390 x 664) three of those would shrink, so the strip stays away there: Flightpath, Shikaku, Swapword. On any
screen shorter for its width than that, and on tablets, no game has it.

**89 games don't.** Most screens now draw their board to fill the phone, so 30 px off the top comes off the board. There the strip isn't
drawn at all and the "finished" ping stays as it was.

- **13 shrink at 375 x 667 only** (about 5 %) and keep their size at 390 x 844: Coral Pop, Curl Champ, Grappler (since swingRev 24, 2 Jan 2027: the forest race fills the phone), Heave, Hover, Iron Wall, Landing Lights, Orbit, Outpost, Rainbow Bridge, Swish, Tilt, Topsy-Turvy (since 26 Dec 2026, when its buttons got their signed place back).
- **34 arcade games shrink on both** (about 5 % at 375 x 667, 4 % at 390 x 844; some in height alone): Apex, Blockzone, Bonk, Charge & Bank, Circuit Duel, Crazy Golf, Cue Ball, Downhill, Fission, Five Hands, Gemstone, Home Run, Mahjong Solitaire, Meteor, Minefield, Pinball, Pull!, Rally, Ringer, Roofbound, Rummy Rush, Slipstream, Spacewalk, Summit, Swerve (since swerveRev 6, 31 Dec 2026: the whole screen steers), Tempo, Tenfall, The Divide, The Reactor, The Storm, Top Bins, Touchdown, Vertigo, Wavefront.
- **42 puzzles shrink on both**, nearly all in height alone (cells 5 to 7 % less tall at 375 x 667, 4 to 5 % at 390 x 844; the
  width stays): Ascend, Ball Tracker, Ballpark, Bomb Defusal, Box Six, Codebreaker, Colour Flood, Common Ground, Counterweight, Don’t Break the Chain, Double Take, Exact, Forage, Gridlock, Hanoi, Hundred Metres, Integer Pyramid, Interlock, Island Link, Kakuro, Labyrinth, Lightbender, Lookout, Loopline, Matchmaker, Nucleus, Polypotions, Regions, Round Trip, Roundabout, Safe Cracker, Skid, Slider, Snap, Strikeout, Tessellate, Three Cups, Trio, True Colours, Turntable, Untangle, Word Thief.

Four of the arcade games (Downhill, Roofbound, Slipstream, Vertigo) move too fast for the pictures to settle it at 390 x 844; they
shrink at 375 x 667, so they are left out.

So these games' own lines are built and wait for room: Apex, Fission, Hover, Iron Wall, Landing Lights, Meteor, Orbit, Outpost, Pinball, Rally, Ringer, Rummy Rush, Spacewalk, Swerve, Swish, The Reactor, The Storm, Top Bins, Vertigo, Wavefront.

A new game starts without the strip. To add one, run `bun scripts/event-ticker-room-check.ts <game> --report` and give it a line in
`room.ts` only if its picture is found unscaled and no piece is smaller.

## The off switch

`public.app_switches`, row `event_ticker` (migration `20261225210000_event_ticker_switch.sql`), beside the event feed's. It is on
once the migration has run; a missing row reads as off. In the Supabase SQL editor:

```sql
UPDATE public.app_switches SET is_on = false, updated_at = now() WHERE name = 'event_ticker';
```

Phones ask as a room opens and again every two minutes or so between rounds (`useTickerOn.ts`). A round keeps the answer it
started with, so its game never moves. Off, every screen is as it was, the ping's strip included. There is no line in
Settings: the signed design shows none.

A phone asks for the switch as its lobby opens and keeps a yes for two minutes, for the tab. Since 30 Dec 2026 an "off" is asked
again after 15 s and a request that failed stores nothing: the server also says off for a read that failed or was limited, and
that one answer used to take the strip off every round begun in the next two minutes.

## Checks

- **event-ticker-check**: the words, the proofs, the privacy rules, the order, the packet, the switch, contrast and Reduce Motion.
- **event-ticker-room-check**: every live game with 16 players and 16-character names at both phone sizes (and Safari's), pixel for
  pixel with and without the lines, and nothing smaller than with no strip.
- **event-ticker-frames-check**: the frame times of three busy games with the ticker and without.

## Next: moments the games would have to send

Not built. Each needs its stage to send one moment when it happens. The packet already carries room moments (`m`, at most one
every ten seconds from each player), so each line needs a code there, a call where the stage draws that moment, and its words in
`rules.ts`. Puzzles open no live channel today: theirs would need one first. "Works it out" means the stage has to count or
compare something it doesn't today.

One shared line is waiting too: **has one life left**, in the arcade games with lives. The stage already knows it.

**Retro**

| Game | Line | When | What it needs |
|---|---|---|---|
| Breaker | has ten bricks left | The wall is down to its last ten bricks | The stage already knows it |
| Rally | hit a narrow finish | Their first narrow finish, the harder of the two | The stage already knows it |
| Wavefront | destroyed the gunship | The gunship is destroyed, after wave three | The stage already knows it |
| Wavefront | reached the mothership | The mothership appears, after wave five | The stage already knows it |
| Fission | reached the last wave | The fifth and last wave begins | The stage already knows it |
| Tempo | hit 50 perfects | Their streak of perfect notes reaches 50, once a run | The stage already knows it |
| Meteor | circled five stars | The first loop that closes round five or more stars | The stage already knows it; not in the stored result, only in a replay |
| Spacewalk | has one delivery left | Their fourth of five cargoes is delivered | The stage already knows it |
| Pinball | started multiball | Their first multiball starts | The stage already knows it |
| Pinball | hit a jackpot | Their first jackpot | The stage already knows it |
| Blockzone | cleared four rows | The first time one block clears four rows together | The stage already knows it |
| Gold Rush | reached the bottom layer | The first time they dig into the bottom of the four layers | The stage already knows it |
| Touchdown | has one pad left | They set off for the fifth and last pad | The stage already knows it |
| Touchdown | made a perfect landing | Their first perfect landing of the run | The stage already knows it |

**Sports**

| Game | Line | When | What it needs |
|---|---|---|---|
| Flightpath | reached the last set | Nine of twelve arrows shot, so the fourth set begins | The stage already knows it |
| Flightpath | hit three tens | All three arrows of a set score ten, first time only | The stage already knows it |
| Crazy Golf | reached the last hole | They tee off on the fifth and last hole | The stage already knows it |
| Crazy Golf | hit a hole in one | They hole any tee shot | The stage already knows it |
| Cue Ball | reached the black | Every ball needed is potted and only the black is left | The stage already knows it |
| Curl Champ | hit the button | Their first stone to stop on the button | The stage already knows it |
| Curl Champ | has one stone left | Seven of eight stones thrown | The stage already knows it; not in the stored result, only in a replay |
| Home Run | hit a home run | Their first home run | The stage already knows it |
| Home Run | hit a grand slam | A home run with all three bases full | The stage already knows it; not in the stored result, only in a replay |
| Top Bins | scored five in a row | Five goals in a row, once a run | The stage already knows it |
| Ringer | has one ball left | Eight of nine balls rolled | The stage already knows it |
| Downhill | passed the last split | They pass the second and last split before the finish | The stage already knows it |
| Slipstream | started the last lap | They start the third and last lap | The stage already knows it; not in the stored result, only in a replay |
| Puck Rush | needs one goal | They are one goal short of the target | The stage already knows it |

**Cards & Board**

| Game | Line | When | What it needs |
|---|---|---|---|
| Free Cell | completed a suit | Their first suit is complete, Ace to the deal's top card | The stage already knows it; not in the stored result, only in a replay |
| Mahjong Solitaire | cleared the last bridge | The last bridge tile comes off the board | The stage already knows it |
| Summit | has one peak left | The second of three peak tops is cleared | The stage already knows it |
| Summit | cleared ten in a row | Ten cards in a row without drawing, the first time | The stage already knows it |
| Five Hands | has one card left | The 19th of 20 cards is placed | The stage already knows it |
| Five Hands | made a straight flush | A finished row makes a straight flush, the best hand | The stage works it out from its own state; not in the stored result, only in a replay |

**Action**

| Game | Line | When | What it needs |
|---|---|---|---|
| Roofbound | cleared 30 in a row | 30 gates cleared in a row | The stage already knows it |
| Roofbound | landed ten golds | The tenth gold landing, the most that score | The stage already knows it |
| Grappler | got caught | The first time the pterodactyl catches them | The stage already knows it |
| Orbit | entered a black hole | Their first trip through a black hole | The stage already knows it |
| Night Shift | reached the last floor | They leave the second floor and reach the Treasury, the last of three | The stage already knows it |
| Night Shift | took the last bar | The gold bar on the last floor is picked up | The stage already knows it |
| Charge & Bank | banked ×6 | A deposit made at the full ×6 multiplier | The stage works it out from its own state; not in the stored result, only in a replay |
| Charge & Bank | lost ×6 | A surge wipes a charge that had reached ×6 | The stage works it out from its own state; not in the stored result, only in a replay |
| Swerve | broke six rocks | One Lance shot breaks six rocks or more, a whole storm column | The stage already knows it; not in the stored result, only in a replay |
| The Divide | reached the target | Their land first reaches the target | The stage already knows it |
| The Divide | took every beacon | The third and last beacon is taken | The stage already knows it |
| The Reactor | fixed every alarm | The last alarm is fixed with every one fixed cleanly | The stage already knows it |

**Strategy**

| Game | Line | When | What it needs |
|---|---|---|---|
| Tilt | reached the last maze | The last maze but one is done | The stage already knows it |
| Gemstone | hit a jackpot | Their first jackpot gem goes off | The stage already knows it |
| Gemstone | met every goal | Every colour's goal is down to nothing left | The stage already knows it |
| Coral Pop | freed every chest | The sixth and last chest is freed | The stage already knows it |
| Rainbow Bridge | reached the last level | The ninth coin is potted and level 10 of 10 opens | The stage already knows it |
| Circuit Duel | ran 24 in a row | 24 fresh tiles in a row, the streak that earns full marks | The stage already knows it |
| Outpost | reached the last wave | The last wave is sent in | The stage already knows it; not in the stored result, only in a replay |

**Word**

| Game | Line | When | What it needs |
|---|---|---|---|
| Strikeout | reached the last word | The fourth of the five words is solved | The stage already knows it |
| Word Thief | reached the goal | Their points first reach the goal; they play on for extra points | The stage already knows it |
| Forage | reached the target | Their points reach the round's target; they can play on to light more tiles | The stage already knows it |
| Lookout | found every word | Every listed word is found; only the hidden message challenge is left | The stage already knows it |
| Slider | has one row left | Every row but one is a word, which opens the last-row letter swap. Fire the first time only. | The stage already knows it; not in the stored result, only in a replay |
| Nucleus | used every tile | They play a word using every tile, which refills the ring; once a round at most | The stage already knows it |

**Number**

| Game | Line | When | What it needs |
|---|---|---|---|
| Counterweight | reached the last scales | Normal only: the first pair of scales balances and the second pair opens | The stage already knows it |
| Checkout | reached the last target | Only the last target is left: the third on Easy, the fifth on other levels. A reset can send them back to the start, so fire the first time only. | The stage already knows it |
| Ballpark | reached the last line | Ten of the 15 numbers are placed and the third line opens | The stage already knows it |
| Integer Pyramid | reached the last pyramids | The first pair of pyramids passes its check and the second pair opens | The stage already knows it |
| Exact | reached the last target | Hard and Expert only: only the last target is left, the second on Hard and the third on Expert | The stage already knows it |

**Speed**

| Game | Line | When | What it needs |
|---|---|---|---|
| Don’t Break the Chain | reached the last board | The last board starts: the sixth on Easy, the eighth on other levels. A break only restarts that board, so fire once. | The stage already knows it |
| Pull! | hit every pair | Not on Easy: the last group of clays has flown and they hit every clay of every pair (and every triple on Expert) | The stage works it out from its own state |
| Tenfall | reached the last target | Only the last target is left: the eighth on Easy and Expert, the tenth on Normal and Hard | The stage already knows it |
| Bonk | hit 20 in a row | They hit 20 gophers in a row with no wrong tap. A miss starts the count again, so fire the first time only. | The stage already knows it |

**Attention**

| Game | Line | When | What it needs |
|---|---|---|---|
| Three Cups | got ten in a row | They have picked the right cup after ten shuffles in a row, of the 12 in a round; can only happen once | The stage works it out from its own state |
| Labyrinth | has every key | Hard and Expert only: they take the last key, two on Hard and four on Expert, and only the exit is left | The stage already knows it |
| Landing Lights | reached the goal | Their landings reach the level's goal (18 on Easy, 26 on Normal, 32 on Hard, 38 on Expert; a low-fuel plane counts two) with planes still coming | The stage already knows it |
| Double Take | reached the last picture | They move on to the second of the two pictures | The stage already knows it; not in the stored result, only in a replay |

**Pattern**

| Game | Line | When | What it needs |
|---|---|---|---|
| Topsy-Turvy | reached the last board | The last board comes up (board 3 of 3; board 2 of 2 on Easy) | The stage already knows it |
| Skid | fell in a hole | Their first fall into a hole, which puts them and the ice back to the start | The stage already knows it |
| Lightbender | has one gem left | The first safe shot that lights every gem but one | The stage already knows it |
| Lightbender | has one shot left | One shot left after a miss | The stage already knows it |
| Pipeline | opened the valve | The first time they open the red valve | The stage already knows it |
| Trio | reached the goal | The goal is reached (10 trios on Normal; 6, 12 or 10 on Easy, Hard and Expert). Play goes on for extra trios, so this is not the finish | The stage already knows it |

**Logic**

| Game | Line | When | What it needs |
|---|---|---|---|
| Ball Tracker | has one marble left | A Go sends home every marble but one, for the first time, and more than the board sends by itself. Not on Easy, where the board often starts one short | The stage works it out from its own state; not in the stored result, only in a replay |
| Minefield | hit a mine | Their first mine hit only; later hits stay quiet | The stage already knows it |
| Colour Flood | joined the corners | The two corners join into one flood | The stage already knows it; not in the stored result, only in a replay |
| Round Trip | closed the loop | Their first closed loop. They can still open it and look for a shorter one until they press Finish | The stage already knows it |
| Codebreaker | has one try left | One try left and the code not cracked | The stage already knows it |
| Hanoi | placed the biggest ring | The largest ring lands on the gold post for the first time: the turning point, since every other ring stacks on it | The stage already knows it; not in the stored result, only in a replay |

## Pictures

`bun scripts/shots/event-ticker-shots.ts --out=<folder>` draws the signed sheets' own scenes in the real room screens (`--clips`: the
busy rooms of 16, and one with Reduce Motion on). The build beside the signed sheets, and the clips: `screenshots/event-ticker-dec25/`.
