# Ringer (`alleyroll`): first gallery

Sports. Coming back as 3D funfair skee-ball (Joe's decision, 18 Dec 2026). Proposed on a new stamp (`alleyRollRev` 3);
rev 1 and rev 2 rounds replay and score exactly as today (`docs/arcade-standard/alleyroll.md`).

[Contact sheet 390 × 844](sheet-390x844.png) · [Contact sheet 375 × 667](sheet-375x667.png) · [8 s clip](clip.mp4) ·
frames in [390x844/](390x844/) and [375x667/](375x667/)

## What exists today

rev 2: one swipe a ball up a fixed lane, nine balls or 60 s, a flat 10 ring round a stepped tower (20 to 50), two 100
pockets and a gliding gold cup (150). Drawn in 2D (maroon and cream cabinet, blue ball). Parts: ring points 140, gold
cup 30, streak 20, pockets 10. Kept: the lane, the stepped tower, the pockets, the maroon and cream cabinet, the blue
ball and the one-swipe control. New: spin, speed lanes, the spinning ring of cups, called cups and bank shots.

## Rules

- Nine balls, 60 s. One swipe a ball, up the lane. Where the swipe starts is where the ball leaves; its speed over the
  last 140 ms is the power; **the curve of the swipe is the spin** (a straight swipe rolls straight, a swipe that bends
  left hooks left late in the roll, as a bowling hook).
- **Speed lanes**: two chevron strips on the lane. A ball that crosses one gets a fixed boost (more carry), so a soft
  roll that clips a lane still reaches the top of the board. Spin is what lets you start straight and finish on a lane.
- **The ring of cups**: six cups on a turning ring above the tower, at a seeded speed and phase (the same for every
  player in a room). A ball that drops into one scores 60.
- **Called cup**: each ball, one of the six (seeded) is lit gold and pays double (120).
- **Banks**: the cushion along the top of the board returns a ball that reaches it down onto the board; the 100 pockets
  and the ring sit where a bank shot lands. A scoring ball that touched the cushion first is a bank.
- Board as today: 10 ring, tower 20, 30, 40, 50, pockets 100.

Every rule is integer and on the sim tick (CLAUDE.md rule 1): spin is a lateral acceleration fixed at the release, the
ring's angle is a function of the round tick.

## Controls (phone)

One swipe in the lane, shown by the coach on the first ball (frame 01). Nothing else to press: the controls bar shows
the balls left and a one-line hint. Computer: drag the same way; arrow keys line up, Space held rolls straight.

## Scoring (200)

| Part               |     Max | How it pays                                                                                    |
| ------------------ | ------: | ---------------------------------------------------------------------------------------------- |
| Ring points (core) |     120 | straight line, full at 600 ring points (every ball's points, called cups and pockets included) |
| Called cups        |      40 | 8 a called cup scored, up to 5                                                                 |
| Bank shots         |      20 | 5 a scoring bank, up to 4                                                                      |
| Hot streak         |      20 | 4 for each ball scoring 30 or more straight after another that did, up to 5                    |
| **Total**          | **200** |                                                                                                |

A called cup or a bank also counts in the core, so a feature never costs core. No input scores 0. To be proved: a
flawless run (five called cups, four banks, nine scoring balls) reaches 200 on every dealt deal through the server
replay (Joe's standing rule), before any build is approved.

## The signature mechanic

**Curving a roll into a moving, called cup.** You read the ring's turn, choose your release point and curve the swipe
so the ball arrives at the top when the gold cup does. Spin and speed lanes are the tools; the called cup is the
decision (chase the double, or take the safe 50 for the streak).

## Levels

| Level  | What it adds                                                                                                                                                                 |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Easy   | The ring turns slowly; cups wider; both speed lanes always lit; a short aim guide shows the curve the swipe will give                                                        |
| Normal | One called cup each ball; the ring turns at a steady seeded pace; speed lanes lit                                                                                            |
| Hard   | The ring reverses at seeded moments (arrows on the board warn 1 s ahead); speed lanes pulse on and off; cups narrower                                                        |
| Expert | Two rings turning against each other (the called cup can be on either); a brass pin in the lane that a spinning ball must curve round; one backboard panel is dead (no bank) |

Each step adds a thing to read, not only less time.

## Joe's eight points

1. **Easy to learn, hard to master**: one swipe; mastery is curve plus timing against a turning target.
2. **Mechanically distinctive**: the turning ring with a called cup is the one defining feature; no other Joulz game has a
   moving target you hook a ball into.
3. **Skill not luck**: everything seeded and shown (ring speed, called cup, reversals warned); the same swipe always
   gives the same roll.
4. **Harder levels add complexity**: reversals, pulsing lanes, a second ring, a pin, a dead panel, not just less time.
5. **Satisfying to improve at**: the hook into a gold cup is a visible, learnable skill; banks into the 100s are the
   show-off shot.
6. **Replayable**: the ring's phase, speed and called cups change every deal.
7. **Visually distinctive yet Joulz**: funfair cabinet, bulbs and marquee; Joulz header, reveal and gold only for the
   called cup and the score.
8. **Competitively engaging**: each ball is a decision (safe 50 or the double); the last ball into a called cup swings a
   room.

## Risks

- Spin from a swipe's curve must feel predictable on a phone: the curve needs a clear dead zone so a straight swipe never
  hooks. Needs Joe's device test.
- A turning target plus spin might read as luck to weaker players; Easy's aim guide and the warned reversals are there
  for that.
- 3D on low-end phones: the 2D renderer must stay as the fallback (docs/three-engine.md), with the ring and called cup
  drawn in 2D too.
- Score proof: Expert's pin and dead panel must still allow a 200 on every dealt deal.

## Look

Maroon lacquer cabinet, cream tower with brass lips, a marquee and bulbs, a funfair at night behind. The ball keeps its
blue. Win: the ninth ball drops into the called cup, every rim lights gold, the bulbs blaze, tickets and confetti fly.
Loss: the last ball rolls into the gutter as the clock ends, the cabinet's lights die under a red edge.

The pictures are three.js scenes drawn live in headless Chromium (the gallery's `source/`), not the build.

## Round 2 (Joe's notes, 18 Dec 2026)

Polish only, no redesign:

- The camera sits a little higher and tighter, so the tower and the turning ring fill more of the frame and less empty
  lane shows at the bottom.
- A white arrow over the ring on every play frame shows which way it is turning (Hard's orange arrow still marks a
  reversal), so the moving target reads at a glance.
- The called cup's gold ×2 badge sits beside the cup instead of floating above the board.
- On the start frame the swipe guide begins on the ball itself, and the coach card no longer covers the ring.

Round 1's pictures are kept in `round-1/`; the sheets show round 1 beside round 2.

## Signed off (Joe, 18 Dec 2026)

Joe signed off this gallery after round 2. These rules apply when the game is built (in a new session):

- **Finish edges:** gold for every win, red for every loss. The family-colour win edge is dropped.
- **Reveal strip:** the score shows "of 200" under the number (stacked), so the longest tier word ("Supercharged") fits
  beside a full-size Breakdown at 375 (`reveal-strip-proof.png` in the gallery root).
- **Build fixes:** none beyond the round 2 pictures.
