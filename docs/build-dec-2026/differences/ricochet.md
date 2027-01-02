# Moon Climb: differences left from the signed pictures

Built 24 December 2026, now on ricoRev 10 (the bigger Captain), second pass the same day. Sheets:
`../../design/build-sheets-dec-2026/ricochet/` (built beside signed, both sizes). Most visible first. Files:
`src/lib/arcade/ricochet9Parts.renderer.ts`, `ricochet9Look.renderer.ts`, `ricochet9End.renderer.ts`,
`actionCaptain.renderer.ts`, `actionFlat.renderer.ts`, `src/puzzles/boxes/ricochetBox.tsx`. It is all drawn in code.

## Needs Joe's decision

Items 1 and 2 were done on 2 January 2027 (ricoRev 12): see `../../arcade-difficulty-jan2027/ricochet-differences.md`.

1. **In play the Captain is 65 to 71 px tall; signed, about 113.** He was 48 to 55 px before ricoRev 10
   (`../hero-size/README.md`). That is the largest body that leaves the climb playing the same; more needs wider gaps
   between the blades, so another game. In the finishes nothing can hit him, so he comes forward to 104 px.
2. **Throwing stars, the sky lantern and the hanging ledge are the sim's size**, smaller than signed (the ledge 12 px across,
   signed about 40). Larger ones are larger things to hit, so a new stamp.
3. **Box: the score is in Archivo** (signed: a serif). The app's rule is one font.

## Follows from the run itself (nothing to paint)

4. **Both losses: the summit's bridge is seen only when he got near enough to it**, about 8 m short at 390x844 and 5 m at
   375x667. He has to stay in the picture, so a run stopped lower shows the tower over him, its lanterns going out.
5. **Blades, ice, vines, moss, lanterns and niches are where the dealt tower has them.**
6. **The header's race strip** shows where rooms and async runs feed it; the practice page the compare tool opens has none.

## Struck in the second pass

The losses' moon, going down to the low left at the signed size; the blade's flash at the signed size, with his way down drawn
from it; the win's twelve lanterns at their signed places and sizes, the niches and the bridge's row blazing; the box's grain.
The bridge rests at .565 of the height as in the signed finish strip (the signed look picture has it at .72; the finish wins).

## Codex polish

The hanging ledge has an inset bevel and rivets, with the painted cap inside the 2 px allowance. A steel hub picks out the throwing star. The win has light on the jump and a little drift in the floating lanterns. Both losses hold the Captain lower against a darker moon. The score lantern has a warmer paper glow and taller Archivo figures, sized for the short screen.

The live Captain, hazards and ledge still follow collision sizes. The dealt tower and stopping height determine the view of the bridge. The one-font and race-strip limits above still apply.
