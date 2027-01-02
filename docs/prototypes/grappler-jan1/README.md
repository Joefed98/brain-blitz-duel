# Grappler: the swing prototype (1 January 2027)

A rough playable page for Joe's phone, from `docs/build-dec-2026/races-final-dec31.md` (the rule for every race, and the Grappler section).
**Not app code:** nothing in the app imports it, no check reads it, no stamp changes. Private page: https://claude.ai/artifact/Ba92Xj79uDyBKZU2JcFoB8

**Not tested on a phone.** It has been played in a desktop browser at 390×844, 375×667 and 360×560 with made-up touches.

| | |
| --- | --- |
| `grappler.html` | the built page, everything in it |
| `sim.cjs` | the rules and the course dealer (the page and the made-up players run the same file) |
| `deal.cjs` | deals against the robot: three courses, and the room gets the one a fixed routine does worst on |
| `camera.cjs`, `draw.js`, `page.js`, `page.html` | the camera, the picture, the thumb and sound, the sheets |
| `players.cjs`, `measure.cjs`, `bank.json`, `measured.json` | the made-up players, what was measured, and the 40 proved courses |
| `stuck.cjs` | looks for places where he could get stuck |
| `build.cjs`, `play-test.cjs` | put the page together; play it in a browser |

To rebuild: `node measure.cjs bank 40 && node build.cjs && node play-test.cjs <folder for the pictures>`.

![390×844](screens-390x844.jpg)
![375×667](screens-375x667.jpg)

## How it plays

- **Hold** to throw the rope to the lit ring and hang from it. **Drag down** to pull the rope in. **Lift** to let go.
- **Gravity does the rest.** He gains speed all the way down. Let go at the bottom and he flies flat and fast; let go on the way up and
  he flies high and far. A dotted line shows where he would go if he let go now.
- **The pump.** A pull through the bottom of the swing turns into speed. Early or late, it only shortens the rope.
- **Feet.** Thumb up, he meets a trunk feet first: a tap kicks off it, best in the first tenth of a second. Thumb still down, he hits it
  hands first and loses his speed. He lands on branches running, and a tap at the gold end is a leap.
- **Over the top.** Eight or so wheels stand on dark trunks. Arrive fast, pull in hard at the bottom and keep hold: he goes right round,
  the rope winds in and each turn spins quicker. Lift on the way up to be flung: one, two or three turns, each much further. A fourth
  is wound too tight and drops him. Too slow, and the rope goes slack at the top.
- **Three heights.** The canopy is quickest, and a miss drops him to the middle. The forest floor is safe and slow, with logs to hop and
  river gaps to jump. Low rings climb back.
- **The river** puts him back on the last bank with no speed and a hold of half a second, growing to one and a half.
- **The chase.** From 58% of the way a pterodactyl follows at its own steady pace. It catches the slow; it can't reach the forest floor.
- **Score.** 150 for home and up to 50 for time against the best run found on that course. Not home: how far, below 150.

## The first swing, and what was kept

The first Grappler is commit `cb2e19c7b` (29 September 2026). Two rules made it feel good: it was a true pendulum with nothing taken
away, and letting go kept exactly the speed he had. Half a swing took about a second. The next morning's version (`e2bd37692`) added a
reel the player worked: the rope drew in by a fifth. Measured on that code, a reel started 20° before the bottom gave 22% more speed
than none, and one from 45° gave 14%. So the pump was there on day two. Later versions did it for him.

| | First swing | Here |
| --- | --- | --- |
| The pendulum, gravity against his size, exact speed on letting go | yes | **kept** |
| The catch | lost most of his speed (3.6 became 1.6) | keeps 60% of what it used to lose |
| The pump | none at first, then a reel (day two), later automatic | **his own thumb again**, and all in the timing |
| Letting go on the way up | rose by only 2 to 6 px | a fast one at 45° rises by about his own height |

## The controls

| Way | Verdict |
| --- | --- |
| **Hold, drag down to pull, lift to let go** | **Chosen.** One touch a swing: about one a second. Hold, pull and let go are one movement, and how far he drags is how far the rope comes in. |
| Tap to catch, press again to pull, lift to let go | On the page too, as "Press to pull", to compare. No drag to learn and the thumb rests, but it needs about 1.7 touches a second, and every let go has to start with a pull. |
| Hold, and the rope pulls itself in | Not built. It takes away the skill worth the most. |
| A second button for the pull | Not built. It needs a second thumb. |

Drag to pull starts afresh at each catch, so the thumb can be anywhere on the screen. The first 7 points of drift do nothing.

## The race

Made-up players on the page's 40 courses. They are not people. The last adjustments were
checked on some of these same courses. They look ahead by trying moves on a copy of the rules, then their thumb lands
early or late: by about 2 ticks for the master, 3 to 5 for the good player and 9 for the beginner.

