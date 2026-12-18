# Air Strike (Sports, `airstrike`)

**Goal:** score goals at air hockey past barriers, and hit the aim pads on the way.

**How it's played.** An air hockey table fills the portrait screen. Drag your mallet in your half and hit the puck. It bounces off the rails and the barriers. Score in the goal slot at the top; the puck then serves again from your half. A run is four setups of 15 s, each a different barrier or aim challenge:
- **Pillars**: round blocks in the middle, so you bank the puck round them.
- **Sliding wall**: a barrier crosses the goal's mouth on a fixed beat.
- **Shield**: a wall shields the goal; only side banks get through.
- **Pads**: lit pads sit on the rails; hit one first and the next goal counts double.

In solo play there is no opponent. In a later live duel the puck would be shared; that part is not drawn here.

**Why it's skilful.** Angle and power come from how you swing the mallet. You read the barrier's beat, pick a bank, and time the hit. A hard hit is faster but harder to aim.

**How it reaches 200** (arcade standard, `airstrikeRev` 1):

| Part | Max | How |
| --- | --- | --- |
| Goals (core) | 120 | a straight line over the goals, full at 16 |
| Aim pads | 40 | share of the pads hit before a goal |
| Streak | 25 | the longest run of serves that all score, full at 8 |
| Clean | 15 | less 5 for each puck that gets past your back line |

**Fairness.** The four setups, the barrier beats and the pad positions are dealt from the seed, identical for every player. The puck and mallet run on the fixed 60-tick integer sim; the server replays the mallet's path. Nothing aims at the player. Every deal is proved to reach 200 by the oracle (a bot that finds a goal for every serve).

**Levels.**

| Level | Goal width | Barriers | Pads | Pucks |
| --- | --- | --- | --- | --- |
| Easy | wide | still pillars | 2 | 1 |
| Normal | medium | pillars and a slow wall | 3 | 1 |
| Hard | narrow | + shield | 4 | 1 |
| Expert | narrow | all moving, faster beat | 4 | 2 at once in the last setup |

**How close to a game we have.** In Sports the near ones are **Crazy Golf** and **Cue Ball** (bank a shot round obstacles), but those are one stroke and wait. Air Strike is real time, with a mallet you keep moving and a puck that keeps coming back, so it is closer to **Rally** (Retro, a paddle and a ball). Plainly: the barrier and aim setups are what keep it apart from Rally, and the solo version is less proven than the live one. Keep for a test. **The name** does not say air hockey and reads as military. I would rename it (for example Puck Rush or Air Hockey Rush) before anything ships.

**The one question.** Is a solo puck against barriers fun for 60 s with no opponent? **Stop if** the bots at equal skill score very differently run to run (luck in the bounces), or a single corner bank scores on every setup.

**Found while drawing.** (1) The loss run card covers the bottom 143 px, so the lost pucks and the red goal slot at the foot are hidden; the red glow rises above the card instead. (2) Aim pads are drawn in every setup, because the pill counts them throughout, although the table above says only the pads setup has them. One of the two needs to change. (3) A faint "AIR HOCKEY" decal on the table is a patch for the name, which doesn't say what the game is.
