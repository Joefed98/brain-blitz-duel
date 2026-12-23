# Independent design review of the final arcade mockups

A fresh look at the 48 arcade games, judged only on what is on the screen. Each game was opened at full size at 390x844 and 375x667 and zoomed in on. Nothing in the mockups or the game code was changed.

File paths below are inside `docs/design/mockups-dec-2026/` on the branch named.

## 1. Summary

- **22 games need a change, 25 need none, and 1 (Iron Wall) was not reviewed.** Captain Joulz, looked at as an extra item, also needs a change.
- The first five are the ones to fix before building: **Roofbound, Curl Champ, Flightpath, Free Cell and Gold Rush**.
- Two of the 22 are only a problem on the small phone (375x667): Ringer and Mahjong Solitaire.

What came up more than once:

1. **The hero is drawn in a different style from the scene.** Roofbound, Orbit and Spacewalk.
2. **Buttons look like a general app kit laid on top.** Smooth glass over pixel art in Gold Rush and Touchdown; the same white and dark rectangles in Crazy Golf, Top Bins and Home Run.
3. **One unfinished object sits among good ones.** The crate in Gold Rush, the debris in Swerve, the judge in Slipstream, the shield soldier in Outpost and the hearts in High Rise.
4. **People in Sports look like mannequins.** Curl Champ and Top Bins, and the judge in Slipstream.
5. **The Captain is not one consistent character.** His finish and his cape change from game to game and pose to pose.

## 2. Games that need a change, worst first

### 1. Roofbound

Looked at: `claude/action/flip/mid-390x844.jpg` on `claude/action-mockups-b-dec26`.

1. **Art.** The Captain is a flat drawing with a thick ink outline, standing in a cave that is fully lit and rendered in 3D. He looks like a sticker pasted on: the lava and ice do not light him, his pose is stiff and his feet do not sit on the stone. **Fix:** Render him in the same 3D light as the cave (orange from the lava, blue from the ice), with no ink outline, a proper running pose and a firm contact shadow.

   ![Roofbound: Art close-up](claude-arcade-design-review/roofbound-1-art.jpg)

2. **Art.** The cave roof is a tangle of thin torn shards that looks like broken geometry, and it fills the top of the screen. **Fix:** Rebuild it as solid rock with the same shapes and surface as the floor stones.

   ![Roofbound: Art close-up](claude-arcade-design-review/roofbound-2-art.jpg)

### 2. Curl Champ

Looked at: `claude/sports/round-4/curling/390x844-mid.jpg` on `claude/sports-mockups-a`; `claude/sports/round-4/curling/390x844-sweep.jpg` on `claude/sports-mockups-a`.

1. **Art.** The player is a shop-window mannequin: bare white feet with toes on the ice, and a neck and helmet that run together as one tube. **Fix:** Give the player curling shoes, a separate neck and helmet, and a kit that creases like fabric.

   ![Curl Champ: Art close-up](claude-arcade-design-review/curlchamp-1-art.jpg)

2. **Art.** In the sweeping view the crowd fills the top of the screen, sharp enough to show blank faces, ragged jumper hems and the same stiff hands on everyone. **Fix:** Blur and darken the crowd so it reads as a crowd, or use finished figures with varied poses.

   ![Curl Champ: Art close-up](claude-arcade-design-review/curlchamp-2-art.jpg)

### 3. Flightpath

Looked at: `claude/sports/round-3/bullseye/390x844-middle.jpg` on `claude/sports-mockups-a`.

1. **Art.** It looks like a toy set beside the other sports: the arrow feathers are flat paper shapes, the bow limb is plain white, the trees are balls covered in leaves and the light is flat and bright. **Fix:** Use real materials (carbon and wood on the bow, proper feather vanes) and natural trees, softly out of focus, under one warm sun.

   ![Flightpath: Art close-up](claude-arcade-design-review/flightpath-1-art.jpg)

   ![Flightpath: Art close-up](claude-arcade-design-review/flightpath-1-art-trees.jpg)

2. **Layout.** The thick purple aiming ring sits over the gold and covers both the centre and the arrows already landed, which is what the player most needs to see. **Fix:** Use a thin open sight, about 2 px lines with an empty middle, in white with a dark edge.

   ![Flightpath: Layout close-up](claude-arcade-design-review/flightpath-2-layout.jpg)

### 4. Free Cell

