# Vertigo (Action, `vertigo`)

**Goal:** the ball runs forward on its own down a course hung high above the clouds. Steer it and hop it to the finish gate without falling off.

Clip (8 s of play on Normal): [vertigo.gif](../../../../screenshots/new-games-dec-2026/clips/vertigo.gif) · [vertigo.mp4](../../../../screenshots/new-games-dec-2026/clips/vertigo.mp4) · [contact sheet](../../../../screenshots/new-games-dec-2026/vertigo-sheet.png)

## Round 2: what changed

| Joe's ask | What is drawn now |
| --- | --- |
| It must not feel like Tilt | The ball never stops and never goes where you tilt it. There is no maze, no route to find and no world to turn. You only steer across the deck and hop. Checkpoints, the ghost ball, hammers and tilting ramps are gone. |
| Auto-forward running, steer and hop only | The control band has two controls: a drag pad to steer and a gold **Hop** button. The clip shows the pad's thumb moving and Hop lighting up when it is used. |
| Camera behind the ball | A chase camera follows the ball through every turn. The course is laid out from a bending heading, so turns curve away into the distance and the view banks into them. |
| Track pieces: gaps, narrow bridges, turns, falling tiles, speed lines | Decks (straight and turning), gaps with a hazard edge before them, narrow **glass bridges** you can see the clouds through, **weak tiles** that wobble one beat ahead and then drop, **platforms sliding** across a gap, boost strips on the edges, and speed lines that build up with speed. |
| Win in-world | The ball goes through the finish gate. The deck lights gold and fireworks go off over the gate. |
| Loss in-world | The ball runs wide on the glass bridge's turn and drops into the clouds. The red mark on the edge shows where it went over, and the course carries on without it. |
| Levels: speed, gaps, narrower track, moving pieces | Easy is slow and wide. Normal adds gaps and weak tiles. Hard adds narrow glass bridges in turns and sliding platforms. Expert is the fastest and narrowest, with crumbling tiles in a turn and long gaps. |
| New header (#739) and reveal (#745 B) | The header ring shows how much of the course is left. Red digits count the seconds to the gate in the last 10 (Play 2 shows 3). The reveal unrolls the course into three columns and marks your line, every hop and every gem. |

## How it's played

The ball rolls forward by itself and speeds up as the run goes on. **Drag** the pad to steer across the deck. **Tap Hop** to jump a gap, or to hop from a crumbling tile onto a sound one. Gems sit on the inside line of each turn, along the edge boost strips, and in an arc over each gap, so you only get those by hopping at the right moment. If the ball falls off, the run ends: it is a single run to the gate.

**Why it's skilful.** It is reading at speed. You choose a line through each turn (the inside line has the gems, the edge has the drop), time each hop against a gap or a moving platform, and read which tiles are wobbling a beat before they go. The edge boost strips make you finish sooner, but they keep you one steer away from falling.

## How it reaches 200 (arcade standard, `vertigoRev` 1)

| Part | Max | How |
| --- | --- | --- |
| Course (core) | 120 | a straight line over the distance reached, full at the finish gate |
| Gems | 40 | share of the course's gems taken |
| Pace | 40 | only if you finish: full at the oracle's par time (boost strips ridden), down to 0 at the plain-speed time |

Pictures: the win is 120 + 38 + 34 = 192. The loss falls at 58 % of the course: 70 + 14 = 84 (no pace without a finish). No input scores 0; any played run scores at least 1.

**Fairness.** Everything is dealt from the seed and is the same for every player: the pieces, the turns, which tiles are weak, the platforms' timing and the gems. Weak tiles are placed so that a sound column always runs through. The ball runs on the fixed 60-tick integer sim, and the server replays the steering and hop log. The oracle proves that every deal can reach 200.

## Levels

| Level | Speed | Deck | Pieces |
| --- | --- | --- | --- |
| Easy | slow (×1.0) | wide | gentle turns, short gaps, a wide glass bridge, few weak tiles, nothing moving |
| Normal | ×1.1 | medium | + longer gaps, weak tiles, one sliding platform, a glass bridge in a turn |
| Hard | ×1.2 | narrow | + glass bridges in tighter turns, sliding platforms over gaps |
| Expert | ×1.4 | narrowest | + crumbling tiles in turns, long gaps, two sliding platforms |

## Honest verdict: does it still read as "roll a ball"?

**It no longer plays like Tilt. But at a glance it still reads as "a ball rolling down a track".** Tilt is a top-down disc maze: you turn the whole board and work out a route. Nothing in Vertigo works like that now. There is no route to find and nothing to stop or turn round. It is a forward runner where the skill is line choice and timing at speed. On play, it is its own game next to Tilt.

Two honest warnings, though:
1. **The look is still a ball.** In a still picture, someone who knows Tilt will see "the gold ball game again". If Joe's worry is that first impression, swapping the ball for something else (a spark, a puck or a little craft) would fix it without changing the play.
2. **The new closest game is not Tilt but the retired Rooftop Run** (a three-lane perspective runner with jumps), and to a lesser degree the retired Swerve. Vertigo differs because it steers freely rather than in lanes, the danger is the edge rather than obstacles, and it has turns, gaps and falling tiles. Still, an auto-runner has been tried in this app before and retired. The genre is also well known on phones (Slope, Rolling Sky).

**Recommendation: keep it for one playable test, not as a commitment.** The auto-runner does make it its own game against Tilt, but the first look and the Rooftop Run history make it a weaker bet than The Divide or Gold Rush.

## Found while drawing

1. The chase camera has to turn with the track (it looks a little ahead into each turn) and bank a few degrees. Without that, a turn on a still picture reads as the track sliding sideways rather than the ball turning.
2. Weak tiles need their tell one beat ahead (amber edge, red crack, wobble), or a fall feels unfair at speed.
3. A top-down map of the course came out tall and thin on the reveal, because runner courses are long. Unrolling it into three straight columns shows your line across the deck far more clearly.
4. At 375×667 the reveal's title has room for about 9 letters beside a three-digit score, so it says "Finished". The breakdown is in the info row.
5. Soft spot: in the loss picture the falling ball is small (it is a few metres away and dropping). The red edge mark and the dashed path carry the story. A closer drop camera would make it bigger.

## The one question and a stop rule

**The one question:** does steering and hopping at speed feel like a new skill, or like "Rooftop Run with a ball"? **Stop if** testers call it Tilt or Rooftop Run again after one round, or if the bots show that one safe middle line with fixed hop timings scores near 200 on every deal (no reading needed).
