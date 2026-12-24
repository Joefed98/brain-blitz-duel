# Tessellate (`blockparty`): differences left from the signed pictures

Read off the compare tool's sheets (`docs/design/build-sheets-dec-2026/blockparty/`), played in the running app at 375×667 and
390×844. The signed deals are drawn by hand and the build shows real ones, so pieces and brass studs sit elsewhere: not listed.
The signed finish and box are drawn at 390×844 only; both sides are Normal.

## Play screen
1. **The count is above the board** ("Pieces 6 / 11"), not in the bottom row as "6 / 11", as the later note asks. The board
   starts at y 88 instead of 52 at both sizes, and everything under it sits 36 px lower or is that much tighter.
2. **Board size on Easy:** 380 px, not 384, at 390×844; 365, not 369, at 375×667. The shared `squareBoard` keeps every cell a
   whole pixel (76 and 73 px). Expert is 384 (none) and 368 (1 px).
3. **Turn and flip buttons** are 45 px; the signed ones measure 47 px at 390×844.
4. **Loose pieces on Expert at 375×667:** with five left their squares are 35 px against the signed 23 px with four left: larger.

## Win finish
5. **"9 of 9 pieces" at the foot is not drawn:** the count above the board says it. The coloured dashes are there.
6. **The gems under the board** light one after another over the first second; in the signed second frame all are lit.
7. **The rays round the brass studs** are 12 even spikes; the signed ones vary a little in length.

## Loss finish
8. **More studs glint:** a real Normal deal has about 17 brass studs, the signed board 5.
9. **The glint's last strength** is about 55%, signed about 45%.

## Box
10. **Win names and line are the stored ones:** "Finish 150 / Clean 20 / Speed 30 / Solved in 14.8 s", signed "Complete fit 150 /
    Speed 30 / Clean drops 20 / All 9 pieces locked in".
11. **Loss:** "Progress 109 / Time 60 s of 60 / 8 of 9 pieces placed", signed "40 of 44 squares 91 / 1 of 2 joins 15 / Silver T
    left in the tray". The split into squares and joins, and which piece is left, are not stored.
