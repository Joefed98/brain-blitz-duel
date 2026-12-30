# Gemstone  ·  Strategy  /  37

A strong board already. I would keep the visible queue and make it possible to predict a refill several moves before it lands.

**My pick is Name the heir.** The player can identify the precise gem that will matter, then prove it with a swap.

[Open the three strips](sheet.jpg)

40 for gems, 60 for goals, 60 for treasure and 40 for deliberate refills. Each row is a separate proposal.

## A · Fault line

Place a diagonal cut → Clear below it → Refill slides across → Free the chest

- **Play**  Swap two cracked neighbours to leave a diagonal chute for the next fall. One gem crosses columns instead of dropping straight.
- **Mastery**  Clear two columns at different depths so a redirected gem lands under a chest and makes the missing match.
- **Score**  10 each for chute matches that move a chest, up to four.
- **Versus**  Race on matching queues. A diversion changes both columns.

## B · Name the heir

Choose a preview gem → Clear its column → Watch it descend → Complete its triple

- **Play**  Pin a preview gem. Score the call only if its first landing forms a match. One live call at a time.
- **Mastery**  Predict where the pinned gem stops after a simultaneous clear in the adjacent column.
- **Score**  5 per correct first landing, eight calls. A miss locks calls for one swap.
- **Versus**  Race for chest goals. A speculative call may block the next easy one.

## C · Delay the fall

Spot a match → Hold its neighbour → Swap during the pause → Release a cascade

- **Play**  Hold the neighbouring tile as a match resolves. Spend one normal move beneath it before gravity resumes.
- **Mastery**  Trade a guaranteed triple for a four-way junction that will resolve in two waves.
- **Score**  8 per delayed match producing a second wave, five moves.
- **Versus**  Race on the same grid. The extra swap comes from the same budget.

## Deal check for Name the heir

Build eight queue-to-match landings across at least four columns. The marked gem must itself be in the first match after settling. Later cascades cannot retrospectively validate a prediction.

### Replay and art

Signed plate from [codex/strategy-directions-dec26](https://github.com/Joefed98/brain-blitz-duel/tree/codex/strategy-directions-dec26/docs/design/mockups-dec-2026/strategy/round-3/matchup/), `amethyst-cut-mid-390x844.png`. See [the deal and scoring rules](../README.md) for the joint 200 test.

Local Practice probe at 390 × 844 on `b6cdac5858` using scripted controls. The stage reported tick 514 at the last sample. This run exercised the existing build. The deal check above is a proposed acceptance test.
