# Summit (`tripeaks`): faint ranks + one reserve card

**Signature:** every covered card's rank shows faintly, and one reserve well holds a parked card to play later, so you read the peaks and build the long run before you tap.

Mockup only: nothing under `src/` changes. Frames in `frames/` (13, with `new-rival`), the 8 s clip in `clip.mp4`, the 390×844 sheet in `sheet-390x844.png`, picture checks in `checks.json`. The world is drawn by main's own renderer (`src/lib/arcade/cards/table.renderer.ts`) at live geometry, with main's card and felt art. The faint chips, the reserve well and the plan line are drawn by the mockup on top.

## Today's problem

Main deals `tripeaksRev 7`. Two thirds of the peak cards are face down until the cards over them go. The best run, the stock par and the clear all depend on what is under those backs, so a strong player and a lucky one look the same. When a run dies on a hidden card, the player cannot name a mistake. They just guessed wrong. The score also has a separate speed part (25) that pays for tapping fast, not for reading the deal.

## The exact rule (proposed `tripeaksRev 8`)

1. **Faint ranks.** Every face-down peak card shows its rank (A, 2–10, J, Q, K), not its suit, in a small low-contrast chip on the back's top-left corner (dark glass, 16 px). Suit stays hidden, so the art still reads as a back. Hard and Expert show ranks only **one layer deep**: a chip shows only when every card covering that card is face up or cleared.
2. **Reserve card.** Between the stock and the discard there is one reserve well.
   - **What can go in:** any face-up, free peak card (nothing covering it), whether or not it is playable now. Never a stock card, never the discard.
   - **Park:** drag the card onto the well, or tap the card and then tap the well. It leaves the peaks, so the cards under it can flip. Parking does not change the discard, does not break the run and does not count as cleared.
   - **Play:** tap the well when its card is one above or below the discard (with Ace–King wrap where the level has it). It goes to the discard, counts as cleared and extends the run like any peak card.
   - **One at a time.** The well holds one card. A parked card never goes back to the peaks. The run cannot end with a card in the well unless the round ends: a full well counts as a card left.
   - **Stuck** = stock spent, no playable peak card, the reserve card (if any) not playable, and either the well full or no free card to park.
   - **Expert:** after the reserve card plays, the well shuts until the next stock card is turned (one park per stock card).
3. **Par from a solver.** The bank solver re-solves each deal with the reserve and stores its stock par (fewest stock turns to clear) and its par run (longest run on that par line). The HUD shows `PAR n` (stock) and `PAR RUN n` beside the run readout.
4. **Input:** a new input kind `park` (a = peak index), and a well tap = `TP_INPUT_TAP` with a = `TP_RESERVE`. Both are applied on the sim tick and replayed by the server like every other tap.

## What's shown

- Faint rank chips on the backs (every back on Easy/Normal; one layer deep on Hard/Expert).
- The bottom row becomes three wells, each 105 × 156 css px: **STOCK n**, **RESERVE** (cyan dashed outline; "PARK ONE CARD" when empty, "SHUT TILL NEXT STOCK" on Expert when shut; the parked card glows when it is playable), **DISCARD**.
- `PAR RUN n` at the right of the run line, `PAR n` in the top pill row.
- Easy only: the next 3 stock cards as faint chips above the stock well.
- The finish plaque replaces its "Peak tops" row with "Stock cards (par)".

## Controls

One thumb. Tap a peak card to play it, tap the stock to turn one, drag a peak card to the reserve (or tap card, tap reserve) to park, tap the reserve to play it. Every target is a card (≥ 78 × 115 css) or a 105 × 156 well, all over 44 px. No tilt. Drag-to-discard stays as today.

## Joe's standard

- **Easy to learn, hard to master.** The rule is still "one up or one down"; the chips just say what is coming. Mastery is choosing the order and the one card to park so the long run lines up.
- **One defining mechanic.** Building the run. Faint ranks show what a run can be; the reserve is the one tool for making it. Both serve the run; neither is a second way to score.
- **Skill not luck.** With ranks shown (and only the stock unknown), two players on the same deal differ by their choices. The reserve hedges the stock: a card kept back can bridge the gap a stock card leaves.
- **Harder levels add things.** Easy shows the next stock cards. Normal adds the reserve. Hard takes away the Ace–King wrap (one more break in every run) and hides ranks below one layer. Expert limits the reserve to one park per stock card. Each step adds something to think about, not just less time.
- **Satisfying to improve.** The par run and stock par are fixed targets. Beating `PAR RUN 10` is a clear moment, and the plaque shows run and stock against par.
- **Replayable.** The bank deals vary; the reserve gives every deal several distinct lines to the par run.
- **Visually distinctive yet Joulz.** Same felt, cards, wood rail, gold pills and run readout as live. The new parts are one cyan well and small dark chips: the reserve is the game's one new colour.
- **Tense and competitive.** The clock still ends the round; an unfinished round loses its clear and all stock points. In a room every player has the same deal and par, so runs compare directly.
- **A loser can name their mistake.** The ranks were on screen. The loss frame shows it: "the 3 in reserve never played on the Q": the player parked the wrong card, or turned stock when a run was there.

