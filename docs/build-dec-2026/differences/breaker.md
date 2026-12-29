# Breaker: differences from the signed pictures

Most visible first. Compared at 375x667 and 390x844 on the live app with `scripts/shots/signed-compare.ts`; the sheets are in
`docs/design/build-sheets-dec-2026/breaker/`.

Struck items are fixed and match on the sheet. What is left says why: **sim** (what collides or is dealt; rules stay), **rule**
(a standing design rule), or **Joe** (a decision).

## Play screen

1. ~~A charged hit is a faint ring.~~ Gold light over the bricks round it, a double cyan ring, a violet one inside, and the
   ball's way in left as a gold wedge, as signed. (The hit that spent the charge drew no ring at all.)
2. **The wall is the dealt one** (sim). Signed shows one example wall; the real rows, colours and gaps follow the level's deal.
3. **The falling capsule is smaller** (sim). Signed 27 px across; built 20 px: the 16 px that catches plus the 2 px a side the
   bounds rule allows (it was 19 px).
4. **Hearts follow the level's lives** (sim): 5, 4, 3 and 2 on Easy to Expert. The picture shows three.
5. The stored powers ride on the paddle as signed; the sheets seldom show them, as the proof run spends each as it lands.

## Win finish

1. ~~The star left behind is pinkish and stays large.~~ Gold, and it settles to the signed size.
2. The last brick is wherever the run really ended, so the burst starts there and not at one fixed place mid-screen (sim).
3. The burst starts as the brick breaks. The clip opens with the ball still rising to it, which here is the play itself.
4. The paddle stands where it was played, at the play picture's own height; the clip draws it 37 px lower (390x844). The two
   signed pictures differ from each other.

## Loss finishes (time, last ball)

1. ~~The broken paddle's halves keep the striped paddle.~~ Plain cyan blocks.
2. RUN BANKED stands at the signed height, so it covers the lower bricks when most of a tall wall is left (sim).

## Performance box

1. ~~Part names are the stored ones.~~ "Brick damage", "Wall clear" and "Speed bonus".
2. ~~The result line is the reveal's own wording.~~ "Last brick shattered", "Last ball lost" and "Time ran out", as signed.
3. The line and the button are Archivo (rule: one font); the picture has a monospaced face.

## Every finish

1. ~~The header clock read a red 0 at the end of every round.~~ It holds the time left when play ended (the game's icon until the last ten seconds), and shows 0 only when time ran out, as signed.

## Polish pass at both sizes

- The charge now leaves a longer tapered gold trail. The outer cyan pair expands farther in the early hit frames. The real approach angle, power state and wall still follow the run.
- On a last-ball loss the fracture fan opens into the court from the actual drain point. Outer tips can still cross the rails. The clock loss retains every surviving brick, even on a tall wall.
- The parts have more clearance above the five-colour strip. Narrower figures, result text and button lettering keep Archivo. The pink chevrons now cast a small glow. The example wall, lives, capsule size, last-brick position and paddle height remain constrained as above.
