# Direction review of the final arcade mockups

A second pass over the 48 arcade games. The first review looked at how well things were drawn. This one asks whether each design is the right one for the way the game is played. Each game's rules page was read first, then its final mid-play screen was judged at 390x844, with the 375x667 screen beside it. Extra screens were opened where a game changes view during play.

This is a judgement from still pictures and written rules. Nothing was played, so the ranking is a design opinion, not a test result. Nothing in the mockups or the game code was changed.

File paths below are inside `docs/design/mockups-dec-2026/` on the branch named.

## 1. Summary

- **8 games would clearly be better with a different direction. For 39 the direction is right. Iron Wall was not reviewed.**
- Ranked: **Crazy Golf, The Reactor, Roofbound, Cue Ball, Curl Champ, Circuit Duel, Night Shift, Tilt.**
- One fault runs through most of the eight: **the scene is louder than the thing the player has to read.** In three Sports games the camera shows scenery instead of the target. In the other five, colour, light or decoration hides the information.
- None of the eight needs a new idea or new rules. Crazy Golf's better view has already been drawn.

## 2. The eight, most worth changing first

### 1. Crazy Golf

Looked at: `claude/sports/round-2/minigolf/frames/putt-390x844.webp` and `map-390x844.webp` on `claude/sports-mockups-b-dec22`.

- **What is wrong.** The game is about choosing a route, but the low camera behind the ball fills the top half with windmill and sunset, and hides the cup and the spring pad that starts the shortcut. The player has to open a separate map to find out what the hole is, with 90 seconds for five holes.
- **What I would draw.** Make the map view the game: the whole hole from above and at an angle, like a beautifully lit model on a table, with the ball, club, aim line and cup all in one picture. Move in close only as the ball drops.
- **What would be lost.** The big windmill moment and the feeling of standing over the ball. The club would also be small on screen, so its strike needs a strong sound and a clear swing.

![Crazy Golf: the playing view on the left, its own map view on the right](claude-arcade-direction-review/crazy-golf.jpg)

### 2. The Reactor

Looked at: `joulz/round-8/reactor-normal/mid-play-390x844.png` on `codex/joulz-round-one`, and the Expert screen.

- **What is wrong.** The player does one job three times over, which is keeping a level inside its safe band, but each level is a different instrument: a thermometer, a stack of bars and a round dial. The buttons do not match them either: four buttons run under three gauges, and Rods (which moves Power) comes before Coolant (which moves Heat), the reverse of the gauges above.
- **What I would draw.** Three matching tall columns with every safe band at the same height, so a healthy reactor is one straight line across the screen and trouble is any column out of line. Put each column's own button directly beneath it, and let the turbine and the core shrink to make room.
- **What would be lost.** Some of the charm of a control room full of different dials. Heat, Power and Pressure would need colour and icon to tell them apart, not shape.

![The Reactor: three kinds of gauge, and buttons that do not sit under what they move](claude-arcade-direction-review/the-reactor.jpg)

### 3. Roofbound

Looked at: `claude/action/flip/mid-390x844.jpg` on `claude/action-mockups-b-dec26`.

- **What is wrong.** The skill is reading several gates ahead and picking a surface, but the far end of the tunnel is only about 50 px wide and the Captain, about 180 px wide, runs right beneath it. Red spikes in a red and orange cave, over glowing lava, leave danger, scenery and the four kinds of rock all at the same volume.
- **What I would draw.** A dark, cool, square-cut tunnel with four clean faces, where the only warm colour is something that hurts and each safe rock has one plain colour and texture. Make the Captain about a third smaller and set him lower, so the next three gates open out above his head.
- **What would be lost.** The volcanic spectacle, which is the most dramatic scene in Action. Keep it for the last stretch before the finish.

![Roofbound: spikes, lava and rock share the same red and orange, and the next gates are tiny](claude-arcade-direction-review/roofbound.jpg)

### 4. Cue Ball

Looked at: `sports/round-6/pool/390x844-mid.png` on `codex/sports-directions-r1`.

- **What is wrong.** The top 40% of the play area is a wall, while the game is about leaving the white well placed for the next ball. From this height most of the table is out of view, so the real decision is made on a map about 90 px wide with balls the size of dots.
- **What I would draw.** Keep the agreed view from behind the ball, but lift the camera and tip it down until the far cushion sits just under the header and the green fills the screen. More of the balls and pockets are then in view while aiming, the small map can go, and the button to rise to the full table stays.
- **What would be lost.** The room and its moody light, and a little of the feeling of being down on the cue.

![Cue Ball: the wall takes the top of the screen, and the table is a small map](claude-arcade-direction-review/cue-ball.jpg)

### 5. Curl Champ

Looked at: `claude/sports/round-4/curling/390x844-mid.jpg` on `claude/sports-mockups-a`, and its sweeping screen.

- **What is wrong.** Every throw is about where the stones lie, yet when the player aims, the target is about 95 px wide and 12 px tall, with the stones merged into one line. The player has to aim from the small picture in the corner while the crowd gets the best part of the screen.
- **What I would draw.** Raise the camera and shorten the sheet for the throw, so the target is at least half the screen wide, each stone can be counted, and the crowd is a thin strip. The sweeping view already shows how good the stones look at that size.
- **What would be lost.** The sense of a long, real sheet of ice, and some arena atmosphere at the start of each throw.

