# The bottom edge in six arcade games: Rally, Tempo, Top Bins, Fission, Wavefront, Spacewalk (25 Dec 2026)

For the looks check repair session. Joe, 25 December 2026: leave it, and write down what was found. Nothing was changed: no
game, no check line. From the arcade playthrough (`docs/audit-dec24/playthrough-arcade.md`).

`bun scripts/arcade-play-check.ts rally beat freekick burst wavefront cross` fails on layout lines only, and fails the same
way on the untouched batch (31d546b69). Play, frame time and controls pass in all six.

## What the games do now

- **The play area runs to the bottom of the screen**: 375x615 at 375x667 and 390x792 at 390x844, under the 52 px header.
  Top Bins' is shorter, with its row of kicks under it (698 px tall at 390x844).
- **With a 34 px home bar it stops above the bar** (390x758), so nothing is under it.
- **What a finger needs in the last 16 px**, measured in live play with no home bar:

| Game | Buttons near the foot, 375x667 | 390x844 | In the last 16 px |
| --- | --- | --- | --- |
| Rally, Tempo, Wavefront, Spacewalk | none: the play area takes the touch | the same | no button |
| Top Bins | Direct shot, Short pass: 593 to 637 | 770 to 814 | none; the buttons end 30 px up. Only their empty holder reaches the edge, and that is what the check measures as the lowest control |
| Fission | Move left, Move right: 623 to 667 | 800 to 844 | **yes**: the two hold keys are 44 px tall, end on the edge, and lie over the play area |

## Why a one-line change is not enough

`scripts/full-table-lib.ts` already lets Swish, Ringer and Flightpath run to the edge (`EDGE_SCENES`), on Joe's condition that
nothing a player must tap or watch sits in the bottom 16 px. On a scratch copy the six were added to that list, and the check
judged them against their slot instead of the old world shape. What was left:

- **Tempo, Wavefront, Spacewalk**: the home bar lines only. The list expects the scene to run on under the bar (0 px); these
  stop above it (34 px).
- **Top Bins**: the same, and the lowest control line, which reads the holder and not the buttons.
- **Fission**: the same, and its hold keys. They are over the play area by design, and they do not meet the condition.
- **Rally**: not known. The scratch copy did not have its sideways crash fix, so the check stopped there.

## What needs a decision

1. With a home bar, do these scenes run on under it, as in Swish, Ringer and Flightpath, or stop above it as now, as the card tables do
   (`FULL_TABLES`)? For Tempo, Wavefront and Spacewalk that is the only thing left.
2. Do Fission's hold keys move up 16 px, or are they allowed on the edge?
3. Should the lowest control be read from Top Bins' buttons, not their holder?

## Every line it says today

**Rally** (`rally`)

- `375x667: play column ends 0.0 px above the bottom (want 16)`
- `390x700: play column ends 0.0 px above the bottom (want 16)`
- `390x844 with a 34 px home bar: arena 390.0x758.0, not its no-inset 390.0x792.0`
- `390x844 with a 34 px home bar: play column padded 34 px at the bottom (want 16)`
- `390x844: play column ends 0.0 px above the bottom (want 16)`
- `430x932: play column ends 0.0 px above the bottom (want 16)`
- `iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): arena box ends 34.0 px above the bottom of the screen (want exactly 16)`
- `iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): play column ends 34.0 px above the bottom of the screen (want 16)`

**Tempo** (`beat`)

- `375x667: play column ends 0.0 px above the bottom (want 16)`
- `390x700: play column ends 0.0 px above the bottom (want 16)`
- `390x844 with a 34 px home bar: arena 390.0x758.0, not its no-inset 390.0x792.0`
- `390x844 with a 34 px home bar: play column padded 34 px at the bottom (want 16)`
- `390x844: play column ends 0.0 px above the bottom (want 16)`
- `430x932: play column ends 0.0 px above the bottom (want 16)`
- `iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): arena box ends 34.0 px above the bottom of the screen (want exactly 16)`
- `iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): play column ends 34.0 px above the bottom of the screen (want 16)`

**Top Bins** (`freekick`)