## Levels

| Level | Time | Stock limit | Shown | Adds |
|---|---|---|---|---|
| Easy | 90 s | 23 | every rank + next 3 stock cards, glow, undo 3, hint | the read |
| Normal | 60 s | 23 | every rank, glow | the reserve |
| Hard | 45 s | 18 | ranks one layer deep | no Ace–King wrap |
| Expert | 32 s | 14 | ranks one layer deep, no glow | one park per stock card; hardest deals |

Times are today's rev 4 level times. Today Hard and Expert both wrap; here neither does.

## Score: 200 (`tripeaksRev 8`)

| Part | Max | Count the server makes from the sim | Full at |
|---|---|---|---|
| Cards | 110 | `floor(110 × cleared ÷ 28)`, cleared = peak cards sent to the discard, a reserve card counting when it plays. Overcharge as today: window cards count twice under this line, capped at 110. | 28 cleared |
| Stock under par | 55 | Only on a clear. t = stock cards turned (the starting discard is not a turn). 55 if t ≤ par; else `floor(55 × (limit − t) ÷ (limit − par))`; 0 at the level's limit (23 / 23 / 18 / 14) or without a clear. | t ≤ the deal's solver par |
| Longest run | 35 | Longest number of cards played in a row without a stock turn (reserve plays count), `floor(35 × run ÷ 10)`, capped. | a run of 10 |
| **Total** | **200** | | |

**Stock under par lands on the clear** (Joe's review, 18 Dec 2026). It shows and counts only once the 28th card goes: 55 while on par, dropping with each turn over par (the value at the clear). Before the clear the score is cards + longest run; an end without a clear never had stock points, so the score never drops. The headers of the new frames use this split: the win frame reads 200, mid-play 57 (cards 43, run 14).

Peak-top and clear bonuses are folded into cards (rev 7 already had none; rev 2–5 paid 30 and 10). The speed part (25) goes: the clock already ends the round and an unfinished round loses all 55 stock points, which is pressure enough. Nothing is "planned" or "deliberate": each part is a tally the sim already keeps.

## Stamp and proof

- New stamp `tripeaksRev 8`, listed in `docs/history/` and `docs/arcade-standard/tripeaks.md`. Revs 1–7 replay and score exactly as today (legacy replay fixtures in `scripts/fixtures/replay-runs.json`, appended once, never rebuilt).
- The solver re-solves every bank deal at every level with the reserve and stores stock par and a par line whose run is ≥ 10. A witness for each deal is replayed through the server grader to exactly 200 (as `summit-stock-check` does for rev 7: 96 Easy, 300 Normal, 124 Hard, 69 Expert deals today). Deals without a 200 line at a level leave that level's bank.
- `arcade-standard-check`, `arcade-self-replay-check` (new entries appended), `reveal-score-check`, `arcade-play-check`.

## Risks

- **Solver cost.** The reserve adds a branch at every free card; the bank solve gets slower and some Hard/Expert deals (no wrap) may lose their 200 line. Hard/Expert bank sizes may shrink.
- **Chip legibility.** 16 px chips at 390 wide are readable; on 375 × 667 they are smaller and could crowd the backs' art. Needs a phone look.
- **Parking by drag** shares a gesture with drag-to-discard. The well must be far enough from the discard that a drag ends clearly in one or the other (here about 20 css px apart, which may be too close).
- **Too solvable on Easy.** Every rank plus the next 3 stock cards leaves little unknown; that is fine for Easy only.
- **No-wrap Hard** is a rule change from today's Hard; players used to wrapping will feel it.

## Multiplayer (race, ghost, live, Versus)

1. **Exact ghosts.** Everything new comes from the seed and the player's own inputs: the deal (and so every faint rank and the solver's pars) comes from the room seed; what the chips show is a function of the state (one layer deep or all); parking and playing the reserve are inputs (`park`, the well tap) on the sim tick. A ghost of another player's input log replays their run exactly, reserve included.
2. **At a glance** (frame `new-rival`): the rival's mini-view under the table shows their three peaks as a silhouette clearing (gone, open, face down), their run and best run, the card in their reserve (or an empty dashed slot), their live score and the gap to yours. Their reserve card tells you what run they are setting up.
3. **Every part ticks.** Cards rise with each card cleared (the reserve card when it plays); longest run rises as the run grows; stock under par lands as one step on the clear (see the score section), so the race strip moves on every card and every run, and jumps at the clear. Nothing ever falls.
4. **Versus hook (named only):** *Fog*: hide a rival's faint ranks for 5 s.
5. **First 20 seconds.** The ranks are on screen from the first frame and a park is possible from the first free card, so the first run is already planned and the run and cards parts move from the opening taps.

