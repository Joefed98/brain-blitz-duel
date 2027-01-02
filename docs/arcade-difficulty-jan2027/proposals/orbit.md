# Orbit: passing a planet makes you faster (a proposal, not built)

**What still pays without skill.** "Tap as soon as the rocket points at the next planet" scores 157 to 173 on Easy, 142 to 154 on Normal, 136 to 152 on Hard and 112 to 116 on Expert. Our good player makes 148, 150, 136 and 128. The bar is 100 on Normal and 40 under the good player. Today (orbitRev 22) the rule is level with good play; only the master (200) is clear of it.

**What tuning was tried (Normal, 6 to 8 deals each, best rule / good player).**

| Lever | Best pointing rule | Good | Gap |
|---|---:|---:|---:|
| Today | 142 to 154 | 144 | none |
| A weak launch three times slower, the rest as now | 103 | 105 | 2 |
| Weak launches slow, full ones much faster, a quicker charge | 138 | 146 | 8 |
| The review's quick charge (70 ticks) and long reach | 200 | 200 | none |
| A lost flight costs 2 s, not 0.4 | 136 | 140 | 4 |
| A catch near the middle turns and charges far faster | 143 | 144 | 1 |
| Weak launches slow, strong fast, a lost flight 1.5 s | 143 | 165 | 22 |
| All of them together | 114 | 139 | 25 |

The last one also takes the beginner from 92 to 70, so it is not worth having. I left orbitRev 22 as it is.

**Why.** Whoever goes to the next planet by the first good line is already playing nearly as fast as the game allows. A good player passes only one or two planets in a race, and a pass saves about a second. Nothing else in the race asks for a choice.

**The one change.** A planet passed without stopping makes the rocket faster, and it stays faster. Each pass lights one of four lights on its tail: 60 % more speed and charge a light. A crash or a lost flight puts one light out.

**What the player sees and does** (orbit.svg beside this page). The dots already show where this launch goes. They turn gold when it would pass a planet, and the planet it would reach lights up. Waiting for the charge is then a choice you can see: go now to the next planet, or hold on for the one after and be quicker for the rest of the race. "PASSED 1" by the rocket, a light on its tail, a longer flame.

**The smallest version.** One number in the race (the lights), the gold dots, the four lights and the word. Courses, planets, belts, moons, black holes, clock and the scoring stay. Flights and charge are slowed to fit, and the 128 courses are proved again (most of a day of computer time, mostly Expert).

**What it should score on Normal.** A rough version, measured on 16 deals with two sets of hands:

| | Today | With the lights (rough) |
|---|---:|---:|
| Tap when it points at the next planet | 142 to 154 | 104 |
| Beginner | 93 | 84 |
| Good | 150 (137 with the second hands) | 140 (124) |
| Master | 200, 22 s to spare | 200, 25 to 32 s to spare |

So the gap is 36 with one set of hands and 20 with the other, from nothing today, and the master still has too long in hand. The computer's good player only looks past the next planet on 45 of 100 launches; somebody who knows a pass is worth it would look more often. Tuned, I expect the rule at 90 to 100, beginner 80 to 95, good 140 to 155, master 185 to 200.

**The risk.** It snowballs: an early pass decides a lot, so scores spread more from race to race (the good player's ran from 105 to 200). A quicker rocket is also harder to launch well, which a good player feels as excitement and a beginner may not. And one sentence still does well: "tap when the dots reach any planet further on" made 164 in the rough version and makes 167 to 189 today. I count that as playing the game (it needs the road read and the tap timed), but Joe may not.
