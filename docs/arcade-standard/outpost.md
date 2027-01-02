# Outpost on the arcade scoring standard

Rooms deal `outpostRev` 3 since 2 Jan 2027: the forked valleys ("outpostRev 3" at the foot of this page). `outpostRev` 2, The
Crossing (22 Dec 2026), is above it, and what follows down to there is `outpostRev` 1. Stored rounds still replay on both.

**Outpost** (`outpost`, `outpostRev` 1, Dec 2026; Strategy) is a tower defence on a lit violet-rock diorama, built to
Joe's signed round-4 mockup (#752: `docs/mockups/new-games-dec-2026/games/outpost.md`, the page `src/pages/outpost.js`
and its 3D-SCENE numbers, the Blender scene `src/3d/outpost.py`; signed 19 Dec 2026). A new id: it reuses no retired
tower-defence id (`bastion` is Iron Wall, `tower` is Hanoi). Born on the standard: there is no older stamp. Sim
`src/lib/arcade/outpost.ts`, the maps `outpostMap.data.ts` (built by `scripts/outpost-map-build.ts` from the mockup's
layout through its camera), scene numbers and the camera `outpostScene.ts`, the shared models `outpostModel.ts`, 2D art
(the fallback, the overlay and the reveal) `outpost.renderer.ts`, 3D view `src/lib/three/games/outpost3d.ts`, stage
`src/puzzles/outpost.tsx`, replay `replayOutpostRun(seed, raw, rev, level)`, checks `scripts/outpost-check.ts` and
`scripts/three-outpost-check.ts`, oracle `scripts/outpost-oracle.ts`.

## Rules (outpostRev 1)

- Up to 120 s (7,200 ticks; 123 s round clock), or until the last wave's last orb is gone (held) or the fourth heart is
  lost (fallen). Ground units: `OP_U` = 1,024 sim units to the mockup's metre; every position and distance is an
  integer.
- **One input kind** (k1), `a` the action: 1 build (`b` the socket, `c` the tower), 2 upgrade (`b` the socket, `c` the
  path), 3 special (`b` the socket), 4 Send early. A refused input (too few coins, a built socket, an upgrade before
  wave 2 or a second one, a special before its ring is full or before the first wave, Send early with no wave left)
  changes nothing but the refusal count.
- **Towers** (60 / 75 / 90 coins): **Bolt** (range 2.2 m, a shot every 0.5 s, 10 damage, 3 to armour), **Frost** (1.8 m,
  3 damage every 0.5 s to every orb in range, and every orb in its range without a shield moves at 55 %), **Mortar**
  (2.0 m, every 1.5 s, a shell that lands 0.5 s later for 22 splash damage over 0.65 m; cannot hit flyers). Towers fire
  on their own; the Bolt and the Mortar at the orb in range nearest the core.
- **Specials**, on a cooldown ring (Bolt 12 s, Frost 15 s, Mortar 18 s), fired by a tap on a full ring: **Chain**
  (60 damage to the 4 nearest orbs within 1.3 × range, through armour), **Freeze** (holds every orb within 1.4 × range
  still for 2.2 s), **Barrage** (40 damage over 1.0 m round the densest pack in range).
- **Upgrades** from wave 2 (80 / 90 / 100 coins), one a tower, by a 0.3 s hold on it and a pick in the tray:
  Bolt **Arc** (Chain hits 6) or **Lance** (7 damage to armour); Frost **Glacier** (Freeze 1.7 × range, 3.5 s) or
  **Shatter** (frozen orbs take double); Mortar **Cluster** (splash 1.0 m, Barrage 1.4 m) or **Skyburst** (hits flyers).
