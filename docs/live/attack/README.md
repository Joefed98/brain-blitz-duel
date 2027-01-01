# Attack: playing well hits your opponent

For Joe to choose from. Nothing here is in the app, and no live switch is touched.

- **Play it:** `index.html`. One file, no network, touch or keys. Choose the option along the top, then 2 or 5 players.
- **Watch it:** clips `clip-throw.webm`, `clip-trade.webm`, `clip-bell.webm`; stills `sheet-throw.webp`, `sheet-trade.webp`, `sheet-bell.webp`.

The falling pieces, clears and points are the app's own Blockzone. The rivals are scripted.

## The three options

They differ in who decides when rows are sent.

| | How it feels | What sends rows |
| --- | --- | --- |
| **Throw** (bold) | You hold a loaded weapon and pick the moment | Each row cleared lights one of six lights. Press Throw or swipe up. Lights are rows; all six are worth 8. Your rival sees your lights |
| **Trade** (middle) | A rally: hit, answer, hit back | Clearing 2, 3 or 4 rows at once sends 1, 2 or 4 straight away. Clear with the very next piece for one more each time |
| **The bell** (modest) | A race with a reckoning | Every 15 seconds, whoever has cleared fewer rows gets the difference, four at most |

**My pick is Trade.** It needs no new button, one rule covers hitting and answering, and it is closest to what the live server already does. In scripted matches the better player won every time, while rows still landed on both.

Throw is the most exciting but the least fair: a sharp player beat a steady one only 25 times in 40. The bell is the calmest, but between two sharp players almost nothing happens (under 2 rows land on each).

## One design for every game

A game supplies three things: what counts as good play, what is sent, and how it is drawn arriving. The rest is shared.

| Step | Shared rule | In Blockzone (Trade) |
| --- | --- | --- |
| Earned | Only by good play, never by luck or by waiting | 2, 3 or 4 rows at once; clears piece after piece |
| Sent | At once, to one player | 1, 2 or 4 rows, plus one for each clear in a row after the first |
| Warned | 3 seconds, on your own board and in words | Both walls light to the height that is coming, and drain |
| Answered | The same good play takes it off, oldest first; anything over goes back | Clear 2 or more at once, or keep a streak going |
| Landed | Between moves, never during one | After your piece locks, at most 2 seconds late |
| Capped | 4 at a time, then 2 seconds’ rest; 8 waiting at most | The rest are lost |
| Never fatal | A hit can’t end your run by itself | Rows never lift a stack above row 17 of 20 |
| Scored | Attacks give no points | Blockzone’s own points, 0 to 200 |

### Fair and readable
- **No surprise.** The header shows the rival’s stack, and your walls show exactly what is coming.
- **Identical for everyone.** Pieces and the gap in sent rows come from the room seed.
- **A way back.** Sent rows have one gap, so they can be dug out and sent back.
- **The losing line.** It is the top of the well, as now. You reach it by your own piece, after a warning.
- **The server decides.** Phones send moves only. The server works out every hit, and the stored moves replay to the same result.

### How the round scores
Each player’s score is their own Blockzone points, 0 to 200. The match decides the order: still in beats out, lasting longer beats going out sooner, then points, then the lower stack (waiting rows count). Scores are then handed out in that order, so the winner never shows a lower score than the loser. This is what the live server does today.

Two very good players often both reach 200. Then the lower stack decides, and both show 200.

### Rooms of 3 to 16
- **Who you hit:** the player still in who has been sent the fewest rows so far. Ties go to the next seat round. You don’t choose.
- **Why nobody is ganged up on:** each hit makes its target less likely to be next. In scripted rooms of five on Trade, the most and least targeted players ended about 1 row apart; in rooms of 16, about 2.
- **How you know:** your target’s face is lit blue in the header. Whoever is hitting you turns orange.
- **The bell** compares you with the middle of the room instead, so the weakest player is hit most. That is another reason it isn’t my pick.
- **Over five players** the header needs a shorter version: you, your target, whoever hit you, and how many are left. The page shows five, so this isn’t drawn yet.

