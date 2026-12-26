# Codebreaker (`codebreaker`): differences left from the signed pictures

Read from the compare tool's sheets (`docs/design/build-sheets-dec-2026/codebreaker/`, 375x667 and 390x844) and from real rounds played to
every end in the running app, Easy and Expert. Most visible first.

1. **Reader box, the loss.** The picture splits the score by how each try cut the codes left ("9 to 4", "Codes left",
   "4 to 1"). The server stores one unfinished part, so the reader shows that one, half way down the right side.
2. **Finish, win.** At half way the last peg is landing or down; the picture's Peak has two still up (about 0.2 s earlier). The beams are
   about 5 % paler at the second shelf.
3. **Finish, loss.** The three beams start about 6 px wider at the top.

Closed in the polish pass (25 December 2026): the case's light tube (2 px, brighter) and darker sides; the shelves' lit
line, now one line round a cut corner, with the blue case showing between shelves; the corner screws; the pegs' larger
glass, darker lower rim, fading glint and stronger shadow; the flat room; the 2 px rule over the notes; steel, gold and
dimmed button colours; the thin window edge on the winning shelf; the reader's four gold-rimmed pegs, shaded balls, lit
glass, shadow and brass Continue; the loss's paler closed counters and dimmer rows.

## Decided while building

- **Count**: tries answered and the target ("2 / 7 tries", "Target 4"), white on the background, no pill (round 9).
- **Marks windows** keep their thin border on every shelf; the finish pictures leave it off the later ones.
- **The keys under the colours** are the notes the game already had by long-press: pencil, cross, tick. A long-press on the
  peg still works. **Lift** takes the last peg back, as Backspace does. Neither is sent.
- **Check** reads "Tried" on a row already on the board, as before.
- **Out of time**: the shelf being filled goes dark with the rest; the last answered row stays clear.
- **The reveal** adds the code on a gold shelf at the top; a peg in its right place sits in the brass clasps and one that is
  not in the code is faded. Deals from before the free row draw the same board without it.

## Box: what the server stores

- **Names.** Win: Finish, Par, Speed (picture: Code cracked, Speed, On par).
- **Line.** As signed: "4 tries, right on target" and "Code still locked after 7 tries". Off target it reads "3 tries,
  target 4" (no signed wording).
- **Out of tries.** The shared box also offers "Time", which reads the whole limit whenever a round is unfinished, however
  soon it ended (the time left is stored as 0). It would be wrong here, so the reader leaves it out.
