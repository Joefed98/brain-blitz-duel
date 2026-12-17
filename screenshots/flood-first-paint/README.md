# Colour Flood · first paint

Merge Captain can pick the single source commit `4a257578b7f522c564a769eb2427f77884dc47ce` on `c6dff0c764afd488b29c560fc6bb427e1d60fe67`. The next commit contains evidence only.

[Practice phone captures](practice.png) · [Room phone captures](room.png)

The images compare settled screens from the phone harness (414×896 device, 414×848 layout viewport). The traces record the opening movement. No physical phone was used.

## Unmodified check

`bun scripts/first-paint-check.ts flood --verbose` with Chromium at 4× CPU slowdown. [Before](before.txt) · [After](after.txt) · [Additional run](repeat.txt)

| Route | Consolidated base | Corrected |
|---|---|---|
| Ordinary practice | Fail, y118 → y129 at 308 ms | Pass, 12 visible frames |
| Ordinary room | Pass, 7 visible frames | Pass, 3 visible frames |
| Late practice | Fail, stage height 718 → 670 | Fail, same resize at 251 ms |
| Late room | Fail, stage height 718 → 670 | Fail, same resize at 127 ms |

The extra run also passed ordinary practice and room. It recorded only two visible frames in late practice and a 48 px height change in late room. The Logic deadline and polish checks and design lint passed.

## Local cause

Before the layout effect measured the dock, the 10×14 deal initially used the 34 px fallback. The shared frame reserved figure space for that provisional board. A separate instrumented run reproduced the offset in both ordinary routes. The arena had a −10 px translation followed by +1 px while the stage top stayed at 128 and the dock at 728. The SVG also interpolated from 390×546 to 398×580.

The live arena now registers for centring once measured. The board renders throughout. A resize observer commits the current fit synchronously and only windowed play animates the pan. The settled tray remains 406×588 and the SVG 398×580. The tray starts and stays at y128 in ordinary play. PuzzleFrame's two-pixel tolerance retains zero translation for the requested +1 px adjustment. No delay, visibility change, input change, grading change or assertion edit.

## Shared issue for Merge Captain

The late cases change the entire stage height by 48 px and move the dock from y776 to y728. The check tracks the arena, whose top remains at y128 while its height changes from 636 to 588. An additional animation-frame sample caught the inner tray still at the previous height and y80 during that resize. Do not treat late geometry as cleared.

Inspect `src/components/duel/PhoneShell.tsx` around lines 507–540. The existing standalone hold can expire at 400 ms before the viewport shortfall has settled. The recorder deliberately requests the inset and viewport change from the first stage frame. No shared layout or hold was edited.

[Diagnostic before](trace-before.txt) · [Diagnostic after](trace-after.txt). These are supplementary runs with geometry logging. The before probe also sampled DOM mutations. Fields after time and sample type are visibility, placement, pending flag, arena translation, stage, arena, tray, SVG and controls. Each box is top, width, height in CSS pixels.