Looked at: `cards-board/round-8/freecell/freecell-mid-390x844.png` on `codex/cards-board-directions-dec26`.

1. **Layout.** In the top row the cards are 62 px wide but the slots are only 46 px apart, so every card covers part of the next slot. You cannot count the free cells, and the empty diamond slot draws a dark band over the 3 of hearts, which looks like a mistake. **Fix:** Make the eight top-row cards and slots about 44 px wide with a 2 px gap, so all eight show whole and nothing overlaps.

   ![Free Cell: Layout close-up](claude-arcade-design-review/freecell-1-layout.jpg)

### 5. Gold Rush

Looked at: `claude/retro/round-3/goldrush/mid-390x844.webp` on `claude/retro-mockups-a-dec22`.

1. **Controls.** The lift and dynamite buttons are smooth, glossy glass with a smooth cartoon dynamite, laid over a hard-edged pixel world. **Fix:** Redraw both buttons and the count dots as pixel art on the same pixel grid.

   ![Gold Rush: Controls close-up](claude-arcade-design-review/goldrush-1-controls.jpg)

2. **Art.** The TNT crate is small, flat and dull between the glowing gold and gems, and its dynamite does not match the one on the button. **Fix:** Redraw it at the size and detail of the other pickups, with a glow and the same dynamite as the button.

   ![Gold Rush: Art close-up](claude-arcade-design-review/goldrush-2-art.jpg)

### 6. Moon Climb

Looked at: `claude/action/ricochet/round-final/mid-390x844.jpg` on `claude/action-mockups-b-dec26`.

1. **Art.** While the Captain clings to the wall his cape shrinks to a small torn rag by his hand. It no longer reads as a cape, and this is the main play screen. **Fix:** Draw the full-size cape falling or flaring from both shoulders in this pose.

   ![Moon Climb: Art close-up](claude-arcade-design-review/moonclimb-1-art.jpg)

### 7. Crazy Golf

Looked at: `claude/sports/round-2/minigolf/frames/putt-390x844.webp` on `claude/sports-mockups-b-dec22`.

1. **Art.** The ball looks pink rather than white, and the putter is a plain block of orange plastic. They are the two largest objects on the screen and the most toy-like. **Fix:** Make the ball clean white with only a hint of sunset, and give the putter a brushed metal head, a real grip and a thinner shaft.

   ![Crazy Golf: Art close-up](claude-arcade-design-review/crazygolf-1-art.jpg)

2. **Controls.** Putt and Chip are plain app buttons, one white and one dark, that have nothing to do with the fairground. **Fix:** Build them as fairground signs or club badges, matching each other and at least 48 px high, with one clear lit state.

   ![Crazy Golf: Controls close-up](claude-arcade-design-review/crazygolf-2-controls.jpg)

### 8. Orbit

Looked at: `claude/action/orbit/round-final-2/mid.jpg` on `claude/action-mockups-a-dec22`.

1. **Art.** The rocket is a red and white storybook toy with rough fin edges, flying past planets that look almost photographic. **Fix:** Replace it with a sleek, realistic craft in crisp metal, lit from the same side as the planets.

   ![Orbit: Art close-up](claude-arcade-design-review/orbit-1-art.jpg)

### 9. Coral Pop

Looked at: `claude/strategy/round-5/bubble/mid-390x844.webp` on `claude/strategy-mockups-dec-2026`.

1. **Art.** The crab reads as a skull and crossbones: two eyes on a wide face with crossed bones behind. On a red ball that says danger, not "match me". **Fix:** Redraw it with a round shell, two open claws held up and small legs at the sides.

   ![Coral Pop: Art close-up](claude-arcade-design-review/coralpop-1-art.jpg)

### 10. Top Bins

Looked at: `claude/sports/round-4/freekick/390x844-mid.jpg` on `claude/sports-mockups-a`.

1. **Art.** The wall players have inflated, barrel-shaped bodies with dents in the shirts, and the keeper's shirt hem is crumpled. **Fix:** Use slimmer athletic bodies and clean, properly draped kit.

   ![Top Bins: Art close-up](claude-arcade-design-review/topbins-1-art.jpg)

2. **Controls.** Direct and Short pass are plain app buttons, one white and one dark, on a detailed stadium. **Fix:** Restyle them as a matching pair from the stadium's own broadcast graphics, with one clear selected state.

   ![Top Bins: Controls close-up](claude-arcade-design-review/topbins-2-controls.jpg)

