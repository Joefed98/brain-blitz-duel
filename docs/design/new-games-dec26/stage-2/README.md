# Eight new games: stage 2

In order of confidence, best first. Mock-ups only: nothing here is app code.

- [Gallery](https://claude.ai/artifact/UR5AUCvymzeG692gCkCU6e) with every picture
- [Rough playable versions](https://claude.ai/artifact/QDgWiFdiEeC8efVz2QoNoe) of all eight

| | Game | Category | Weakest point |
|---|---|---|---|
| 1 | [Past Lives](#1-past-lives) | Action | The first two lives are quiet. |
| 2 | [Return to Sender](#2-return-to-sender) | Action | Your thumb covers the middle of the well, which is exactly where you want to look. |
| 3 | [Hit Me](#3-hit-me) | Cards & Board | The adding up. |
| 4 | [Swallow the Sun](#4-swallow-the-sun) | Retro | Eating smaller things to grow is a well-known idea. |
| 5 | [Tight Fit](#5-tight-fit) | Pattern | It asks for thinking in three dimensions, and some people find that hard and won’t enjoy it. |
| 6 | [Zero Hour](#6-zero-hour) | Number | The best move is hard to spot in a full sky, so many players may just hunt for matching numbers. |
| 7 | [Flail](#7-flail) | Retro | The balance isn’t right yet. |
| 8 | [Thunderclap](#8-thunderclap) | Strategy | There is waiting in it. |

The scores in the level tables are the middle score of scripted players over eight deals (`play/try-players.cjs`). They aren’t people. No person has played these, 200 on every deal isn’t proved, and the names haven’t been searched. The rough versions use ordinary decimals. A real build would use the arcade engine’s whole-number physics, its own version stamp and a server replay of the thumb’s moves.

## 1. Past Lives

**Action. Pitch 5.** Run for the cells. Every run you finish comes back as a ghost, and the ghosts can kill you.

You build your own trouble. By life ten the screen is full of you, and every close shave is your own fault.

### One round

![Past Lives storyboard](frames/story-pastlives.webp)

1. **Drag to run.** First life. The room is empty and it feels easy.
2. **Still dragging, never lifting.** Life two. One ghost runs the route you just ran.
3. **Short drags, watching the gap.** Life five. Four ghosts cross the middle, so you go round.
4. **Small drags, waiting half a second.** Life eight. You wait for yourself to pass.
5. **A late drag, too close.** Life twelve. You clip your own ghost. A shield goes and that ghost burns out.
6. **Thumb up.** The last cell. Every life you ran lights up at once.

### The look

| Easy | Expert | Win | Loss | Score |
|---|---|---|---|---|
| ![Past Lives, Easy](frames/pastlives-easy.webp) | ![Past Lives, Expert](frames/pastlives-expert.webp) | ![Past Lives, The win](frames/pastlives-win.webp) | ![Past Lives, The loss](frames/pastlives-loss.webp) | ![Past Lives, The score](frames/pastlives-box.webp) |

### The deal

The seed places the walls, then the cells for every life, never too close together and never behind a wall. Everyone gets the same walls and the same cells. The ghosts are different for each player, because they are your own runs.

### The score, out of 200

- **Cells, 150:** one even share for every cell you pick up.
- **Shields, 20:** what you have left, only if you finish.
- **Speed, 30:** full at 45 seconds, nothing at 75, only if you finish.

### The four levels

| Level | What changes | Beginner | Good | Great |
|---|---|---|---|---|
| Easy | 9 lives, slow run, 4 shields, and dots show where each ghost goes next. | 90 | 159 | 200 |
| Normal | 12 lives, 3 shields, a shorter line of dots. | 35 | 44 | 193 |
| Hard | 13 lives with 6 cells each, a faster run and no dots. You have to remember. | 3 | 43 | 189 |
| Expert | 15 lives with 6 cells each, the fastest run, no dots. | 7 | 46 | 188 |

### Three levels of skill

- **Beginner:** Takes the nearest cell every time and leaves a tangle of ghosts through the middle.
- **Good:** Watches the ghosts and waits for gaps, but still runs through the middle.
- **Great:** Plans the route for the next life as well. Runs down the walls early, so the ghosts stay down the walls, and keeps the middle clear for the end.

### The honest bit

- **Weakest point:** The first two lives are quiet. One bad route early can make the end very hard, and a new player won’t see why. The good test player scored only 44 on Normal, so Normal may be too hard.
- **Overlap:** Some of Meteor (don’t hit your own trail) and The Storm (weaving through danger). Here the danger moves, and it is your own run.

## 2. Return to Sender

**Action. Pitch 2.** Hold your thumb down to make a gravity well. Catch the missiles, swing them round and let go so they hit the ship that fired them.

The swing. You feel the missile speed up under your thumb, and you choose the moment it leaves.

### One round

![Return to Sender storyboard](frames/story-sender.webp)

1. **Hovering, ready.** A blue ship fires a blue missile at the city.
2. **Press and hold beside it.** The missile falls into orbit and speeds up. A ring shows how long you can hold.
3. **Let go.** It flies off in a straight line, back into the ship that fired it.
4. **Hold where two paths cross.** Two missiles from two ships in one orbit.
5. **Hold too long and the well snaps.** One dome is gone. Two missiles smash together.
6. **Thumb up.** The flagship goes down to its own missiles. Two domes still stand.

### The look

| Easy | Expert | Win | Loss | Score |
|---|---|---|---|---|
| ![Return to Sender, Easy](frames/sender-easy.webp) | ![Return to Sender, Expert](frames/sender-expert.webp) | ![Return to Sender, The win](frames/sender-win.webp) | ![Return to Sender, The loss](frames/sender-loss.webp) | ![Return to Sender, The score](frames/sender-box.webp) |

### The deal

The seed sets the six waves: which ships come, where they sit, which way they drift and when they first fire. The last wave is the flagship. All later missiles follow from that and from what you do.

### The score, out of 200

- **Ships, 130:** one even share for every ship you sink.
- **To sender, 50:** one even share for every ship sunk by its own missile.
- **City, 20:** the domes still standing, only if you clear all six waves.

### The four levels

| Level | What changes | Beginner | Good | Great |
|---|---|---|---|---|
| Easy | Slow missiles, and you can hold for nearly four seconds. | 116 | 121 | 193 |
| Normal | Faster missiles, and just under three seconds. | 68 | 98 | 188 |
| Hard | Three seconds becomes two and a half, ships take more hits and fire sooner. | 44 | 71 | 137 |
| Expert | Two seconds, the fastest missiles and extra ships in the middle waves. | 43 | 51 | 126 |

### Three levels of skill

- **Beginner:** Holds in the path to save the city and lets go any time. Sinks a ship by luck.
- **Good:** Lets go when the missile points at a ship, any ship.
- **Great:** Matches the colour, puts the well where the swing ends on that ship, and holds two or three at once for one release.

### The honest bit

- **Weakest point:** Your thumb covers the middle of the well, which is exactly where you want to look. The real build would need the well to sit just above the thumb, and that needs trying on a phone.
- **Overlap:** Orbit uses gravity and Iron Wall defends a base. Neither lets you catch the thing that is shooting at you.

## 3. Hit Me

**Cards & Board. Pitch 15.** Four guns, four hands of cards. Flick each card to a gun: nearer 21 is a bigger shot, 21 clears the lane, over 21 jams the gun.

Everyone knows 21. Now it is happening in four places with gunships coming down, and you have to decide whether to twist.

### One round

![Hit Me storyboard](frames/story-hitme.webp)

1. **Flick the queen to the first gun.** Ten in the hand. No ships yet.
2. **Tap the gun with 20.** Good enough to fire now, or wait for an ace?
3. **Lift.** Twenty hits hard. The ship in that lane is gone.
4. **Flick an ace onto a ten.** Two-card 21. All four guns fire at once.
5. **Flick another ace.** Every lane fires again, just as a ship gets halfway down.
6. **Thumb up.** Last ship down, no gun lost.

### The look

| Easy | Expert | Win | Loss | Score |
|---|---|---|---|---|
| ![Hit Me, Easy](frames/hitme-easy.webp) | ![Hit Me, Expert](frames/hitme-expert.webp) | ![Hit Me, The win](frames/hitme-win.webp) | ![Hit Me, The loss](frames/hitme-loss.webp) | ![Hit Me, The score](frames/hitme-box.webp) |

### The deal

The seed shuffles three full packs, one after another, and sets which ship comes down which lane and when. Everyone gets the same cards in the same order. You always see the card in hand and the next one.

### The score, out of 200

- **Ships, 130:** one even share for every ship you shoot down.
- **Twenty-ones, 50:** full at sixteen of them.
- **Unhurt, 20:** the lives you have left, only if you finish.

### The four levels

| Level | What changes | Beginner | Good | Great |
|---|---|---|---|---|
| Easy | 24 slow ships, nearly all needing one hit, 4 lives. | 167 | 171 | 184 |
| Normal | 32 ships, some needing two or three hits, 3 lives. | 140 | 171 | 192 |
| Hard | 38 ships, faster and tougher. | 85 | 168 | 192 |
| Expert | 44 ships, the fastest, with heavy ones in every lane. | 37 | 120 | 200 |

### Three levels of skill

- **Beginner:** Puts each card wherever it fits and fires anything over 12.
- **Good:** Builds two hands at once and saves the strong one for the busiest lane.
- **Great:** Uses the next card, keeps a ten waiting for an ace, and counts the pack. Every pack is a true 52, so the cards left can be worked out.

### The honest bit

- **Weakest point:** The adding up. Players who don’t know 21 need longer than five seconds. It could also feel like luck until you use the next card.
- **Overlap:** Five Hands has cards in several hands, and Summit and Iron Wall have their own card and defence play. None of them fires the hand.

## 4. Swallow the Sun

**Retro. Pitch 1.** You’re a tiny black hole. Eat anything smaller, stay off anything bigger, and finish by eating the sun.

Growing. The rock that would have killed you at ten seconds is a snack at thirty.

### One round

![Swallow the Sun storyboard](frames/story-swallow.webp)

1. **Hold and lean.** You’re smaller than a moon, eating dust.
2. **Lean round, not through.** The first moon is still bigger than you, so you go past it.
3. **Lean in.** Moons are food now. The blue world isn’t yet.
4. **Lean along the belt.** A dozen small ones in one pass, and now you’re gaining fast.
5. **Lean away.** The sun is bigger than you. Touch it now and you burn.
6. **Thumb up.** Bigger than the sun, so you eat it.

### The look

| Easy | Expert | Win | Loss | Score |
|---|---|---|---|---|
| ![Swallow the Sun, Easy](frames/swallow-easy.webp) | ![Swallow the Sun, Expert](frames/swallow-expert.webp) | ![Swallow the Sun, The win](frames/swallow-win.webp) | ![Swallow the Sun, The loss](frames/swallow-loss.webp) | ![Swallow the Sun, The score](frames/swallow-box.webp) |

### The deal

The seed lays one long spiral of dust, moons, rocks and giants that winds in to the sun, with some of the bigger ones placed early as a trap. Sizes, places and speeds are the same for everyone.

### The score, out of 200

- **Worlds, 90:** one even share for each of the 37 worlds.
- **The sun, 70:** all or nothing.
- **Speed, 40:** full at 38 seconds, nothing at 60, only if you eat the sun.

### The four levels

| Level | What changes | Beginner | Good | Great |
|---|---|---|---|---|
| Easy | You hardly shrink, bumps cost little, and the sun is small. | 194 | 198 | 198 |
| Normal | You shrink all the time, so stopping costs you. | 169 | 189 | 193 |
| Hard | Bumps cost more, worlds move faster, and more big ones sit near the start. | 129 | 179 | 186 |
| Expert | A bigger sun, the closest skim, and the hardest bumps. | 85 | 179 | 184 |

### Three levels of skill

- **Beginner:** Heads for the nearest thing, misjudges sizes and burns on the sun.
- **Good:** Eats in the right order, then tries the sun late, once the small worlds are gone.
- **Great:** Skims the sun as soon as it can: close enough to strip it down, never touching, until it’s small enough to eat. Leaves the last few worlds behind to save time.

### The honest bit

- **Weakest point:** Eating smaller things to grow is a well-known idea. The skim and the sun are what make it ours. In my tests a careless player still gets 169 on Normal, which is too kind, and a great player beats a good one by only 4 to 7 points above Easy.
- **Overlap:** Meteor also has you grow and dodge. No game in the app has you eat your way through the level.

## 5. Tight Fit

**Pattern. Pitch 37.** A wall is coming with a hole in it. Turn the crystal until it fits, then charge.

The charge. You can wait and be sure, or hold down and go now.

### One round

![Tight Fit storyboard](frames/story-tightfit.webp)

1. **Looking, not touching.** A wall far off with a hole in it. The crystal is the wrong way round.
2. **Swipe across.** It turns a quarter. Now it matches.
3. **Hold.** You charge the wall instead of waiting.
4. **Still holding.** Through, with a few millimetres to spare.
5. **Swipe up, late.** The fifteenth wall. Two turns needed, and it’s close.
6. **Thumb up.** The last wall. Out into the light.

### The look

| Easy | Expert | Win | Loss | Score |
|---|---|---|---|---|
| ![Tight Fit, Easy](frames/tightfit-easy.webp) | ![Tight Fit, Expert](frames/tightfit-expert.webp) | ![Tight Fit, The win](frames/tightfit-win.webp) | ![Tight Fit, The loss](frames/tightfit-loss.webp) | ![Tight Fit, The score](frames/tightfit-box.webp) |

### The deal

The seed builds each crystal cube by cube, picks one way of holding it, and cuts the hole from that shadow. It then turns the crystal away by one, two or three moves. So every wall can be passed, and the fewest turns is known.

### The score, out of 200

- **Walls, 140:** one even share for every wall you get through.
- **No wasted turns, 40:** one even share for every wall done in the fewest turns.
- **Speed, 20:** full at 48 seconds, nothing at 72, only if you pass every wall.

### The four levels

| Level | What changes | Beginner | Good | Great |
|---|---|---|---|---|
| Easy | 12 walls, 3 or 4 cubes, mostly one turn away, five seconds each. | 166 | 179 | 200 |
| Normal | 16 walls, 4 or 5 cubes, one or two turns. | 94 | 177 | 200 |
| Hard | 18 walls, 5 or 6 cubes, up to three turns. | 33 | 174 | 200 |
| Expert | 21 walls, 5 to 7 cubes, two or three turns, three seconds each. | 12 | 169 | 200 |

### Three levels of skill

- **Beginner:** Swipes until it looks right and waits for the wall.
- **Good:** Sees one turn ahead and charges when sure.
- **Great:** Reads the hole in one look, swipes twice without checking, and charges every wall.

### The honest bit

- **Weakest point:** It asks for thinking in three dimensions, and some people find that hard and won’t enjoy it. It is also the least surprising of the eight: wall after wall.
- **Overlap:** Tessellate and Blueprint use shapes, and there were rotation puzzles we retired. Those were quiet. This one is coming at you.

## 6. Zero Hour

**Number. Pitch 13.** Rocks are falling with numbers on them. Shoot the exact number and it blows, taking its neighbours with it.

The chain. One right number and half the sky goes.

### One round

![Zero Hour storyboard](frames/story-zerohour.webp)

1. **Choosing.** Your next shot is a 3. There’s a 3 up there.
2. **Tap it.** Exactly zero, so it explodes and knocks 3 off every neighbour.
3. **Tap again.** A 6 on a 6. The neighbours drop too.
4. **Tap the spare.** Swap the 4 for the 6 you saved.
5. **A quick tap, high up.** The sky is nearly clear, so you shoot the next rows early.
6. **Thumb up.** The last one goes with nothing landed.

### The look

| Easy | Expert | Win | Loss | Score |
|---|---|---|---|---|
| ![Zero Hour, Easy](frames/zerohour-easy.webp) | ![Zero Hour, Expert](frames/zerohour-expert.webp) | ![Zero Hour, The win](frames/zerohour-win.webp) | ![Zero Hour, The loss](frames/zerohour-loss.webp) | ![Zero Hour, The score](frames/zerohour-box.webp) |

### The deal

The seed fills the rows with numbered rocks, some of them in families that can chain, and sets your whole line of shots. You see the next three. Everyone gets the same rocks and the same shots.

### The score, out of 200

- **Rocks, 130:** one even share for every rock destroyed.
- **Chains, 50:** full when four rocks in ten go in a chain.
- **Unhurt, 20:** the lives you have left, only if you finish.

### The four levels

| Level | What changes | Beginner | Good | Great |
|---|---|---|---|---|
| Easy | 13 rows, numbers to 7, shots to 5, a slow fall. | 141 | 166 | 188 |
| Normal | 18 rows, numbers to 9, shots to 7. | 95 | 165 | 184 |
| Hard | 21 rows, numbers to 12, shots to 8. | 29 | 136 | 178 |
| Expert | 24 rows, numbers to 15, shots to 9, almost full rows. | 17 | 126 | 175 |

### Three levels of skill

- **Beginner:** Shoots the lowest rock with whatever is loaded.
- **Good:** Looks for an exact match first and uses the spare.
- **Great:** Sets up a cluster so one shot sends the neighbours to zero, and hits a number too hard on purpose, because a 3 hit by a 7 becomes a 4.

### The honest bit

- **Weakest point:** The best move is hard to spot in a full sky, so many players may just hunt for matching numbers. The chain needs a big, slow, obvious moment.
- **Overlap:** Tenfall has falling numbers, Checkout counts down to zero, and Wavefront has incoming rocks. This joins them, so it has the most overlap of the eight.

## 7. Flail

**Retro. Pitch 32.** You fly a small ship with a spiked iron ball on a chain. The ball does all the damage, but only when it’s moving fast.

The weight. A good swing takes out four ships, and a bad one takes out you.

### One round

![Flail storyboard](frames/story-flail.webp)

1. **Drag and circle.** The ball starts to swing behind you.
2. **Turn against it.** It whips round into the first ship.
3. **Swing wide.** Three at once on the right-hand edge.
4. **Turn hard.** An armoured ship only breaks when the ball is glowing.
5. **Pull up under the boss.** Last wave. The boss arrives as your swing gets hot.
6. **Thumb up.** One fast hit and it comes apart.

### The look

| Easy | Expert | Win | Loss | Score |
|---|---|---|---|---|
| ![Flail, Easy](frames/flail-easy.webp) | ![Flail, Expert](frames/flail-expert.webp) | ![Flail, The win](frames/flail-win.webp) | ![Flail, The loss](frames/flail-loss.webp) | ![Flail, The score](frames/flail-box.webp) |

### The deal

The seed sets six waves: which ships come, from which side and when, and where the mines drift. The last wave is the boss. The next wave comes after nine seconds even if the last one is still there.

### The score, out of 200

- **Wrecked, 130:** one even share for every ship and mine destroyed.
- **Big swings, 30:** full at six swings that destroy four or more.
- **Shields, 20:** what you have left, only if you finish.
- **Speed, 20:** full at 52 seconds, nothing at 75, only if you finish.

### The four levels

| Level | What changes | Beginner | Good | Great |
|---|---|---|---|---|
| Easy | Slow ships, fewer of them, 5 shields, and your own ball can’t hurt you. | 35 | 90 | 109 |
| Normal | Normal waves, 4 shields, and the ball can hit you. | 14 | 22 | 118 |
| Hard | Faster and more of them. Armour needs a hotter ball. | 15 | 35 | 58 |
| Expert | The most ships and the hottest ball, 3 shields. | 12 | 15 | 55 |

### Three levels of skill

- **Beginner:** Drags straight at things and gets hit.
- **Good:** Keeps circling, so the ball is always fast.
- **Great:** Stops dead to let the ball overtake, picks the swing that crosses a whole group, and lines the ball up before the boss arrives.

### The honest bit

- **Weakest point:** The balance isn’t right yet. My best test player finished only 4 Normal rounds in 100. Circling all the time still works too well on Easy.
- **Overlap:** Swerve is one-thumb flying and Grappler swings on a line. In those you are the weight. Here you throw it.

## 8. Thunderclap

**Strategy. Pitch 21.** Drag a storm cloud and the robots lean towards it. Bunch them up, then lift to strike, and the lightning jumps from one to the next.

Thirty-five robots in one strike.

### One round

![Thunderclap storyboard](frames/story-thunder.webp)

1. **Choosing where.** The first robots march in, spread out.
2. **Hold and drag slowly.** They lean towards the cloud and bunch up.
3. **Lift.** The lightning jumps through the whole group.
4. **Hold longer.** A longer hold jumps further. More robots are walking into it.
5. **Lift.** Thirty-five in one strike, and that strike is given back.
6. **Thumb up.** The last one falls. The gate never opened.

### The look

| Easy | Expert | Win | Loss | Score |
|---|---|---|---|---|
| ![Thunderclap, Easy](frames/thunder-easy.webp) | ![Thunderclap, Expert](frames/thunder-expert.webp) | ![Thunderclap, The win](frames/thunder-win.webp) | ![Thunderclap, The loss](frames/thunder-loss.webp) | ![Thunderclap, The score](frames/thunder-box.webp) |

### The deal

The seed sets every group: its shape, its size, where it walks in and when. It also picks which robots are covered, which stop the lightning once, and which are brutes, which help it jump.

### The score, out of 200

- **Robots, 140:** one even share for every robot destroyed.
- **Biggest strike, 40:** full at thirty in one strike.
- **The gate, 20:** what is left of it, only if you finish.

### The four levels

| Level | What changes | Beginner | Good | Great |
|---|---|---|---|---|
| Easy | 90 slow robots, 5 strikes, none covered. | 186 | 182 | 186 |
| Normal | 125 robots, a few covered, a few brutes. | 82 | 185 | 186 |
| Hard | 150 robots, 4 strikes, more covered. | 61 | 138 | 189 |
| Expert | 175 robots, 4 strikes, one in six covered. | 45 | 114 | 196 |

### Three levels of skill

- **Beginner:** Strikes as soon as anything is under the cloud and runs out of strikes.
- **Good:** Waits for a group and takes most of it.
- **Great:** Joins two groups, clears the covered ones first, and strikes only when it will be given back.

### The honest bit

- **Weakest point:** There is waiting in it. The start of each round and the gaps between groups are quiet, which is the problem the last 24 ideas had. On Easy my beginner scores the same as my great player.
- **Overlap:** Outpost defends a gate, Fission chains, and Charge & Bank rewards holding. Herding is the new part.

## Files

- `gallery.html`: the gallery, built by `source/gallery.cjs` from `content.json`, `players.json` and `frames/`.
- `play/`: the rough versions. `build.cjs` makes `index.html`.
- `source/`: how the pictures were made: Blender models (`scenes/`), light and effects (`looks/`), and the played rounds they come from (`moments.json`, `story.json`).
