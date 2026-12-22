# Outpost on the arcade scoring standard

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

## Levels (gameLevels.ts mirrors OP_LEVEL_RULES; outpost-check proves they agree)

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
