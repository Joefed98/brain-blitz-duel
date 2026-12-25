# Gold Rush (proposed group: Retro, `goldrush`)

**Goal:** dig for gems, dodge the falling rocks and the beetles, then choose: escape with your haul, or go deeper.

## Round 3: premium pass

Pictures: [contact sheet](../../../../screenshots/new-games-dec-2026/goldrush-sheet.png) (round 2 above round 3 at each size). Clip, round 3 (8 s at depth 2: dig down, a rock wobbles, PROP goes in as the digger steps off and braces it, the quota opens the exit, then the choice): [GIF](../../../../screenshots/new-games-dec-2026/clips/goldrush.gif), [MP4](../../../../screenshots/new-games-dec-2026/clips/goldrush.mp4). Round 2 clip: [GIF](../../../../screenshots/new-games-dec-2026/clips/round-2/goldrush.gif).

**Look.** Still pixel art, now drawn as real pixels: the world is a low-res buffer (10 × 10 art pixels a tile, each art pixel 3 CSS px, `image-rendering: pixelated`), so every pixel is crisp at any phone scale, like Hover and Meteor on canvas. What changed:
- *Light.* Per-pixel lighting, ordered (Bayer) dithered into clean bands: the helmet lamp throws a warm cone the way the digger faces plus a pool round it, daylight spills down the shaft, the exit glows green and the hatch amber once the quota is met, gems light the dirt round them cyan, beetles' eyes glow. Nuggets glint and stay readable in the dark (treasure is never lost to the lighting).
- *Depth.* A dusk surface above the shaft: banded sky, the cut outrun sun, two ridges in parallax (one with pines), a steel headframe with its wheel, winch hut and hanging lamp. Below, the soil changes with depth through four strata (warm brown, red clay, violet, slate), embossed clods, pebbles and strata lines; tunnels have dark back walls with ambient occlusion, rounded corners and eroded edges instead of square cut-outs.
- *Juice.* Crumbs spray off the face being dug, dust motes drift in the lamp beam, the rock shakes with grit trickling and its drop marked, wood chips and a one-pixel screen shake when a prop goes in, a TNT fireball with a shock ring and flung debris (Hard picture), shake on the crush.
- *Finishes.* Win: a pillar of light up the exit ladder, lanterns lit along the route, nuggets and sparks raining. Loss: the rock on the flattened digger, a dust cloud, the helmet lamp lying on its side still lit, the pack spilt grey, a dithered red vignette and shake. The reveal shows the whole cave lit like a map with the route in gold, the eight nuggets ringed and the prop that held.

**Mechanic: tools (keep, in a reduced form).** Two tools with charges per depth: **Prop ×2** (brace a loose rock: a timber post goes in under it as you step off, so the tunnel behind stays open) and **TNT ×1** (clears a 3 × 3 including rocks, freeing what is inside, but the shake loosens rocks round the blast, which then wobble and fall on the usual beat). Tap a tool to arm it; your next move uses it. Drawn: Play 1 (PROP armed under a wobbling rock), the clip (the prop going in, BRACED), Hard (TNT just blew, one rock shaken loose), the reveal (the prop that held). Verdict: **keep**. It adds a real plan-ahead decision (which rock is worth a prop, where a blast frees gems without bringing the roof down, whether to save TNT for depth 3), it is deterministic (a tool press is one more input on the tick), and it uses the existing rock-wobble rule rather than adding a new hazard. What I **dropped** from the suggestion: choosing a tool (pick, dynamite, prop) *before every dig*. That doubles the taps in a real-time grid game and makes the plain dig feel slow; the pick is always on and only the two special tools are armed. A sim change: a `goldrushRev` stamp, charges dealt per level, and the oracle re-run so every deal still reaches 200 (tools must stay optional for 200, so it remains a scoring skill and not a gate).

**Controls.** Controlled by: the right thumb on a four-way pad in the band (or swipes on the cave, one cell per swipe, hold to repeat), with Prop and TNT as two keys to the pad's left for the same thumb or the other hand. One-handed: yes. Targets: pad keys 50 × 50 px on a 150 px plus; tool keys about 90 × 60 px at 375 wide (each with a charge badge); at the exit the Exit and Deeper cards are 48 px tall and the pad's left key glows green (to the ladder), the right amber (to the hatch). Nothing you need to see is under the thumb: the cave is all above the band, the lamp is the header ring, the hearts sit in the world's top-left corner and the depth gauge at its right. The start picture draws a ghost thumb on the pad with its reach ring.

**Does it look premium now?** Nearly. The lighting, depth and finishes now look like a crafted pixel game rather than a tile grid with a gradient over it, and it stays clearly Retro. What is still missing for "best on the store": animated sprites (the digger has one frame; it needs a walk and swing cycle and a squash on landing), a parallax layer *inside* the cave (hanging roots and crystals in front of the action), and sound. The 390 × 844 reveal shows the whole cave at 2 px a pixel so it fits, which leaves margins round it.

