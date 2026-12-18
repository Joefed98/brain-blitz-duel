# Outpost (Strategy, new id `outpost`; section 8 lists it as "Bastion")

**Goal:** hold your outpost through every wave by building the right towers in the right places, upgrading them down the right path, and firing their specials at the right moment.

Pictures: [contact sheet](../../../../screenshots/new-games-dec-2026/outpost-sheet.png) (round 2 beside round 3 at both sizes). Clip, round 3 (8 s of Blender frames in wave 6: a tap on a full Frost ring freezes a pack, then the Arc Bolt's Chain hits six at once): [GIF](../../../../screenshots/new-games-dec-2026/clips/outpost.gif), [MP4](../../../../screenshots/new-games-dec-2026/clips/outpost.mp4). Round 2's clip: [GIF](../../../../screenshots/new-games-dec-2026/clips/round-2/outpost.gif).

## Round 3: premium pass

**Look: a real 3D diorama.** The map is now a lit slab of violet rock seen at an angle (about 50 to 60 degrees down, turned 5 degrees so its right side shows), rendered in Blender's Cycles by [`src/3d/outpost.py`](../src/3d/outpost.py). In the app the 3D engine draws the same models live with three.js (`docs/three-engine.md`); the stills and clip frames stand for that.

- **The slab:** bevelled stone with banded strata on its sides and a thin lit inlay round the top edge, on a darker shelf. Behind it a dark void with a faint violet nebula and a few floating rock islands with crystal tips, lit from behind by a violet-blue rim light, so the slab's edges and every crystal catch a highlight.
- **The road:** a dark glossy channel with slim lit edges, a soft violet glow down its middle and light flowing toward the core (it moves in the clip). It turns gold on the win.
- **Towers:** crystals on hex plinths with gold trim, each with its own light, so the slab round a tower is tinted gold (Bolt), cyan (Frost) or ember (Mortar). A tower whose special is ready glows brighter. Shapes still tell them apart without colour: a tall four-sided prism, a cluster of three shards, a dark dome with an ember orb.
- **Enemies:** glass orbs glowing from a coloured core, with eyes facing the camera; the armoured orb wears a metal band, the flyer has wings and floats with a shadow under it, the shielded orb sits in a glass shell. A frozen orb is held in a faceted ice shell.
- **The core:** a tall crystal and four side shards on a two-step dais with gold trim, lighting the front of the slab. **Win:** it turns gold, three gold halos float round it, gold motes rise, the road runs gold. **Loss:** the crystal snaps (the top lies on the dais), smoke rises, a red light takes over and the whole scene dims.
- **Portals:** a lit pink ring standing on a plinth at each gate.
- A bloom pass (done in numpy after the render, as an UnrealBloom pass would in three.js) gives the crystals, road and orb cores their soft glow.
- **The HUD is projected from the same camera.** One block of numbers in the page (`3D-SCENE`: the camera, the slab, the roads, the sockets, the towers, the orbs and the clip's sim) is read by both the Blender script (through node) and the page. The cooldown rings, health bars, tap targets, lightning and hearts are drawn in SVG with the same pinhole maths as Blender's camera, so they sit on the render. The camera is fitted per field size: the slab fills the width and sits on the field's bottom, and the camera tilts down further on taller fields.

**Mechanic: upgrades that branch.** *Verdict: keep.* At wave 2 or later, hold a tower (0.3 s) and the build tray turns into its two upgrade paths; pick one (it's permanent). Bolt: **Arc** (Chain hits 6, not 4) or **Lance** (pierces armour, about double damage to armoured orbs). Frost: **Glacier** (Freeze lasts longer and reaches further) or **Shatter** (frozen orbs take double damage). Mortar: **Cluster** (wider splash) or **Skyburst** (can hit flyers). An upgraded tower stands on a second gold-trimmed tier and gets a small extra piece (Lance a gold ring, Arc three small orbiting prisms, Glacier a ring of ice spikes, Shatter jagged shards, Cluster three embers), plus a "II" badge on its ring. Play 1 shows it: a Bolt held, the tray showing Arc and Lance, and the call-out "armour in wave 4: Lance pierces it" because the wave strip shows four armoured orbs next. The clip uses an Arc Bolt (Chain ×6) and a Glacier Frost. Why it helps: the wave strip now asks two questions (where to build, and which way to grow), and the answers differ by deal and by level (Skyburst matters only once flyers arrive on Hard). It adds a decision per tower, not per second, so the game stays calm. The risk is balance: if one path is always right (say Lance), the fork is fake. The oracle should find 200 runs that use each path at least once across a level's deals, or the weaker path is changed. I didn't use route-blocking rocks: on Easy and Normal there is only one road, so they would only matter on Expert's fork, and blocking a fork turns Outpost into a maze builder, which is a different game.

**Controls: one thumb.** *Controlled by: one thumb. Tap a socket, then pick a tower in the tray; tap a glowing tower to fire its special; hold a tower to open its upgrades in the tray; Send early is the wide bar at the bottom.*

- Every socket and tower answers a **48 px** circle round its middle (drawn dashed in the start picture). The camera fit keeps sockets at least 1.8 m apart on the slab, which is at least **52 px** between centres at 375 × 667 and **64 px** at 390 × 844, so the circles never overlap even at the far side of the angled view.
- Tray cards are a third of the width and 66 px (375) or 82 px (390) tall; Send early is 44 px tall and full width.
- Nothing you need to read sits under the thumb: tower costs and paths are in the tray below, the call-out and the FREEZE / CHAIN words sit above the tower, the hearts float above the core, and the wave strip is at the top. Start draws a ghost thumb on a socket; Play 1 draws it holding a Bolt with the hold ring filling.
- One-handed: the band and the front two-thirds of the slab are in easy reach. The back row (near the portal) is a stretch on 390 × 844 held in one hand; it is where the road starts, so you build there less often, but specials on back towers may need a second hand or a shuffle. I haven't found a fix that keeps the full map on screen.

**Does it look premium now?** *Nearly.* The slab, the lit crystals with real light spill, the glass orbs and the gold win read as a proper 3D diorama, and clearly beat round 2's flat map. What's still missing: the towers are small at 375 × 667 (about 20 to 25 px tall), so their crystal shapes don't show their quality until 390; the far band above the slab on tall fields is just dark sky; and real juice (screen shake, hit sparks in 3D, a camera push-in on the win) is only hinted at. A three.js build would add those live.

## Round 2 (kept short)

Round 2 redrew the map dark and lit like Gemstone and Coral Pop (a violet ground, glowing road, hex sockets, crystal towers, glass orbs, the core crystal), added the tapped specials on cooldown rings (Bolt Chain, Frost Freeze, Mortar Barrage), made the tower choices real (the wave strip decides the build; no tower beats every wave), and moved to the shared header (#739), reveal (#745 B) and band. Round 3 keeps all of that.

**How it's played.** A winding road crosses the screen from the gate to your outpost. Round the road are build pads. Tap a socket and pick a tower: **Bolt** (quick, long range, one target), **Frost** (slows what it hits) or **Mortar** (slow, splash, cracks armour, cannot hit flyers). Coins buy towers and upgrades. Towers fire on their own; each also has a special on a cooldown ring, fired by tapping the tower when the ring is full (Chain, Freeze, Barrage). Hold a tower to upgrade it down one of two paths, chosen in the tray. A strip at the top shows the next waves (grunts, runners, armoured, flyers) so you can plan. Waves march on their own; press Send early to call the next wave sooner for a bonus. Anything that reaches the outpost costs a heart. Section 8 mentions optional opponent waves for duels; this is solo only.

**Why it's skilful.** Where you build matters more than how much. A Frost tower at a bend feeds a Mortar. The wave strip lets you plan two waves ahead and you can't afford everything, so you choose what to skip. Sending early is a risk against a bonus. The specials add a reflex layer: a Freeze on a full pack at a Mortar's bend is worth far more than one on a lone runner, and a Chain saved for a shielded group beats one spent early.

**How it reaches 200** (arcade standard, `outpostRev` 1):

| Part | Max | How |
| --- | --- | --- |
| Waves held (core) | 110 | a straight line over the waves cleared |
| Outpost intact | 40 | less 10 for each heart lost (four hearts) |
| Coins | 25 | full if you finish with none left unspent beyond the oracle's par |
| Sent early | 25 | share of waves called early without losing a heart |

Specials score nothing by themselves: they pay off through waves held and hearts kept. The plan is that a player who never taps can still reach 200 on Easy, but not on Hard and Expert (the oracle would prove both).

**Fairness.** The road, the pads and every wave (what comes, when, in what order) are dealt from the seed, identical for every player. Towers fire on the fixed 60-tick integer sim with no random hits. The server replays the build log: which socket, which tower, which upgrade path, which special was tapped, on which tick. Cooldowns are whole ticks. The oracle plays a full build for every deal and proves 200 is reachable.

**Upgrades in the score.** Upgrades cost coins, so they show up only through the Coins part and through waves held and hearts kept; the oracle's par for coins includes the upgrades its best build buys. `outpostRev` 1 deals the upgrade costs with the waves, so every player sees the same prices.

**Levels.**

| Level | Waves | Road | Pads | Enemies |
| --- | --- | --- | --- | --- |
| Easy | 6 | one road | 8 | grunts and runners |
| Normal | 8 | one road | 8 | + armoured |
| Hard | 10 | two gates that join | 10 | + flyers that ignore the road |
| Expert | 12 | two gates, a fork | 10 | + shielded, faster waves |

**Id and ownership.** `bastion` is Iron Wall's id, so it can't be reused, and `tower` is Hanoi's. `outpost` is free (checked against the registry). Section 8 says Joe's earlier summary calls this scheduled. I found no draft, PR or doc for a tower-defence game in the repo, so who owns it and whether it is already scheduled needs reconfirming before anyone builds it.

**How close to a game we have: Iron Wall.** Both are "defend the base against waves", so a player will notice. They play differently. In Iron Wall you aim a turret by hand in real time and shoot every tank yourself, so it is an aiming game. In Outpost you build once and the towers fire for you, so it is mostly a planning game. Its reflexes are when to press Send early and when to tap a special: timing on a pack, not aiming. The risk is the shared theme, not the play. Keep: round 3 makes the difference plainer still (a lit 3D diorama with crystal towers, not a base with a turret).

**Found while drawing.** (1) The wave strip shows counts only (one chip per wave); a chip with two enemy types didn't fit at 375 px. (2) To make each level's new enemy type visible at the start of a round, the level pictures show wave 2 with the new type on the map, earlier than the real ramp. (3) Round 1 showed only a planning game; round 2 added the tapped specials; round 3 adds branching upgrades. (4) The specials are the main new tuning risk: if Freeze is too strong, every run becomes 'freeze at the bend'. The oracle should find at least two different special timings that reach 200 on Hard. (5) Round 3: hold-to-upgrade and tap-to-fire share a target. A tap on a ready tower always fires; a hold never fires. A player who wants to upgrade a ready tower must hold, so the tray never fires a special by surprise. (6) The 3D map is a fixed slab, so the roads were redrawn with fewer switchbacks than round 2 (the angled view needs wider gaps between road legs for the sockets).

**The one question.** Does a good layout on one deal teach the next, or does each deal need its own thinking? **Stop if** one fixed tower layout clears every deal at a level, the best bot ignores the wave strip, firing every special the moment it is ready scores the same as timing it, or one upgrade path is always the right one.
