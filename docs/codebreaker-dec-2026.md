# Codebreaker (Logic, Dec 2026, `codebreakerRev` 1)

A new Logic puzzle, built to the signed round-3 mockup (#752: `docs/mockups/new-games-dec-2026/games/codebreaker.md`,
sheets `screenshots/new-games-dec-2026/codebreaker/`). The build's own sheets are beside the mockup's in
`screenshots/new-games-dec-2026/codebreaker/build/` (each picture is the build next to the signed frame, at 375×667
and 390×844), taken by `bun scripts/shots/codebreaker-sheets.ts --mock=<a checkout of the mockup branch>`.

## Rules

A hidden code of glass pegs sits under the lid. Each try is a full row of pegs; Check marks it from the code:

- a **bead** for each peg of the right colour in the right place;
- a **ring** for each other peg whose colour is in the code but in another place (counted the usual way: a colour
  earns at most as many marks as the code holds it);
- a **dash** for the rest.

The marks show how many, never which peg. Crack the code (every peg a bead) before the tries run out. A long-press
on a tray colour notes it: out of the code (struck), then in the code (ticked), then clear. Notes are the player's
own and never sent.

## Levels (`src/lib/duel/codebreakerLevels.ts`)

| Level | Pegs | Colours | Repeats | Tries | Par | Clock | Full speed by |
|---|---|---|---|---|---|---|---|
| Easy | 3 | 4 | no | 7 | 4 | 90 s | 30 s |
| Normal | 4 | 6 | yes | 8 | 5 | 120 s | 40 s |
| Hard | 5 | 7 | yes | 9 | 7 | 120 s | 50 s |
| Expert | 6 | 8 | yes | 9 | 8 | 120 s | 60 s |

Pegs, colours, repeats and tries are the design page's. **Par differs from the page's proposal (3 / 5 / 6 / 7)**:
par is the solver's proven worst case (below), so it is reachable on every code. The clocks and the full-speed times
are this build's choice (the page gave none for Easy).

## The deal (`codebreaker.server.ts`)

The server draws the code uniformly from the level's code space with the room seed's stream, once per room, and
stores it; every player gets the same code. The phone receives only the level's numbers (pegs, colours, repeats,
tries, par): the code is in the secret half (`secrets.ts`) and never leaves the server until the round is graded. The
live check (`checkPuzzleMoves`) returns each row's marks only; in practice a loss also opens the lid, in a room it
does not (others may still be playing the same code).

## Par, proved (`codebreakerOracle.ts`)

A fixed strategy tree (the level's standard opening, then each try the guess that leaves the smallest worst-case group
of codes still possible, chosen from the possible codes plus an even spread over the whole set, a possible code
winning a tie) is built for each level, and `codebreaker-check` walks it for **every** code in the
level's space: the worst case is the par above (Easy 4 of 24 codes, Normal 5 of 1296, Hard 7 of 16807, Expert 8 of
262144). Par is fixed per level rather than per deal: the code is uniform, so a per-code par would leak information
about the code. On Expert the tree's average is 6.07 tries.

## Scoring (puzzle scoring standard, `standard/codebreakerRules.ts`)

- Cracked: **150** + **speed** up to 30 (time left when the cracking row was checked; full by the level's full-speed
  time, 0 at the buzzer) + **tries** up to 20 (full at par or fewer, falling evenly to 0 at the try limit). Up to 200.
- Not cracked: up to **120** by the best row's marks (a bead 1, a ring a half, over the pegs) plus up to **10** for how
  early that row came; at most 130 under the standard's cap.
