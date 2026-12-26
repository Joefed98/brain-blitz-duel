# Tessellate (`blockparty`): differences left from the signed pictures

Read off the compare tool's sheets (`docs/design/build-sheets-dec-2026/blockparty/`), played in the running app at 375×667 and
390×844. The signed deals are drawn by hand and the build shows real ones, so pieces and brass studs sit elsewhere: not listed.
The signed finish and box are drawn at 390×844 only; both sides are Normal.

Second pass (claude/polish-pattern-a-dec24, 25 Dec 2026): the items struck through below were closed and the sheet made again.

## Play screen
1. ~~**The count strip** was 36 px, so the count and the board sat 3 and 6 px high of the signed overview.~~ 42 px now: the
   board starts at y 94, as the round-13 overview (whose count above the board replaces the older "6 / 11" in the bottom row).
2. ~~**Studs and sockets were flat.**~~ Cut gold and glass with a thick side, a lit edge and a neck to their own piece; sockets
   are sunk, dark at the lit edge.
3. ~~**Turn and flip buttons** were small, with thin icons and a thin edge; **Reset** was squarer.~~
4. **Board size on Easy:** 380 px, not 384, at 390×844; 365, not 369, at 375×667. The shared `squareBoard` keeps every cell a
   whole pixel (76 and 73 px). Expert is 384 (none) and 368 (1 px).
5. **Loose pieces on Expert at 375×667** are a real deal's: their squares follow how many are left, so they differ from the
   signed 23 px.

## Win finish
6. ~~**The gems** were small and dim and lit one after another.~~ Cut gems, all lit from the start, rolling in one wave with
   trails and a glow each.
7. ~~**The rays round the brass studs** were 12 even spikes.~~ Fourteen of uneven length.
8. ~~**The wave** had only half the pieces up at its peak and thin gold under them.~~ Nearly all are up at 35%, on banded gold with
   a shadow; the seams no longer run round the board's outer edge.
9. **"9 of 9 pieces" at the foot is not drawn:** the count above the board says it. The coloured dashes are there.

## Loss finish
10. ~~**A grey pool** with an edge lay under the loose piece, and the glint stayed at 55%.~~ A soft violet light; 45%.
11. **More studs glint:** a real Normal deal has about 17 brass studs, the signed board 5.

## Box
12. ~~**Materials and type:** flat rails and blocks, thin type, a stretched score, rows filled in from the start.~~ Lit wood, glossy
    blocks, each bar's own dark lip, heavier type; the rows arrive blank and fill as the score counts.
13. **Win names are the stored ones:** "Finish / Speed / Clean" in the signed order, signed "Complete fit / Speed / Clean drops".
    The line is the signed one without its figure ("All pieces locked in"): the number of pieces is not stored.
14. **Loss:** "Progress 109 / Time 60 s of 60 / 8 of 9 pieces placed", signed "40 of 44 squares 91 / 1 of 2 joins 15 / Silver T
    left in the tray". The split into squares and joins, and which piece is left, are not stored.