## Kept / cut / changed

Extras in today's game (rev 7 included), judged by "does it give the player something to do":

| Extra | Today | Rev 8 | Why |
|---|---|---|---|
| Stock par (stock part) | 25, full at par | **Kept, changed**: 55, "stock under par" | the main decision: turn stock or find the run |
| Longest run | 30, full at 10 | **Kept, changed**: 35, full at 10 | the defining mechanic |
| Cards | 120 | **Changed**: 110, peak tops and clear folded in | |
| Speed part | 25 | **Cut** | rewards tapping, not reading; the clock already presses |
| Peak-top bonus (rev 2–5) | 30 | **Cut** (folded into cards) | a second way to score the same cards |
| Clear bonus (rev 2–5) | 10 | **Cut** (folded into cards and stock) | a clear already unlocks the 55 stock points |
| Overcharge window (rev 5+) | window cards count twice | **Left as it is** | decided later; not cut, nothing added |
| Glow on playable cards | Easy, Normal | Kept (Easy, Normal) | help, not a score |
| Undo 3, hint | Easy | Kept (Easy) | help |
| Ace–King wrap | every level | **Changed**: Easy, Normal only | Hard's new thing to handle |
| Level-specific slack tables | per-level par/run slack | **Changed**: one rule, the level only sets the stock limit | |
| PEAK! / CLEARED! flourishes | on | Kept (display only, no score) | feedback |
| Plaque "Peak tops" row | shown | **Changed**: "Stock cards (par)" | matches the parts |
| Faint ranks | — | **New** | the read |
| Reserve card | — | **New** | the tool |
| Next stock card faint (proposed) | — | **Kept on Easy only** (next 3) | next to the reserve it adds little on Normal+: the stock is the one unknown the reserve exists to hedge, and showing it removes that |

## Decisions (taken without Joe)

1. Faint chips show rank only, never suit; Hard/Expert one layer deep.
2. The reserve takes any free face-up peak card, playable or not; parking doesn't break the run or count as cleared; a parked card never returns.
3. Park by drag or tap-tap; play by tapping the well.
4. Expert's added thing is one park per stock card (well shuts after its card plays).
5. Hard and Expert lose the Ace–King wrap.
6. Next-stock peek only on Easy (3 cards).
7. Speed part cut; 200 = 110 + 55 + 35.
8. Stock limits and times kept from rev 4/7 (23/23/18/14; 90/60/45/32 s).
9. Mockup deals: deal 5 (near bot, mid-play and levels), deal 7 (perfect bot, signature and win: a run of 11 with 6 cards face down at its start), deal 37 (good bot, the loss). Bots are main's bots on rev 7; the reserve moves in the new frames are drawn by the mockup, not simulated.
10. Run of 10 for a full run part (same as rev 7).

## Joe's review (18 Dec 2026): signed off

Signed off as drawn. Answers:

- Hard has **no Ace–King wrap**; Expert is **one park per stock card**; Easy has the **3-card peek** of the stock.
- The reserve never takes the discard's top card (as drawn).
- **Stock under par shows and counts only after a clear.** Before a clear the header score is cards + longest run only, so
  the mockup's scores were recomputed: mid-play 57 (was 78), the signature 87 (was 120), the levels 101 / 37 / 78 / 40,
  the rival 57 against their 56; the win stays 200 and the stuck loss 92. A stock-left vs par readout without points can
  show during play.
- Versus hook names are placeholders. Overcharge is decided in the scoring pass.
- Builds come later, each proving 200 on every dealt deal through the server replay.
- Added after the review: the [375 × 667 sheet](sheet-375x667.png) (frames in `frames-375x667/`, checks in `checks-375x667.json`), the same runs laid out as the live stage lays them out on the smaller phone.

## today-play vs the real capture

Compared with `scratchpad/today2/tripeaks-390x844-play-today.png` (live app at 390 × 844):

- Same header, score (with the same short underline under the score that live draws), time bar, pills, felt, wood rail, cards and run line: the world is main's renderer at live geometry (390 × 727 css world).
- The deal differs: the capture shows the intro example deal; the mockup shows deal 5 at tick 600.
- The brown band below the world is approximated with a gradient; live paints the page background there.
- No motion: the discard trail fan and the card flight of the live screen are stills here.
- Main's renderer needed the plaque drawn twice ("settled") to show the finish plaque; live shows it after its 0.7 s fade.
