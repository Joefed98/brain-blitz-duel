# Untangle (Pattern, Dec 2026, `untangleRev` 1)

Built to Joe's signed round-3 mockup (PR 752: `docs/mockups/new-games-dec-2026/games/untangle.md`, page
`docs/mockups/new-games-dec-2026/untangle.html`). Code: `src/lib/duel/untangle.ts` (shared rules, the log, the replay),
`untangle.server.ts` (the deal and the par search), `untangleLevels.ts`, `standard/untangle.server.ts` and
`standard/untangleRules.ts` (the grade), `src/puzzles/untangle.tsx` (stage, reveal, intro picture), `untangleScene.ts`
(layout, the 2D painter, picking).

## Rules

Beads on threads. Drag the beads until no two threads cross. One drag is one move; dropping a bead where it was is
not a move. Undo takes the last move back and Reset all of them; both are free. A drop is refused (the bead goes back,
nothing is logged) off the board or onto another bead (closer than 70 of the board's 1,000 units). From Normal up some
beads are steel and pinned: they cannot be dragged. There is no Check: the drop that clears the last crossing is the
finish. Any layout with no crossing is a finish, not only the dealt one.

On a touch screen the bead lifts and rides 50 px above the thumb, with the live change in crossings above it; a touch
picks the nearest bead within 22 px (the 44 px circle). A mouse carries the bead under the pointer.

## Levels (`src/lib/duel/untangleLevels.ts`)

| Level | Beads | Moved by the deal | Pinned | Clock | Full speed by | Par (seeds checked) | Start crossings |
|---|---|---|---|---|---|---|---|
| Easy | 6 | 3 | 0 | 60 s | 20 s | 2 | 9–12 |
| Normal | 9 | 5 | 1 | 75 s | 30 s | 2–3 | 13–30 |
| Hard | 12 | 7 | 2 | 90 s | 40 s | 3–5 | 17–61 |
| Expert | 16 | 10 | 3 | 120 s | 55 s | 4–6 | 28–71 |

A deal never needs fewer than 2 drags, nor fewer than two in five of the beads it moved (`untangleMinPar`).

## The deal (`untangle.server.ts`)

From the room seed: beads with a minimum spacing; threads added shortest first, kept only when they cross nothing
already there, pass over no bead and both beads have fewer than four (a connected, crossing-free shape, every bead on
two threads or more); then the level's beads moved, each to the allowed spot whose crossings come nearest the level's
aim (the design page's start counts). The deal is kept when it starts well tangled (1.4 crossings a bead) and putting
the beads back in the careful order never adds a crossing. Pins go on the unmoved beads whose threads cross most.

## Par, proved exact

The design page's par was the beads the deal moved (an upper bound). This build stores the exact fewest drags:

- **No fewer will do.** A crossing whose four beads all stay put is still there, and pinned beads never move, so any
  untangling drags at least the fewest free beads that touch every crossing (`untangleLowerBound`, every set tried).
- **That many will.** The deal finds drags of exactly that many beads that leave no crossing (putting the moved beads
  back, when that is already the bound, else `untangleFewest`, a bounded search over grid spots); a deal whose bounds
  do not meet is not dealt. The drags go to the private half (`secrets.ts`) for the reveal.

`untangle-check` re-proves both on every deal it deals with an independent search (bead sets by size, its own crossing
test) and by replaying the stored drags through the rules.

The proved pars come out lower than the beads moved (Easy 2 against 3; Normal 2–4 against 5; Hard 3–5 against 7;
Expert 4–6 against 10): a thread or two often runs between beads that both moved, and one bead put somewhere new clears
it.

## Scoring (puzzle scoring standard, `standard/untangleRules.ts`)

- Untangled: **150** + **speed** up to 30 (full by the level's full-speed time, 0 at the buzzer) + **moves** up to 20
  (full at par or under, 0 at twice par). Up to 200.
- Not untangled: up to **120** by the best share of the starting crossings cleared, plus up to **10** for how early that
  best came; at most 130.
- The design page proposed 25 + 25; this build uses the standard's 30 + 20 the build message set.
- The server replays the drop log (`ut1:` + `k>x.y@t`, `u@t`, `r@t`) and counts the crossings itself; the phone never
  sends a score.

`untangle-check` proves every room seed it deals (Easy 1,000, Normal 400, Hard 200, Expert 80; 1,000 at every level
with `CHECKS_FULL=1`) reaches 200 through the room grade and the practice grade (the par drags, one every 1.5 s).

**The design page's stop test** (a bot that drags a random bead on a crossing thread to a random free spot reaching
1.5 × par on Normal in the time): 0 of 200 Normal deals (24 untangled at all, none within 1.5 × par); on Easy 5 of 200.

## The look

The mockup's jewel case, on one 2D canvas (the mockup is 2D, so there is no 3D view): a pewter case round deep
velvet with a stitched edge; amethyst beads and steel pinned beads with a ring of stitches; pearl threads that turn
ruby where they cross, with a ruby knot at each crossing. While a bead is carried a dashed ring marks where it was and
a pill above it shows the change in crossings. The win warms the velvet and lights the threads and beads; the loss
darkens the board and rings the crossings left. The reveal draws the proved layout lit, with each moved bead's start
ring numbered in the order of the par drags and a dashed line from it.

## Differences from the signed mockup

Sheets at 375×667 and 390×844 are in `screenshots/new-games-dec-2026/untangle/build/` (each state beside the signed
mockup, plus `untangle-sheet-*.png` with every state). What differs:

1. The header is `main`'s shared frame (#760): game name and goal line, with no Best and no level chip. "Moves n ·
   par p" is the goal line's progress, drawn as a chip (amber once over par) as on the mockup.
2. The figure is the frame's row figure: the crossings on the left and a "Started at" pill on the right, not the
   mockup's divider and stacked label.
3. The deals are the real generator's, so the counts differ from the mockup's samples (seed 41: Normal starts at 18
   crossings with par 2, where the mockup shows 13 and par 5). Pars are the proved fewest (see above), lower than the
   page's.
4. The board fills the play space below the figure slot and is centred in it, so on a tall phone it sits a little
   lower, with more velvet above and below the beads than the mockup.
5. The sheets drag with a mouse, so the bead rides under the pointer: there is no ghost thumb (a mockup annotation) and
   no 50 px lift in these pictures; the lift is for touch.
6. Win and loss: the frame draws the finish (gold figure, the result card after the round), not a card over the board;
   no purple or red outline round the board, and no light sweep picture is held in the still.
7. The answer reveal is the shared option-B reveal (score ring, stat tiles, the board with the par drags numbered),
   rather than the mockup's own top bar and Breakdown button; there is no Challenge button.
8. Undo and Reset use the shared secondary button (category-coloured outline); the mockup's are navy, and disabled
   ones there are greyer.
9. Scoring is the puzzle standard (150 + 30 speed + 20 moves), not the page's 25/25 split.
10. The intermediate-step rule (no thread over a bead at any step of the careful order) is dropped: it cost most of
    the deal's time on Expert and is never seen.
11. Expert deals take about 0.9 s of server time on average (3.5 s at the worst seen), against Blueprint's and
    Codebreaker's few milliseconds: the par search is the cost.
