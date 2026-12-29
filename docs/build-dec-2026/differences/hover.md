# Hover: differences from the signed pictures

Most visible first. Compared at 375x667 and 390x844 on the live app with `scripts/shots/signed-compare.ts`; the sheets are in
`docs/design/build-sheets-dec-2026/hover/`.

Struck items are fixed and match on the sheet. What is left says why: **sim** (what collides or is dealt; rules stay), **rule**
(a standing design rule), **painted art**, or **Joe** (a decision).

## Play screen

1. **The saucer is smaller** (sim). Signed about 45 px across; built 32 px: its 28 px collision circle plus the 2 px a side the
   bounds rule allows (it was 28 px). Bigger needs a bigger collision circle, or Joe waiving the 2 px rule here.
2. **Fewer gates on screen** (sim). Signed shows three gates about 120 px apart; the deal puts them 275 to 480 px apart.
3. **The level gates' glass tubes are wider** (sim). Signed about 20 px with a 32 px cap; built 42 px, the wall that collides.
4. **The start line stands higher** (sim). Signed deck at y 540 (390x844); built y 475, just under the saucer, which the sim
   starts at the middle of the flight.
5. ~~Two thin violet lines mark the flight's ceiling and floor.~~ Gone from the open flight; one lights only as the saucer nears it.
6. ~~The gold ring round a right pass is cut by the screen's left edge.~~ It stays the signed size, whatever the gap; its left
   edge can still pass the screen's edge, as the gate goes by at 97 px.
7. ~~A passed gate's walls glow less than signed.~~ As strong as the picture.
8. ~~The engine's light is yellow; signed white to pink.~~ White to pink.
9. **Forks, currents, the spare shield and a stall** have no signed picture. Built in the same look: violet brick with
   three gold arrows for the narrow lane and one pale arrow for the wide one, faint drifting arrows, a cyan bubble.
10. On a screen wider than a phone the course keeps a phone's view in the middle, with dimmed sky either side.

## Win finish

1. **The saucer is today's pixel saucer** (painted art). The clip's is a smooth painted one; the build note says to keep today's.
2. ~~The boost line is empty from the start of the climb.~~ It keeps the 4 px gold stub.
3. ~~The light stays bright and the star comes late.~~ The light fades and the star stands as RUN BANKED comes.
4. The saucer starts from wherever it crossed the line, not always from the middle (sim).

## Loss finish

1. Same pixel saucer (painted art).
2. The race strip stops at the distance really flown; the clip always shows it just short of the line (sim). The boost line
   likewise shows what was really stored.
3. ~~The flash's glow is more violet than the clip's pink.~~ Pink.

## Performance box

1. ~~Part names are the stored ones.~~ "Race distance" and "Time bonus".
2. ~~The result line is the reveal's own wording.~~ "Finish line crossed" and "Short of the line", as signed.
3. The figures in the windows are Archivo (rule: one font); the picture has a narrower monospaced face.

## Every finish

1. ~~The header clock read a red 0 at the end of every round.~~ It holds the time left when play ended (the game's icon until the last ten seconds), and shows 0 only when time ran out, as signed.

## Polish pass at both sizes

- The cyan tube now has an inset luminous core about half the wall width. The outer cyan edges and collar still mark the full collision wall. The saucer uses nearest-neighbour sampling through its tilt and climb, and the exhaust halo is pink.
- Narrowed the dome score and made the two tabular figures taller and narrower in Archivo. The glyphs still differ from the signed font.
- Gate spacing, launch height, hit radii, stored progress, shield count and the point where the climb starts still follow the run. A pass ring can cross the left edge. The signed smooth finish craft stays pixelated per the build note.