### 11. Spacewalk

Looked at: `claude/retro/round-3/cross/390x844-mid.webp` on `claude/retro-mockups-b-dec-2026`.

1. **Art.** The astronaut is drawn with pixels about twice the size of the ships', with flat shading and a thick white sticker outline. **Fix:** Redraw the astronaut at the ships' pixel size and shading, with a thin rim glow instead of the outline.

   ![Spacewalk: Art close-up](claude-arcade-design-review/spacewalk-1-art.jpg)

### 12. Touchdown

Looked at: `claude/retro/round-3/touchdown/mid-390x844.webp` on `claude/retro-mockups-a-dec22`.

1. **Controls.** The turn and thrust buttons are smooth glass with a smooth flame, on a pixel-art landscape. **Fix:** Redraw them as pixel-art cockpit buttons at the same size.

   ![Touchdown: Controls close-up](claude-arcade-design-review/touchdown-1-controls.jpg)

2. **Layout.** The three dials the player lands by are only about 44 px wide, with symbols of about 8 px, tucked in the top corner. **Fix:** Make them about 60 px wide with symbols of at least 14 px, centred along the top.

   ![Touchdown: Layout close-up](claude-arcade-design-review/touchdown-2-layout.jpg)

### 13. Swerve

Looked at: `claude/action/swerve/mid.png` on `claude/action-mockups-a-dec22`.

1. **Art.** The shattered rock is covered in a green scribble unlike the grey asteroids it came from, and the crystal chips are flat cyan shapes that look like placeholders. **Fix:** Use the asteroids' own rock with a glowing broken face, and lit, faceted crystal shards.

   ![Swerve: Art close-up](claude-arcade-design-review/swerve-1-art.jpg)

### 14. Pinball

Looked at: `retro/round-5/pinball/pinball-390x844.png` on `codex/retro-round-one-dec26` (the "Mid-play" panel).

1. **Art.** The two ramps are flat ribbons with hard kinks, and the arch at the top is visibly made of straight pieces, beside clean neon and glossy bumpers. **Fix:** Redraw the ramps as smooth curved tubes with a highlight, and the arch as one true curve.

   ![Pinball: Art close-up](claude-arcade-design-review/pinball-1-art.jpg)

### 15. Outpost

Looked at: `strategy/round-4/outpost/valley-mid-390x844.png` on `codex/strategy-directions-dec26`.

1. **Art.** The shield soldier is a flat red box with a ball on top. Every other enemy is a solid model seen at an angle, and this one does not read as a soldier at all. **Fix:** Remodel it at the same angle as the others, with visible helmet, arms and legs behind a shield.

   ![Outpost: Art close-up](claude-arcade-design-review/outpost-1-art.jpg)

### 16. Slipstream

Looked at: `claude/sports/round-2/slipstream/frames/mid-390x844.webp` on `claude/sports-mockups-b-dec22`.

1. **Art.** The bell judge is unfinished: trouser legs that end with no feet, a blank white top and almost no face, right beside a detailed gold bell and well-made riders. **Fix:** Finish the judge to the riders' standard, with shoes, a blazer and a face, or leave only the bell.

   ![Slipstream: Art close-up](claude-arcade-design-review/slipstream-1-art.jpg)

### 17. Ringer

Looked at: `claude/sports/alleyroll/375x667-mid.jpg` on `claude/sports-mockups-a`.

1. **Layout.** On the small phone the ball you roll is cut off by the bottom of the screen, while a large RINGER sign repeats the title already in the header. **Fix:** At 375x667 cut the sign to about half its height and move the lane up, so the ball clears the bottom edge by at least 24 px.

   ![Ringer: Layout close-up](claude-arcade-design-review/ringer-1-layout.jpg)

### 18. Cue Ball

Looked at: `sports/round-6/pool/375x667-mid.png` on `codex/sports-directions-r1`.

1. **Art.** The coloured balls are grainy and washed out: the red looks pink and speckled, the orange looks peach, and neither matches the clean balls in the rack below. **Fix:** Re-render them clean and glossy, in the same strong colours as the rack.

   ![Cue Ball: Art close-up](claude-arcade-design-review/cueball-1-art.jpg)

### 19. Home Run

Looked at: `claude/sports/homerun/frames/mid-375x667.webp` on `claude/sports-mockups-b-dec22`.

