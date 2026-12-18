# Top Bins: build beside the signed gallery (comebacks build 2, 18 Dec 2026)

Sheets (mockup left, build right): `sheet-390x844.jpg` (start, draw, pass, win, loss, reveal), `sheet-375x667.jpg` (the
same at 375 × 667), `levels-390x844.jpg` (Easy, Normal, Hard, Expert). The mockup is the signed gallery in draft #754
(`docs/mockups/retired-return-dec-2026/freekick/`, round 2). Build frames: the capture tool on the dev server
(`scripts/shots/drivers/freekickV8.ts`, `FK8_SHOT=start|draw|pass|loss`, the solve for the win), on the intro example
deal; earlier kicks come from the dev audit hook and the line being drawn from real pointer moves on the canvas. Level
frames are a real deal at that level with the driver's inputs, so their opening kicks are not tuned to that deal.

## Every difference

Header and chrome (the app's shared parts, not this game's):

1. **Header:** the shared practice header (game name, kebab, time bar); the mockup drew a room header with the category
   ring and a bigger score. The running score is the shared one.
2. **Switch:** the shared `Segmented` control (navy track, the picked side outlined) where the mockup drew a white pill
   for the picked side. Same words, same 44 px targets, same hint line under it (a little smaller and dimmer).
3. **Reveal (practice):** practice uses the app's practice reveal (the gauge, tier word, the goal-mouth map with numbered
   kicks, Goals / Best run / Skill shots tiles, the ten kick tiles and the breakdown line) where the mockup drew the room
   strip ("176 of 200", Breakdown, Challenge) over a 3D goal view. Rooms use the shared strip, which stacks "of 200"
   under the number.

World:

4. **2D, not 3D:** the pitch is drawn by the projected 2D renderer on the same camera maths (`freekickV8.view.ts`,
   `src/lib/three/projection.ts`); the mockup was rendered in 3D. Arcade 3D views stay off by default
   (`THREE_ENGINE_GAMES` is empty, Joe's rule), so 2D is what phones show. Players are flat shapes (head, shirt with
   stripes, shorts, socks) rather than the mockup's modelled figures; the keeper does not dive (he slides along the line
   and reaches; the save shows the ball at his gloves).
5. **Camera:** fitted to the slot so the goal spans 94 % of the width, the bar sits at about 0.24 of the world and the
   ball at about 0.86 (the mockup's ball sat at about 0.82 on kick 4 and 0.69 on the pass); the camera rises (up to
   5 m) to keep that on short kicks, so the wall reads a little smaller on near kicks than the mockup's.
6. **Ball:** drawn at its true size (0.22 m), about 24 px across where the mockup's ball was about 32 px.
7. **Crowd:** dotted stands as drawn, a touch bluer and less dense; the advertising boards are a plain lit band.
8. **Fit:** the world is a fixed 390 × 682 box (`ARCADE_PLAY_VIEWS`), so at 390 × 844 it runs full width from the
   header to the controls with the play screen's 16 px gutter under them, as drawn. At 375 × 667 the slot is shorter,
   so the whole world is scaled down (289 × 505) with black either side, where the mockup kept the full width; the
   arcade play rules (arcade-play-check: the world's aspect, the 16 px gutter, the home-bar cases) keep every arcade
   world whole rather than cropped or stretched, and the edge-to-edge mode (`portraitFill`) breaks them.
9. **Wall side:** the wall stands where the deal puts it for that kick; on the example deal's kick 4 and kick 6 it is on
   the right where the mockup drew it on the left.

Play:

10. **Start (01):** the coach card, the dotted curl from the ball to the hoop and the "Top bin" chip as drawn; the card is
   a little smaller and lower, and the finger ring sits on the ball rather than a separate white ring.
11. **Draw (02):** the live line, "Curl" and "Power N%" chips and "Keeper reads right" as drawn; "Wall jumps" shows over
    the wall (the example kick has a jumper); the line is a thin white stroke where the mockup drew a broad white ribbon.
12. **Pass (03):** the ring closes on the ball's new spot with "Strike as he meets it" as drawn; the runner stands
    beside the ball (0.6 m to his side) and never covers the wall (proved every tick, `freekick-v8-check`); because the
    hoop is on his side on this kick, the stroke crosses his body. The mockup's cyan squared-pass trail is not drawn.
13. **Chips:** every chip is kept whole inside the world, 6 px from either edge (no label cut).

Finish edges:

14. **Win edge:** gold (Joe's brief: win edge gold) where the mockup drew green; "Top bins!" / "Through the hoop, ten
    from ten" in gold, as drawn, without the mockup's sparkle burst; the ball's whole path stays drawn in gold.
15. **Loss edge:** red with "Saved" / "He read it. Four from ten." as drawn; the pitch dims a little less than the
    mockup's.
16. **Footer after the round:** the switch stays shown (greyed in effect) and the hint reads "Round over", as drawn.

Levels:

17. **Easy:** three-man wall and "Keeper slow", as drawn. **Hard:** "Rain: less curl" and five-man wall as drawn; the
    late jumper's chip shows only on kicks that have one. **Expert:** "Rain: less curl" and "Wind ← N" chips stacked
    under the HUD strip; the defender ("Closing down") and "Keeper feints" show only on kicks that deal them.