- `375x667: lowest control ends 0.0 px above the bottom (want exactly 16)`
- `375x667: play column ends 0.0 px above the bottom (want 16)`
- `390x700: lowest control ends 0.0 px above the bottom (want exactly 16)`
- `390x700: play column ends 0.0 px above the bottom (want 16)`
- `390x844 with a 34 px home bar: arena 390.0x664.0, not its no-inset 390.0x698.0`
- `390x844 with a 34 px home bar: lowest control 34.0 px above the bottom (want 16)`
- `390x844 with a 34 px home bar: play column padded 34 px at the bottom (want 16)`
- `390x844: lowest control ends 0.0 px above the bottom (want exactly 16)`
- `390x844: play column ends 0.0 px above the bottom (want 16)`
- `430x932: lowest control ends 0.0 px above the bottom (want exactly 16)`
- `430x932: play column ends 0.0 px above the bottom (want 16)`
- `iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): lowest control ends 34.0 px above the bottom of the screen (want exactly 16)`
- `iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): play column ends 34.0 px above the bottom of the screen (want 16)`

**Fission** (`burst`)

- `1280x800: control not between the arena and the bottom edge`
- `375x667: arena 375.0x615.0 is not the 390:650 world aspect`
- `375x667: control not between the arena and the bottom edge`
- `375x667: lowest control ends 0.0 px above the bottom (want exactly 16)`
- `375x667: play column ends 0.0 px above the bottom (want 16)`
- `390x700: arena 390.0x648.0 is not the 390:650 world aspect`
- `390x700: control not between the arena and the bottom edge`
- `390x700: lowest control ends 0.0 px above the bottom (want exactly 16)`
- `390x700: play column ends 0.0 px above the bottom (want 16)`
- `390x844 with a 34 px home bar: arena 390.0x758.0, not its no-inset 390.0x792.0`
- `390x844 with a 34 px home bar: lowest control 34.0 px above the bottom (want 16)`
- `390x844 with a 34 px home bar: play column padded 34 px at the bottom (want 16)`
- `390x844: arena 390.0x792.0 is not the 390:650 world aspect`
- `390x844: control not between the arena and the bottom edge`
- `390x844: lowest control ends 0.0 px above the bottom (want exactly 16)`
- `390x844: play column ends 0.0 px above the bottom (want 16)`
- `430x932: arena 430.0x880.0 is not the 390:650 world aspect`
- `430x932: control not between the arena and the bottom edge`
- `430x932: lowest control ends 0.0 px above the bottom (want exactly 16)`
- `430x932: play column ends 0.0 px above the bottom (want 16)`
- `iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): lowest control ends 34.0 px above the bottom of the screen (want exactly 16)`
- `iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): play column ends 34.0 px above the bottom of the screen (want 16)`

**Wavefront** (`wavefront`)

- `375x667: arena 375.0x615.0 is not the 390:800 world aspect`
- `375x667: play column ends 0.0 px above the bottom (want 16)`
- `390x700: arena 390.0x648.0 is not the 390:800 world aspect`
- `390x700: play column ends 0.0 px above the bottom (want 16)`
- `390x844 with a 34 px home bar: arena 390.0x758.0, not its no-inset 390.0x792.0`
- `390x844 with a 34 px home bar: play column padded 34 px at the bottom (want 16)`
- `390x844: arena 390.0x792.0 is not the 390:800 world aspect`
- `390x844: play column ends 0.0 px above the bottom (want 16)`
- `430x932: arena 430.0x880.0 is not the 390:800 world aspect`
- `430x932: play column ends 0.0 px above the bottom (want 16)`
- `iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): arena box ends 34.0 px above the bottom of the screen (want exactly 16)`
- `iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): play column ends 34.0 px above the bottom of the screen (want 16)`

**Spacewalk** (`cross`)

