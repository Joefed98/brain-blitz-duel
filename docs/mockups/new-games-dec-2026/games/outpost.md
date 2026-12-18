# Outpost (Strategy, new id `outpost`; section 8 lists it as "Bastion")

**Goal:** hold your outpost through every wave by building the right towers in the right places.

**How it's played.** A winding road crosses the screen from the gate to your outpost. Round the road are build pads. Tap a pad and pick a tower: **Bolt** (quick, long range), **Frost** (slows what it hits) or **Mortar** (slow, splash). Coins buy towers and upgrades. A strip at the top shows the next waves (grunts, runners, armoured, flyers) so you can plan. Waves march on their own; press Send early to call the next wave sooner for a bonus. Anything that reaches the outpost costs a heart. Section 8 mentions optional opponent waves for duels; this is solo only.

**Why it's skilful.** Where you build matters more than how much. A Frost tower at a bend feeds a Mortar. The wave strip lets you plan two waves ahead and you can't afford everything, so you choose what to skip. Sending early is a risk against a bonus.

**How it reaches 200** (arcade standard, `outpostRev` 1):

| Part | Max | How |
| --- | --- | --- |
| Waves held (core) | 110 | a straight line over the waves cleared |
| Outpost intact | 40 | less 10 for each heart lost (four hearts) |
| Coins | 25 | full if you finish with none left unspent beyond the oracle's par |
| Sent early | 25 | share of waves called early without losing a heart |

**Fairness.** The road, the pads and every wave (what comes, when, in what order) are dealt from the seed, identical for every player. Towers fire on the fixed 60-tick integer sim with no random hits. The server replays the build log: which pad, which tower, on which tick. The oracle plays a full build for every deal and proves 200 is reachable.

**Levels.**

| Level | Waves | Road | Pads | Enemies |
| --- | --- | --- | --- | --- |
| Easy | 6 | one road | 8 | grunts and runners |
| Normal | 8 | one road | 8 | + armoured |
| Hard | 10 | two gates that join | 10 | + flyers that ignore the road |
| Expert | 12 | two gates, a fork | 10 | + shielded, faster waves |

**Id and ownership.** `bastion` is Iron Wall's id, so it can't be reused, and `tower` is Hanoi's. `outpost` is free (checked against the registry). Section 8 says Joe's earlier summary calls this scheduled. I found no draft, PR or doc for a tower-defence game in the repo, so who owns it and whether it is already scheduled needs reconfirming before anyone builds it.

**How close to a game we have: Iron Wall.** Both are "defend the base against waves", so a player will notice. They play differently. In Iron Wall you aim a turret by hand in real time and shoot every tank yourself, so it is an aiming game. In Outpost you build once and the towers fire for you, so it is a planning game, and the only reflex is when to press Send early. The risk is the shared theme, not the play. Keep, but give it a clearly different look: a road and pads on a map, not a base with a turret.

**The one question.** Does a good layout on one deal teach the next, or does each deal need its own thinking? **Stop if** one fixed tower layout clears every deal at a level, or the best bot ignores the wave strip.

**Found while drawing.** (1) The wave strip shows counts only (one chip per wave); a chip with two enemy types didn't fit at 375 px. (2) To make each level's new enemy type visible at the start of a round, the level pictures show wave 2 with the new type on the map, earlier than the real ramp. (3) The pictures show only a planning game; the one moment of real-time tension is Send early, so the build will need real choices between towers to stay interesting.
