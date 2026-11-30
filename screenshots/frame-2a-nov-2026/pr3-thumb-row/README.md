# Frame 2a PR 3: the thumb row (the frame supplies the row only)

For the games that have on-screen buttons (the table in `docs/design/thumb-row.md`, for Joe to confirm) the frame draws a row slot at the
foot of the game's column. The games keep drawing their own buttons for now, so the row is empty, and an empty row is not drawn at all
(`display: none`): **nothing moves**. Proof (`bun scripts/shots/thumb-row-geometry.ts`, the page clock paused and stepped, so two runs reach
identical states) on main 38dc33c9 against this branch, for Operator, Topsy-Turvy, Cryptogrid, Colour Flood, Tower and Home Run at
375x667, 390x844, 1366x768 and 1920x1080 (24 views):

- 3,362 element boxes compared: **3,337 identical**; the 24 new elements are the empty row itself (0 x 0, one per view); one differs
  by 0.1 px (Home Run's timer bar fill, the page clock's jitter).
- The before and after frames are **pixel-identical**: 2 differing pixels in 22,211,838 (both at the edge of Home Run's timer bar).

- `phone-375x667-before-after.jpg`, `phone-390x844-before-after.jpg`, `computer-1366x768-before-after.jpg`, `computer-1920x1080-before-after.jpg`:
  each game before | after.
- `showcase-375x667.png`, `showcase-390x844.png`: `/dev-design` "Thumb row": the row with sample buttons moved in (three buttons, each a
  44 px target, centred), and the same row with nothing in it (not drawn).
