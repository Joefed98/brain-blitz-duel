# Turntable (`rings`): first gallery

Pattern puzzle. Coming back as 3D brass rings linked like gears (Joe's decision, 18 Dec 2026). Proposed on a new stamp
(`ringsRev` one above the live stamp); every older Turntable round grades and draws exactly as today
(`src/lib/duel/rings.ts`, `standard-legacy-check`).

[Contact sheet 390 × 844](sheet-390x844.png) · [Contact sheet 375 × 667](sheet-375x667.png) · [8 s clip](clip.mp4) ·
frames in [390x844/](390x844/) and [375x667/](375x667/)

## What exists today

Five concentric rings of eight coloured segments (orange, blue, red, green) round a brass hub, 60 s. Each puzzle
carries one link pattern from a fixed bank of six ("ring 2 also turns ring 4 the opposite way"), shown as a legend;
answers are tap lists (ring × 2 + way, plus undo and reset) replayed on the server. Goal: every spoke one colour.
Kept: brass, the four inlay colours, tap-to-turn, links that turn other rings, par, server replay of the tap list.
New: the rings are separate gears side by side, so the links are the teeth you can see, not a legend to read; pinions
that turn twice as far; a locked ring.

## Rules

- A walnut plate holds 3 to 6 brass rings (gears) meshed side by side. Each ring's enamel face has one coloured inlay
  with a jewel at its rim; beside each ring a brass mark carries the same colour. **Goal: every jewel on its mark.**
- **Turning**: tap a ring to pick it, then Left or Right turns it one step. **Every ring it touches turns one of its own
  steps the other way** (the teeth you can see); rings further along slip on their clutches and stay put.
- **Different speeds**: a big ring has 24 teeth and 8 positions (45° a step); a small pinion has 12 teeth and 4
  positions (90° a step), so the same mesh swings the pinion twice as far. A step is always 3 teeth, so the teeth stay
  meshed at rest whatever was turned.
- **Locked ring** (Expert): a padlocked ring cannot be picked; only its neighbours move it.
- **Par**: the fewest turns that solve the deal (the server's breadth-first search over the positions; at most
  8^6 states). Undo and Reset don't count as turns; a turn undone is not counted.
- The deal is made on the server from the room seed by turning the solved plate a seeded number of steps (par is
  checked by the search, never assumed). Answers stay tap lists; the server replays them.

## Controls (phone)

Tap a ring (a purple halo shows the pick), then the two big Left and Right buttons in the controls bar; Undo and Reset
beside them. Arrows over every moving ring show which way it turns while it turns. Computer: 1 to 6 pick a ring,
← → turn, Z undo.

## Scoring (200)

On the puzzle scoring standard (`docs/scoring-standard.md`).

| Part      |     Max | How it pays                                                        |
| --------- | ------: | ------------------------------------------------------------------ |
| Finished  |     150 | every jewel on its mark                                            |
| Par       |      30 | full at par, shrinking evenly to 0 at twice par (`parPoints`)      |
| Speed     |      20 | full if solved by 25 s, shrinking evenly to 0 at the buzzer (60 s) |
| **Total** | **200** |                                                                    |

Unfinished: up to 120 by the share of jewels on their marks at the buzzer, + up to 10 for how early each one first
stayed on its mark, capped at 130. A flawless solve (par, inside 25 s) is 200 on every deal.

## The signature mechanic

**Seeing the gear train.** Every turn moves the ring and its neighbours the other way, and a pinion twice as far, so
each move is a small trade: fix one jewel, knock its neighbours. Reading which ring to turn first, and when a pinion's
double swing is the shortcut, is the whole puzzle. It is a visible, mechanical version of today's link legend.

## Levels

| Level  | What it adds                                                                                                 |
| ------ | ------------------------------------------------------------------------------------------------------------ |
| Easy   | 3 big rings in a zigzag, all the same speed; a hint arrow on the picked ring shows the way it will go; par 3 |
| Normal | 4 rings with one pinion (×2); par 4                                                                          |
| Hard   | 5 rings, branched: the centre ring touches three others; two pinions; par 6                                  |
| Expert | 6 rings, two pinions and a locked ring that only its neighbours can move; par 8                              |

Each level changes the shape of the train (branches, speeds, a ring you can't touch), not the clock.

## Joe's eight points

1. **Easy to learn, hard to master**: pick and turn; mastery is planning the order of turns on a branched train.
2. **Mechanically distinctive**: real meshing gears with different speeds; no other Joulz puzzle moves pieces by gearing.
3. **Skill not luck**: fully deterministic and visible; par is the true shortest solution.
4. **Harder levels add complexity**: branches, pinions, a locked ring change how you must think.
5. **Satisfying to improve at**: par gives a clear target, and a solve at par feels clever; the click of jewels landing
   is a natural reward.
6. **Replayable**: seeded deals over four board shapes; the bank of shapes can grow.
7. **Visually distinctive yet Joulz**: polished brass on walnut with the old inlay colours; Joulz header, figure slot and
   reveal; purple only for the pick and the finish.
8. **Competitively engaging**: same deal for the room, par and speed separate close solvers; "lined up at par" is a
   clean brag.

## Risks

- **Physics honesty**: only the touched neighbours turn (the rest slip on clutches). Real gears would turn the whole
  train; that version is a parity puzzle with no partial progress, so it is not proposed. Players may still expect the
  whole train to move: the arrows during a turn show exactly which rings move. Joe to confirm.
- Six rings at 375 px: rings are about 60 px across on Expert; the pick target is the whole ring (no small arrows on
  the board), which keeps it tappable.
- Par search on Expert must stay fast on the server (8^5 × 4 states, fine), and be proved on every dealt deal.
- 3D needs the 2D fallback (docs/three-engine.md): a flat top-down drawing of the same gears.

## Look

Polished brass gears with enamel faces, one coloured inlay and jewel each, on a lacquered walnut plate in a brass
bezel, leaned 30° like Tilt's board. Win: every mark lights in its colour, a light sweep crosses the plate and the
edge lights purple ("Lined up!"). Loss: the plate dims under a red edge, the stray marks turn red ("Out of time").

The pictures are three.js scenes drawn live in headless Chromium (the gallery's `source/games/rings.js`), not the
build.

## Round 2 (Joe's notes, 18 Dec 2026)

Joe's notes: larger gears to fill the plate, richer inlays, and a clear mark on which rings a turn moves. What changed
(look only; the rules, runs and par are unchanged):

- **Larger gears:** the plate is now tight round the gears and their marks. Each level's layout is turned to the angle
  that best fills a portrait phone; a turned layout is the same puzzle. The plate then grows in its short direction
  until, through the real camera, it fills the space from the figure down to the controls. The gears sit at roughly
  1.5–2× their round 1 size on screen.
- **Richer inlays:** cloisonné enamel in each ring's own colour, alternating deep and mid tones under engraved guilloché
  rings, with brass wires between the segments. The key segment, the one that must meet the mark, is in full bright
  colour with a white rim and a white chevron pointing out to its mark. The enamel has a clearcoat.
- **What a turn moves:** picking a ring now marks its reach before and during a turn:
  - a solid violet halo on the picked ring;
  - a dashed lilac halo on each ring it touches (these turn the other way);
  - a white spark at each meshing point;
  - a dim veil over every ring that stays still.

  The start coach says so in words: "Only the rings it touches (dashed) turn, the other way."

- **Plate:** a brass stringing line is inlaid round the plate's edge.

## Signed off (Joe, 18 Dec 2026)

Joe signed off this gallery after round 2. These rules apply when the game is built (in a new session):

- **Finish edges:** gold for every win, red for every loss. The family-colour win edge is dropped.
- **Reveal strip:** the score shows "of 200" under the number (stacked), so the longest tier word ("Supercharged") fits
  beside a full-size Breakdown at 375 (`reveal-strip-proof.png` in the gallery root).
- **Build fixes:** fill the bare wood in the plate's corners on diagonal layouts, and dim the rings that stay still less than in round 2, so they don't look muddy.