## Round 2: what changed (short)

| Joe's ask | What is drawn now |
| --- | --- |
| Keep it | Same cave, rules, levels and scoring. Redrawn in the new frame: the shared header (#739; its ring is the lamp, with the red countdown in the last 10 s, shown on Loss) and the new reveal (#745 B). |
| Make "exit or go deeper" the clearest thing on screen | At the exit (Play 2 and the end of the clip) two big in-world signs point at their doors: green **EXIT: Bank 16 gems now, safe: they score** over the ladder and amber **DEEPER: Depth 3, gems ×1.5, more rocks, pack at risk** over the hatch, with "OR" between them. The control band repeats it: the left key is green (Exit, bank 16 gems), the right key amber (Deeper, gems ×1.5, more rocks). |
| Rocks about to fall readable one beat ahead | A rock whose support is dug out rocks on its base for one beat (0.55 s) before it drops: shake marks either side, grit trickling, a red "!" and a dashed red drop line to the cell where it will land. Play 1 freezes that beat; in the clip it wobbles, the digger steps clear, and it drops into the cell it just left. |
| D-pad into the control band | The d-pad sits in its own band under the cave, with lives and a short hint beside it, so the cave is centred between the header and the controls. The pills are now Gems, Pack, Depth and the level. |
| Keep the loss honest | Loss shows "Crushed, pack of 14 lost" and **10**: only the dig scores. The reveal's info row says it plainly too ("A crush: dig points only"). The proposal below (a small carried-gem credit) is still open for Joe. |

**How it's played.** A pixel cave of dirt, rocks and gems. Swipe or use the d-pad in the band under the cave to dig one square at a time; dirt you dig vanishes. A rock with nothing under it wobbles for one beat, then falls, and it crushes you if you are under it. Beetles patrol the tunnels on fixed beats; touching one costs a life (you have three). Gems go in your pack. When you have enough, a ladder exit and a hatch glow:
- **Exit** banks the pack and ends the run safely.
- **Hatch** drops you a level deeper, with richer gems and a shorter lamp, and the pack stays at risk.

Die, or run out of lamp, and the pack is lost; only what you have escaped with counts.

**Why it's skilful.** Planning and reflex together. You pick which rock to undermine and when, so it falls clear of you and drops the gems with it, and you time your moves against the beetles. The deeper-or-escape choice is a real one: deeper is worth more but the lamp is shorter.

**How it reaches 200** (arcade standard, `goldrushRev` 1):

| Part | Max | How |
| --- | --- | --- |
| Gems out (core) | 120 | a straight line over the gems carried out, full at every gem in three depths |
| Escape | 40 | you left by an exit; full with the par lamp left, to 0 at none |
| Lives | 25 | all three kept (less 12.5 each) |
| Depth | 15 | full at the third depth |

**Fairness.** Each depth's cave (dirt, rocks, gems, the exit and hatch) and every beetle's route are dealt from the seed, identical for every player. It is a grid on the fixed 60-tick sim in integer squares, rocks fall in a fixed order, and nothing aims at the player. The server replays the moves. The oracle (a search over each cave) proves every deal can reach 200: all gems, three depths, no life lost, inside par.

**Why Retro (not Strategy).** A tick-based pixel grid in the family of Breaker, Meteor and Blockzone, drawn in Press Start 2P on black, with no new group colour. As Strategy it would be turn-based digging with no lives, which is a calmer and smaller idea. Retro is the more fun version.

**Levels.**

| Level | Cave | Rocks | Beetles | Lamp |
| --- | --- | --- | --- | --- |
| Easy | 10 × 14 | 8 | 0 | long |
| Normal | 12 × 18 | 14 | 2 | medium |
| Hard | 12 × 22 | 22 | 3 | short |
| Expert | 12 × 26 | 30 | 4, and one chases a fixed loop | shorter, shrinking each depth |

**How close to a game we have.** Nothing directly: no Retro game digs. The puzzle `dig` (water to a drain) shares only the word. Meteor and Breaker are the neighbours in look. Keep.

**The one question.** Is "escape or go deeper" a real choice, or does everyone dive? **Stop if** the oracle shows going deeper is better per second at every depth (no reason to escape), or escaping early is always best.

**Found while drawing.** (1) The spec didn't say where the exit and hatch sit; the pictures put both in a chamber at the bottom of each cave, four tiles apart, so one frame can show the choice. That means every run digs to the bottom before it can escape. (2) A loss scores almost nothing (+10 after 14 gems, because only escaped gems count). That follows the rules as written but is harsh; the only soft floor is the depth credit. Joe may want a small credit for gems carried when you die. (3) The wobble beat is a rule, not just art: the sim holds a loosened rock for a fixed number of ticks (about 33, 0.55 s) before it drops, the same for every player.