- **Orbs**: grunt, runner (fast, frail), armoured (slow, tough, 3 damage from a plain Bolt), flyer (flies its own line
  straight to the core, out of the Mortar's reach) and shielded (a shield that takes damage first). Health rises each
  wave by the level's ramp. Destroying an orb pays 5–10 coins.
- **Spacing**: orbs keep 0.8 m apart centre to centre (`OP_ORB_GAP`, the mockup's spacing), so a pack never overlaps
  or heaps up, even under Frost or Freeze. In each lane (one path; Expert's fork stem shared by two paths; Hard's and
  Expert's joined tail into the core) an orb stops a gap behind the orb ahead, along the road and straight across any
  bend in the road ahead; at a join whichever orb reaches it first goes first; a waiting orb leaves its gate only when
  the gate is clear; a slowed or frozen orb holds the column behind it. No orb passes another. Over the oracle's runs
  the closest two orbs of a kind ever stand is 0.79 m (a chord across a bend).
- **Waves** march on their own (the first after 6 s); **Send early** calls the next one now for +20 coins. The wave
  strip shows the next three waves. Anything that reaches the core costs a heart (four).
- **The deal** (`opDeal`, from the room seed and the level): each wave's order and gates (Hard and Expert have a second
  portal; Expert's road forks), drawn again (up to 24 times; about 1.0 draws on average) until one of the oracle's 80
  build plans holds every wave with four hearts and every wave from the second called early, so every deal at every
  level can reach 200. The coins that run ends with are the deal's par.
- **Controls**: tap a socket, then a tower in the tray; tap a glowing tower to fire its special; hold a tower 0.3 s to
  open its two paths in the tray; Send early is the wide bar. Computer: 1 / 2 / 3 pick, Space or Enter sends early,
  Escape clears.

## Levels (outpostRev 1: OP_LEVEL_RULES)

| Level | Waves | Gates | Sockets | Health rise a wave | Pace | Coins | New |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Easy | 6 | 1 | 8 | 30 % | 100 % | 150 | grunts and runners only |
| Normal | 8 | 1 | 8 | 30 % | 180 % | 150 | armoured |
| Hard | 10 | 2 | 10 | 15 % | 180 % | 170 | flyers, a second portal |
| Expert | 12 | 2 | 10 | 20 % | 160 % | 190 | shielded orbs, the fork |

## Parts (200 in all)

| Part | Max | How it pays |
| --- | ---: | --- |
| Waves held (core) | 110 | `stdLine(110, held, waves)`: waves whose every orb was destroyed |
| Outpost intact | 40 | 40 less 10 for each heart lost |
| Coins | 25 | a held outpost only: full with no more coins unspent than the deal's par, none at 150 over it |
| Sent early | 25 | `stdLine(25, early and held, waves − 1)` |

Specials score nothing by themselves; they pay through waves held and hearts kept. No input scores 0; any played run at
least 1. The oracle scores exactly 200 through the server replay at every level (outpost-check: 48 seeds a level, 200 at
full depth).

## The design page's plans and stop rules (what the oracle found)

- **Taps**: the page plans that a player who never taps a special can reach 200 on Easy but not on Hard or Expert.
  outpost-check proves both on the sampled deals (every Easy deal sampled has a no-tap 200; no Hard or Expert deal
  sampled has one, over all 80 of the oracle's plans with specials switched off). With the 0.8 m spacing (Joe's
  review, 19 Dec 2026) a column moves at its slowest orb's pace and a Frost or Freeze holds the whole column, so the
  paces and health rises were tuned again: Normal pace 100 → 180 % and rise 65 → 30 %, Hard 100 → 180 % and 35 → 15 %,
  Expert 115 → 160 % and 25 → 20 % (Easy unchanged). At the old paces the column could not clear the gates in 120 s
  (no Normal deal proved); at a Hard rise of 10 %, 2 of 6 tuning deals had a no-tap 200, and at an Expert rise of 15 %, 2 of
  outpost-check's 24 full-depth Expert deals did.
- **Upgrade paths**: every one of the six paths is in some deal's 200 run at every level (outpost-check prints the
  counts). Across 48 seeds a level (after the spacing retune): Easy Arc 10, Lance 10, Glacier 3, Shatter 6,
  Cluster 3, Skyburst 3; Normal 36, 12, 16, 8, 17, 6; Hard 35, 13, 36, 12, 36, 12; Expert 33, 15, 24, 24, 30, 18. None
  never wins.
- **Stop rules** (the page's: one fixed layout clears every deal, the best bot ignores the strip, firing specials at once
  scores the same as timing them, one path always right). From the tuning grids (5 seeds a cell): upgrades add little
  (plans that never upgrade win about as often as plans that do, at every level); no one path is always right (the
  path pairings win at much the same rate); the oracle fires each special when its area holds 3 orbs, then 2, and
  firing the moment a ring fills wins about as often; a handful of fixed layouts clear most deals at a level. These are
  findings for Joe, not changed here.

## Look

The signed round-4 look: violet rock past every edge (no slab, no dark band) inside the field's inset rounded card
(a thin violet border, gold once held, red once fallen), purple lightning glowing in the rock (gold when held, red when
fallen), dark boulders and cyan or violet crystal spires scattered off the roads, sockets, core and gates (the
mockup's placement rule, `opProps`), the wide lavender tube road with its dark channel's soft inner glow, the high three-quarter camera (pitch 58°,
lens 45 mm), towers about twice round 3's size, the core on its two-step dais, glass orbs, the gold win (gold road,
halos, motes) and the red snapped-crystal loss. The 3D view (three.js, behind the per-game switch `THREE_ENGINE_GAMES`,
off by default) and the 2D fallback draw the same models (`outpostModel.ts`, the Blender script's shapes, generated in
code rather than loaded from a .glb) through one camera (`opFieldCamera`), so the rings, bars, hearts and 48 px tap
circles sit on either. three-outpost-check proves the projection, the bounds rule (orbs, towers, the core and portals
within 2 px of the sim's), the tap circles (none touching, at every level, size and build mix) and that the view only
observes.

# outpostRev 2: The Crossing (22 Dec 2026)

Stage 1 of `docs/gameplay/games/outpost.md`: one map, stronger upgrade paths, scored early waves. Spiral Canyon, Twin Peaks
and The Labyrinth are Stage 2 and are not built. The look is unchanged; the Arc's jumps are a plain line. Rules and every Trial
value: `src/lib/arcade/outpostCrossing.ts` (`OP_X`, `OP_X_LEVELS`, `OP_X_THEMES`); the sim stays `outpost.ts`, routed by the
stamp. The map is built by `scripts/outpost-crossing-build.ts`. Pin: `outpostPreCrossing`.

## The map and the deal

- **Two roads** from two gates meet at a junction and run on to the core as one. Cover the junction, or wear enemies down on
  each road. **Expert** adds a branch off the east road that misses the junction. Flyers (Hard and Expert) cut straight across.
- **Sockets**: four predetermined sets a level (7 sockets at Easy and Normal, 8 at Hard and Expert), one dealt to everyone in
  the room. No two 48 px tap circles touch.
- **Waves**: every wave has a theme (march, swarm, rush, armoured column, flight, shield wall, siege). A deal has a lead theme,
  shown from wave 2, and a second; about half its waves are the lead's and a quarter the second's. The strip shows the next
  three waves, always, as before.

| Level | Waves | Enemies | Roads | Gap between waves | Pace | Coins |
| --- | ---: | --- | --- | ---: | ---: | ---: |
| Easy | 6 | grunts, runners | one road a wave | 14 s | 130 % | 150 |
| Normal | 8 | + armoured | both | 10.5 s | 150 % | 150 |
| Hard | 10 | + flyers | both | 8.5 s | 160 % | 210 |
| Expert | 12 | + shielded | both and the branch | 6.7 s | 168 % | 220 |

## Towers and paths

Coins pay only for building; a destroyed enemy pays 5 (Easy, Normal) or 4 for each point of its weight.

| Tower | Plain | First path | Second path |
| --- | --- | --- | --- |
| Bolt (60; 80 to upgrade) | 9 damage twice a second, 3 to armour; Chain 100 to 4 enemies, 18 s | **Arc**: every shot jumps to 3 more enemies within 1.25 m; Chain hits 7 | **Lance**: 14 damage, armour or not; Chain 170 |
| Frost (75; 90) | slows to 55 %; Freeze 2.7 s within 1.4 × range, 20 s | **Glacier**: slows to 45 %; Freeze 4.3 s within 1.9 × range | **Shatter**: what it freezes takes double and its armour counts for nothing; 14 s |
| Mortar (90; 100) | 16 over 0.85 m, half to armour; Barrage 80 over 1 m, 22 s | **Cluster**: three blasts of 14 along the road; Barrage over 1.7 m | **Skyburst**: shells and Barrage reach flyers at 170 % |

One upgrade a tower, from wave 2, for good. Specials stay manual, each on its own ring.

## Calling early

Send early always gives 20 coins (Trial). The called wave scores only if, at that moment, the enemies of earlier waves still on
the road (out of their gates, neither destroyed nor at the core) are **at least three** and weigh **at least 35 %** of the wave
before it, and then **every** enemy of the called wave is destroyed. The button says when a call would score. An empty road or a
lone straggler never counts. Four at 10 each works on Easy's six waves (120 proved deals), so the page's fallback of two at 20
is not used.

## Parts (200 in all, rounded down once as a sum)

| Part | Max | How it pays |
| --- | ---: | --- |
| Enemies destroyed (core) | 120 | the weight destroyed over the weight of every enemy on the deal: grunt 2, runner 2, flyer 3, armoured 4, shielded 4 |
| Hearts kept (the page’s "Core health"; the help never says "core", intro-score-text-check) | 40 | 10 for each heart left |
| Early waves defended | 40 | 10 for each qualifying wave, four count |

No input scores 0; any played run at least 1.

## The end of a run

A run ends when the fourth heart is lost, every enemy is resolved, or 120 s are up. In a tick: the player's action, a wave
starting by itself, enemies leaving their gates, towers firing, shells landing, then each enemy in turn: with no health left
it is destroyed, else it moves, and at the core it costs a heart. So an enemy destroyed on the tick it would arrive is
destroyed. On the last tick a shell already in the air lands. Enemies still on the road at the buzzer, or never sent, are
not destroyed; their wave is not defended; they cost no heart.

## The deal's proof

Rooms deal 120 seeds a level (`src/lib/duel/outpostDealCrossing.server.ts`, `scripts/outpost-crossing-deal.ts`). Each has a
stored run (`scripts/fixtures/outpost-crossing-witness.json.gz`) that the server grades exactly 200, by a player who sees only
the road, the coins, the rings and the strip and takes at least 0.4 s between touches, 0.57 s before a build or an upgrade.
That player proved 120 of the first 127 seeds at Easy, 124 at Normal, 132 at Hard and 187 at Expert.

## What the comparisons found

On identical deals (`scripts/outpost-crossing-trials.ts`; mean score):

| Player (24 deals a level; how many at 200) | Easy | Normal | Hard | Expert |
| --- | ---: | ---: | ---: | ---: |
| Adapts, times its specials | 200 (24) | 196 (18) | 190 (15) | 188 (6) |
| Adapts, fires at once | 200 (24) | 196 (17) | 194 (14) | 187 (5) |
| Adapts, no specials | 200 (24) | 128 (5) | 156 (4) | 166 (4) |
| Adapts, no upgrades | 200 (24) | 166 (0) | 184 (6) | 168 (2) |
| Never calls early | 159 (0) | 143 (0) | 154 (0) | 146 (0) |
| One layout: Arc, Glacier, Cluster | 200 (24) | 166 (6) | 132 (0) | 183 (3) |
| One layout: Lance, Shatter, Skyburst | 200 (24) | 187 (4) | 118 (0) | 167 (0) |
| One layout: Lance, Glacier, Cluster | 200 (24) | 189 (8) | 116 (0) | 159 (0) |

Adapting to the strip beats every fixed layout from Normal up, on the mean and in runs at 200: clearly at Hard, by less at
Normal and Expert. At Easy any sensible layout wins. Each path beats its alternative on the waves it is for
(outpost-crossing-check 4).

**Open: timing the specials scores no better than firing them the moment they are ready.** Specials themselves matter, but
in a crowded lane one is nearly always worth firing. Longer rings with bigger effects (24 to 26 s) did not change it. Joe's
play should judge whether a special needs a payoff for waiting.

**Open: the four early waves come very early.** The proving player calls waves 2 to 5 inside the first 14 to 18 s at every level,
while they are small. Each is a real overlap by the rule above and the pile-up is a real risk for a slower player, but the
later, larger waves are then never worth calling for points. If Joe's play agrees, the Trial values to move are the overlap
share and count (`OP_X_OVERLAP_PCT`, `OP_X_OVERLAP_ORBS`).

# outpostRev 3: the forked valleys (2 Jan 2027)

Joe played the prototype (`docs/prototypes/outpost-jan1/`) and passed it, asking for valleys with more shape: roads that fork
and rejoin, enemies that take different ways by kind, and some that turn back when the bridge is up. A new game on the same id;
pin `outpostPreValleys` deals outpostRev 2. Sim `src/lib/arcade/outpostValleys.ts` with the roads in `outpostValleysMap.ts`, art
`outpostValleys.renderer.ts` and `outpostValleysArmy.ts`, screen `src/puzzles/outpostValleysStage.tsx` and `outpostValleysHud.tsx`,
replay `src/lib/duel/outpostValleys.ts`. Players `scripts/outpost-valleys-player.ts`, the deal's proof
`scripts/outpost-valleys-deal.ts`, learned lists `scripts/outpost-valleys-learned.ts`, check `scripts/outpost-valleys-check.ts`.

## The round

- **At most 120 s, six waves, a base of 100 health.** Before each wave a pause shows what comes next and nothing later: each kind,
  how many, and the way it will take as a line in its own colour. The round ends when the sixth wave is seen off or the base falls.
- **Go early** pays a coin for each second left. **Build, upgrade or sell at any time**, in the fight too. A sale pays 60 %, or
  all of it in the pause it was bought in.
- **Inputs** (k1, `a`): 1 build (`b` spot, `c` tower), 2 upgrade (`b` spot, `c` path), 3 sell (`b`), 4 Go, 5 bridge (`c` 1 up, 0
  down). A refused one changes nothing but the refusal count.

## The ways

- **Every kind keeps one way for the whole round**, so what is learned in wave 1 holds in wave 6. Flyers keep one line over
  everything. The ways fork, rejoin and cross the river by the **bridge** or the **ford**.
- **The bridge up:** the *light* kinds (troops and bikes) still short of its fork turn off to the ford, the longer way round; their way
  round is drawn dashed. The *heavy* ones (tanks, shields, medics) wait at the gate and bunch up. Whatever stands on the
  bridge as it rises **tips** into the river: it is hurt and comes out on the bank it came from, before the gate.
- It can be raised as often as its hold lasts (8 to 7 s a wave by level), and comes down by itself when that is spent.
- Six valleys (Horseshoe, Two Gates, Crossroads, Delta, Long Loop, High Fork; `outpostValleys.data.ts`), each dealt both ways round. Six build spots, some on high ground
  (reach +25 %), sit where ways part, meet or pass twice.

## Towers, enemies, twists

Eight towers, two paths each, two steps a path; a round's shop holds four (Easy) or five. Values: `VY_TOWERS`.

| Tower | Cost | Does | Goes with | Path one | Path two |
| --- | ---: | --- | --- | --- | --- |
| Bolt | 50 | fast shots, ground and air, weak on armour | Radar, Acid | Piercing | Triple |
| Lance | 80 | one huge shot, breaks armour | the bridge, with Skewer | Skewer | Heavy |
| Mortar | 75 | blasts a group, ground only | the bridge | Cluster | Skyburst |
| Arc | 75 | jumps from one to the next | Frost | Long arc | Overload |
| Flame | 60 | fire, armour is no help | Tar | Blue flame | Wildfire |
| Frost | 45 | slows all in reach | Arc | Glacier | Shatter |
| Tar | 45 | tar on the road, slows | Flame | Deep tar | Acid |
| Radar | 40 | towers near it fire faster | anything beside it | Fire control | Salvage |

Troops, bikes, tanks; flyers from Normal; shields (halve hits on those beside them) from Hard; medics (heal those beside them) at
Expert. One of ten twists, shown before the first wave (`VY_TWISTS`).

## Levels (`VY_RULES`; the registry mirrors `vyLevelSettings`)

| Level | Shop | Kinds | First coins, a wave | First pause, the others | Bridge's hold | Health, a wave more | A second kind, a third | Coins for the full part |
| --- | ---: | ---: | --- | --- | ---: | --- | --- | ---: |
| Easy | 4 | 3 | 150, 55 | 13.5 s, 9 s | 8 s | 70 %, +20 | 30 %, none | 130 |
| Normal | 5 | 4 | 140, 55 | 12.5 s, 8.5 s | 7.5 s | 76 %, +20 | 50 %, none | 130 |
| Hard | 5 | 5 | 130, 50 | 12 s, 8 s | 7.25 s | 80 %, +21 | 75 %, none | 120 |
| Expert | 5 | 6 | 130, 50 | 11.5 s, 7.5 s | 7 s | 88 %, +22 | always, 50 % | 110 |

## Parts (200 in all)

| Part | Max | How it pays |
| --- | ---: | --- |
| Base health (core) | 100 | a point for each health left, for the waves seen off so far (a round left early is not paid for a base nobody had reached) |
| Enemies stopped | 60 | their weight, on a straight line |
| Coins left | 20 | on a straight line to the level's figure; only when the last wave is held |
| Sent early | 20 | the seconds given up by Go, in waves that then hurt nobody; full at half of the five later pauses |

No input scores 0; any played run at least 1.

## The deal's proof

Each level deals from 120 seeds (`OUTPOST_DEAL_VALLEYS`). For each one a player that sees only what a person sees, at a person's pace
(24 ticks between touches, 34 before a build or an upgrade), has a stored run the server replays to exactly 200 with no action
refused. `bun scripts/outpost-valleys-deal.ts --check` replays all 480 and rebuilds the list.

## The made-up players

Means over all 120 dealt deals a level (`bun scripts/outpost-valleys-player.ts 120 all all deals --valleys --fights`, 2 Jan 2027); low and high are the 10th and 90th hundredths.

| Player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| beginner | 114 (64 to 163) | 89 (43 to 134) | 75 (17 to 126) | 59 (8 to 116) |
| good | 153 (117 to 180) | 138 (112 to 166) | 129 (102 to 160) | 116 (86 to 152) |
| master | 197 (188 to 200) | 192 (178 to 200) | 191 (172 to 200) | 187 (167 to 200) |
| master, never upgrades | 188 (172 to 200) | 180 (156 to 200) | 175 (149 to 200) | 166 (134 to 192) |
| master, ignores the next wave | 192 (178 to 200) | 183 (157 to 200) | 176 (143 to 200) | 165 (120 to 196) |
| master, never uses the bridge | 190 (163 to 200) | 180 (150 to 200) | 172 (146 to 197) | 168 (131 to 194) |

- **Seeing it through.** Beginners see the last wave in 96%, 99%, 98%, 96% of rounds (Easy to Expert), and their base falls in 0%, 1%, 8%, 19%.
- **The three skills.** What a master loses without each, Easy to Expert: upgrades 9, 12, 16, 21; the next wave 5, 9, 15, 22; the bridge 7, 12, 19, 19.
- **The valleys** are within ten points of each other for a good player and for a master (Normal).
- **A list learned by heart** (`bun scripts/outpost-valleys-learned.ts normal`): the best three of 300 fixed lists, each with its own habit with the bridge, on 60 dealt deals they never saw, mean 149, 152 and 142 against a master's 189, and reach 185 in 4, 9 and 7 rounds of 60 (about one in nine) against a master's 45. The prototype's did in about one in three. No valley is theirs: their best is the Horseshoe, 3 or 4 of 16.

## What was settled

- **Spots and health**: six spots, and 100 health for the prototype's 50, so the base's health is its points.
- **Pauses** (Expert's 6 s in the prototype is 7.5 s here): time to read two cards, choose and tap. Go cuts them short.
- **The bridge** turns light ones, holds heavy ones, tips what is on it and can be raised several times a wave. The prototype's
  one raise a wave only bunched them up, and was its weakest skill.
- **Expert over Hard**: two or three kinds every wave, medics, tougher enemies and shorter pauses.
- **A kind keeps its way all round.** Ways that changed by wave were harder to read and no better a puzzle.
