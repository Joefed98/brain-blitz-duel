# Ball Tracker (`balltrack`): first gallery

Coming back as a **Logic puzzle**, not a marble run (Joe's decision, 18 Dec 2026). The id stays `balltrack`; the game
moves from the arcade pool to Logic on a new stamp (`btRev` 11 proposed). Every arcade round (btRev 1 to 10) replays,
scores and draws exactly as today (`docs/arcade-standard/balltrack.md`).

[Contact sheet 390 × 844](sheet-390x844.png) · [Contact sheet 375 × 667](sheet-375x667.png) · [8 s clip](clip.mp4) ·
frames in [390x844/](390x844/) and [375x667/](375x667/)

## What exists today

An arcade marble run (btRev 10): 36 marbles roll down a proved course of crossovers and boosters in 60 s, and you steer
them into the cup of their colour; parts are marbles home 140, gold marbles 25, combos 20, boosted 15, with an
Overcharge window. Drawn in 2D on wood and brass with glass marbles and coloured cups (`src/lib/arcade/ballTrack.ts`).
Kept: the wood and brass board, the glass marbles, the coloured cups, the name. Gone: the real-time steering and the
reflex scoring.

## Rules

- A board of **flip-switches** joined by brass rails, a queue of marbles at the top, coloured cups at the bottom.
- Marbles drop **one at a time in a fixed order** (shown in the queue, "First" nearest the drop).
- Each switch sends a marble down its left or right rail, **then flips**. So every marble changes the board for the
  next.
- **You set each switch's start position** (tap to flip it; a teal ring marks a switch you changed from the deal), then
  press **Go**: the marbles run on the server's rules and you watch.
- **Solved** when every marble lands in the cup of its own colour.
- **Linked switches** (Hard, Expert): a brass rod joins two switches; a tap or a passing marble flips both.
- **Crossover** (Expert): two rails cross on a little bridge.
- **Par**: the fewest switch changes from the dealt start to a solving start (a tap on a linked switch counts once).
  If a Go fails, the run shows where it went wrong; you change switches and Go again. Changes count across tries.
- The deal comes from the room seed on the server: a seeded solving start gives the marble order, then the shown start
  is a seeded few taps away; par is checked by brute force over every start (at most 2^9), never assumed. Answers are the
  tap list and the Go presses; the server replays them and grades.

## Controls (phone)

Tap a switch to flip its start (44 px targets: switches sit at least 60 px apart on Expert). Undo, Reset and one gold
Go in the controls bar. While running, Undo and Reset dim and Go reads Running. Computer: click switches, Space for Go.

## Scoring (200)

On the puzzle scoring standard (`docs/scoring-standard.md`).

| Part      |     Max | How it pays                                                        |
| --------- | ------: | ------------------------------------------------------------------ |
| Finished  |     150 | every marble in its own colour's cup                               |
| Par       |      25 | full at par, shrinking evenly to 0 at twice par (`parPoints`)      |
| First Go  |      10 | clean bonus: solved on the first Go, else 0                        |
| Speed     |      15 | full if solved by 30 s, shrinking evenly to 0 at the buzzer (60 s) |
| **Total** | **200** |                                                                    |

Unfinished: up to 120 by the share of marbles home on the best Go, + up to 10 early, capped at 130 (no Go scores 0).
A flawless solve (par, first Go, inside 30 s) is 200 on every deal.

## The signature mechanic

**Every marble changes the board for the next.** You aren't routing one marble but a sequence: the switch you set for
marble 1 is the other way for marble 2. Thinking two and three marbles ahead, then watching the run play out
exactly as you planned, is the game.

## Levels

| Level  | What it adds                                                           |
| ------ | ---------------------------------------------------------------------- |
| Easy   | 3 marbles, 3 switches, 2 cups; par 1                                   |
| Normal | 5 marbles, 5 switches, 3 cups; par 2                                   |
| Hard   | 7 marbles, 7 switches, 3 cups and a linked pair; par 3                 |
| Expert | 9 marbles, 9 switches, 4 cups, two linked pairs and a crossover; par 4 |

More marbles make you look further ahead; links make one change touch two switches; the crossover breaks the
left-goes-left habit.

## Joe's eight points

1. **Easy to learn, hard to master**: tap switches, press Go; mastery is planning a sequence of flips.
2. **Mechanically distinctive**: flip-flop switches that change state with each marble are unlike any other Joulz
   puzzle.
3. **Skill not luck**: fully deterministic; par is the true minimum, proved for every deal.
4. **Harder levels add complexity**: longer sequences, linked switches and a crossover, not shorter clocks.
5. **Satisfying to improve at**: the Go run is a payoff you earned; a first-Go solve at par is a clear mark of mastery.
6. **Replayable**: seeded starts and orders over each board shape; more shapes can be added to the bank.
7. **Visually distinctive yet Joulz**: wood, brass and glass from today's game, lit in 3D; Joulz frame, figure slot and
   reveal; teal for changes and the finish.
8. **Competitively engaging**: everyone has the same board; the tension of pressing Go (one try for First Go) and the
   run playing out are shared moments in a room.

## Risks

- **Too hard to read at a glance**: lever direction must be clear at 375 px (the brass pointers read well in the
  pictures); Easy needs a first-time guide that runs marble 1 slowly.
- Players may brute force with repeated Gos: First Go (10) and par keep thinking rewarded; Go could cost a few
  seconds of animation each time.
- Changing a game from arcade to a puzzle moves it between pools and stats: the arcade stamps and their bests stay
  separate from the puzzle's.
- 2.5D fallback for low-end phones: a flat front view of the same board.

## Look

A lacquered walnut pegboard in a brass frame, brass switches with enamel faces and pointer levers, twin brass rails,
glass marbles and glazed cups, seen straight on with a slight tilt so rails and marbles cast shadows on the board.
Win: every cup lights in its colour and the edge lights teal ("All home!"). Loss: the board dims under a red edge and
the stray marble is marked ("Out of time").

The pictures are three.js scenes drawn live in headless Chromium (the gallery's `source/games/balltrack.js`), not the
build.

## Round 2 (Joe's notes, 18 Dec 2026)

Joe's note: it read like a diagram; make it a toy. What changed (look only; rules, deals and par are unchanged):

- **Rails:** twin brass rails on brass sleepers over a dark channel, about three times the width of round 1's single
  wire.
- **Paddles:** each switch is now a chunky navy enamel paddle on a brass bezel and hub. It swings between its two
  sides, and a lit cream arrow on its face points where the next marble goes. A warm glow sits at the outlet it opens.
  When a marble passes, the paddle swings over and the arrow points the other way.
- **Marbles:** glass marbles (real transmission) with a coloured cat's-eye core, larger than round 1's.
- **Cups:** deep tinted glass cups with an enamel foot and band and a brass rim, standing on a walnut shelf. Marbles
  stack inside and show through the glass.
- **Fill:** the board runs from just under the figure down to the controls with no empty band. On each phone the tree
  is spaced out vertically to fill the height. This is drawing only; the switch graph is the same. Where a level is too
  tall for the phone (Expert at 375 × 667), the board fits by height instead.
- **Win edge:** the win is drawn twice for Joe to pick one rule for every game: `04-win` with the Logic family colour
  (teal) and `04b-wingold` with gold.
- **Wording:** "switch" became "paddle" in the coach and hints. The figure still counts "Switch changes".

## Signed off (Joe, 18 Dec 2026)

Joe signed off this gallery after round 2. These rules apply when the game is built (in a new session):

- **Finish edges:** gold for every win, red for every loss. The family-colour win edge is dropped.
- **Reveal strip:** the score shows "of 200" under the number (stacked), so the longest tier word ("Supercharged") fits
  beside a full-size Breakdown at 375 (`reveal-strip-proof.png` in the gallery root).
- **Build fixes:** none beyond the round 2 pictures.
- The gallery's `04-win` (family-colour edge) is kept only as the record of the choice; build `04b-wingold`.
