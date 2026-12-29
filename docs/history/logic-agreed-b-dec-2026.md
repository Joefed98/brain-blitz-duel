# Logic, the agreed gameplay build, second half (22 Dec 2026)

Nine games from their pages in `docs/gameplay/games/`: Crowns, Round Trip, Codebreaker, Hanoi, Regions, Loopline,
Polypotions, Colour Flood, Ball Tracker. Gameplay only; the look is a later pass. Each is on the next number of its own
stamp, with its own check pin for the deal and the words before it (`src/lib/duel/agreed/deals.ts`, `dealEra.ts`), its
trial numbers in one named constant in `src/lib/duel/agreed/<game>.ts`, and its grade behind one door
(`agreed/grade.server.ts`, called first by `gradeAnswer`). Older stamps never reach that code:
`logic-agreed-b-legacy-check` replays 144 deals and 2,112 grades recorded on main 73e2e2bc before any rule changed
(`scripts/fixtures/logic-agreed-b-legacy.json.gz`, never re-recorded).

## Crowns (`queensRev` 2)

150 + speed 30 + clean 20, less 5 for each crown placed into a visible conflict (one charge a placement; ✕, clears, Undo
and Reset are free and never give a charge back). Unfinished: 130 × (right − wrong) ÷ crowns needed. Boards, clocks and
full-speed times are unchanged, but Hard is drawn again until plain deduction places at most 2 crowns from the empty
board (it averaged 3.4, now 1.5). The line above Undo shows the quota, then the tapped square's row, column and region
counts; a switch draws the region borders in high contrast. The help gives Expert's 120 s. Check `queens-agreed-check`.

## Round Trip (`roundTripRev` 2)

A closed loop stays open to Undo and Clear until Finish ("f" in the pen log); the last close is the one timed and
measured, and a closed loop left at time counts as it stands. The first Undo or Clear on a closed loop only warns. The
pen's leg and the way home show their cost with tolls; crossing legs ring red at every level, with words that promise
nothing. Hard's towns stand in four clusters where always going to the nearest town costs at least 5 % over the best.
150 / 25 / 25 and 120 open are unchanged, so a careless loop closed by 30 s is 175, as much as the best loop closed at the
buzzer. Check `roundtrip-agreed-check`.

## Codebreaker (`codebreakerRev` 2)

Row 0 is a free opening row, already marked and the same for everyone: the level's standard opening with its colours and
places dealt afresh, never the code, and leaving at least 6 / 24 / 100 / 400 codes. A row already on the board cannot be
played again. 150 + speed 30 + tries 20 (full at the target, 0 on the last try); uncracked, 130 × the share of the way in
logs from the codes left by row 0 to one. The targets are the page's trial values (4 / 5 / 7 / 8). A marks-only player
now needs at most 3 / 4 / 6 / 7 tries for any code, one under each target. Check `codebreaker-agreed-check`.

## Hanoi (`towerRev` 3)

Undo and Reset are free: only the moves on the final board count, and the Undo button says so. 150 + speed 30 + moves 20
(all at par, 0 at twice par); unfinished, 130 × the share of the exact moves that no longer remain. The scattered starts
and par are towerRev 2's, kept only when their opening fits the level (`agreed/towerOpening.ts`): Easy has no false
opening and its largest ring goes home early, Normal needs a second stack, Hard keeps few tidy pairs, Expert has at
least one false opening (175 of the 300 banked starts, picked by `scripts/tower-openings.ts`). Clocks 90 / 90 / 90 /
120 s and full-speed times 45 / 45 / 43 / 66 s are as before. Check `tower-agreed-check`.

## Regions (`fillominoRev` 4)

Links join marked squares in different regions of one size: Easy one with an end given, Normal two, Hard three with open
ends, Expert three with one across three regions. Linked squares that differ, or that join up, turn red. Every board has
one answer with its links and two or more without any one of them, and still shows every size. 150 + speed 30 + clean 20,
less 5 for a stroke that makes something red. Unfinished, 130 × (right − wrong) ÷ blanks. Hard shows 22–26 numbers and
Expert 19–21 (they were 16–20 and 10–14): with fewer, no set of links left one answer. Boards are offline
(`scripts/regions-agreed-bank.ts`, 60 / 60 / 60 / 30, each in eight turns). Check `regions-agreed-check`.

## Loopline (`fencesRev` 2)

Pairs of tagged edges (`ties`, one letter a pair) are both on the loop or both off it; Expert's one pair (≠) has exactly
one on. Easy one pair, Normal a used and an unused one, Hard three with one across the board from any number. Every board
has one answer with its pairs and two or more without any one of them. 150 + speed 30 + clean 20, less 5 for a stroke
that makes a branch, an overfilled number or a loop closed too soon (once a stroke; a line turned into ✕ on the same edge
within a second is the tap's own cycle and free). Boards are offline (`scripts/loopline-agreed-bank.ts`, 150 / 150 / 120
/ 80, each in eight turns). Check `loopline-agreed-check` (`--part=k/n`).

## Polypotions (`tubesRev` 4)

One spare is a vial with a collar: it takes one incoming pour all game (two on Easy); pouring out is a normal pour and
gives no use back, and a refused pour spends nothing. Expert's second spare takes only its marked colour. Nothing is
hidden. Undo and Reset give back liquid, use and count, at the limit too, and the Undo button says free. Par is exact,
with the uses left in the solver's state (`agreed/vialsSolve.server.ts`), and every rack is impossible in its pours without
the vial. On Hard and Expert every way of opening with the vial costs over par. 150 + speed 30 + pours 20 (0 at par + 6);
unfinished, 65 × flasks corked + 65 × unlike layers parted. Racks are offline (`scripts/tubes-agreed-bank.ts`, 120 / 120
/ 40 / 40, colours and places dealt afresh). Check `tubes-agreed-check`.

## Ball Tracker (`btRev` 12)

btRev 11's boards, deals, pars and replay without the first-Go bonus: 150 + speed 30 (full to 30 s) + changes 20 (all at
par, 0 at twice par). Changes are counted between Gos, so a planning Undo or Reset is free and never gives back what a Go
spent. Unfinished, 130 × the best Go's gain over the untouched deal ÷ the marbles that left; no Go is 0. A miss puts the
chosen start back at once and names the first wrong marble and cup, and the reveal steps through that marble's paddles.
Check `balltrack-agreed-check` (every start of every deal).

## Colour Flood (`floodRev` 4)

Two fronts, from the top-left and bottom-right corners, each with its own row of colours. From Normal, neither may take the
colour the other holds. Once they touch they join in the colour just chosen and one row is left; on Expert touching only
opens the other front's colour, and picking it joins them. Easy has no lock. Par is the exact fewest moves on every board, both fronts searched together
(`agreed/floodFrontsSolve.server.ts`); no best-known par was needed. Taking the most each time misses par
(but for a rare lucky tie), no blind round
of colours on either front comes within par + 2, and on Normal and Hard the lock always costs a move. 150 + speed 30 + par
20 (0 at par + 6, the limit); unfinished, up to 120 for squares held × useful paints and 10 for how early. The page has no
Undo, so there is none. Boards are offline (`scripts/flood-agreed-bank.ts`, 200 / 200 / 60 / 60). Check
`flood-agreed-check`.
