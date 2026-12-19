# Turntable: build beside the signed gallery (comebacks build 2, 18 Dec 2026)

Sheets (mockup left, build right): `sheet-390x844.jpg` (play, win, loss, reveal), `sheet-375x667.jpg` (the same at
375 × 667), `levels-390x844.jpg` (Easy, Normal, Hard, Expert). The mockup is the signed gallery in draft #754
(`docs/mockups/retired-return-dec-2026/rings/`, round 2). Build frames: the capture tool on the dev server with the 3D
plate (headless Chromium's software tier), the intro example deal for play / win / reveal and a real deal at each
level; the loss frame is a run on the example deal with one turn played and the page clock run out.

## Every difference

Header and chrome (the app's shared parts, not this game's):

1. **Header:** the shared practice header (game name, kebab, time bar) with the goal line in bold under it; the mockup
   drew a room header with the category ring and "Best 172" and its own goal line. Same goal words, without the full
   stop (the shared goal line drops it).
2. **Figure:** the same "N / par P · Turns · a of n jewels on their marks" figure through the shared frame's `lead`
   layout; the number is a little lighter and sits about 10 px lower.
3. **Reveal (practice):** practice uses the app's practice reveal (the gauge with "200 points", the tier word and the
   breakdown lines) where the mockup drew the room strip ("188 of 200", Breakdown, Challenge). Rooms use the shared
   strip, which stacks "of 200" under the number. The plate, the three pills and Back / Play again are as drawn.
4. **Win:** after "Lined up!" the shared Lightning signature beat plays (every puzzle's), which the mockup does not show.

Plate:

5. **Corners:** the bare corners carry walnut marquetry fans (the design page's fix "fill its bare corners"); the
   mockup's round-2 plate left them bare.
6. **Still rings:** the rings you can't turn now sit under a lighter veil (0.22, the design page's fix "dims still rings
   less"); the mockup's round 2 dimmed them to olive (0.4).
7. **Wood:** a deeper walnut than the mockup's lighter, pinker board with less visible grain; the brass is a little more
   orange.
8. **Train layout:** each level's train is turned to the angle that best fills the portrait plate, so the rings sit in
   a different order on the plate than the mockup's frames (same rings, sizes, meshing and marks); Expert's pinions sit
   lower left and upper right.
9. **Lighting:** headless Chromium's software tier draws with simpler shading, so the gears read flatter and the win's
   brighter exposure (1.12) shows less than the mockup's.
10. **Plate fit:** at 390 × 844 the plate fills the width and runs to the controls as drawn; at 375 × 667 the shared
    header leaves about 45 px less height, so the plate is a little narrower and leaves a band each side.
11. **Gap to the controls:** the plate stops about 25 px above the controls (the frame's centring); the mockup ran the
    bezel nearly to the buttons.

Play:

12. **Easy hint:** "Next: left / right" shows on the picked ring only when that ring is on a shortest path; the mockup's
    frame showed it on the ring it had picked. Picking a ring that isn't shows no hint.
13. **Pick halo:** violet ring round the picked gear and a dashed lilac ring round each geared neighbour, as drawn; the
    build's halo is a touch thinner.
14. **Turn buttons:** at 375 × 667 the turn arrows on Left and Right are a little smaller than the mockup's.

Finish edges:

15. **Win edge:** gold round the play space (figure and plate) with the light sweep and "Lined up!" / "N turns, at par,
    X s", as drawn; the gold line is thinner on the plate's sides.
16. **Loss:** the plate dims under a red edge with "Out of time", "a of n jewels on their marks" and the first ring off
    its mark tagged "✕ N steps out", as drawn; the build tags the first ring off its mark (the mockup tagged the ring
    one step out), and its dimming is a little darker.
