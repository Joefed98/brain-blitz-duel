# Five Hands (`fivehands`): visible drafting with free placement

**Signature:** each turn two face-up cards: take one, put it in any open slot of the 5 × 5 table, and the other goes face up to the passed line.

Mockup only: nothing under `src/` changes. Frames in `frames/`, the 8 s clip in `clip.mp4`, the 390×844 sheet in `sheet-390x844.png`, picture checks in `checks.json`. The table, slots, HUD chips, cards, row tags, column highlight and finish plaque are main's own (`src/lib/arcade/cards/fiveHands.renderer.ts`, `realArt.renderer.ts`, `table.renderer.ts`) at live geometry. The mockup draws the pair zone, the placed cards (free placement leaves gaps main's rows cannot hold), the open-slot outlines, the passed line, the level additions and the padlock. Source: `source/games/fivehands.{node,page}.ts`.

## Today's problem

Main deals `fiveHandsRev 4`. Each turn one card is yours, whatever it is, and it goes into the next row in order (rows fill evenly); the card beside it is turned onto the "Taken" line. The only real choice in a turn is nothing. Two players on the same deal end with nearly the same rows, and a good deck beats a good player. That is why Five Hands is the one game exempt from "200 on every deal" (`NOT_200_ON_EVERY_DEAL`). A losing player cannot name a mistake: the deck made it.

## The exact rule (proposed `fiveHandsRev 5`)

1. **Deal.** As today: the seed's shuffle; five cards dealt face up into slot 1 of the five rows. The remaining 20 slots are open.
2. **The pair.** Each turn the next two cards of the deck (`deck[5+2t]`, `deck[6+2t]`) are shown face up, sorted low to high so the server and phone agree on "left" and "right".
3. **Pick and place.** The player drags (or taps the card, then taps the slot) one card into **any open slot** of any row. The other card goes to the end of the passed line, face up. One input: `{ pick: 0|1, row, slot }`, applied on the sim tick.
4. **20 turns.** After 20 placements every slot is full. The player then picks the bonus column (input kind 2, as today); the run ends on that pick.
5. **Clock.** Easy 90 s, Normal 75 s, Hard 60 s, Expert 50 s. On the buzzer, unfilled slots stay empty; rows are scored as they stand (as today), and the best column as it stands counts (no pick to make; the same figure the live score showed).
6. **One hand table at every level:** today's flat table (pair 15, two pair 20, three of a kind 25, straight 30, flush 35, full house 40, four of a kind 45, straight flush 50).
7. **Expert lock.** One slot (seeded, never in column 1) is locked until turn 11; it takes no card before then.

## What's telegraphed

- Both cards of the pair, face up, before you choose.
- Every open slot outlined in faint gold; the slot under your thumb lit.
- The whole passed line face up, with `PASSED n` and `n unseen` (cards not yet seen), so you can count outs (Hard and Expert shorten it, below).
- Row tags as today (`PAIR · +15`); the column highlight and its hand at the end, as today.
- Easy: the next pair, dimmed, and each row's open draw named (`FLUSH DRAW 3/5`, `STRAIGHT DRAW 3/5`).
- Expert: the locked slot shows a padlock and `OPENS T11`.

## Controls

One thumb. Drag a pair card to a slot, or tap a card then tap a slot. Pair cards are 80 × 116 world px (≈ 75 × 109 css), slots 75 × 88 world (≈ 71 × 83 css): all over 44 px. The column pick at the end taps a column (five 75-wide targets). No tilt.

## Joe's standard

- **Easy to learn, hard to master.** "Take one, put it anywhere." Mastery is knowing which card to take, which row it helps most, and which slot keeps the column alive.
- **One defining mechanic.** The pick-and-place. Drafting and placement are two halves of one move; the column is not a second way to score but the cross-check of where you placed.
- **Skill not luck.** 40 cards are shown face up, and you choose 20 of them and where they go. Passing a card is also information: every card that left is on the line. Two players on one deal now end with different tables.
- **Harder levels add things to handle.** Easy shows more (next pair, draws named). Hard: you must remember the passed line (only the last 6 face up). Expert: you remember more (last 3 face up) and plan around a locked slot. The clock shortens too, but is never the only change.
- **Satisfying to improve.** Your 200 is in reach on most deals; a better player gets there sooner and more often, and the split shows where points went.
- **Replayable.** Every deal gives a new 40-card stream and a new best table.
- **Visually distinctive yet Joulz.** Same felt and wood table, same card art, same chips and plaque. New: the face-up pair, gold slot outlines and the passed line under it.
- **Tense and competitive.** Every pick also passes a card you might need; the clock bites from turn 12 on Hard and Expert.
- **A loser can name the mistake.** "I took the 8 for the flush and passed the ace that made my column"; "I filled column 4 with a pair row's kicker". Every pass is on screen.

