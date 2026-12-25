# Bomb Defusal · Changing panel states

**Verdict: OK.** A cut that every order card allows can still be wrong, because it changes the panel under a later step. In the pictured case, cutting wire 4 first breaks no card, but it pushes the switch over, and A can then never be pressed. Underneath it is still an order puzzle (a state link works out as one more "before"), but the player has to read it off the panel, not off a card.

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Today and the upgrade

**Today** (`bombVersion 3`, `depthRev 2`):
- The steel case with seven braided wires on the green board.
- The red clock display, the status LED, the three-way switch, and the A and B keys.
- Six picture cards above the case: "2nd A", "4 → 1", "5th 2", "6 then A" and so on. A card ticks once its actions are made.
- Tap wires and keys in order, then DEFUSE. Nothing reacts before DEFUSE (Expert judges each step at once).
- Speed only: no bonus.

**The upgrade** keeps the case, the wires, the cards, the switch and DEFUSE.
- **New:** a **state tag** on a wire, printed before the round starts: scissors, the wire's number, and the part it changes (here "✂ 4 → switch to the right").
- **New:** a **state card** in today's card style that reads the panel: "A while the switch is in the middle".
- **New:** the switch on the case **moves** when the tagged wire is cut, so the panel always shows its state now.

## The rule

- A tagged wire changes one part of the panel when it is cut: the switch moves, or (Expert) another wire's colour shifts.
- Every change is printed on its wire from the start. Nothing changes that isn't tagged.
- A state card holds only while the panel is in that state. A step taken in the wrong state is a wrong step, as today.
- The order cards are today's. The order you cut in is still the whole decision; the tags make some legal-looking orders wrong.

**Cut:** nothing. Today's Bomb Defusal has no bonus, so nothing is points-only. The 30 + 20 split needs a bonus, and the proposal adds one (see Scoring).

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app | [375x667](375x667/0-today.png) | [390x844](390x844/0-today.png) |
| 1 | The twist: a wire can change the panel. Wire 4’s tag says cutting it pushes the switch to the right, and the new card says A presses only while the switch is in the middle. | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: cut wire 6 and press A straight away, while the switch is still in the middle. Now wire 4 can go and push the switch over. | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: cut wire 4 first. Every order card allows it, but the switch goes to the right and stays there, so A can never be pressed. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: 6, A, 4, 7, 2, 1, with A pressed before wire 4 moved the switch. The case defuses as today, and the board’s edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: the average line. Wire 4 went first, then 6, then A with the switch on the right; the press is wrong at step 3 and the bomb goes off at DEFUSE. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): the defused case, with the state card and wire 4’s tag ringed so the player sees why A came first. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

**How the example was made:**
- Drawn on the **live intro example** (Normal: seven wires, six steps, six cards), played with real key presses (1 to 7 cut, A and B press, Enter is DEFUSE).
- The twist replaces one card, "Step 2: press A", with the state card. The tag, the state card and the moved switch are drawn over the live case.
- **Proved by enumeration** (a scratch script, using v3's own model: every ordered pick of 6 of the 9 actions):
  - with the other five cards, **3 orders** pass: 4 6 A 7 2 1, 4 7 6 A 2 1, and 6 A 4 7 2 1;
  - adding the state card leaves **exactly one**: 6, A, 4, 7, 2, 1. That is today's answer, now reached through the switch.

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | 5 wires, 4 steps, as today. **One tag and its state card**, on adjacent cards so the link is easy to see. |
| Normal | 7 wires, 6 steps. One tag and one state card among the order cards, as drawn. |
| Hard | Two tags on the **same part**: one wire pushes the switch over, another pushes it back. A has two windows, and the order cards decide which one. |
| Expert | A **colour shift**: cutting one wire turns another wire's colour (say, wire 5 yellow to red), and a colour card ("cut the red wire last") reads the new colour. Every step judged at once, as today. |

## Scoring (new stamp `bombVersion 4`, puzzle standard)

| Part | Today (`bombVersion 3`, `depthRev 2`) | Proposed (`bombVersion 4`) |
| --- | --- | --- |
| Speed | up to 50, full by 30 s on Normal | up to **30**, same timing |
| Bonus | none | **no reset 20**: −10 per Reset, 0 at two |

- **Finish:** 150 + speed up to 30 + no reset up to 20.
  - The bonus counts a thing the player does: starting the sequence again after a wrong guess.
  - The answer must carry the resets for the server to count them, for example an "R" in the action list. That is decision 2.
  - Expert has no Reset (each step is judged at once), so a defuse there always has the full 20.
- **Unfinished:** up to 120 by the share of correct steps, + up to 10 early, as today (at most 130).
- **Older stamps:** `bombVersion` 1 to 3 replay and score as today.

## Solver and proof

The level generator and its proof stay as they are (`src/lib/duel/bombLevels.server.ts`):
- `bombSequences` lists every ordered sequence;
- each clue from `levelClueCandidates` becomes a bit mask;
- a card is kept only if the masks AND to exactly one sequence and every clue is needed (`inspectBombLevel`).

The twist adds:
- a **"state" clue family**. Its byte test walks the sequence, moving the switch (or shifting the colour) at each tagged cut, and checks the state card at the step it governs;
- one more check: dropping the state card must let **two or more** sequences through, so the tag is needed.

Normal's v3 bank (`bomb.server.ts`, `bombBankV3.server.ts`) is rebuilt the same way under the new stamp.

## Multiplayer

- **Seed and moves only:** the seed deals the case, the tags and the cards; the answer is today's action list (plus resets, decision 2).
- **Rival progress at a glance:** steps taken (n of 6), as today's race strip.
- **The first 20 seconds:** the cards read as today. The tag sits on its wire from the start, so a player sees it before the first cut.

## Decisions for Joe

1. **Which part changes on Normal: the switch (as drawn) or the light?** The case's LED already means "defused" when it turns green, so reusing it for a state would mix two meanings. Recommended: the switch.
2. **The bonus: no reset 20 (the answer would log resets), or keep Bomb Defusal speed-only at 50?** Joe's 30 + 20 split needs a bonus, and nothing is counted today. Recommended: no reset, because it rewards reading the tags before cutting.
3. **Hard's two-window switch.** Is a switch that moves back too much for Hard? The alternative is two tags on different parts (switch and colour) on Expert only. Recommended: try it on Hard; it is the one level step that adds a new kind of thinking without adding cards.
