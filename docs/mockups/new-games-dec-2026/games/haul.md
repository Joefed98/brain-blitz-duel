# The Haul (Number, new, `haul`)

**Goal:** pick gold bars whose total hits the target exactly, without going over, as fast as you can. Five hauls a round.

Pictures: [contact sheet](../../../../screenshots/new-games-dec-2026/haul-sheet.png), `screenshots/new-games-dec-2026/haul/` (start, play 1, play 2, win, loss, reveal and the four levels, at 375×667 and 390×844).
Clip (8 s): [GIF](../../../../screenshots/new-games-dec-2026/clips/haul.gif) · [MP4](../../../../screenshots/new-games-dec-2026/clips/haul.mp4). A warm light sweeps the shelves, 21, 10 and 3 lift into the cart one by one, the figure climbs to exactly 34, "Exact!", the vault door swings shut, the cart rolls off and the door opens on haul 2.

## What Joe asked, and what is drawn

| Ask | Drawn |
| --- | --- |
| A vault of numbered gold bars | A dark riveted steel vault, lit gold ingots on three lamp-lit shelves, each bar's number stamped on its face. |
| Pick bars to hit the target exactly, several hauls a round | Tap a bar and it lifts into the cart on the rails below; tap Put back or Empty cart to undo. Five hauls a round; the pips at the top of the vault show each haul (gold bar banked, red cross spilled). |
| Big figure: total vs target | "16 / 24 · Target · To go 8" in the one big figure slot; red "Over by" when you go over, "Exact · banked" on a hit. A gauge by the cart fills to the target line in-world. |
| Win: the vault door swings shut on an exact haul | The heavy door, hinged at the right (edge-on while you play), swings across the shelves; the cart's bars glow, the gauge goes green, the lamp over the door turns green, the board's rim lights. Plaque "Five exact hauls 186". |
| Loss: going over, the bars spill | The cart tips on its wheel, the bars tumble out (the one that broke it in red), the gauge runs red past the target, a red alarm lamp and a red wash over the vault. Plaque "Over by 4, second spill: the round ends". Red 6 s countdown in the header. |
| Show why it isn't luck | All bars are on show from the start, nothing hidden or falling. Every target is made by the deal from a hidden handful of the bars on show, and a subset-sum count proves how many exact hauls there are (table below). |
| Reveal (#745 B) | 186 / 200 at the top, "Haul 3: target 29 · Fewest bars on 3 of 5", then the one vault: a chip per haul with its time (star = you used the fewest bars), your bars ringed in cyan, the fewest-bar haul starred in gold, the rest dimmed, and a key: "Yours, 3 bars: 4 + 11 + 14 = 29 / Fewest, 2 bars: 9 + 20 (3 ways)". |
| Header, gradient, board centred, no "…", nothing under 10 px | New #739 header with a gold-bar motif in the ring and red countdown digits under 10 s; Number green gradient; the vault fills the stage between the figure and the dock. shoot.mjs and clip.mjs are clean. |

## How it's played

The vault opens on the haul's bars and a target. Tap bars to load the cart; the total climbs in the big figure and the gauge. Change your mind with **Put back** (the last bar) or **Empty cart**. Hit the target exactly and the haul banks itself: the door swings shut on the cart and the next haul opens. Load a bar that takes you over and the cart tips: that haul is lost and the next one opens. A second spill ends the round, as does the clock (75 s for five hauls).

**Why it's skilful.** It is mental subset-sum against the clock. A good player reads the gap ("10 to go") and looks for it among the bars, starts from the big bars, and sees pairs that make round numbers. Fewer bars score more, so "4 + 11 + 14" works but "9 + 20" is better; on Hard, near-twins (24 and 25) punish a glance; on Expert the cart takes only four bars, so the big bars must carry the haul.

**How it reaches 200** (puzzle standard, proposed `haulRev` 1):

| Part | Points | How |
| --- | --- | --- |
| Finish | 150 | all five hauls exact |
| Speed | 30 | full by 35 s for the round, shrinking to 0 at the buzzer |
| Fewest bars | 20 | 4 per haul made with the fewest bars any exact haul needs |

Not finished: 24 per exact haul (up to 96) plus up to 10 for how early, capped at 130. The pictures' 186 is 150 + 24 speed (41.3 s) + 12 (fewest bars on 3 hauls).

## The deal, and why every haul is fair

The bars are dealt with the seeded rng (on Hard and Expert some come as near-twin pairs). Then a hidden handful of them (2 or 3 on Easy, 3 or 4 above) is chosen and summed: **that sum is the target, so every target is reachable by construction.** A subset-sum count over the bars on show (`ways[c][v]`: how many sets of c bars add to v, each bar once, at most the cart size) then gives the number of exact hauls and the fewest bars any needs; it is cross-checked against a full check of every subset. A deal is dealt again if a single bar makes the target (too easy) or there are more than 3 ways (Easy, Normal) or 2 ways (Hard, Expert), so the search matters. The same deal in a room is one seed on the server, the same for every player; the server grades from the taps.

Every haul dealt in the pictures (`node` over the page's own deal code; "Redeals" is how many deals were tried before one passed):

| Level | Haul | Bars on show | Target | Hidden handful | Exact ways | Fewest bars | Redeals |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Easy | 1 | 4, 2, 10, 5, 3, 1 | 16 | 10 + 5 + 1 | 3 | 3: 4 + 2 + 10 | 2 |
| Easy | 2 | 12, 8, 5, 2, 11, 1 | 9 | 8 + 1 | 1 | 2: 8 + 1 | 2 |
| Easy | 3 | 10, 4, 5, 1, 8, 6 | 12 | 5 + 1 + 6 | 2 | 2: 4 + 8 | 2 |
| Easy | 4 | 11, 4, 3, 2, 8, 12 | 23 | 11 + 12 | 3 | 2: 11 + 12 | 2 |
| Easy | 5 | 7, 3, 8, 11, 4, 10 | 14 | 4 + 10 | 3 | 2: 3 + 11 | 3 |
| Normal | 1 | 15, 4, 21, 18, 19, 10, 17, 23, 3 | 34 | 21 + 10 + 3 | 3 | 2: 15 + 19 | 39 |
| Normal | 2 | 14, 21, 20, 16, 4, 12, 17, 8, 13 | 24 | 4 + 12 + 8 | 3 | 2: 20 + 4 | 3 |
| Normal | 3 | 9, 20, 4, 11, 14, 12, 19, 21, 10 | 29 | 4 + 11 + 14 | 3 | 2: 9 + 20 | 5 |
| Normal | 4 | 23, 3, 9, 5, 10, 15, 20, 14, 22 | 24 | 9 + 5 + 10 | 3 | 2: 9 + 15 | 6 |
| Normal | 5 | 18, 11, 15, 6, 5, 7, 22, 12, 16 | 31 | 18 + 6 + 7 | 3 | 2: 15 + 16 | 1 |
| Hard | 1 | 30, 23, 28, 14, 24, 43, 31, 13, 33, 39, 9, 34 | 36 | 14 + 13 + 9 | 2 | 2: 23 + 13 | 108 |
| Hard | 2 | 31, 13, 29, 45, 12, 30, 14, 38, 35, 27, 24, 37 | 52 | 13 + 12 + 27 | 2 | 2: 14 + 38 | 56 |
| Hard | 3 | 24, 36, 37, 25, 7, 35, 43, 20, 34, 12, 11, 10 | 29 | 7 + 12 + 10 | 1 | 3: 7 + 12 + 10 | 404 |
| Hard | 4 | 18, 11, 41, 28, 30, 31, 33, 24, 12, 29, 45, 42 | 51 | 11 + 28 + 12 | 2 | 2: 18 + 33 | 114 |
| Hard | 5 | 29, 25, 32, 38, 17, 39, 35, 6, 12, 33, 16, 8 | 36 | 12 + 16 + 8 | 1 | 3: 12 + 16 + 8 | 2 |
| Expert | 1 | 26, 14, 60, 30, 11, 61, 40, 27, 59, 53, 31, 45, 34, 12, 32 | 212 | 60 + 40 + 59 + 53 | 2 | 4: 60 + 40 + 59 + 53 | 40 |
| Expert | 2 | 11, 43, 28, 29, 46, 24, 44, 53, 57, 55, 30, 36, 14, 32, 35 | 63 | 11 + 28 + 24 | 2 | 2: 28 + 35 | 28 |
| Expert | 3 | 53, 36, 51, 38, 59, 26, 19, 47, 62, 17, 39, 24, 23, 43, 20 | 72 | 36 + 19 + 17 | 2 | 2: 53 + 19 | 27 |
| Expert | 4 | 43, 58, 21, 62, 61, 54, 18, 39, 47, 50, 55, 44, 13, 36, 41 | 67 | 18 + 13 + 36 | 2 | 2: 54 + 13 | 138 |
| Expert | 5 | 51, 16, 33, 42, 57, 34, 56, 37, 63, 64, 50, 19, 62, 30, 12 | 240 | 51 + 63 + 64 + 62 | 2 | 4: 57 + 56 + 63 + 64 | 50 |

The hidden handful is not always the shortest (Normal haul 1 is made from 21 + 10 + 3, but 15 + 19 also works): the fewest-bars bonus goes to whoever finds the shorter haul. Hard's redeals run high (up to 404) because twelve bars up to 45 make many sums; that is cheap on the server (the count is a small table, and even the full check is at most 32,768 subsets on Expert) but says the 2-way rule is tight.

**Levels** (the pictures show each, on haul 3).

| Level | Bars | Values | Target from | Twins | Cart |
| --- | --- | --- | --- | --- | --- |
| Easy | 6 | 1 to 12 | 2 or 3 bars | none | any |
| Normal | 9 | 3 to 24 | 3 or 4 bars | none | any |
| Hard | 12 | 6 to 45 | 3 or 4 bars | 3 pairs | any |
| Expert | 15 | 11 to 64 | 3 or 4 bars | 2 pairs | 4 bars |

## How close to a game we have

Read from `gameNames.ts`, `catalogue.data.ts` and the game facts doc (nothing changed):

- **Checkout** (Number, live): darts maths, score exactly the target and finish in the ring, a bust past zero. **This is the closest.** Both are "hit an exact number, over is a bust", and both reward fewest throws or bars. The difference: Checkout's darts can repeat and the doubles and trebles rule is the puzzle; The Haul is a fixed set of bars, each used once, all in view, which is pure subset-sum search. Close in feel for a player who likes Checkout; I'd call it a cousin, not a copy.
- **Tenfall** (Speed, live): tap falling tiles so a running total hits targets, overshoot resets. Same "running total to a target" idea, but real-time and with operations; The Haul is a still board and a search.
- **Exact** (Number, live): six numbers and four operations to make a target (Countdown). Different skill: arithmetic building, not choosing a subset.
- **Counterweight** (Number, live): balance scales by weights and positions; different (torque, not sums).

No live game is a plain "pick a subset that sums to the target", so it is not a duplicate, but next to Checkout it adds less than the arcade ideas do.

## Honest note: fun and skilful?

**Skilful: yes, measurably.** Subset-sum by eye is a real, learnable skill (anchor on the big bars, read the gap, spot pairs) and the deal proves there are only 1 to 3 answers, so speed and the fewest-bars bonus separate players. **Fun: moderately.** The vault, the lift into the cart and the door slam make each hit feel good, and five quick hauls is a nice rhythm. But the core loop is quiet mental arithmetic: there is no tension between taps except the clock, because Put back is free and going over only happens if you tap without adding. It is a solid Number puzzle, not a headline game, and it sits close to Checkout. I'd rank it below Untangle and Round Trip.

**The one question.** Do players search (scan for the gap) or trial-and-error (load bars, put back, load again until it fits)? **Stop if** in a test the median player uses Put back more than twice per haul on Normal, because then the game is fiddling with the cart, not reading numbers, and the fewest-bars bonus is decoration.