## Levels

| Level | Clock | Adds (things to handle) | Hand values / score |
|---|---|---|---|
| Easy | 90 s | Next pair shown dimmed; each row's open flush or straight draw named | same table, same 200 |
| Normal | 75 s | The base: the pair, every open slot, the whole passed line face up | same |
| Hard | 60 s | Only the last 6 passed cards stay face up (older turn over; count stays) | same |
| Expert | 50 s | Last 3 passed face up; one seeded slot locked until turn 11 | same |

Chosen: look-ahead on Easy, then less look-back on Hard and Expert, plus Expert's lock. Hard's goal rows and Expert's House (in the first draft of this mockup) are **dropped**: both added score parts.

## The 200

| Part | Max | Count the server makes from the sim | Full at |
|---|---|---|---|
| Five rows | 130 | `S` = sum of the five rows' hand points (flat table). Part = `floor(130 × min(125, S) / 125)` | `S` ≥ 125 |
| Chosen column | 50 | `C` = hand points of the column picked at the end (input kind 2). During play and on a buzzer, `C` = the best column standing (highest hand among the five columns' cards so far). Part = `floor(50 × min(25, C) / 25)` | `C` ≥ 25 (three of a kind or better) |
| Two pair or better | 20 | `N` = rows whose hand is two pair or better (points ≥ 20). Part = `5 × min(4, N)` | `N` ≥ 4 |
| **Total** | **200** | | |

Examples in the mockup: the strong run (new-win) has rows 170 → 130, column 2 a flush 35 → 50, 4 rows two pair or better → 20: **200**. The loss (new-loss, buzzer at turn 14) banks **92** from its rows as they stand and the best column standing.

## Stamp and proof

- New `fiveHandsRev 5` in the stored puzzle; everything here is gated on it. `fiveHandsRev ≤ 4` rounds replay and score exactly as today (legacy replay / identity check).
- New input shape `{ pick, row, slot }` only under rev 5; old logs never contain it.
- The score parts are computed by `arcadeStandard.ts` from the end state the server replays.
- **200 on every deal:** not proved. A probe in `fivehands.node.ts` (`FH_PROBE=60`: a greedy drafter, best of 4 weightings, on 60 shuffled decks) reaches 200 on **45 of 60** decks (min 164, median 200). A real proof needs a witness search per dealt deck (beam search over the 20 picks). See Joe's choices.

## Risks

- Two decisions per turn: slower turns, so the clocks rise (Normal 60 → 75 s). Needs device timing.
- Free placement on a small phone: drag precision into 71 × 83 css slots is fine, but tap-tap must be offered.
- Reading 40 face-up cards is a lot for new players; Easy carries them.
- 200 may still not be reachable on every deck; Five Hands may keep its exemption.
- Hard/Expert memory load may feel like a different game; tune the 6 / 3 numbers on device.

## Decisions taken

- Free placement in any open slot; rows no longer fill evenly.
- The pair is sorted low → high so `pick: 0|1` is stable on server and phone.
- Dealt five stay fixed in column 1.
- Clocks 90 / 75 / 60 / 50 s.
- Level additions: Easy next pair + draws named; Hard last 6 passed shown; Expert last 3 + one locked slot (row 3, slot 4, opens turn 11 in the mockup; seeded in the real game).
- Full figures: rows at 125, column at 25 (three of a kind), two pair+ at 4 rows.
- Column pick stays a separate final input; during play and on a buzzer the best column standing counts, so the column part moves live.
- Overcharge: Five Hands has no Overcharge window today (none in `fiveHands*.ts`); left as it is, nothing added or cut.

## Joe's review (18 Dec 2026): signed off

Signed off as drawn. Answers:

- **Keep the `NOT_200_ON_EVERY_DEAL` exemption** on rev 5: Five Hands stays the one named exception to the 200-on-every-deal rule.
- As drawn: the full figures (125 / 25 / 4); Hard shows the last 6 passed cards, Expert the last 3; Expert locks one slot until turn 11.
- Same hand values at every level, as drawn.
- Versus hook names are placeholders. Overcharge is decided in the scoring pass.
- Builds come later, each proving 200 on every dealt deal through the server replay.
- Added after the review: the [375 × 667 sheet](sheet-375x667.png) (frames in `frames-375x667/`, checks in `checks-375x667.json`), the same runs laid out as the live stage lays them out on the smaller phone.

## Multiplayer (race, ghost, live, Versus)

1. **Exact ghosts.** The only random thing is the deck order, shuffled once from the room seed on the server (as today). The deck defines every pair (`deck[5+2t]`, `deck[6+2t]`) and the dealt five, so every player in a room sees the same 20 pairs in the same order. Everything else is the player's own inputs (`{ pick, row, slot }` per turn, the column pick), logged on the sim tick. Replaying a rival's log on the room deck rebuilds their table exactly. Nothing depends on another player's picks.
2. **The rival at a glance** (frame `new-rival`). A small panel on the right of the pair zone: name and live score; their 5 × 5 table shrunk to rank chips (red or black); a gold bar beside each made row; their last placed card ringed in blue; their best column so far outlined in gold; `n/5 MADE · n BIG` (big = two pair or better) underneath. Because the pairs are the same, you can see which card they took from the pair you are holding and where it went. The ghost strip in race view can reuse the same chip grid at half size.
3. **Every part ticks live.** Rows: each card placed can make or improve a row's hand, so the rows part rises on that tick. Two pair or better: +5 the tick a row reaches two pair. Column: the live provisional figure is the best column standing (shown in the score from the first turn, outlined in the mini-view); the end pick only confirms or switches it, and a buzzer takes the best standing. So the race strip and the opponent's score move every turn.
4. **Versus hook (named only):** **Burn**: force a card from your pair into the rival's passed line, so they lose that out.
5. **First 20 seconds.** Turn 1 is already a real choice (two cards, 20 slots), and the first pair or flush draw lands within the first 3 to 5 turns (about 10 to 20 s on Normal). The column part starts moving as soon as two cards share a column.

## Kept / cut / changed

| Extra (rev 4 and this mockup's first draft) | Verdict | Why |
|---|---|---|
| 5 × 5 table, dealt five in column 1 | Kept | The board |
| Flat hand table | Kept, now at every level | One set of values |
| Bonus column pick | Kept, changed | Now built by your placements; worth 50 of 200 |
| Taken line (the other card, face up) | Kept, changed | Now "Passed": the card you chose not to take, with the unseen count |
| Row tags, deck count, finish plaque | Kept | Main's |
| Easy preview of next cards | Kept, changed | The next pair, dimmed |
| Rows fill evenly | Cut | Replaced by free placement |
| One card dealt "yours" | Cut | Replaced by the pair |
| Hard table (pair 10), Expert table (pair 10, two pair 15) | Cut | Same values at every level |
| Level full figures 94 / 100 / 104, ×200/112 score | Cut | Replaced by the 130 / 50 / 20 split |
| Easy column values readout | Cut | The column is now yours to read |
| Easy free hints | Cut | Played for you; nothing to do |
| Hard seeded goal rows (first draft) | Cut | Added a score part |
| Expert House from passed cards (first draft) | Cut | A second way to score |
| Clock 60 s / Hard 42 s / Expert 30 s | Changed | 75 / 60 / 50 s for two decisions a turn; Easy stays 90 |
| Hard / Expert passed line | Added | Last 6 / last 3 face up: things to remember |
| Expert locked slot | Added | Something to plan around |
| Overcharge | Not present | Left as is, decided later |

## Today frames vs main

The today frames are main's `drawFiveHands` on states from main's sim (rev 4 bots: near-perfect for play and moment, perfect for win, weak at turn 15 forced to the buzzer for loss), with main's finish plaque. Differences from a real capture, checked in code only (no device):

- The phone header is the kit's picture crop with the kit's time bar; its score and fine line are hidden because main's Five Hands header shows none (the table's POINTS chip does).
- Still frames: no deal or flip animations, no particles, no sound.
- Card art is loaded from `/public/cards-board/` (main's URLs patched for the gallery server).
- The today-moment caption and arrow are the mockup's.
- The gallery kit's bot runs were regenerated on 18 Dec 2026 (new `new-rival` row), so the deal in every frame differs from the first draft's.
