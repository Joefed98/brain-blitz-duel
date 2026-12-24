# Counterweight (`balance`): differences from the signed pictures

Built on `balanceRev` 6, the stamp dealt today. Older stamps keep their own beams, controls and reveals. Compared by eye at 375x667 and
390x844 (Easy, Normal, Hard, Expert, win, loss, box): `docs/design/build-sheets-dec-2026/balance/`. The bars, beams, tray
and feet stand within 1 px of the pictures at both sizes. Most visible first.

1. **The count is white.** The picture draws "2 / 12" and "Par 4" dark brown; the rule for every puzzle (bold white on the
   background, no pill) wins. A soft brown edge keeps it readable on the light sky. Same places and sizes.
2. **The box's words are the stored ones.** Picture: "Both pairs" and "Both beams level in 5 hangs". Build: the stored part name
   "Completion" and the app's own result line ("Solved in 53.2 s"). The server does not store a "beams level in n hangs" line.
3. **The deals differ.** The pictures' numbers are their own; the build shows the round it is dealt, so the tilts differ too.
4. **The win's rays** are drawn in code: straight, and a touch crisper than the picture's painted ones.
5. **The loss's gold line** runs to the first free hole and tray weight that would have levelled the tipped scale, worked out from
   what is on the screen (the phone never has the solution). When no single weight would have done it, the weights left on the
   tray are ringed and no line is drawn. The picture shows only the first case.
6. **The parts' small loops** on the box are open rings; the picture's are half hidden behind the line.
7. **A wrong tap** shakes and reddens the count for under a second (the picture shows no refusal). The words ("Pick a weight first") are for a screen
   reader only, as no instructions stand on a play screen.
8. **The pair number is not on the screen** (nor in the picture): Normal's second pair opens with the letters A and B again.
