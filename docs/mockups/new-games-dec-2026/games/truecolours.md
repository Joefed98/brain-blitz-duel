# True Colours (Speed, new, `truecolours`)

**Goal:** a card flips; grab the object shown on it in its true colour or, if none is, the one object that shares nothing with the card. Twenty cards a round, as fast and as cleanly as you can.

Pictures: [contact sheet, round 2 beside round 3](../../../../screenshots/new-games-dec-2026/truecolours-sheet.png), `screenshots/new-games-dec-2026/truecolours/` (start, play 1, play 2, win, loss, reveal and the four levels, at 375×667 and 390×844; round 2 in `round-2/truecolours/`).
Round 3 clip (8 s): [GIF](../../../../screenshots/new-games-dec-2026/clips/truecolours.gif) · [MP4](../../../../screenshots/new-games-dec-2026/clips/truecolours.mp4). The first four Normal cards flip one after another, a nothing-matches card among them (its "shares nothing" reasons light up). Each is grabbed in 0.55 to 0.78 s, and at the third right grab the streak turns ×2 and the payout doubles ("+10 ×2"). Round 2 clip: [GIF](../../../../screenshots/new-games-dec-2026/clips/round-2/truecolours.gif).

## Round 3: premium pass

**Look: our own illustrated objects on a card table.** The seven objects are redrawn as hand-inked illustrations: a thick ink outline, a lit body (light top left, deep bottom right), a hatched shadow side and a painted white highlight. They are still one bold colour each and readable at a glance, at 40 px on the reveal and 90 px on the table. Each object got real detail. The **kite** has four shaded panels, wooden spars and a tail with bows. The **boot** is a wellington with an opening, a tread sole and a shine on the toe. The **key** has a clover bow, a collar and a toothed bit. The **lamp** has a pleated shade that glows underneath. The **shell** is a scallop with alternating ribs. The **umbrella** has four lit gores and a wooden hook handle. The **fish** has scales, a striped tail and a bright eye. All seven are our own; there is still no ghost, bottle, book, mouse or armchair. The table is walnut with a gold inlay round deep oxblood felt (with a fine grain) under a warm spotlight and vignette. Each object sits on a gold-rimmed lacquer token with a soft drop shadow. The card has gold foil edges, corner pips and a sheen. Its face is deep navy so white and yellow objects still read, and its back is Speed orange with a gold lozenge pattern and an embossed emblem. **Win:** the card turns to gold foil with "20" and the streak, sparkles round it, every token lights in its object's true colour and the felt warms. **Loss:** the grabbed token cracks red, the rest dim, the inlay turns red, "−5, streak lost".

**Mechanic: a streak multiplier. Verdict: keep, with one rule.** ×1 for the first two right in a row, ×2 from the third, ×3 from the sixth. A wrong grab or a timed-out card puts it back to ×1. A meter above the card shows "Streak n" and ×1, ×2 or ×3 with pips to the next step. Each right grab's float shows the payout ("+10 ×2 · 0.62 s"), and the reveal marks each card's multiplier. **The rule that answers the fairness concern: the multiplier multiplies a card's accuracy points only, never its reaction points.** Phone touch timing wobbles by 10 to 30 ms and screens differ by a frame or two. If speed were multiplied, that hardware noise would be multiplied too. Here a streak is built only by being right, which the server grades exactly from the tap. Round 3 also *moves* points from reaction to streak (reaction 40 → 30, new streak part 20, clean bonus folded in), so the hardware-sensitive share of the score goes down, from 20 % to 15 % of 200. It also pushes players to read the card rather than stab at it, which is the stop rule's worry. Honest costs: a slip now costs more than 5 (the lost multiplier), and a slip early costs slightly more than one late, because there are more cards left to rebuild over. On an identical deal that is fair between players, but it should be tuned so one slip never costs more than about 8 points. Shown in Play 1 (×2), Play 2 (×3), the Normal level ("Streak lost ×1", "−5, ×3 lost"), the clip (×1 to ×2) and the reveal.

**Controls.** *Controlled by: one thumb, tapping the objects. The card is up top, where the thumb never covers it; the objects sit in two rows across the lower half, within the thumb's reach.* This is a layout change from round 2, where objects ringed the card and the top row sat out of one-handed reach. The start picture draws the thumb's comfortable reach (a dashed arc from the bottom corner) and a ghost thumb on a token. Measured token sizes: 101 px on Easy, Normal and Hard at 375×667 (112 px at 390×844), and 79 px on Expert with seven objects (83 px), all well over 44 px. The gap between tokens is at least 8 px. The figure, the streak meter and the card all sit above the hand. The dock's card pips and wrong marks are at the very bottom; they are glance-after information, not needed while you grab.

