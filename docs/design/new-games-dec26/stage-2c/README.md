# Six more new games

In order of confidence, best first. Mock-ups only: nothing here is app code.

- [Gallery](https://claude.ai/artifact/21Bu6ggtFcpMasvdigs5vT) with every picture
- [Rough playable versions](https://claude.ai/artifact/8VU7wV2enapk4psY26Hrxc) of all six

| | Game | Category | Weakest point |
|---|---|---|---|
| 1 | [One Bolt](#1-one-bolt) | Action | It’s hard. |
| 2 | [Fragile](#2-fragile) | Speed | Small fast targets under a thumb. |
| 3 | [Bring It Down](#3-bring-it-down) | Strategy | The good and great test players are close, 181 and 200 on Normal, so the top may be too easy to reach, even on Expert. |
| 4 | [No Chute](#4-no-chute) | Action | The ceiling’s too low as it stands: the great test player got 200 on every deal at every level. |
| 5 | [Echo Squad](#5-echo-squad) | Action | The best spot is always under the core, so your selves pile up there and you can’t see who’s who. |
| 6 | [Stampede](#6-stampede) | Number | Everyone has seen this in phone adverts, so it may look cheap whatever we do. |

The scores in the level tables are the middle score of scripted players over 12 deals (`play/players.cjs`). They aren’t people. No person has played these, 200 on every deal isn’t proved, and the names haven’t been searched. The rough versions use ordinary decimals. A real build would use the arcade engine’s whole-number physics, its own version stamp and a server replay of the thumb’s moves.

## 1. One Bolt

**Action. Pitch 31.** You’re the lightning. Wire up every robot in the hall in one go, and they all blow at once.

The bolt never stops, and every robot you hit makes it faster. The last three are always the frightening ones.

### The rules

1. The bolt never stops. Drag and it turns that way.
2. Lift your thumb and it strikes: dead straight and much faster. Only a strike cracks a glass dome.
3. Its charge is always running out. Each robot tops it up and makes the bolt faster, so it turns wider.
4. Walls and purple rubber posts bounce it and cost charge.
5. Nothing drops until the last robot is wired in. Run out first and that bolt is gone, and the hall starts again.

### One round

![One Bolt storyboard](frames/story-bolt.webp)

1. **Drag to steer.** The bolt leaves the floor. Five robots, plenty of time.
2. **Short drags.** Three wired in. The thin line shows the order you took them.
3. **Thumb up.** Lined up on a dome. Lift, and it strikes straight at the glass.
4. **A bad turn.** Too wide. It clips the wall and loses charge.
5. **Tight, fast drags.** Last hall, nine of twelve, and the bolt is half as fast again.
6. **Nothing to do but watch.** Twelve of twelve. The blast runs down the line you drew.

### The look

| Easy | Expert | Win | Loss | Score |
|---|---|---|---|---|
| ![One Bolt, Easy](frames/bolt-easy.webp) | ![One Bolt, Expert](frames/bolt-expert.webp) | ![One Bolt, The win](frames/bolt-win.webp) | ![One Bolt, The loss](frames/bolt-loss.webp) | ![One Bolt, The score](frames/bolt-box.webp) |

### The deal

The seed places the robots, domes and posts for every hall, with space round each one. Everyone gets the same halls. Whether one bolt can always reach them all is only shown by the scripted players so far.

### The score, out of 200

- **Robots, 130:** an even share for each robot in a cleared hall, plus your best try at the one you’re stuck on.
- **First go, 40:** an even share for each hall cleared with its first bolt.
- **Speed, 30:** full at 50 seconds on Normal, nothing at 75, only if you clear every hall.

### The four levels

| Level | What changes | Random thumb | Beginner | Good | Great |
|---|---|---|---|---|---|
| Easy | 5 halls, up to 8 robots. One dome, no posts, 5 spare bolts, and a line shows where the bolt is heading. | 4 | 141 | 160 | 200 |
| Normal | 6 halls, up to 12 robots. Two domes, two posts, 4 spare bolts, a shorter line. | 2 | 40 | 75 | 200 |
| Hard | Three domes, three posts, more robots that move, 3 spare bolts, no line. | 2 | 29 | 111 | 197 |
| Expert | Up to 13 robots, four domes, four posts, a faster bolt and less charge. | 4 | 15 | 47 | 190 |

### What your thumb does

- **0 to 1 s:** Drag up and to the right. The bolt leaves the floor and curls towards the first robot.
- **1 to 5 s:** Keep dragging in short curves. A robot about every second, each one a bit faster.
- **5 s:** Line up on a dome, then lift. The bolt shoots straight and the glass breaks.
- **5.3 s:** Thumb down again at once, or you hit the wall.
- **6 to 9 s:** Charge is low and you’re quick. Two robots left, on opposite sides.
- **9 s:** The last one goes in. Your thumb rests for a second while they all blow. Next hall.

### What I changed from the pitch

The pitch was one room of twelve. Now it’s six halls that grow, because one room is over in ten seconds. I added the strike, so lifting your thumb is a choice and not a rest. I added domes and charge, so you need a route and not just a chase.

### Beginner to expert

- **Beginner:** Goes for the nearest robot every time, ends up fast in a corner and bounces the charge away.
- **Good:** Cuts a clean curve through the first half, but forgets the bolt will be too quick to turn at the end.
- **Great:** Reads the whole hall first. Takes the awkward corner while the bolt is slow, saves a straight run for the end, and uses strikes to cross the hall as well as to crack domes.

### The honest bit

- **Weakest point:** It’s hard. The good test player only got 75 on Normal, and losing bolt after bolt in the same hall feels bad. The great test player cleared Expert 9 times in 12. The good one did better on Hard than on Normal, so the levels need more work.
- **Overlap:** Meteor and Swerve steer the same way. The difference is the strike, and that you’re planning one line through everything.

## 2. Fragile

**Speed. Pitch 39.** Keep glass globes in the air with one thumb. They fill with light faster the more you’ve got up.

You choose how much trouble you’re in. Five up feels like madness, and it’s the only way to a big score. It also has the widest gap between a beginner and an expert.

### The rules

1. Flick a globe from the rack at the bottom to send it up. You choose when.
2. Flick a globe in the air and it goes the way you flicked.
3. In the air it fills with light. The more globes are up, the faster they all fill.
4. A full globe turns gold. Flick it through the ring at the top to bank it.
5. Two globes that hit hard crack. Two cracks or the floor, and it’s gone. Lose four and you can’t win the round.

### One round

![Fragile storyboard](frames/story-fragile.webp)

1. **Flick up from the rack.** The first globe goes up empty.
2. **A flick for each one.** Four up already. They fill twice as fast as one would.
3. **Keep saving.** Four gold and one still filling. Now you’ve got to get them out.
4. **Hard flicks at the ring.** Three go through almost together.
5. **A flick too close.** Two hit hard and both crack. One more knock and they’re gone.
6. **One last flick.** Eighteen of eighteen, and not one on the floor.

### The look

| Easy | Expert | Win | Loss | Score |
|---|---|---|---|---|
| ![Fragile, Easy](frames/fragile-easy.webp) | ![Fragile, Expert](frames/fragile-expert.webp) | ![Fragile, The win](frames/fragile-win.webp) | ![Fragile, The loss](frames/fragile-loss.webp) | ![Fragile, The score](frames/fragile-box.webp) |

### The deal

The seed picks the size and colour of every globe and how the ring moves. Everyone gets the same rack in the same order.

### The score, out of 200

- **Banked, 140:** an even share for each globe through the ring.
- **All up at once, 40:** keep four up for four seconds on Normal (three on Easy, five on Hard and Expert).
- **Unbroken, 20:** five off for each globe lost, and you must bank at least half.

### The four levels

| Level | What changes | Random thumb | Beginner | Good | Great |
|---|---|---|---|---|---|
| Easy | 14 globes, light and slow to fall, a wide ring, and they can’t crack. | 0 | 95 | 200 | 200 |
| Normal | 18 globes, heavier. The ring moves further and hard knocks crack the glass. | 0 | 54 | 154 | 200 |
| Hard | 22 globes, a smaller ring, and full marks needs five up. | 0 | 35 | 109 | 198 |
| Expert | 25 globes in the same 60 seconds, the heaviest, with the smallest ring. | 0 | 11 | 99 | 192 |

### What your thumb does

- **0 to 2 s:** Flick two globes up from the rack, one each way.
- **2 to 4 s:** Flick a third, then catch the first on its way down with a small flick.
- **4 to 7 s:** A flick every half second, low and gentle, to keep them apart. Send the fourth up.
- **7 s:** One’s gold. The ring is sliding left, so aim where it’s going to be.
- **7.3 s:** Hard flick up. It’s through. Your eyes are already back on the lowest one.
- **8 s on:** Reload from the rack between two saves, and keep the count up.

### What I changed from the pitch

The pitch was only keeping them up, which has no end and no goal. Now globes fill, turn gold and have to be got out through a moving ring. You also bring in each globe yourself, so the danger is your choice.

### Beginner to expert

- **Beginner:** Keeps two up and chases them. Runs out of time with half the rack left.
- **Good:** Juggles three, banks each as it fills, and drops one when the ring’s far away.
- **Great:** Holds four or five in a low fan so none can touch, reloads between saves and sends two gold ones through on the same pass.

### The honest bit

- **Weakest point:** Small fast targets under a thumb. On a 375-wide phone your thumb may cover the globe you’re trying to save, and only a real phone will tell us. The scripted players can’t miss-tap the way people do.
- **Overlap:** Some of Rally, Bonk and Coral Pop. They’re one ball or one tap at a time. This is one thumb looking after five things.

## 3. Bring It Down

**Strategy. Pitch 19.** One charge, eleven towers. Swipe each one as it rocks and send it into the next.

A tower is always about to settle, and you have a second to pick where it goes. When the last one drops, the whole block has gone in one chain.

### The rules

1. You’re looking straight down at a city block. Swipe a tower and it falls that way. The first swipe costs a charge.
2. Whatever it hits doesn’t fall. It rocks, and you have about two seconds to swipe it on.
3. A rocking tower leans round in a circle. Swipe the way it’s leaning and it reaches further.
4. Steel towers only go the way they’re leaning.
5. Don’t land on the green homes. Five blocks. Let a chain die and the next swipe costs another charge.

### One round

![Bring It Down storyboard](frames/story-bringdown.webp)

1. **A short swipe.** The one charge. The corner tower goes into its neighbour.
2. **Swipe again.** The neighbour’s rocking. Send it on before it settles.
3. **Wait, then swipe.** The gold ring is running out, but the tower is leaning the right way.
4. **Swipe past the home.** Six in the chain. The straight road goes through someone’s house, so you bend it.
5. **Two quick swipes.** The last block, eleven towers. Pick the wrong way and you’re cut off.
6. **Nothing left.** Eleven in one chain, one charge used, and the home’s still there.

### The look

| Easy | Expert | Win | Loss | Score |
|---|---|---|---|---|
| ![Bring It Down, Easy](frames/bringdown-easy.webp) | ![Bring It Down, Expert](frames/bringdown-expert.webp) | ![Bring It Down, The win](frames/bringdown-win.webp) | ![Bring It Down, The loss](frames/bringdown-loss.webp) | ![Bring It Down, The score](frames/bringdown-box.webp) |

### The deal

The seed builds each block backwards from one chain that reaches every tower, so there’s always a one-charge answer. Homes are kept off that chain. Everyone gets the same five blocks.

### The score, out of 200

- **Towers, 110:** an even share for each tower you bring down.
- **One charge, 50:** ten for each block cleared with one charge, three if it took two.
- **Homes safe, 20:** five off for each home hit, and you need more than 60% of the towers down.
- **Speed, 20:** full at 52 seconds on Normal, nothing at 75, only if every tower is down.

### The four levels

| Level | What changes | Random thumb | Beginner | Good | Great |
|---|---|---|---|---|---|
| Easy | 4 to 8 towers a block, 4 charges, no homes, and a rocking tower gives you 2.6 seconds. | 3 | 171 | 183 | 200 |
| Normal | 6 to 11 towers, 3 charges, one home, 2 seconds. | 6 | 129 | 181 | 200 |
| Hard | 7 to 12 towers, two homes, one steel tower, 1.8 seconds. | 11 | 121 | 177 | 200 |
| Expert | 8 to 13 towers, two homes, two steel towers, 1.6 seconds. | 18 | 114 | 176 | 200 |

### What your thumb does

- **0 to 1 s:** Look for the end of the chain. Swipe the corner tower towards its neighbour.
- **1 to 2 s:** The neighbour rocks. Find the next tower and swipe.
- **2 to 5 s:** A swipe every half second to a second. Two towers rock at once, so you choose which goes first.
- **5 s:** The next one’s too far. Hold on and watch it lean round.
- **5.8 s:** It leans the right way. Swipe now and it just reaches.
- **7 s:** Last tower. Next block straight away, with one more tower in it.

### What I changed from the pitch

The pitch was to place three charges, press go and watch. That’s working it out and waiting, which is what the last 24 games got wrong. Now it’s played live: you send every tower on by hand. The lean, steel and homes are new.

### Beginner to expert

- **Beginner:** Swipes at the nearest tower and gets cut off halfway, so every block takes two or three charges.
- **Good:** Finds most of the chain and keeps it alive, but misses the long reaches.
- **Great:** Sees the whole chain before the first swipe, waits for the lean to make the long ones, and clears every block with one charge.

### The honest bit

- **Weakest point:** The good and great test players are close, 181 and 200 on Normal, so the top may be too easy to reach, even on Expert. And you look straight down, so a tower falling looks flatter than it would from the street.
- **Overlap:** Fission is a chain reaction too, but you start it and watch. Here you’re swiping the whole way through.

## 4. No Chute

**Action. Pitch 3.** You’ve fallen out of a ship and your parachute fell first. Dive through the wreckage and catch it.

The tight gaps are the fast ones, so you only catch it by flying through the places that scare you. Then you wait as long as you dare to open it.

### The rules

1. You’re falling, seen from above. Hold to dive, and drag to steer.
2. Lift to spread out and brake.
3. Tight gaps are edged in blue. Dive through one and you get a kick of speed.
4. Your parachute’s falling ahead. Get level and stay on it for under a second to grab it.
5. Now lifting opens it. The lower you open, the more it’s worth, but it has to be above 60 metres.

### One round

![No Chute storyboard](frames/story-nochute.webp)

1. **Hold to dive.** A propeller’s coming up. The red ring means you’d hit it.
2. **Drag right.** Past the end of the wing, still diving.
3. **Lifted too late.** Clipped the hull. You tumble and lose speed, and the parachute gets away.
4. **Small drags.** Level with it, inside a ring of fuselage. The gold circle fills as you grab it.
5. **Still holding.** You could open it now. You keep diving, for the points.
6. **Lift.** Open at the last moment, over the lights.

### The look

| Easy | Expert | Win | Loss | Score |
|---|---|---|---|---|
| ![No Chute, Easy](frames/nochute-easy.webp) | ![No Chute, Expert](frames/nochute-expert.webp) | ![No Chute, The win](frames/nochute-win.webp) | ![No Chute, The loss](frames/nochute-loss.webp) | ![No Chute, The score](frames/nochute-box.webp) |

### The deal

The seed builds one path down through the wreckage and puts a gap on it at every layer. The parachute falls along the same path. Everyone gets the same sky.

### The score, out of 200

- **Wreckage, 60:** an even share for each layer you get past, less one for each you hit.
- **Tight gaps, 60:** dive through 80% of the blue ones for full marks.
- **The catch, 40:** all of it when you grab the parachute.
- **Nerve, 40:** full if you open at 170 metres or lower, nothing at 1,100, and nothing below 60.

### The four levels

| Level | What changes | Random thumb | Beginner | Good | Great |
|---|---|---|---|---|---|
| Easy | 4,200 metres, wide gaps, slow wreckage, and the parachute isn’t far ahead. | 42 | 132 | 182 | 200 |
| Normal | 4,700 metres, with gaps a fifth smaller and hull plates with one window. | 35 | 123 | 187 | 200 |
| Hard | 5,100 metres, split decks, four-bladed propellers, and the parachute further off. | 22 | 104 | 176 | 200 |
| Expert | 5,500 metres, more split decks and the smallest gaps, at the highest speed. | 10 | 73 | 165 | 200 |

### What your thumb does

- **0 to 2 s:** Hold to dive. The ring under you shows where you’ll meet the next bit of wreckage.
- **2 to 6 s:** Drag about once a second: round a wing, between the propeller blades.
- **6 s:** A window in the hull, off to the left. A long drag, and you’re through with a kick.
- **8 s:** Too far off line. Lift to brake for half a second, slide across, hold again.
- **30 s:** The parachute’s right below. Small drags to stay on it until the ring fills.
- **50 s:** Still diving. 300 metres, 200. Lift.

### What I changed from the pitch

In the pitch the catch was the end. Now the catch is the middle, and then the same thumb does the opposite job: letting go opens it. I added the tight gaps, because without them the best way down was to stay out of trouble.

### Beginner to expert

- **Beginner:** Steers round everything the wide way and brakes a lot. Catches it late and opens it straight away.
- **Good:** Takes most of the tight gaps, but opens at 600 metres to be safe.
- **Great:** Never lifts until the end. Lines up two gaps ahead, chains the kicks, and opens at 150 metres.

### The honest bit

- **Weakest point:** The ceiling’s too low as it stands: the great test player got 200 on every deal at every level. A real build needs tighter gaps or a harder catch at the top. And looking down, it’s hard to tell how far away things are, so the marker under you has to do a lot of work.
- **Overlap:** Downhill, Spacewalk and Tight Fit are all steering through gaps. The catch, the brake and the opening are what’s different.

## 5. Echo Squad

**Action. Pitch 30.** One machine, six goes of eleven seconds. Your earlier selves fight beside you, doing exactly what you did.

You’re your own team. By go five you know where every one of you will be, and you all hit the core in the same second.

### The rules

1. Drag to fly. You shoot while your thumb’s down, and shots hurt more close up.
2. A go is eleven seconds. Then time rewinds and you go again, with your last self beside you.
3. The machine’s health comes back every go. You win when one go, all of you together, beats it.
4. Two shields cover the core. Break them early and every later self gets a clean shot.
5. The core flares three times a go for triple damage. Fire, beams and slams stun you, and that self stays stunned every time after.

### One round

![Echo Squad storyboard](frames/story-echo.webp)

1. **Drag up close.** Go one, on your own. The left shield first.
2. **Too slow.** Caught by the beam. That self will be hit there every time now.
3. **Take the other side.** Go two. The green one’s doing the left shield, so you go right.
4. **Weave under the core.** Go four. Both shields go early, and three of you are already firing.
5. **Hold still, close up.** Go five. The core flares and everyone’s on it.
6. **Thumb up.** It breaks with a second left on the clock and one go to spare.

### The look

| Easy | Expert | Win | Loss | Score |
|---|---|---|---|---|
| ![Echo Squad, Easy](frames/echo-easy.webp) | ![Echo Squad, Expert](frames/echo-expert.webp) | ![Echo Squad, The win](frames/echo-win.webp) | ![Echo Squad, The loss](frames/echo-loss.webp) | ![Echo Squad, The score](frames/echo-box.webp) |

### The deal

The seed fixes how the machine moves, when it shoots, when it flares and where the beams land. It does the same thing every go, so you can learn it. Everyone gets the same machine. Your squad is your own.

### The score, out of 200

- **Damage, 130:** your best go’s share of the machine’s health and shields.
- **Together, 40:** the share of your squad that hits the core in one flare, from go three on.
- **Time to spare, 30:** full if you win with six seconds or more to spare, counting any goes you didn’t need.

### The four levels

| Level | What changes | Random thumb | Beginner | Good | Great |
|---|---|---|---|---|---|
| Easy | 900 health, thin shields, few shots, and flares last a second. | 30 | 38 | 200 | 200 |
| Normal | 1,180 health and more shots. Flares are a little shorter. | 14 | 26 | 140 | 200 |
| Hard | Thicker shields, a quarter more shots, and longer stuns. | 12 | 13 | 120 | 200 |
| Expert | Half as many shots again, a faster machine and the shortest flares. | 12 | 13 | 113 | 173 |

### What your thumb does

- **0 to 2 s:** Drag up under the left shield. Get close.
- **2 to 3 s:** A fan of shots. Drag round the end of it and back.
- **3.5 s:** The core flares. Get under it now and stay there.
- **5 s:** An orange ring means a slam. Drag back out, then in again.
- **6 to 9 s:** A red column. Slide out of it without leaving the core.
- **11 s:** Rewind. The same eleven seconds, but one of you is already on the left shield, so take the right.

### What I changed from the pitch

Goes are eleven seconds, not twelve, so that six of them and the rewinds fit in a round. The health comes back each go, or six careless goes would win. Shields, flares and stuns are new, so each self has a job.

### Beginner to expert

- **Beginner:** Stays at the back where it’s safe, does very little damage, and records six weak selves.
- **Good:** Gets close and breaks both shields, but gets hit in the first two goes and is stuck with it.
- **Great:** Gives each self a job: left shield, right shield, then the core. Has learnt every flare by go three, and wins with a go left.

### The honest bit

- **Weakest point:** The best spot is always under the core, so your selves pile up there and you can’t see who’s who. It’s also a big drop for a beginner: 26 on Normal, with no win. It needs jobs that keep the squad apart.
- **Overlap:** Past Lives has the same trick: your old runs come back. Build one of them, not both. I’d pick Past Lives.

## 6. Stampede

**Number. Pitch 14.** Five of you run at the gates. Split the squad so one man takes the plus and the rest take the times.

The sum changes every two seconds and the crowd shows you if you got it right. Five men turn into hundreds.

### The rules

1. Drag to steer the squad.
2. Hold for a tight pack. Lift and they fan out to pick up the men waiting on the road.
3. A gate only works on the ones who go through it. +20 gives twenty even if one man goes, and ×3 needs the crowd.
4. Tight past the saws and the red mobs. Anyone who touches them is gone.
5. Three walls. Each one costs you men, and whoever’s left runs on.

### One round

![Stampede storyboard](frames/story-stampede.webp)

1. **Drag to the line.** Five men, +5 and +6. Straddle it and get both.
2. **Lift to fan out.** They spread across the road and pick up the ones waiting.
3. **Hold and slide left.** Tight, past the saw. The next gate takes 30 or halves you.
4. **Straight at it.** 187 at a wall that needs 145. They pile up and go over.
5. **A small drag.** A thin gap for +85, and the rest through ×3.
6. **Nothing to do but watch.** 657 over the last wall.

### The look

| Easy | Expert | Win | Loss | Score |
|---|---|---|---|---|
| ![Stampede, Easy](frames/stampede-easy.webp) | ![Stampede, Expert](frames/stampede-expert.webp) | ![Stampede, The win](frames/stampede-win.webp) | ![Stampede, The loss](frames/stampede-loss.webp) | ![Stampede, The score](frames/stampede-box.webp) |

### The deal

The seed deals every gate, saw, mob and waiting man, then sets each wall from what good splits would bring. Everyone runs the same road.

### The score, out of 200

- **Gates, 100:** an even share for each gate, by how close you got to its best split.
- **Walls, 70:** an even share for each wall, by how many you brought against how many it needs.
- **Traps dodged, 30:** an even share for each saw and mob you pass without losing anyone.

### The four levels

| Level | What changes | Random thumb | Beginner | Good | Great |
|---|---|---|---|---|---|
| Easy | Three legs of 5 or 6 gates, a slow run, and gates that show what you’ll get. | 87 | 101 | 160 | 200 |
| Normal | 6 or 7 gates a leg, faster, and a few gates off centre. They still show what you’ll get. | 74 | 112 | 161 | 200 |
| Hard | Up to 8 gates, ×3 more often, some gates slide, and no help. | 68 | 111 | 162 | 200 |
| Expert | The fastest run, ×4, and most gates slide or are off centre. | 74 | 109 | 160 | 200 |

### What your thumb does

- **0 to 2 s:** Read the first gate: +5 or +6. Drag so the squad straddles the line and gets both.
- **2 to 3 s:** Lift. They fan out and pick up five waiting men.
- **3.5 s:** Hold to pull them in before a saw. Drag round it.
- **5 s:** −10 or ÷2. With thirty men you want the minus. With twelve you want the ÷2. Work it out while you steer.
- **7 to 14 s:** A gate every couple of seconds, with men or a saw between them.
- **15 s:** The wall. Too few and they slide off. Enough, and they go over.

### What I changed from the pitch

The pitch was to pick a gate. That’s one guess every few seconds. Now each gate only counts the men who go through it, so where you put the line is the skill. Fanning out is new, and so are three walls in place of one. The pictures sit behind the squad, but the rough version looks straight down.

### Beginner to expert

- **Beginner:** Sends everyone through the bigger number and never splits. Loses men to saws because the squad’s too wide.
- **Good:** Picks the right side nearly every time and splits when it’s easy.
- **Great:** Splits every gate to the man, fans out between them and pulls in just before each saw.

### The honest bit

- **Weakest point:** Everyone has seen this in phone adverts, so it may look cheap whatever we do. A random thumb also gets 74 on Normal, over a third of the marks. It’s the one I’d drop first.
- **Overlap:** No game in the app is like it, but it’s a well-known kind of phone game. The split is the only part that’s ours.

## Files

- `gallery.html`: the gallery, built by `source/gallery.cjs` from `content.json`, `players.json` and `frames/`.
- `play/`: the rough versions. `build.cjs` makes `index.html`.
- `source/`: how the pictures were made: Blender models (`scenes/`), light and effects (`looks/`), and the played rounds they come from (`moments.json`, `story.json`).
