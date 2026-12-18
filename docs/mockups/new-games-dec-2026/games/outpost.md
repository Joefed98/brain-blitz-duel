# Outpost (Strategy, new id `outpost`; section 8 lists it as "Bastion")

**Goal:** hold your outpost through every wave by building the right towers in the right places, and firing their specials at the right moment.

## Round 2: what changed

| Joe's ask | What is drawn now |
| --- | --- |
| Darker and lit, in the Strategy group's Joulz style (Gemstone, Coral Pop), not bright cartoon | Redrawn from scratch: a deep violet ground with a faint hex grid, a glowing road channel with light flowing toward the outpost, hex build sockets with lit rims, dark rock clusters with crystal glints, a pink portal, and a tall core crystal as the outpost. Towers are lit crystals (Bolt a gold prism, Frost cyan shards, Mortar an ember dome), told apart by shape as well as colour. Enemies are glowing glass orbs with eyes, like Coral Pop's bubbles (the runner smaller with streaks, the armoured one with a plate band, the flyer winged, the shielded one in a hex shield). |
| One real-time skill beyond Send early | **Tap a tower to fire its special.** Each tower has a cooldown ring round its socket; when the ring is full it glows, and a tap fires it: Bolt **Chain** (strikes the four nearest enemies; 12 s), Frost **Freeze** (holds everything in reach in ice for about 2 s; 15 s), Mortar **Barrage** (three shells on one spot; 18 s). Play 2 shows a Freeze just fired (the pack in ice, that ring empty and refilling); the clip shows Freeze, then Chain ×4. The skill is timing: fire on a full pack, not on one straggler. |
| Real tower choices in the build | The band's three cards show cost and special; Play 1 shows the choice at a socket ("Mortar: splash, cracks armour, misses flyers") with its range ring. Roles: Bolt is fast and single-target but weak against armour; Frost slows and sets up packs; Mortar splashes and cracks armour but cannot hit flyers; shielded orbs need Bolt to pop the shield. No tower beats every wave, so the wave strip decides the build. |
| Same frame as the others | The new shared header (#739) and reveal (#745 B). The world is centred between the header and a control band (tower cards, then Send early). In-world win: the core blazes gold and the road lights. In-world loss: the crystal cracks dark under a red glow, with orbs at the core and the red countdown. |

Pictures: [contact sheet](../../../../screenshots/new-games-dec-2026/outpost-sheet.png). Clip (8 s in wave 6: a tap on a full Frost ring freezes a pack, then a tap on Bolt chains four orbs): [GIF](../../../../screenshots/new-games-dec-2026/clips/outpost.gif), [MP4](../../../../screenshots/new-games-dec-2026/clips/outpost.mp4).

**How it's played.** A winding road crosses the screen from the gate to your outpost. Round the road are build pads. Tap a socket and pick a tower: **Bolt** (quick, long range, one target), **Frost** (slows what it hits) or **Mortar** (slow, splash, cracks armour, cannot hit flyers). Coins buy towers and upgrades. Towers fire on their own; each also has a special on a cooldown ring, fired by tapping the tower when the ring is full (Chain, Freeze, Barrage). A strip at the top shows the next waves (grunts, runners, armoured, flyers) so you can plan. Waves march on their own; press Send early to call the next wave sooner for a bonus. Anything that reaches the outpost costs a heart. Section 8 mentions optional opponent waves for duels; this is solo only.

**Why it's skilful.** Where you build matters more than how much. A Frost tower at a bend feeds a Mortar. The wave strip lets you plan two waves ahead and you can't afford everything, so you choose what to skip. Sending early is a risk against a bonus. The specials add a reflex layer: a Freeze on a full pack at a Mortar's bend is worth far more than one on a lone runner, and a Chain saved for a shielded group beats one spent early.

**How it reaches 200** (arcade standard, `outpostRev` 1):

| Part | Max | How |
| --- | --- | --- |
| Waves held (core) | 110 | a straight line over the waves cleared |
| Outpost intact | 40 | less 10 for each heart lost (four hearts) |
| Coins | 25 | full if you finish with none left unspent beyond the oracle's par |
| Sent early | 25 | share of waves called early without losing a heart |

Specials score nothing by themselves: they pay off through waves held and hearts kept. The plan is that a player who never taps can still reach 200 on Easy, but not on Hard and Expert (the oracle would prove both).

**Fairness.** The road, the pads and every wave (what comes, when, in what order) are dealt from the seed, identical for every player. Towers fire on the fixed 60-tick integer sim with no random hits. The server replays the build log: which socket, which tower, which special was tapped, on which tick. Cooldowns are whole ticks. The oracle plays a full build for every deal and proves 200 is reachable.

**Levels.**

| Level | Waves | Road | Pads | Enemies |
| --- | --- | --- | --- | --- |
| Easy | 6 | one road | 8 | grunts and runners |
| Normal | 8 | one road | 8 | + armoured |
| Hard | 10 | two gates that join | 10 | + flyers that ignore the road |
| Expert | 12 | two gates, a fork | 10 | + shielded, faster waves |

**Id and ownership.** `bastion` is Iron Wall's id, so it can't be reused, and `tower` is Hanoi's. `outpost` is free (checked against the registry). Section 8 says Joe's earlier summary calls this scheduled. I found no draft, PR or doc for a tower-defence game in the repo, so who owns it and whether it is already scheduled needs reconfirming before anyone builds it.

**How close to a game we have: Iron Wall.** Both are "defend the base against waves", so a player will notice. They play differently. In Iron Wall you aim a turret by hand in real time and shoot every tank yourself, so it is an aiming game. In Outpost you build once and the towers fire for you, so it is mostly a planning game. Its reflexes are when to press Send early and when to tap a special: timing on a pack, not aiming. The risk is the shared theme, not the play. Keep: round 2 gives it a clearly different look (a dark, lit map with crystal towers, not a base with a turret).

**The one question.** Does a good layout on one deal teach the next, or does each deal need its own thinking? **Stop if** one fixed tower layout clears every deal at a level, the best bot ignores the wave strip, or firing every special the moment it is ready scores the same as timing it.

**Found while drawing.** (1) The wave strip shows counts only (one chip per wave); a chip with two enemy types didn't fit at 375 px. (2) To make each level's new enemy type visible at the start of a round, the level pictures show wave 2 with the new type on the map, earlier than the real ramp. (3) Round 1 showed only a planning game; round 2 adds the tapped specials. (4) The specials are the main new tuning risk: if Freeze is too strong, every run becomes 'freeze at the bend'. The oracle should find at least two different special timings that reach 200 on Hard.