![Curl Champ: the target when aiming, and the same target enlarged](claude-arcade-direction-review/curl-champ.jpg)

### 6. Circuit Duel

Looked at: `joulz/round-9/circuit/mid-play-390x844.png` on `codex/joulz-round-one`.

- **What is wrong.** Every tile holds a thick, bright silver pipe, so the live route has to fight about 30 others that are nearly as strong. It also reads as plumbing, not electricity, so the brand's own circuit game looks like a pipe puzzle anyone could have made.
- **What I would draw.** A black circuit board with fine, dim engraved tracks, where the live pulse is the only thick, glowing line. The next tile gets the gold outline, the two after it get a faint cyan preview, and used track goes dark.
- **What would be lost.** The heavy metal feel of the tiles. The turn of each tile would need a crisp click and a small flash to stay satisfying.

![Circuit Duel: silver pipes everywhere compete with the one live route](claude-arcade-direction-review/circuit-duel.jpg)

### 7. Night Shift

Looked at: `claude/action/nightshift/round-final/mid-390x844.jpg` on `claude/action-mockups-b-dec26`.

- **What is wrong.** In this game light means danger, but the biggest beams on the floor are harmless blue light from the windows. A new player will walk around them, and a black Captain on a dark blue floor is harder to find than the crates.
- **What I would draw.** Make light the whole design: a near-black bank where the only lit floor is floor that can catch you, and the gold glows in the dark. Give the Captain a thin cyan edge at all times, and remove the window beams and the floor cracks.
- **What would be lost.** Some of the bank's character as a place. Vault doors, shutters and guards would have to carry it.

![Night Shift: blue window light looks like a beam to avoid](claude-arcade-direction-review/night-shift.jpg)

### 8. Tilt

Looked at: `claude/strategy/round-5/tilt/mid-390x844.webp` on `claude/strategy-mockups-dec-2026`.

- **What is wrong.** The bright gold walls are the loudest thing on the board and the two marbles, about 25 px across, are among the quietest. Dark holes on dark red wood are easy to miss, and deep shadows beside every wall add a second maze on top of the first.
- **What I would draw.** Turn the contrast round: a pale maple floor, low walnut walls with soft short shadows, true black holes, and two glossy marbles as the only strong colours. Keep the wooden table and its tilt.
- **What would be lost.** The rich, dark, antique look, which sits well beside the black header.

![Tilt: gold walls and shadows stand out more than the marbles](claude-arcade-direction-review/tilt.jpg)

## 3. Five points across the whole set

1. **Tip the cameras down.** Besides the three Sports games above, Apex, Slipstream and Downhill give about the top 40% of the screen to sky, roof, crowd or mountain, while the road, riders and gates share the rest with the player's thumb. A simple rule for every game seen from behind: the horizon sits in the top quarter.
2. **The brightest thing should be the thing you play with.** In Moon Climb the moon is bigger and far brighter than the Captain, and in Swerve a ringed planet sits above the rocks you must read. Test every scene small, blurred and in grey: if the hero or the hazard is not what you see first, dim the scenery.
3. **Decoration must not look like part of the game.** In Swish the books on the shelf are scenery, but books are also one of the things you bounce off, and only the called objects are marked. In Rainbow Bridge harmless clouds float among birds that block the coin. Anything that does nothing should be flatter, dimmer or gone.
4. **Too many games share one picture.** Wavefront, Fission, Swerve and Breaker all show a bright vertical beam rising from the bottom of a dark space scene, and Wavefront and Swerve are close enough to confuse in a small thumbnail. Swerve is the one to move: drop the purple cloud and the planet for cold black space with one hard sun, so depth and rock do the work.
5. **The header holds the product together, but the counters below it do not.** The black bar, name and gold score make very different games feel like one product, so keep them exactly as they are. Lives sit top left in Breaker, top right in High Rise, bottom left in Spacewalk and Rally, and bottom centre in Outpost. Give lives one fixed place and progress another in every game, and let only the material change.

## 4. The direction is right

- **Retro (12 of 12):** Hover, Gold Rush, Touchdown, Breaker, Meteor, Blockzone, Tempo, Fission, Spacewalk, Rally, Wavefront, Pinball. The most consistent category.
- **Action (6 of 8 reviewed):** Orbit, High Rise, Swerve, Vertigo, Moon Climb, Grappler.
- **Sports (9 of 12):** Ringer, Puck Rush, Flightpath, Swish, Top Bins, Home Run, Apex, Slipstream, Downhill.
- **Joulz (3 of 5):** The Storm, Charge & Bank, The Divide.
- **Cards & Board (5 of 5):** Five Hands, Free Cell, Mahjong Solitaire, Rummy Rush, Summit.
- **Strategy (4 of 5):** Coral Pop, Rainbow Bridge, Gemstone, Outpost.

**Not reviewed:** Iron Wall. Its setting is being redrawn.
