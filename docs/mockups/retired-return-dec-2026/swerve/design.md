# Swerve (`swerve`): first gallery

Action. Coming back as a 3D deep-space run through a rock field (Joe's decision, 18 Dec 2026). Proposed on a new stamp
(`swerveRev` 2; today's rounds carry no stamp and keep replaying and scoring exactly as now).

[Contact sheet 390 × 844](sheet-390x844.png) · [Contact sheet 375 × 667](sheet-375x667.png) · [8 s clip](clip.mp4) ·
frames in [390x844/](390x844/) and [375x667/](375x667/) · round 1's pictures in [round-1/](round-1/) (the sheets show both
rounds side by side)

## What exists today

`src/lib/arcade/swerve.ts` and `src/puzzles/swerve.tsx`: five lanes, a gold chevron near the bottom, rows of teal blocks
scrolling down (one to three of the five lanes blocked), a gold coin in most open rows, 60 s. Steer one lane left or
right; a block ends the run; each coin is 2 points (75 coins, 150) and speeds the scroll up. Drawn flat in 2D. Kept: the
gold chevron as the ship, teal as the colour of what you break, the steer-and-dodge core, the 60 s run. New: free
steering in 3D, shooting, splitting rocks, iron rocks, near misses and the Lance.

## Rules

- 60 s, flying forward into a seeded rock field (the same field for every player in a room). The ship flies itself
  forward; you steer it left, right, up and down inside a fixed box.
- **Teal rocks** break: bolts crack them. A **big rock splits** into two smaller ones that drift apart on seeded lines;
  a small one shatters. Every broken rock spills **shards**; fly through them to collect.
- **Iron rocks** never break: dark, metallic, no veins. Dodge them.
- Touching any rock costs a shield (3). No shields left ends the run.
- **Near misses**: passing a rock (teal or iron) inside a thin band round it, without touching, fills one segment of the
  charge meter (5 segments).
- **The Lance**: with the meter full, Fire becomes Lance: one beam straight ahead that breaks every teal rock on its
  line (iron still stops it) and empties the meter.
- Fire has a fixed rate (4 bolts a second); bolts fly straight, no homing (Easy's lock-on is the one exception).

All integer on the sim tick (CLAUDE.md rule 1): rocks, splits and drift lines come from the room seed; the near-miss band
is a fixed distance in 1/256 px; the 3D view only draws the sim.

## Controls (phone)

- **Drag anywhere in the world to steer** (relative drag: the ship follows the finger's movement, not its position, so
  the thumb never covers the ship).
- **Fire** button bottom right (58–64 px round), which turns into the gold **Lance** button when the meter is full.
- The **charge meter** sits between them, with "Near misses n of 5" under it.

The coach on the first frame shows both. Computer: arrow keys or the mouse to steer, Space to fire.

## Scoring (200)

| Part          |     Max | How it pays                                   |
| ------------- | ------: | --------------------------------------------- |
| Shards (core) |     100 | straight line, full at 60 shards              |
| Near misses   |      40 | 2 a near miss, up to 20                       |
| Lance breaks  |      30 | 3 for each teal rock a Lance breaks, up to 10 |
| Untouched     |      30 | 30, less 10 for each shield lost              |
| **Total**     | **200** |                                               |

Shards come from breaking rocks, so the core rewards shooting; near misses reward flying close; the Lance turns that
risk into a big clear; Untouched pays for doing it all without contact. No input scores 0. To be proved: a flawless run
(60 shards, 20 near misses, 10 Lance breaks, no hit) reaches 200 on every dealt deal through the server replay.

## The signature mechanic

**Near misses charge the Lance.** The safe line and the scoring line are different: flying close to iron fills the
meter, and a full meter is the one shot that opens a whole line of rocks (and pays for each). Every pass is a choice
between a wide berth and a charge.

## Levels

| Level  | What it adds                                                                                                                                                   |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Easy   | A sparse field with wide gaps, few iron rocks; bolts lock onto the rock under a gold sight ring; wide near-miss band                                           |
| Normal | Big rocks split, iron rocks to dodge, near misses charge the Lance                                                                                             |
| Hard   | Linked clusters of rocks that turn round a centre (iron in the ring), and stretches where the field narrows into a canyon walled with iron                     |
| Expert | Rocks drift across your line on seeded paths (arrows show them as they enter), a debris storm that hides the far field for a stretch, a thinner near-miss band |

## Joe's eight points

1. **Easy to learn, hard to master**: drag and Fire; mastery is the close line past iron and timing the Lance.
2. **Mechanically distinctive**: near misses charging a line-clearing shot; no other Joulz game pays you for flying close.
3. **Skill not luck**: the field, splits and drifts are seeded and the same for every player; no random spawns.
4. **Harder levels add complexity**: turning clusters, iron canyons, crossing drift and a storm that hides the field.
5. **Satisfying to improve at**: the Lance through a packed line is a visible reward for nerve.
6. **Replayable**: every deal is a new field; the order of splits and drifts changes.
7. **Visually distinctive yet Joulz**: gold chevron ship (Swerve's own mark), teal crystal veins, nebula and ringed planet;
   Joulz header, reveal and gold kept for the ship, the Lance and the score.
8. **Competitively engaging**: risk versus a clean run is a live decision; a room sees who kept Untouched.

## Clearly not Meteor, Wavefront or anyone's asteroid game

- Meteor (`snake`) is a comet that grows as it eats stars on a flat board: no shooting, no field to fly into.
- Wavefront is top-down: ships in waves fire at you and bosses come; you hold a line at the bottom.
- Swerve is flown from behind the ship, into the screen, against a still field of rocks: nothing aims at you, rocks
  never wrap round a screen, there is no thrust or rotate control, and the score is about flying close, not survival
  alone. The look is Swerve's own (gold chevron, teal veins).

## Risks

- Relative drag in 3D needs a clear depth read: the ship's shadow on nothing is not possible in space, so the near-miss
  band and a faint lane grid ahead may be needed. Joe's device test.
- Rocks coming at the camera can hide the ship (frame 03, the clip at 3 s): the camera may need to sit higher on Hard and
  Expert.
- The debris storm must hide the far field without hiding the next 1.5 s of rocks, or Expert becomes luck.
- 3D on low-end phones: the 2D fallback (docs/three-engine.md) has to draw splits, iron and the Lance just as clearly.
- Score proof: Expert's drifting rocks must still leave every deal a flawless line to 200.

## Look

Deep navy-violet nebula, a ringed lilac planet, stars and speed streaks. The ship is the gold chevron, bevelled metal
with a dark canopy and two cyan engines. Rocks are dark, faceted and split by glowing teal veins; iron is dark blue-grey
polished metal. Win: out of the field into open space, shards spiralling into the ship under a gold edge ("Clean run!").
Loss: the last shield gone on iron, the ship tumbling in sparks with its engines dead under a red edge ("Hull
breached").

Frame 06's reveal score was 172 (Charged) in round 1 because "Supercharged" crowded Breakdown; round 2 shows 177,
Supercharged (see below).

The pictures are three.js scenes drawn live in headless Chromium (the gallery's `source/`), not the build.

## Round 2 (Joe's notes, 18 Dec 2026)

Polish only, no redesign: same rules, scoring and levels.

- **The signature mechanic reads first.** Frame 03 now shows the near-miss band as a thin gold ring round the iron rock,
  the wing grazing it in sparks, "+1 charge" and a dotted gold trail flowing down into the meter, and the Lance's line
  dotted straight ahead through the rocks it will clear ("Lance ready, clears this line").
- **Rocks keep out of the ship's lane.** Near the camera the field leaves a clear lane round the ship, so a passing rock
  never covers it (round 1's risk at frame 03 and the clip).
- **Loss.** The iron sits off to the right, so the ship stays in view; the last shield shatters in red and cyan hexes,
  and the ship rolls away nose down, engines dead, with a smoke trail ("Iron: last shield"). Round 1's ship tumbled
  side-on behind the rock and read as clumsy.
- **Expert's storm is weather.** Bigger, warmer dust, blowing grit streaks across the near field, dust banks, a denser
  warm fog that hides the planet and the far field. The next stretch of rocks stays readable.
- **Win edge, twice for Joe.** 04 uses the kit's family edge (Action red); 04b is the same win with a gold edge. The
  question is whether every win takes gold and every loss red.
- **Reveal.** 177, Supercharged (shards 96 + near misses 34 + Lance breaks 27 + untouched 20, one hit), now that the strip
  stacks the number over "of 200" and Breakdown keeps its full size.

Still open: the start, play 1 and level frames are unchanged apart from the clear lane; Hard's iron canyon walls are
heavy on the sides.

## Signed off (Joe, 18 Dec 2026)

Joe signed off this gallery after round 2. These rules apply when the game is built (in a new session):

- **Finish edges:** gold for every win, red for every loss. The family-colour win edge is dropped.
- **Reveal strip:** the score shows "of 200" under the number (stacked), so the longest tier word ("Supercharged") fits
  beside a full-size Breakdown at 375 (`reveal-strip-proof.png` in the gallery root).
- **Build fixes:** none beyond the round 2 pictures.
- The gallery's `04-win` (family-colour edge) is kept only as the record of the choice; build `04b-wingold`.
