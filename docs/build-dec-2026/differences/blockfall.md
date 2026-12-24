# Blockzone: differences from the signed pictures

Most visible first. Compared at 375x667 and 390x844 on the live app with `scripts/shots/signed-compare.ts`; the sheets are in
`docs/design/build-sheets-dec-2026/blockfall/`.

## Play screen

1. **A small violet turn-back arrow is kept.** The control is in the game and in its instructions; the picture has none.
2. **Starting squares on Hard and Expert are steel.** The rules deal them; no picture shows them.
3. **The light of a four-row clear is a little softer**, so the four beams stay four beams.

## Win finish

1. The cleared row is already gone when the round ends, so the light runs along the row that really cleared, wherever
   it was. The clip shows a row still standing.
2. A blocked entry with 150 or more is a win, so it has this finish over a tall stack. The light runs along the
   stack's top row, or the eighth row from the top when the stack is taller; the squares turn gold and none leave. No picture shows one.

## Loss finishes (blocked entry, time)

1. Blocked entry: the well slides down one or two rows so the blocked piece is seen whole. The bottom rows leave the
   screen while it does.
2. Time: the line rests two rows under the real top of the stack.

## Performance box

1. **One part piece, not three.** The pictures show direct clears, cascade rows and a cascade bonus. The round stores one
   part, "Rows". The other two pieces are plain blocks.
2. **The result line is the reveal's own wording** ("46 rows, 0 by cascade" for "Cascade cleared the goal").
3. Part numbers are in Archivo. The picture has a monospaced face.

## Every finish

1. **The header clock reads a red 0** at the end of a win, a crash or a lost ball. The pictures keep the game's icon there and
   show the 0 only when time ran out. The shared header draws it.
