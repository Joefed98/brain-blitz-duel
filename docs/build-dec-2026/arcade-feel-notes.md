# Arcade feel notes (23 December 2026)

For every arcade build and polish session. Joe's rule: **motion, animation, physics, game mechanics, controls and camera must all be perfect.** A game that looks like its mockup but moves stiffly, or is played through a control that doesn't match what the hand expects, is not done.

Read with each game's rules page (`docs/gameplay/games/<id>.md`), which stays the authority on rules and scoring. These notes say how the game must feel. Lines marked **DIFFERS** change a control or presentation that the rules page describes another way; they need Joe's yes and a new stamp before they are built.

## What "perfect" means in every game

1. **The control is the action.** The finger does what the player would do with their hand: hit, flick, steer, pull, tilt. No menus of steps where one gesture would do. No aim lines or guides unless the rules page keeps one.
2. **Input is felt at once.** The hero responds on the same tick as the touch. Anticipation and follow-through are drawn on top of the response, never in front of it.
3. **Things have weight.** Balls roll and spin, not slide. Heavy things start slowly and stop slowly. Light things flutter. Impacts squash, shake and throw debris in the direction of the hit.
4. **You see the cause.** If a wall jumps, a keeper dives or a table tilts, the player watches it happen in full, with wind-up and landing.
5. **The camera serves the next decision.** It shows what the player must read next, moves smoothly, never cuts during play, and never hides the hero under the thumb.
6. **The sim stays deterministic.** All of this is art, camera and effects observing the sim (60 ticks, integer physics). Nothing here writes to the sim. A control change is a gameplay change with a new stamp.

## Sports

- **Puck Rush** (`puckrush`). **DIFFERS.** Joe: the player hits the puck with the control. The stick follows the thumb and strikes the puck; speed and angle of the strike set the shot. Not pull-back, aim and release (which is what the rules page has today). See the stick flex, the puck leave the blade, rails ring on a rebound, the keeper react after the hit.
- **Swish** (`bintoss`). **DIFFERS.** Joe: swipe the paper toward the bin. A flick whose direction and speed are the throw. No line drawing, no pull-back (rules page: select objects, pull back and release). Paper tumbles in the air, clips and deflects off props with weight, rattles the rim.
- **Curl Champ** (`curling`). The hero slides out of the hack with the stone and releases it; the camera then follows the stone down the ice; the player swipes in front of it to brush, and the brushing visibly polishes the ice and carries the stone. The rules page's start, aim, curl and power stay, but as one flowing delivery, not four menus. **Presentation differs:** check the step-by-step setup can become one gesture without changing results.
- **Cue Ball** (`pool`). Balls roll with visible spin, slow on the cloth, clack and transfer weight, drop into pockets with a rattle. Follow, draw and side spin are visible on the cue ball. The cue strikes; nothing teleports.
- **Top Bins** (`freekick`). A hero player runs up and kicks. The wall jumps (or delays its jump). The keeper dives at full stretch. The ball bends in flight, the net bulges. Drawn shot stays as the control.
- **Downhill** (`downhill`). A long, tall, steep mountain that feels like a real race between friends: speed builds, carving throws snow, tucking lowers the skier and the wind rises, a clipped gate jolts. Chase camera that drops lower as speed rises. **Check:** 24 gates in 60 seconds may read as a short hill; the course should look and feel long.
- **Ringer** (`alleyroll`). The swipe is the roll: origin, direction, speed and curve from one gesture. The ball rolls up the lane with weight and hops the ramp.
- **Flightpath** (`bullseye`). Pull to draw (the bow bends, the hand trembles as it tires), steady, release; the arrow flexes in flight and thuds in.
- **Home Run** (`homerun`). The swipe is the swing, its timing and direction the contact. Crack of the bat, the ball leaving fast and climbing.
- **Crazy Golf** (`minigolf`). Pull back and release; the ball rolls true on the felt, slows on slopes, bounces off boards with the right angle.
- **Apex** (`racing`). One thumb steers, accelerates and brakes; weight shifts into corners, tyres bite and slide, push-to-pass kicks.
- **Slipstream** (`slipstream`). Hold to sprint with rising effort, swipe across to change lane, feel the tow behind a rider and the wind when you pull out.

## Strategy

