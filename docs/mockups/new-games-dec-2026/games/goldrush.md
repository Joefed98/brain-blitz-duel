# Gold Rush (proposed group: Retro, `goldrush`)

**Goal:** dig for gems, dodge the falling rocks and the beetles, then choose: escape with your haul, or go deeper.

**How it's played.** A pixel cave of dirt, rocks and gems. Swipe or use the thumb pad to dig one square at a time; dirt you dig vanishes. A rock with nothing under it falls, and it crushes you if you are under it. Beetles patrol the tunnels on fixed beats; touching one costs a life (you have three). Gems go in your pack. When you have enough, a ladder exit and a hatch glow:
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

**Found while drawing.** (1) The spec didn't say where the exit and hatch sit; the pictures put both in a chamber at the bottom of each cave, four tiles apart, so one frame can show the choice. That means every run digs to the bottom before it can escape. (2) A loss scores almost nothing (+10 after 14 gems, because only escaped gems count). That follows the rules as written but is harsh; the only soft floor is the depth credit. Joe may want a small credit for gems carried when you die.
