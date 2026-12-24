# Puck Rush (`puckrush`): differences from the signed picture

Read off the sheets of `bun scripts/shots/signed-compare.ts puckrush` in `docs/design/build-sheets-dec-2026/puckrush/`
(the 3D view; the same names with `-2d` are the 2D view a weak phone gets). Both sizes unless one is named. Most visible first.
The look is the newest set (`round-2`), the finishes `final-3`, the box the newest set.

1. **The gold stick is 72 px wide,** signed 180, at 390x844. It is drawn at the size that strikes. The puck is 36 px (signed 68) and
   the keeper 38 (signed 68) for the same reason.
2. **The table is seen from higher and further back,** through the camera the controls are measured with, so the stick stays
   under the thumb. The table's near end is about 65 px above the bottom at 375x667 and 120 px at 390x844, with the dark
   cabinet front below it. The pink side rails are in view for their whole length.
3. **At 375x667 only the feet of the machines behind show.** The signed 375 picture has their screens.
4. **A sliding bar** crosses halfway on some serves, and the pillars are the serve's own: none, one or two. Signed, two pillars and no
   bar. Both are in the mock-up's own materials.
5. **The lamps** are 8 on Easy, 10 on Normal and Hard, 12 on Expert, one a goal. Signed always 10.
6. **The puck is served away from the stick.** Signed, the stick starts against it.
7. **Win: every lamp is lit.** Signed, five of ten.
8. **Win: two light shafts** run from the goal down the table and are gone at the end. Signed, one shaft also swings over the hall and a
   trace stays.
9. **Win: gold on the rails** runs down both and stays. Signed it also pools on the near corners and blooms at the middle of the rails.
10. **Losses: the puck** stops where its own speed takes it, with a soft halo. Signed it stops just above the stick.
11. **Loss "conceded" is not built:** nobody can score against the player in this game, so a round can never end that way.
12. **Loss "save"** is the clock running out after the last shot was saved. The keeper's flash is as signed.
13. **A 3 px light line along the near rail** is a little brighter in the 3D view than in the 2D one.
14. **Box: size and place.** About 322 px wide, signed about 292; its top is about 10 px higher at 375x667 and 5 px at 390x844.
    The wings are wider so that "Accuracy" fits whole at 12 px.
15. **Box: the part names.** "10 goals" is built as signed. Signed "Acc." and "Finish speed"; built, the stored names Accuracy
    and Speed.
16. **Box: the scene behind** stays sharp and in place. Signed it is blurred and sits 30 to 40 px lower.
17. **Box: the result line.** "Tenth goal past the keeper" and "Three goals at the buzzer" are built as signed. "Last shot turned away" is not
    stored: built, "Six goals at the buzzer".
18. **Box: the score's figures** are the app's Archivo in outline, wider than the signed rounded ones.
19. **A 4 px red dot** passes near the top centre as a clock loss settles. It is the app's own small result effect, shown in
    every Sports game, not part of this look.

## Polish after the 3D handoff

The short 3D view brings the screens forward behind the hood (3) and softens the near rail (13). A third shaft now swings over the hall in both views. A trace lingers, the rail centres bloom as the wave reaches them, and gold pools at the near corners (8–9). The scoreboard scales to about 292 px with condensed Archivo figures and a soft focus over the held table (14, 16, 18).

The stick camera and colliding shapes stay aligned to the thumb and the sim (1–2). The pillars, bar, lamp count, serve and final puck position still show the actual run (4–7, 10). There is no conceded goal in this mode (11). The save flash remains tied to a real save (12). The fallback uses the existing painted hall. The board retains the stored names and result line, the held scene keeps its position and the shared effect stays (15–19). No new image or model bytes.
