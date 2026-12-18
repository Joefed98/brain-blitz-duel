# Lamplighter · Corner lamps

**Verdict: OK.** Which way a corner lamp faces decides whether the lamp beside it can stay. It adds a second question to each bracket square: whether to place a lamp, and which way it faces.

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Today and the upgrade

**Today** (`depthRev 2`):
- A 9 × 10 room with raised charcoal walls, some numbered, and amber light.
- A tap cycles lamp, dot, empty.
- Clean 10.

**The upgrade** keeps the room, the walls, the amber light and the bulbs.
- **New:** two **bracket squares**, marked by four corner ticks.
- A lamp placed on a bracket is a **corner lamp**: a bulb with a dark hood on two sides and an arrow showing the two sides it lights.

## The rule

- A corner lamp lights its two sides, in straight lines up to the first wall, like any lamp.
- Its hood is a wall on its two dark sides: light arriving there stops.
- **Clashes:** light arriving on a side it lights is a clash, and so is its own light reaching any lamp. Lamps never light each other.
- **Tap cycle on a bracket:**

  | Tap | Square becomes |
  | --- | --- |
  | 1 | Lamp facing up and left |
  | 2 | Lamp facing up and right |
  | 3 | Lamp facing down and right |
  | 4 | Lamp facing down and left |
  | 5 | Dot |
  | 6 | Empty |

  The choice between this cycle and a long press to turn is decision 4 in the [index](../README.md#decisions-for-joe).
- A wall's number counts every lamp beside it, corner lamps included.
- A bracket may stay empty if other lamps light it.

**Why it doesn't feel like Lightbender:**
- No beam bends or bounces, nothing is fired and there are no gems.
- Light is still straight rows and columns ending at walls.
- The new piece is a turnable bit of wall, not a mirror.

**Cut:** nothing is points-only today; the clean bonus counts wrong lamps. It grows to fill the new split.

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app | [375x667](375x667/0-today.png) | [390x844](390x844/0-today.png) |
| 1 | The twist: a lamp on a bracket square is a corner lamp. It lights only two neighbouring sides, the arrow shows which; tap it to turn. Nothing bounces: light still stops at the first wall. | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: turn the corner lamp up and left. Its back stays dark, so the 2 on the right wall can take the lamp beside it on the same row. | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: face it up and right. It lights more squares, a perfectly good lamp, but now it shines on the 2 wall’s lamp and both turn red. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: every square lit with no clash, both corner lamps turned the only way that works. The board’s edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: the corner lamp was never turned back. The clash stayed and the left side was still dark at the buzzer. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): the solution, each corner lamp drawn with its arrow. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

**How the example was built:**
- The answer was made by a greedy fill under the rule above, and the wall numbers were worked out from it.
- Checked: all 74 squares lit, no clash, both corner lamps used.
- It is **not** proved to have one answer; that is the generator's job below.

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | One bracket, with no numbered wall beside it. |
| Normal | Two brackets. Each corner lamp's facing is forced by a numbered wall's lamp in its row or column. |
| Hard | Three brackets. One of them must stay empty, so the hint "a bracket wants a lamp" is wrong. |
| Expert | Three brackets, fewer numbers. **New:** a numbered wall beside a bracket, so the corner lamp counts toward that number. |

## Scoring (new stamp `lampRev 1`, a new key; puzzle standard)

- **Finish:** 150 + speed up to 30 (full by 45 s) + **clean 20**, −5 per square that ever held a wrong lamp.
  - Turning a corner lamp is free; its facing is graded only at the end.
  - Today's notes rule stays: a lamp turned into a dot on the next tap is free.
- **Unfinished:** 120 × share of answer squares holding the right lamp, facing included, + up to 10 early, −5 per other lamp (at most 130).
- **Older stamps:** `depthRev` 2 rounds replay as today.

## Solver and proof

`countLightUpSolutions` treats a bracket square as having six states (empty, or a lamp facing one of four ways, with the dot as empty).

A board is kept only if:
- there is **exactly one answer, facings included**;
- with the brackets read as ordinary squares, the board has **no answer or several**, so the corner lamps are needed;
- `logicHuman.server.ts` solves it in the level's band.

Normal keeps a pre-built bank, as today.

## Multiplayer

- **Seed and moves only:** the seed deals the board; the answer is today's tap timeline, which now holds the facing taps.
- **Rival progress at a glance:** squares lit in per cent, as the race strip shows in frame 2.
- **The first 20 seconds:** the 0 and 4 walls give lamps at once, as today.

## Against Lightbender (Joe's review, 18 Dec 2026)

**They touch on the surface, not in play.** Both have a piece you tap to aim light two ways (a corner lamp; round 2's glass splitter in [Lightbender](../laser/README.md#against-lamplighter)).
- **Lamplighter:** every lamp is its own fixed light; the job is to light every square with no lamp lighting another. Light stops at the first wall and never bounces.
- **Lightbender:** one emitter's beam travels, bounces on mirrors and is fired a few times; the job is to route it past bombs to the gems.
- If Joe wants no overlap at all, Lightbender keeps today's T splitter (arms opposite, not neighbouring) and only cuts its first-shot bonus. The corner lamps stay as signed.