- **Tilt** (`tilt`). The whole 3D table physically dips toward the side the player tilts and the marbles roll downhill, picking up speed, sliding on ice, dropping into cups with a settle. The tilt angle is visible at all times.
- **Rainbow Bridge** (`inkbridge`). Ink flows from the finger at today's line thickness; the coin rolls and bounces on the rails with weight.
- **Coral Pop** (`bubble`). Drag to aim, release to fire; bubbles travel, bank off walls, pop in chains and drop loose clusters.
- **Gemstone** (`matchup`). Drag a gem to its neighbour; gems fall with gravity and settle; cascades play in full.
- **Outpost** (`outpost`). Tap a socket, choose a tower; towers track and fire, shots travel, raiders react to hits.

## Action

- **Vertigo** (`vertigo`). **DIFFERS in hero.** Joe: the ball rolls forward and hops up when the player makes it jump. The rules page calls the hero the Dart, a hovering craft; the agreed mockup shows a ball. Build the ball: it rolls (visible rotation matching speed), leans into bends, squashes on take-off and landing.
- **Orbit** (`orbit`). One tap releases the rocket; it leaves on the tangent, is caught and swung by the next planet's pull. Camera high enough to read most of the course.
- **Iron Wall** (`bastion`). Today's camera and map direction. Drag to aim above the thumb, lift to fire; recoil, shell flight, tracks, turret and hull each react differently to a hit.
- **Swerve** (`swerve`). The ship follows the thumb's relative movement at once, banks into moves; rocks tumble and shatter into shards that drift.
- **High Rise** (`skyline`). One tap drops the floor; it lands with weight, the tower sways, overhangs shear off and fall.
- **Roofbound** (`flip`). Tap flips to the opposite face, swipe to the next face; the camera rolls with the runner so "down" is always clear.
- **Moon Climb** (`ricochet`). Tap to leap wall to wall, second tap in flight, hold to climb; landings grip and slide.
- **Grappler** (`swing`). Hold to catch, release to fly, swipe to shorten or lengthen; a true pendulum with momentum carried into the release.
- **Night Shift** (`nightshift`). Tap a tile to walk there; light cones sweep, the guard's attention is readable before it is fatal.

## Retro

- **Hover** (`hover`). Tap to rise, release to fall, with real momentum; gates ask for rising, falling or level flight.
- **Breaker** (`breaker`). Drag moves the paddle 1:1; contact position sets the angle; bricks break with debris.
- **Pinball** (`pinball`). Independent flippers with snap; the ball has weight, spin and speed off the bumpers.
- **Rally** (`rally`). Drag to move; contact position sets angle, paddle movement adds spin you can see.
- **Tempo** (`beat`). Tap, double tap, hold and swipe each have their own tile shape and their own hit feel.
- **Touchdown** (`touchdown`). Left thumb rotates, right holds thrust; drift, gravity and a gentle or hard landing.
- **Gold Rush** (`goldrush`). D-pad dig with a spiral digger; earth breaks tile by tile; depth shown.
- **Blockzone, Fission, Spacewalk, Meteor, Wavefront**: controls as on their rules pages; movement crisp, turns buffered, hits and deaths shown in full.

## Joulz, Cards & Board

Controls as on their rules pages. Charge & Bank's ring timing, Circuit Duel's tile turns, The Divide's ten-cells-a-second travel, The Reactor's holds and The Storm's relative drag must respond on the tick. Cards slide, flip and land with weight; nothing snaps without motion.

## Joe's decisions on controls (23 December, 3:43 PM)

Each is a control change: new stamp, older rounds replay as before, rules page updated.

- **Puck Rush**: the stick follows the thumb and strikes the puck. YES.
- **Swish**: a flick toward the bin. YES.
- **Vertigo**: the hero is the rolling ball. Steer by dragging anywhere, with phone tilt as an option. YES.
- **Curl Champ**: the four inputs become one flowing delivery. YES.
- **Downhill**: it is a short hill today; make it a full mountain. Phone tilt as an option. YES.
- **Top Bins**: flick through the ball. YES.
- **Home Run**: the swipe is the swing; no stroke selection. YES.
- **Cue Ball**: one cue action; spin by where the tip is placed on the white. YES.
- **Pinball**: a plunger, pull down and let go. YES.
- **Crazy Golf**: show the golf club striking the ball (the club only, no golfer needed). YES.
- **Fission**: keep the buttons. NO change.
- **Night Shift**: keep tap to walk. NO change.

Every other arcade game's control was judged to be the natural action already. That judgement was made from the rules pages; the feel of each build is checked by its session with a clip, and by Joe on the phone.

## For every session

Before reporting, record a short clip of real play and check it against these notes line by line. Say what was verified in code and checks; Joe does the phone test.
