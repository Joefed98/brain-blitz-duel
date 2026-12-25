# Tessellate · Connecting pieces

**Verdict: strong.** Today a board has many answers (8 here), so any piece that fits a gap is fine. With studs and sockets, a piece can fit the gap perfectly, match one of today's answers, and still be wrong, because its stud faces a peg. It also turns an 8-answer board into a 1-answer board, so the reveal has one solution.

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Today and the upgrade

**Today** (`blockRev 4`, with `puzzleScoreRev 3` and `speedPar 1`):
- A cream board with gold pegs and glossy jelly pieces; the tray below, tap to turn, double tap to flip, drag to place.
- Moves against par (9), Undo and Reset.
- Any tiling of the free squares finishes the board.

**The upgrade** keeps all of that.
- **New:** a few pieces carry a brass stud on one face (in today's peg brass), and their partner a socket (a dark slot with a brass lip). Both show in the tray and turn with the piece.
- **New:** a stud seated in its socket lights gold across the seam. A stud against a peg, the edge or the wrong piece gets a red ring.

## The rule

- A stud must sit against its partner's socket, face to face.
- A piece can still be dropped anywhere it fits (today's rule). A loose stud or empty socket is allowed while you work; the board finishes only when every stud is seated.
- Studs are dealt so that exactly one tiling seats them all.

**Cut:** the first-placement bonus. On `blockRev 3` it is "right first time" (10, shared over the pieces), paid for a piece never moved after its first drop. `blockRev 4` already swapped it for "clean drops" (10, a piece's share off per drop where the piece did not fit). Both go: the new bonus counts the new rule's mistakes instead.

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app | [375x667](375x667/0-today.png) | [390x844](390x844/0-today.png) |
| 1 | The twist: two pairs of pieces carry a brass stud and a socket. A stud must seat in its partner’s socket. Here the Plus and the Four are already joined; the Three’s stud needs the L’s socket. | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: the L goes in the left-hand gap with its socket facing up. Now the Three can only lie across the row above, stud down into it. | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: the Three stood upright in the left-hand gap. It fills the space and is one of today’s eight answers, but its stud faces a peg, so no socket can ever reach it. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: every cell filled and both studs seated. The board finishes as today, and its edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: the average line. The board filled, a finish today, but the Three’s stud stayed against a peg and the L’s socket faced another; lifting and turning the pieces ran the clock out. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): the one answer the connectors allow, with both joins lit gold. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

**How the example was made:**
- Drawn on the live intro example (7 × 7, sixteen pegs, nine pieces), with real taps and drags.
- Every tiling was found by search (`source/live/games/blockparty.ts` notes the method): **8 answers**. They come in four pairs that swap the Three and the L in the left-hand gap, so a rule that only says "these two pieces must touch" can never pick one.
- Two face connectors do:
  - the Three's stud (the long side of its middle square) into the L's socket (the outer face of its corner): met in 4 of the 8;
  - the Plus's stud (the side of its lower arm) into the Four's socket: met in 2 of the 8;
  - both together: **exactly one**, the example's stored solution.
- Proved for this board by full count.

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | 5 × 5, four pieces, one stud and socket pair. |
| Normal | 7 × 7, nine pieces, two pairs; the pair that matters is not the obvious one. |
| Hard | 8 × 8, ten pieces, three pairs. **New:** one piece carries a stud and a socket, so it joins a chain of three. |
| Expert | 8 × 8, eleven pieces, three pairs. **New:** two studs of the same brass, either of which may take the one socket: the player must work out which. |

## Scoring (new stamp `blockRev 5`, puzzle standard)

- **Today:** speed 40 (full by 40 s) + clean drops 10 (`blockRev 4`; right first time 10 on `blockRev 3`).
- **Finish:** 150 + speed up to 30 (full by 40 s) + **clean joins 20**, −5 for each drop that left a stud or socket against a peg, the edge or the wrong piece. The server counts them from the move list.
- **Unfinished:** 13 a piece on its (now one) solution spot, + up to 1.4 each early (with nine pieces 117 + 12.6, under 130).
- **Older stamps:** `blockRev` 1 to 4 replay as today.

## Solver and proof

- `solveBlockParty` (`src/lib/duel/blockParty.server.ts`) already counts tilings (5 to 60 per board today).
- With the twist, the generator lists every tiling, then picks connector pairs (a piece, a face of one of its squares, and its partner) that are met in as few tilings as possible, until exactly one tiling meets them all. It keeps a board only if:
  - one tiling seats every stud;
  - every pair is needed (drop one and two or more tilings fit);
  - at least one of today's other answers fits the space with a stud loose (so the average move exists).
- Uniqueness is the proof: the reveal's one solution is the answer.

## Multiplayer

- **Seed and moves only:** the seed deals the board and its studs; the answer is today's placement list.
- **Rival progress at a glance:** pieces placed (n of 9) and studs seated (n of 2).
- **The first 20 seconds:** the Plus and its seated stud go in at once, as today's first pieces do.

## Decisions for Joe

1. **Loose studs allowed while working.** Recommended: yes, with the red ring (refusing the drop would hide the decision).
2. **Studs on Easy.** One pair, or none (today's game) until Normal? Recommended: one pair, so the rule is learnt on the small board.
3. **Clean joins vs clean drops.** Today's clean drops (a drop that did not fit) are also a mistake count. Keep both inside the 20? Recommended: clean joins only; a drop that does not fit already costs a move and time.
