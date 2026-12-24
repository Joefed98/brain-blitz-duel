# Breaker: differences from the signed pictures

Most visible first. Compared at 375x667 and 390x844 on the live app with `scripts/shots/signed-compare.ts`; the sheets are in
`docs/design/build-sheets-dec-2026/breaker/`.

## Play screen

1. **The wall is the dealt one.** Signed shows one example wall; the real rows, colours and gaps follow the level's deal.
2. **The falling capsule is smaller.** Signed 27 px across; built 19 px, the size that catches (arcade bounds rule).
3. **Hearts follow the level's lives**: 5, 4, 3 and 2 on Easy to Expert. The picture shows three.

## Win finish

1. The last brick is wherever the run really ended, so the burst starts there and not at one fixed place mid-screen.
2. The burst starts as the brick breaks. The clip opens with the ball still rising to it, which here is the play itself.

## Loss finishes (time, last ball)

1. The broken paddle's halves keep the striped paddle of the signed look. The clip has plain cyan blocks.
2. RUN BANKED stands over the lower bricks when most of a tall wall is left.

## Performance box

1. **Part names are the stored ones**, "Bricks", "Wall cleared" and "Speed".
2. **The result line is the reveal's own wording** ("77 of 77 bricks, 107 of 107 hits"), in Archivo. The picture has "Last brick
   shattered" in a monospaced face.

## Every finish

1. **The header clock reads a red 0** at the end of a win, a crash or a lost ball. The pictures keep the game's icon there and
   show the 0 only when time ran out. The shared header draws it.
