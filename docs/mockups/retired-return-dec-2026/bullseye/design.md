# Flightpath (`bullseye`): first gallery

Sports. Coming back as **archery** (Joe's decision, 18 Dec 2026: the identity change is stated). Proposed on a new
stamp (`bullRev` 10); bullRev 1 to 9 rounds replay and score exactly as today (`docs/arcade-standard/bullseye.md`).

[Contact sheet 390 × 844](sheet-390x844.png) · [Contact sheet 375 × 667](sheet-375x667.png) · [8 s clip](clip.mp4) ·
frames in [390x844/](390x844/) and [375x667/](375x667/)

## What exists today

bullRev 9: a darts stall seen from the front, ten darts, a drag from the bow at the bottom aims and letting go throws;
longer drags land higher and each dart takes a seeded sideways wind drift; balloons cross the board; the target shrinks
as the range grows. Parts: dart total 150 (full at 112), bull streaks 30, dead-centre darts 20. Kept: the drag-and-release
control family, seeded wind per shot, the gold centre as the prize and the "flight path" (now drawn as a gold trace
behind every arrow). Dropped: the darts stall, balloons and the shrinking board.

## Rules

- **12 arrows in 4 ends of 3**, 60 s. One target boss at the end of a meadow range.
- **Draw**: pull down anywhere and hold. The further you pull, the more power (a flatter flight, less drop over the
  range) and the bigger the sight pin's sway, a seeded loop that grows with the draw.
- **Breath**: keep the finger still at full draw and the breath meter runs: while it lasts the sway shrinks to a third.
  When it runs out the sway comes back larger than before. Let go to shoot. Timing the release inside the breath is the
  skill.
- **Wind**: a seeded wind for each arrow, shown on the flags and the windsock along the range (never as a number on
  Expert, only as the flags lean). It drifts the arrow sideways in flight; you aim off.
- **Moving targets**: on later ends the boss slides on a rail (and on Expert also bobs), on a seeded path the same for
  every player in a room.
- **The hoop**: a small gold hoop on a pole stands a few metres in front of the boss on seeded arrows. An arrow that
  passes through it and still lands on the face is a hoop shot.
- Ring scoring as World Archery's 10-zone face: 10 to 1 from the centre, an X ring inside the 10.

Every rule is integer and on the sim tick (CLAUDE.md rule 1): the sway is a seeded table read by tick, the flight a
fixed-step integer arc, the wind a per-arrow integer drift.

## Controls (phone)

One finger, anywhere in the world: pull down to draw, hold still to steady, lift to shoot. Shown by the coach on the first
arrow (frame 01). The controls bar shows the quiver (12 arrows in four groups of three), the draw meter and the breath
meter, and a one-line hint. Computer: hold the mouse button and drag down the same way; Space held is the breath.

## Scoring (200)

| Part               |     Max | How it pays                                                                                            |
| ------------------ | ------: | ------------------------------------------------------------------------------------------------------ |
| Arrow total (core) |     130 | straight line, full at 108 of the 120 possible ring points                                             |
| Inner tens         |      30 | 3 an X (the inner ten), up to 10                                                                       |
| Hoop shots         |      25 | 5 an arrow through the hoop that also lands on the face, up to 5 (hoops stand on 5 to 7 arrows a deal) |
| Calm ends          |      15 | 5 an end (ends 2 to 4) whose three arrows all land 8 or better                                         |
| **Total**          | **200** |                                                                                                        |

An X counts in the core too, and a hoop shot still scores its ring, so a feature never costs core. No input scores 0. To
be proved before any build: a flawless run (twelve Xs, every hoop) reaches 200 on every dealt deal through the server
replay (Joe's standing rule), with the hoop placed on a line that still reaches the X.

## The signature mechanic

**Draw against breath.** More draw buys a flatter, wind-proof arrow but a wilder sway; the breath window is short, so
every arrow is a choice of how far to pull and when to let go. Nothing else in Joulz asks you to hold still to aim.

## Levels

| Level  | What it adds                                                                                                                                                                    |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Easy   | No wind (the flags hang still); the boss never moves; breath lasts 2.5 s; small sway; no hoops                                                                                  |
| Normal | A steady wind for each end, shown on the flags; a hoop on ends 3 and 4; the boss slides on end 4; breath 2 s                                                                    |
| Hard   | The wind changes between arrows (the flags swing); the boss slides on ends 3 and 4; breath 1.5 s                                                                                |
| Expert | Gusts during the flight (a streamer by the boss shows them as they come); the boss slides and bobs; end 4 shoots from 4 m further back; breath 1 s with a heartbeat in the sway |

Each step adds something to read (changing wind, a moving target, gusts, range), not only less time.

## Joe's eight points

1. **Easy to learn, hard to master**: pull, hold, let go; mastery is reading wind and releasing inside the breath.
2. **Mechanically distinctive**: the breath-and-sway release is the one defining feature.
3. **Skill not luck**: sway, wind and target paths are seeded and shown; the same release always gives the same arrow.
4. **Harder levels add complexity**: changing wind, gusts in flight, moving and bobbing bosses, a longer range.
5. **Satisfying to improve at**: tight groups on the face are visible progress; the X is a clear, earned moment.
6. **Replayable**: the wind, hoop places and target paths change every deal.
7. **Visually distinctive yet Joulz**: a golden-hour meadow range over the shoulder, unlike any other game; the gold
   flight trace keeps the Flightpath name; Joulz header, reveal and gold only for the X and the score.
8. **Competitively engaging**: the last end is tense (a calm end or a gust), and a hoop shot is a show-off moment a room
   sees on the reveal.

## Risks

- Holding still on a phone screen while the clock runs must feel fair: the breath meter must be read at a glance.
  Needs Joe's device test.
- A target 18 m away is small on a 375 px phone: the face must stay at least as large as in these pictures, and the X
  ring readable on the reveal.
- The hoop must never sit where no arrow can pass it and still score 10, or the 200 proof fails.
- Archery replaces darts entirely: players who liked the old stall lose it (it stays in history and replays).
- 3D on low-end phones: the 2D renderer stays as the fallback (docs/three-engine.md); a 2D archery view must be drawn too.

## Look

A golden-hour meadow range seen over the archer's shoulder: a recurve bow with a brass sight pin in the foreground, a
straw boss on an A-frame with a World Archery face, flags and a windsock along the range, a tree line against a warm
sky, a string of bunting as a nod to the old fairground stall. Win: the last arrow lands in the X, the inner ten lights
gold and sparks fly from it. Loss: the last arrow is caught by a gust and buried in the grass past the boss, the range
dims under a red edge.

The pictures are three.js scenes drawn live in headless Chromium (the gallery's `source/`), not the build.

## Round 2 (Joe's notes, 18 Dec 2026)

Joe asked for a lit foreground, a bigger arrow in flight and the breath hold made the clearest thing on screen.

- **Lit foreground.** The plain grass in the lower half is now a timber shooting deck running from the line towards
  the boss: clear-coated planks, brass edges with warm strip lights, a gold inlay for the shooting line, lane bollards
  with lamps down both sides, pools of light on the grass and a festoon of bulbs across the range. The lamps fade in
  the loss.
- **Breath hold.** While you hold still, the range dims to a spotlight round the sight, a thick cyan ring fills round
  the pin with tick marks, and a label counts down the breath left ("Holding breath 0.9 s"). The sway loop calms inside
  the ring. It is now the brightest, highest-contrast thing on screen in every level frame and in the clip.
- **Arrow in flight.** Play 2 is now a chase camera just behind and above the arrow, so its length, fletching and gold
  trace read at phone size, with the lit hoop ahead. The arrow is drawn 1.4× thick and 1.1× long for legibility; the sim
  scores on the tip's path only, and the tip sits on the path, so the bounds rule holds at the point that collides.
  Seen from behind the bow (the clip) an arrow flying away still reads mostly as its trace; that is honest perspective.
- No rule or score change: the parts still sum to 200 as above.

## Signed off (Joe, 18 Dec 2026)

Joe signed off this gallery after round 2. These rules apply when the game is built (in a new session):

- **Finish edges:** gold for every win, red for every loss. The family-colour win edge is dropped.
- **Reveal strip:** the score shows "of 200" under the number (stacked), so the longest tier word ("Supercharged") fits
  beside a full-size Breakdown at 375 (`reveal-strip-proof.png` in the gallery root).
- **Build fix:** richer far trees in place of round 2's plain low-poly cones.