- The server replays the try log (`cb1:` + each row's colours `@` its round-clock ms) against the stored code; the
  phone never sends marks or a score.

`codebreaker-check` proves that every one of 1,000 room seeds a level reaches 200 through the room grade and the
practice grade (the solver's line, a try every 3 s), that both graders agree, and that the code stays server-only.

## The look

The board is the mockup's brass plate in a walnut case, drawn in three.js (`src/lib/three/games/codebreaker3d.ts`,
behind `codebreakerBoardGate.ts`; `THREE_PUZZLE_GAMES`) with a 2D canvas fallback (`src/puzzles/codebreakerScene.ts`)
that draws the same picture (`codebreakerBoardTypes.ts`). Every peg colour also carries a glyph (circle, square,
triangle, diamond, star, plus, hexagon, cross) for colour-blind players.

After Joe's review of #773 ("polished brass with real light on it … glass pegs with depth, shine and a shadow"):

- **The light is painted in.** One painter (`codebreakerScene.ts`) draws the polished brass (a warm hot spot at the
  upper left falling off to darker edges, brushed grain, bevelled metal edges, the hinge bar) and the glass pegs (a gold
  rim lit at its upper left, a dark seat, deep glass lighter where the light passes through, the white shape, a crescent
  of shine, a bright point, the window's reflection and a soft shadow on the brass). The 3D view lays that painting on
  its shapes unlit: the brass is a texture on the board (it carries the pegs' shadows), each peg is a glass dome whose
  top is the painted peg seen from above, beads are small gold domes, and the lid swings on its hinge. So a phone's GPU,
  the software light tier (no specular) and the 2D fallback all show the same metal and glass.
- **The hot spot stays toned down** (Joe's sign-off note): it peaks at a warm cream at 42 % over the brass
  (`HOT_SPOT`), never white, the empty holes are dark wells with a lit far lip, and the row numbers are dark ink with a
  light lip (the lit row's number keeps a cream glow inside the row's light outline).
- **The peg colours** are the mockup render's deep glass (`CB_PEG_ART`, sampled from its `peg-<i>.webp`).
- **The finish:** the board's own edge, gold round a win and red round a loss; the in-world result pill ("Cracked on
  try 5 · level with par +196", "Out of tries · the code was under the lid +38"). The pill's figure is the server's
  stored score from the verdict (`BoardFinishContext.score`, new and optional); at the buzzer, before any verdict, the
  pill shows no figure ("Out of time · the code stays locked"). Out of tries now plays the board's loss as the wrong
  verdict lands (`BoardFinishHandlers.lossOnVerdict`, new); before, only the buzzer played it.
- **Check is lit gold** (the design system's gold button) once the row is full, grey until then.
- **A layout fix:** the shared arena cap (`.game-column [data-game-arena] { max-height: 100cqw }`) had held the board's
  box square while the canvas drew it taller, so the frame centred a board shorter than the one drawn; the board's box
  is now its drawn size.

## Name clash

"Codebreaker" is also the title of a Cryptogrid challenge (`codeword.speed`, `practiceChallenges.data.ts`). That
title is left as it is; Codebreaker's own challenges are "Lock picked" and "By the book".

## Differences from the signed mockup

Sheets: `screenshots/new-games-dec-2026/codebreaker/build/` (each state at 375×667 and 390×844, the 3D board; the
`-2d` files are the 2D fallback for Play 2, a full row, the win and the loss). Every remaining difference:

1. Header and goal strip: main's current frame, not #760's (not merged): no "Best" figure or level chip, the figure
   reads "2 tries … par 5" on one row, the goal is "Crack the code before tries run out".
2. The hot spot is toned down as Joe asked: the brass peaks at a warm cream, not the mockup render's near-white glare,
   and the light falls off more evenly (no bright pool at the foot of the board).
3. The brass is painted, not the mockup's Blender render: its grain is finer and more regular, and the plate has no
   reflections of the room.
4. The pegs are a little smaller in their rows than the mockup's (the layout Joe passed), so the glyphs are smaller.
5. The padlock is a lit steel padlock, not the mockup's outlined black icon.
6. The current row's outline is a cream light line; the mockup's is white. The winning row's is gold (the mockup's is
   white).
7. The win edge is gold, as Joe's review asks; the mockup's is teal.
8. Check is grey until the row is full and gold once it is (Joe's review); the mockup draws it gold with the row
   unfilled. Clear is the design system's secondary button (teal outline), not navy.
9. The sheets hold the grade, so "See the answer" and the shared reveal's toast are not in the win and loss pictures
   (the tray stays, dimmed).
10. The win picture's numbers: the build's line cracks on try 4 ("1 under par"), the mockup's on try 5 ("level with
    par"); the pill's figure in the sheets is the harness's verdict, +196 / +38, as the mockup's.
11. Par is 4 / 5 / 7 / 8 (proved) rather than 3 / 5 / 6 / 7.
12. On the answer screen the board is the shared reveal's fitted size, smaller than the mockup's.