1. **Controls.** Contact and Power are the same plain white and dark app buttons, and on the small phone Contact covers the batter's front foot. **Fix:** Restyle them as ballpark scoreboard buttons, and at 375x667 raise the batter by about 16 px so the foot is clear.

   ![Home Run: Controls close-up](claude-arcade-design-review/homerun-1-controls.jpg)

### 20. High Rise

Looked at: `claude/action/skyline/round-final/mid.jpg` on `claude/action-mockups-a-dec22`.

1. **Art.** Three flat pink hearts on sticks stand on a lit 3D crane and look like emoji. **Fix:** Build them into the crane as three red warning lamps that go out one by one.

   ![High Rise: Art close-up](claude-arcade-design-review/highrise-1-art.jpg)

### 21. Mahjong Solitaire

Looked at: `cards-board/round-8/mahjong/mahjong-mid-375x667.png` on `codex/cards-board-directions-dec26`.

1. **Layout.** On the small phone the tiles become almost square and their faces are squashed with them, so circles turn into ovals. At 390x844 they are fine. **Fix:** Keep the short tiles, but draw the faces at their true proportions and scale them down to fit.

   ![Mahjong Solitaire: Layout close-up](claude-arcade-design-review/mahjong-1-layout.jpg)

### 22. The Divide

Looked at: `joulz/round-8/divide/mid-play-390x844.png` on `codex/joulz-round-one`.

1. **Art.** The player's marker is bright green, the one colour here outside the black, cyan, gold and red of this family. **Fix:** Make it white-hot with a gold glow, as in The Storm, so it still stands out from the cyan walls.

   ![The Divide: Art close-up](claude-arcade-design-review/divide-1-art.jpg)

### Extra item: Captain Joulz

Looked at: `claude/captain-joulz/final/captain-joulz-3d-sheet.png` and `claude/captain-joulz/final/captain-joulz-2d-sheet.png` on `claude/action-mockups-b-dec26`.

1. **Art.** The 3D model is finished as a flat ink drawing with thick outlines, so he clashes in any 3D scene, Roofbound above all. Slipstream and Downhill already show him properly lit, so he currently has two different 3D looks. **Fix:** Make the lit version the master for every 3D game: real armour, fabric and glass, and no ink line.

   ![Captain Joulz (extra item): Art close-up](claude-arcade-design-review/captain-1-art.jpg)

2. **Art.** The 2D version is heavier and simpler than the 3D one, with mitten hands and block boots. He looks more like a toy than a soldier. **Fix:** Redraw him to the 3D model's proportions, with separate fingers and shaped boots.

   ![Captain Joulz (extra item): Art close-up](claude-arcade-design-review/captain-2-art.jpg)

3. **Art.** His cape changes size from pose to pose: full when he lets go, a scrap when he is ready or coiled, a thin strip when he lands on a wall. **Fix:** Fix one cape length and width and use it in every pose.

   ![Captain Joulz (extra item): Art close-up](claude-arcade-design-review/captain-3-art.jpg)

## 3. Games judged "no change"

- **Retro:** Hover, Breaker, Meteor, Blockzone, Tempo, Fission, Rally, Wavefront.
- **Sports:** Puck Rush, Swish, Apex, Downhill.
- **Action:** Vertigo, Grappler, Night Shift.
- **Joulz:** The Storm, Charge & Bank, Circuit Duel, The Reactor.
- **Cards & Board:** Five Hands, Rummy Rush, Summit.
- **Strategy:** Tilt, Rainbow Bridge, Gemstone.

**Not reviewed:** Iron Wall (its setting is being redrawn).

Files that were not in the folder the brief gave, or where the newest round needed finding: Blockzone's newest screen is `claude/retro/round-2/blockfall/mid-390x844.webp`; Roofbound has no `round-final` folder, so `claude/action/flip/mid-390x844.jpg` was used.

## 4. Picture sheets

### Sports

![Sports sheet](claude-arcade-design-review/sheet-sports.jpg)

### Action (with Captain Joulz)

![Action sheet](claude-arcade-design-review/sheet-action.jpg)

### Retro

![Retro sheet](claude-arcade-design-review/sheet-retro.jpg)

### Strategy

![Strategy sheet](claude-arcade-design-review/sheet-strategy.jpg)

### Cards & Board

![Cards & Board sheet](claude-arcade-design-review/sheet-cards-board.jpg)

### Joulz

![Joulz sheet](claude-arcade-design-review/sheet-joulz.jpg)