**Does it look premium now? Yes, nearly there.** The objects now look illustrated and owned rather than icon-flat, and the walnut, felt, gold and lacquer finishes give the table a premium card-room feel. Next to round 2 it is a clear step. What a top mobile game would still add: a real 3D card flip with perspective (here it is a flat squash), per-object idle motion (the lamp flickering, the fish's tail), and a hand-painted felt texture rather than generated grain.

## Round 2 (what was asked, and what was drawn)


Round 3 changed the look, the layout and the figures below (the win is now 190, the loss 52); the rows are kept as the record of round 2.

| Ask | Drawn |
| --- | --- |
| Our own name, objects and art | **True Colours.** Seven everyday objects, each with one fixed true colour and a clear shape: a red **kite**, a blue **boot**, a green **key**, a yellow **lamp**, a white **shell**, then a purple **umbrella** (Hard) and a pink **fish** (Expert). Drawn flat and bold on lit coasters round a dark felt table; the card back is the Speed orange. No ghost, bottle, book, mouse or armchair, and none of that game's look. |
| Objects in the middle, big and tappable | Two arcs of coasters round the card (3 over 2, 3 over 3, 4 over 3), about 100 px across at 375×667 on Easy and Normal, 90 px on Hard, 80 px on Expert. You tap the object itself. |
| A card flips showing two objects in colours | The card turns over in the middle of the table (two objects on Easy and Normal, three on Hard and Expert); a thin bar under it shows how long it stays up. |
| Correct grab | Play 1: the shell is on the card in white, its true colour; the shell's coaster glows green with "+9 · 0.62 s". |
| "Nothing matches" card, and why | Play 2: a red shell and a blue key. Every other object gets a small tag saying what it shares with the card ("colour on card", "shape on card"); the lamp's tag is green: "shares nothing". |
| Wrong grab | Normal level: the boot is grabbed on a card whose true-colour object is the key; the boot's coaster goes red with "−5", the card's rim turns red, "Locked 0.6 s", the other objects dim for the lock-out. |
| Win and loss in-world | Win: all five objects light in their true colours with a halo, the card is gone and a big orange **STREAK 20** sits in its place; the table's rim lights. Loss: the third wrong grab cracks the grabbed shell red, every other object dims, the table's rim turns red; the plaque says "the blue shell was a decoy". Red countdown in the header (8 s in Play 2, 5 s in Loss). |
| Reveal (#745 B) | 180 / 200 at the top, "20 of 20 · 1 slip, average 0.71 s", then every card of the round in a 4 × 5 grid: what was on the card, the right object with a tick and your time (the fastest in gold). The slip (card 9) shows your wrong grab struck through in red, then the right object and the 1.31 s it took. Odd-one-out cards have a dashed frame. |
| Levels | Easy 5 objects, 3.0 s a card; Normal 5, 2.4 s; Hard 6 objects, three on a card, 2.0 s, upside-down trick cards; Expert 7 objects, 1.6 s, upside-down and word trick cards. |
| Header, gradient, board centred, no "…", nothing under 10 px | New #739 header with a card-and-diamond motif in the ring and red digits under 10 s; Speed orange gradient; the table fills the stage between the big figure and the dock. shoot.mjs and clip.mjs are clean. |

## How it's played

The objects sit round the table, each in its true colour. A card flips. **If an object on the card is in its true colour, grab that object.** If none is, **grab the object whose shape is not on the card and whose colour is not on the card**: there is always exactly one. Tap it. A right grab scores and the next card flips; a wrong grab costs 5 points and locks you out for 0.6 s (the card stays up, so you can still get it). A card that runs out of time counts as a wrong grab. A third wrong grab ends the round.

**Trick cards** (one simple rule each, said on the card the first time it appears):
- **Hard and Expert, upside down:** an object drawn upside down does not count at all, even in its true colour. (The trap: the key upside down in green, while the red kite is the real answer.)
- **Expert, words:** a word counts as the thing it names, in its ink colour. "FISH" in pink ink is a pink fish, its true colour, so the fish is the grab.

**Streak (round 3):** three right in a row turns the multiplier to ×2, six to ×3; a wrong grab or a timed-out card resets it to ×1. It multiplies the card's accuracy points, never its reaction points.

**Big figure:** grabs right this round, with the card number and the last grab's time beside it. The dock shows the round's twenty cards as pips (green right, amber a slip, red wrong) and the three wrong-grab marks.

## Scoring (puzzle standard, proposed `trueColoursRev` 1, round 3)

| Part | Points | How |
| --- | --- | --- |
| Finish | 150 | all 20 cards grabbed right with fewer than three wrong grabs |
| Reaction | 30 | per card 1.5 points, full at or under the level's "full by" time (0.9 / 0.7 / 0.8 / 0.7 s), down to 0 at the end of the card's window |
| Streak | 20 | each right card scores its multiplier (×1, ×2 from the 3rd in a row, ×3 from the 6th); the sum over the round is scaled to 20 (a perfect round is 53 streak points) |

A wrong grab costs 5 (never below 150 for a finish) and resets the multiplier. Unfinished: 5 per right card plus half the streak points, less 5 a wrong grab, capped at 130. The win's 190 is 150 + 28 reaction + 17 streak (46 of 53: the multiplier reset at the slip on card 9) − 5 for the slip. The loss's 52 is 12 right × 5 + 7 streak − 15 for three wrong grabs. Reaction is the time from the card face landing to the tap, measured on the phone's own clock and sent with the tap. The server checks it against the order and the card windows and grades the grab itself; the streak needs no timing at all.

## The deal: exactly one right answer on every card

The server deals the round from the room seed (the same twenty cards, in the same order, for every player). First it deals the kinds: exactly ten cards with an object in its true colour and ten odd-one-out cards, shuffled. Then for each card it draws objects and colours with the seeded rng (distinct shapes and distinct colours on a card; trick flags at the level's rate) and **keeps the card only if exactly one object is the right grab**, and the answer differs from the card before. Every dealt card is then counted again and the deal throws if any card has zero or two answers.

Counts from the page's own deal code (`node` over the code between `DEAL START` and `DEAL END` in `src/pages/truecolours.js`):

| Level | Cards dealt | Cards drawn | Rejected | Right answers per card (min, max) | True-colour / odd-one-out | Trick cards | Answers per object |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Easy | 20 | 77 | 57 | 1, 1 | 10 / 10 | none | 4, 4, 5, 2, 5 |
| Normal | 20 | 59 | 39 | 1, 1 | 10 / 10 | none | 4, 3, 4, 3, 6 |
| Hard | 20 | 82 | 62 | 1, 1 | 10 / 10 | 2 upside down | 2, 1, 4, 1, 7, 5 |
| Expert | 20 | 102 | 82 | 1, 1 | 10 / 10 | 3 upside down, 3 words | 3, 4, 2, 3, 1, 3, 4 |

And over every possible card without tricks (all ways to put k distinct shapes in k distinct colours): Easy and Normal 200 cards, of which 120 have exactly one answer (60 true-colour, 60 odd-one-out); Hard 2,400, of which 1,500 (780 / 720); Expert 7,350, of which 3,045 (2,205 / 840). So the filter throws away roughly half of all cards, and the ones it keeps never have a tie.

Why three objects on a card from Hard up: with six or seven objects on the table, two card objects can rule out at most four (two shapes, two colours), so an odd-one-out card would leave two or three answers. Three card objects rule out up to six, which is exactly one left on Expert; on Hard one card colour must belong to a card shape, which the filter finds.

## Why Speed and not Attention

Its score is mostly reaction time on a fresh stimulus, one decision per card, many cards a round: that is the Speed category's job in the app (reaction-time games). Attention games are about sustained scanning of a busy field for something you might miss; here everything is in plain view and the question is how fast you resolve it. The rule-reading makes it a thinking speed game rather than a pure reflex one, which also fits Speed's mix.

## Honest note: fun, skill, fairness, and how close it is

**Fun: yes, the most immediately fun of the new ideas to play with friends.** The two-step rule (true colour first, else the odd one out) makes every card a tiny puzzle you solve in under a second, and the decoys (your eye snaps to the red kite when the kite on the card is green) produce the laugh-out-loud wrong grabs that make the tabletop original a party staple. It is quick to learn from one line.

**Skill: real, and it grows.** Good players stop "looking for a match" and learn the odd-one-out shortcut (cross off two shapes and two colours, take what's left), and the trick cards test whether you read the rule or the picture. The weakness: once the shortcut is automatic, Easy and Normal become pure speed, and the ceiling is the phone, not the head. Hard and Expert keep it a thinking game.

**Fairness of reaction-time scoring on a phone: the weak spot (smaller in round 3).** A tap's time on a phone has 10 to 30 ms of touch and frame jitter, and older phones and 60 Hz screens are slower than 120 Hz ones by a frame or two. Against reaction times of 500 to 900 ms that is a 2 to 5 % wobble, so the reaction part is kept to 30 of 200 (40 in round 2; the streak, which needs no timing, took the rest) and is graded in a band ("full by 0.7 s", then a straight line), not to the millisecond; the finish (150) is about being right, not fastest. The server cannot see the screen, so a timing is the phone's word: it is checked for order and against the card windows, and impossible times (under 0.2 s) are thrown out. For rated play this is good enough; for a tight head-to-head on reaction alone it would not be.

**Too close to the tabletop game?** The name (True Colours), the seven objects, every drawing and the table look are ours, and none of its objects or its name appear. The rule itself (grab the object in its true colour, else the one that shares nothing) is that game's mechanic: game rules are generally not protected the way names and art are, but the whole "five objects, a flipped card, grab" family is recognisably that one game. Not legal advice: Joe's adviser should look before it ships, and if they want more distance, the odd-one-out half of the rule could change (for example "grab the object whose colour is missing from the card") without hurting the play much.

**The one question.** Do players get faster by reading the rule better (the odd-one-out shortcut, catching the decoys), or does the round reduce to raw tap speed once they've learned it? **Stop if** in a test the top players' Normal accuracy is 100 % and their scores differ only by reaction time (under 20 points between first and tenth), because then it is a reflex test on phone hardware, not a skill game.
