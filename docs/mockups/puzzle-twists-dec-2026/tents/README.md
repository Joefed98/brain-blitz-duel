# Tents and Trees · A way to the gate

**Verdict: OK.**
- A tent tucked into a corner beside its tree is legal by today's rules, and wrong if two trees seal it in.
- The catch: tents never touch, so sealed pockets are rare unless the generator plants them.
- The rule bites at a few spots per board, not everywhere.

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Today and the upgrade

**Today** (`depthRev 2`):
- An 8 × 9 mown field with pine trees, canvas tents and wooden signposts.
- About a third of the counts are hidden as "?".
- Clean camp 10.

**The upgrade** keeps the field, the trees, the tents, the signposts and the dusk-and-lanterns win.
- **New:** a wooden gate in the hedge.
- **New:** each tent's lantern is lit when the tent has a way out and dark when it is sealed in. This is a live readout that is recomputed from the board and never stored.

## The rule

- Every tent must touch, side by side, an empty square that joins the gate by side-by-side steps over empty squares.
  - Trees and tents block the way.
  - Grass marks count as empty ground.
- Today's rules stay: one tent per tree, the counts, and tents never touching, even diagonally.

**Cut:** nothing is points-only today; clean camp counts wrong tents. It grows to fill the new split.

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app | [375x667](375x667/0-today.png) | [390x844](390x844/0-today.png) |
| 1 | The twist: each tent needs open ground, not trees or tents, all the way to the gate. A tent with a way out lights its lantern. | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: the corner tree’s tent goes at the top, beside open ground, and the corner square becomes grass. | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: a tent in the corner beside its tree. Fine by today’s rules, but two trees seal it in, so its lantern stays dark. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: every count met and every lantern lit; dusk falls as today. The board’s edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: the sealed corner tent stayed, so the top row’s counts never worked out before the buzzer. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): the solution, with the gate and the open ground drawn. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

**The example field** was built by hand:
- 13 trees and 13 tents, with no two tents touching (checked).
- The counts are worked out from that answer.
- It shows the idea only; it is not proved to have one answer.

**The trap:** the corner square between two trees.

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | One gate, no hidden counts. The rule matters at one spot. |
| Normal | One gate, a third of the counts hidden. The rule is needed for at least two deductions. |
| Hard | Two gates (either will do), half the counts hidden. The player must check which gate each pocket can reach. |
| Expert | One gate. **New:** short hedges on some square edges inside the field; they block the way but not tents. |

## Scoring (new stamp `tentsRev 1`, a new key; puzzle standard)

- **Finish:** 150 + speed up to 30 (full by 45 s) + **clean camp 20**, −5 per distinct wrong tent ever placed. Today's notes rule stays: a tent turned to grass on the very next tap is free.
- **Unfinished:** 120 × share of right tents + up to 10 early, −10 per wrong tent standing (at most 130).
- **Older stamps:** `depthRev` 2 rounds replay and score as today.

## Solver and proof

`countTentSolutions` gains a connectivity test.
- **At each leaf:** flood from the gate over empty squares, and check every tent touches the flood.
- **To prune:** flood over empty-or-undecided squares. If a placed tent touches none of them, cut the branch.

A board is kept only if:
- it has **exactly one answer with the rule**;
- it has **more than one answer without it**, so the rule is needed;
- the person-style solver (`logicHuman.server.ts`) needs the rule at least twice on Normal.

The generator plants trees in edge and corner pockets to make the rule matter.

## Multiplayer

- **Seed and moves only:** the seed deals the board; the answer is today's tap timeline.
- **Rival progress at a glance:** tents pitched (n of 13). Lit lanterns are display only and are not counted.
- **The first 20 seconds:** the 0 rows and columns and the obvious pairs give the first tents inside 10 s, as today.