| | Home in time | Time (fastest, middle, slowest) | To spare, middle | How far at the clock | Falls | Score, middle | Joe's rule |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Master | 40 of 40 | 56.5, **70.7**, 83.2 s | 19.3 s | all home | 0.8 | 173 | 15 to 20 to spare |
| Good | 34 of 40 | 77.3, **86**, 89.8 s | 4.0 s | 94% at worst | 1.6 | 156 | 0 to 10 to spare |
| Beginner | 0 of 40 | not home | none | 67, **76**, 89% | 4.3 | 113 | most of the way, rarely home |

Good's times are for the 34 it finished. The best runs found, by a player with no error in its thumb, take 42 to 56 seconds.

**What each skill is worth to the master**, the same 40 courses with that one skill taken away:

| Skill | Seconds | Give or take | Courses slower without it |
| --- | --- | --- | --- |
| The pump | **23.1** | 2.3 | 40 of 40 |
| Choosing when to let go (without: always at the same angle) | **9.9** | 2.4 | 36 of 40 |
| Over the top | **4.7** | 2 | 33 of 40 |
| The canopy | **4.6** | 2.6 | 28 of 40 |
| Kicks and leaps | **4.5** | 2.8 | 29 of 40 |

Without the pump the master gets home on only 5 of the 40. The figures overlap, so they don't add up to one total.

## Would a learned set of moves win?

**Partly.** I built that robot to find out. It always pulls at one point, lets go at one angle, and kicks and leaps on time.

- **Memorised moves don't work at all.** The best run's thumb movements, tried 120 times on other courses, never got him home. The middle try got 16% of the way.
- **A fixed routine gets home but doesn't win.** The best of eight routines, timed without a slip, averages 84.7 s. With a good player's thumb error it is 86.4 s. The master averages 70.3 s. So it races like the good player, about 14 seconds behind the master.
- **How the courses are dealt against it.** The middle level is made of eight kinds of stretch in a shuffled order, each with its own gaps and
  heights. The gaps in the gates stand at three very different heights, so one angle of flight cannot clear them all. And each
  room deals three courses and keeps the one the routines do worst on. On an earlier tuning that last step cost a perfect routine about
  5 seconds and the master nothing.

## The camera

It only watches, and it follows him through its own speed, which can change only a little each tick. Over the 40 best runs its speed never changed by more than
1.05 points a tick when he let go. It moves harder only after a bump or a fall. His usual place is 26% of the way across. For nine
tenths of the time he is between 20% and 72%: the far end is the big flings, where he runs ahead and it catches up. Two or more rings are in sight ahead 92% of the time. He is about 80 points tall on a 390 wide phone, a little less at speed
and in the canopy, where the view widens.

## Where this differs from the brief

- **Speed fades above an easy pace**, higher in the canopy and lower by the ground. Without it one good pump lasts the whole race. The first swing lost nothing.
- **The pull only pays near the bottom.** In real physics it pays a little everywhere. Here a mistimed pull gives nothing, so timing is the skill.
- **The rope picks the ring:** the highest level in reach, then the nearest ahead. With one thumb he can't aim, so he chooses by where and when he holds.
- **Kicking a trunk takes him on past it**, not back off it. He is always going forward.
- **The flung flight gets a little hidden help:** let go a touch late and he still goes forward and up, not backwards.
- **Only the river has the hold.** Your race rule gives every crash one. Here a bump, a trip or the pterodactyl costs speed and height instead, because
  a hold in mid-air felt like a second penalty on paper. The pterodactyl can't reach the floor.
- **"The last platform" is the last river bank**, not a branch high up.
- **He leaves the left third on the big flings**, for about a second, because the camera won't jump to keep up.
- **No levels.** One difficulty.
- **Decimals, not whole numbers.** A stamped build needs the whole-number version, and its feel checked again.
- The page deals from 40 proved courses, so that each has a best run to score against and to watch.

## What I am unsure of

- **Whether the drag feels right under a real thumb**, above all pulling and letting go within a third of a second. Try both ways.
- **Whether the best run is too good to score against.** It makes no mistakes, so a master scores about 173, not 190. Scoring against a human-sized best run would fix that.
- **Whether the master is too close to the edge.** The mean is 19.7 to spare, at the top of your 15 to 20, and it varies from 7 to 34 by course.
- **Whether the wheel is readable**: 1.7 to 2 seconds of spinning, and about a tenth of a second in which letting go is right at three turns.
- **Whether the forest floor is too safe.** The beginner spends much of the race there.
- **Whether the Captain could be larger still.** Any bigger and the second ring ahead starts to go out of sight.

## Not checked

- **Nothing on a phone:** not the feel, the thumb, the sound, the frame rate or the heat.
- No person has played it. The tables are made-up players, whose hands are a guess at people's.
- No repo checks were run, because no app file changed.
- No replay, cheating or online play: it is a page on its own.
