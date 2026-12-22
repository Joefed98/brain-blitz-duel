# Ball Tracker: build beside the signed gallery (comebacks build 2, 18 Dec 2026)

Sheets (mockup left, build right): `sheet-390x844.jpg` (play, win, loss, reveal), `sheet-375x667.jpg` (the same at
375 × 667), `levels-390x844.jpg` (Easy, Normal, Hard, Expert). The mockup is the signed gallery in draft #754
(`docs/mockups/retired-return-dec-2026/balltrack/`, round 2, `04b-wingold` for the win). Build frames: the capture
tool on the dev server with the 3D board (headless Chromium's software tier, so Lambert shading), the intro example
deal; the loss frame is a run on a random Normal deal finished with the dev finish hook.

## Every difference

Header and chrome (the app's shared parts, not this game's):

1. **Header:** the build's round header is the shared practice header (game name, kebab, time bar) and the goal line
   sits under the time bar in bold; the mockup drew a room header with the category ring and "Best 168". Same goal
   words, without the full stop (the shared goal line drops it).
2. **Figure slot:** the same "1 / par 2 · Switch changes · One more change to par" figure, drawn by the shared frame's
   new `lead` figure layout; the number is a little lighter in weight and the slot sits about 20 px lower, so the board
   starts about 20 px lower.
3. **Reveal (practice):** practice uses the app's practice reveal (the gauge with "200 points", the tier word and the
   breakdown lines) where the mockup drew the room strip ("194 of 200", Breakdown). Rooms use the shared strip, which
   already stacks "of 200" under the number. The board, the three pills and Back / Play again are as drawn; practice
   has no Challenge button.
4. **Win:** after "All home!" the shared Lightning signature beat plays over the board (every puzzle's), which the
   mockup does not show.

Board:

5. **Camera:** straight on, no 11° tilt, so taps land exactly on the drawn paddles; the board reads flatter (less
   shadow depth under the rails and cups).
6. **Wood:** a deeper walnut than the mockup's lighter, pinker board; the brass frame is a little more orange.
7. **Paddles:** navy enamel paddles with a cream arrow, as drawn; the navy is a touch lighter and the arrow a touch
   larger. The mockup's dashed white ring on one paddle is the gallery's touch marker, not app UI: not built.
8. **Queue:** the build tags the first marble "First" before the first Go (the design page's rule); the mockup's play
   frame shows the "Changed" tag instead (the build shows "Changed" too, on the changed paddle). Expert's nine queue
   marbles shrink to fit the rail (the mockup ran them full size past the drop).
9. **Cups:** brighter glass (more saturated red / blue / green) and a less frosted look; marbles show through as
   drawn.
10. **Height fit:** at 390 × 844 every level fills the width and runs to the controls as drawn. At 375 × 667 the
    shared header leaves the board about 50 px less height than the mockup's: Normal and Hard close the tree's rows up
    to 0.85× and then fit by height, so they show a 10–15 px band each side (the mockup filled the width); Expert fits
    by height as the design page says.
11. **Gap to the controls:** the board stops one tray pad (10 px) above the controls (the shared frame's centring);
    the mockup ran the frame down to the buttons.
12. **Run speed:** a marble takes 0.6 s to run (the gallery's clip 0.85 s), so a five-marble Go ends in 3 s.

Finish edges:

13. **Win edge:** gold round the whole stage (figure and board), as `04b-wingold`; the build's gold line is thinner
    and dimmer on the board's sides.
14. **Loss:** the board dims under a red edge with "Out of time", "N of M marbles home" and the stray marble marked,
    as drawn; the build's dimming is lighter.