### Ranked
Two players only, with the same rules. A dead level match goes on for up to 30 seconds, and the next row cleared wins. The live server already has that rule; this page doesn’t show it. Ranked should wait until friendly rooms have been played.

## Other games it suits

| Game | What you’d do | What they’d get |
| --- | --- | --- |
| **Coral Pop** | Big pops and freed treasure | A row of bubbles from the top |
| **Gemstone** | Long matches and chains | Locked gems, dropped in from above |
| **Breaker** | Clear a stretch without losing the ball | A row of bricks |
| **Fission** | Long chains | Extra atoms |
| **Wavefront** | Clear a whole formation | A few raiders in the next wave |
| **Iron Wall** | Hit with every shell | An extra tank |
| **Outpost** | Hold a wave without a leak | Extra enemies in the next wave |
| **Swerve**, **Meteor** | Near misses, big loops | Extra rocks, marked before they arrive |
| **Tenfall** | Targets hit in a row | Blocked tiles |
| **Bonk** | A run without a miss | An extra hedgehog |

I’d do **Coral Pop second and Gemstone third**: both already fill a board, so the Blockzone rules carry across almost whole.

**Not suited:**
- **Rally, Puck Rush, Cue Ball, Curl Champ:** you already play each other on one table.
- **Races and sports** (Apex, Downhill, Slipstream, Crazy Golf, Flightpath): a hit would spoil a clean run.
- **Free Cell, Mahjong Solitaire, Five Hands, Summit:** slow thinking; extra cards could make a deal impossible.
- **Word, Number, Pattern and Logic puzzles:** one answer, nothing to add to.

Games being retired are left out.

## What has to be built
1. Update the live Blockzone rules. Today rows land at exactly 3 seconds with the piece still in the air, and there is no streak, no limit of four, no rest and no limit on how high they lift you. It needs a new version stamp, so older rounds replay as before.
2. Rooms of 3 to 16 with attacks: the live Blockzone rules only hold two players today.
3. The real screens from these drawings, with sounds, and the header for more than five players.
4. The shared kit as its own module, with a check that every game using it keeps the caps and the warning.

## Decisions for you
| | My recommendation |
| --- | --- |
| 1. Which option? | **Trade** |
| 2. Friendly rooms only at first? | **Yes.** Ranked after you’ve played it |
| 3. In bigger rooms, can players choose who to hit? | **No.** It is what makes ganging up possible |
| 4. Can a hit ever finish someone off by itself? | **No** |
| 5. Which game is next? | **Coral Pop** |

## What was tested, and what wasn’t
- **Page test** (`source/test.cjs`), in a desktop browser at 390×844, 375×667 and 390×664: no errors, no network requests, no cut-off text. Every option sends, cancels and lands rows. A scripted player beat the Easy rivals in the one match tried for each option with two players, and again with five. Taps, drags, flicks, swipes and keys work.
- **Scripted matches** (`source/measure.ts`), 40 for each pair:

| | Rows landed on each, sharp v sharp | Sharp beats steady | Steady beats slow |
| --- | --- | --- | --- |
| Throw | 15.3 | 25 of 40 | 40 of 40 |
| Trade | 8.4 | 40 of 40 | 40 of 40 |
| The bell | 1.8 | 40 of 40 | 40 of 40 |

- The bigger rooms had fewer runs: 14 of five players and 5 of 16.
- **Not proved:** how it feels on a phone or against a person, and how it runs over a real connection. Scripted players don’t bluff, panic or hold a throw the way people do, so the Throw figures are the least certain.
- A full well is rare in Trade (3 of 40 sharp matches), so expect most rounds to go to the buzzer.

To rebuild the page: `bun docs/live/attack/source/build.ts`.