- `375x667: arena 375.0x615.0 is not the 390:727 world aspect`
- `375x667: play column ends 0.0 px above the bottom (want 16)`
- `390x700: arena 390.0x648.0 is not the 390:727 world aspect`
- `390x700: play column ends 0.0 px above the bottom (want 16)`
- `390x844 with a 34 px home bar: arena 390.0x758.0, not its no-inset 390.0x792.0`
- `390x844 with a 34 px home bar: play column padded 34 px at the bottom (want 16)`
- `390x844: arena 390.0x792.0 is not the 390:727 world aspect`
- `390x844: play column ends 0.0 px above the bottom (want 16)`
- `430x932: arena 430.0x880.0 is not the 390:727 world aspect`
- `430x932: play column ends 0.0 px above the bottom (want 16)`
- `iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): arena box ends 34.0 px above the bottom of the screen (want exactly 16)`
- `iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): play column ends 34.0 px above the bottom of the screen (want 16)`

## What the scratch copy still said

**Rally** (`rally`)

- `harness: runFor: IndexSizeError: Failed to execute 'arc' on 'OffscreenCanvasRenderingContext2D': The radius provided (-2.11748) is negative.`

**Tempo** (`beat`)

- `390x844 with a 34 px home bar: arena 390.0x758.0, not its no-inset 390.0x792.0`
- `390x844 with a 34 px home bar: play column padded 34 px at the bottom (want 0)`
- `iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): arena box ends 34.0 px above the bottom of the screen (want exactly 0)`
- `iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): play column ends 34.0 px above the bottom of the screen (want 0)`

**Top Bins** (`freekick`)

- `375x667: lowest control ends 0.0 px above the bottom (want exactly 16)`
- `390x700: lowest control ends 0.0 px above the bottom (want exactly 16)`
- `390x844 with a 34 px home bar: arena 390.0x664.0, not its no-inset 390.0x698.0`
- `390x844 with a 34 px home bar: lowest control 34.0 px above the bottom (want 16)`
- `390x844 with a 34 px home bar: play column padded 34 px at the bottom (want 0)`
- `390x844: lowest control ends 0.0 px above the bottom (want exactly 16)`
- `430x932: lowest control ends 0.0 px above the bottom (want exactly 16)`
- `iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): lowest control ends 34.0 px above the bottom of the screen (want exactly 0)`
- `iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): play column ends 34.0 px above the bottom of the screen (want 0)`

**Fission** (`burst`)

- `1280x800: control not between the arena and the bottom edge`
- `375x667: control not between the arena and the bottom edge`
- `375x667: lowest control ends 0.0 px above the bottom (want exactly 16)`
- `390x700: control not between the arena and the bottom edge`
- `390x700: lowest control ends 0.0 px above the bottom (want exactly 16)`
- `390x844 with a 34 px home bar: arena 390.0x758.0, not its no-inset 390.0x792.0`
- `390x844 with a 34 px home bar: lowest control 34.0 px above the bottom (want 16)`
- `390x844 with a 34 px home bar: play column padded 34 px at the bottom (want 0)`
- `390x844: control not between the arena and the bottom edge`
- `390x844: lowest control ends 0.0 px above the bottom (want exactly 16)`
- `430x932: control not between the arena and the bottom edge`
- `430x932: lowest control ends 0.0 px above the bottom (want exactly 16)`
- `iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): lowest control ends 34.0 px above the bottom of the screen (want exactly 0)`
- `iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): play column ends 34.0 px above the bottom of the screen (want 0)`

**Wavefront** (`wavefront`)

- `390x844 with a 34 px home bar: arena 390.0x758.0, not its no-inset 390.0x792.0`
- `390x844 with a 34 px home bar: play column padded 34 px at the bottom (want 0)`
- `iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): arena box ends 34.0 px above the bottom of the screen (want exactly 0)`
- `iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): play column ends 34.0 px above the bottom of the screen (want 0)`

**Spacewalk** (`cross`)

- `390x844 with a 34 px home bar: arena 390.0x758.0, not its no-inset 390.0x792.0`
- `390x844 with a 34 px home bar: play column padded 34 px at the bottom (want 0)`
- `iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): arena box ends 34.0 px above the bottom of the screen (want exactly 0)`
- `iPhone 11 home-screen app (414x896, 48/34 px insets, laid out 414x848): play column ends 34.0 px above the bottom of the screen (want 0)`
