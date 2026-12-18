# Polypotions · The one-pour vial

**Verdict: strong.** Pouring into the empty flask was always safe today. Now the empty flask is a vial that takes one pour all round, and on the pictured rack only one of the nine pours it could take first keeps the board sortable. Today's opening pour is one of the eight that ruin it.

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Today and the upgrade

**Today** (`tubesRev 3`, `depthRev 3`):
- Ten glass flasks on two wooden shelves, liquid layers with symbols, finished flasks corked and lit.
- Tap a flask to lift it, tap another to pour; Pours n/30 (par + 6) and Par above the rack; Undo gives the pour back.
- Expert hides every layer under the top one until it is uncovered.

**The upgrade** keeps the flasks, shelves, pours and corks.
- **New:** the empty flask gets a brass collar on its neck and a brass tag above it: "⚗ 1 pour", then "0 left".
- **New:** the tag greys out once the pour is spent; the vial is ringed gold or red in the result.

## The rule

- The vial takes **one pour for the whole round**. After that nothing more can go in; pouring out of it stays free.
- Undo gives the vial its pour back, as Undo gives back pours today.
- Everything else is today's: a pour moves the top run onto the same colour or into space, and par + 6 pours is the limit.

**Cut: hidden layers** (Expert's `hidden: true`, `src/lib/levels/gameLevels.ts` and `generateTubesLevel` in `src/lib/duel/tubes.server.ts`). It adds no points (the grade ignores it), but it isn't a planning decision either: it hides the board, so a pour is planned against layers the player can't see. With a one-pour vial that would make the vial's pour a blind guess. Expert gets a second limited spare instead (Levels).

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app | [375x667](375x667/0-today.png) | [390x844](390x844/0-today.png) |
| 1 | The twist: the empty flask is a vial with a brass collar. It takes one pour for the whole round (pouring out stays free), so what goes in first is a choice you can’t take back. | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: red from flask 3 into the vial. Of the nine first pours the vial could take, only red keeps the board finishable, and par stays 24. | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: purple from flask 2 into the vial, today’s opening pour. Legal and tidy, but it spends the vial’s only pour, and with purple in it the board can no longer be sorted. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: every potion corked in 24 pours, par, with the vial used once. The flasks light as today, and the board’s edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: the average line. Purple went into the vial first; every later line ran out of room, and the clock ran out with the rack still mixed. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): the sorted rack, with the vial ringed: red was its one pour. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

**The pictured rack is today's intro example** (10 flasks, 8 colours, par 24), played with real taps. Proved by A* (`tubesLowerBound`, as `tubesLevelMinimum`) with the vial's pours as part of the state:
- with **no** pour into the vial the rack can't be sorted at all (the search runs dry), so the spare is needed;
- with **one** pour the minimum is **24**, today's par;
- of the nine possible first pours into the vial, **only red** (flask 3's top) leaves the rack sortable. The other eight, today's stored opening (purple from flask 2) among them, leave no way to finish;
- the winning line pictured is 24 pours with one pour into the vial. **Not proved unique** (Polypotions is scored on par, not a single answer).

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | 6 flasks, 4 colours. The vial takes **two** pours, so the player learns the vial is a resource. |
| Normal | 10 flasks, 8 colours, a one-pour vial (pictured). The deal is kept only when most first pours into the vial are dead ends. |
| Hard | 12 flasks, 10 colours, 6 layers, a one-pour vial; the right pour for the vial is not the first one available (the best line saves it for mid-game). |
| Expert | Hard's rack, every layer on show. **New:** a second spare, sealed to one colour (its label shows the symbol), that takes only that colour. Two spares, each with its own limit. |

## Scoring (new stamp `tubesRev 4`, puzzle standard)

- **Today** (`tubesRev 3`): 150 + speed 35 (full by 45 s) + par 15 (full at par, 0 at twice par).
- **Proposed:** 150 + speed up to **30** (full by 45 s) + **par 20**, where par is the minimum with the vial's limit. The pour limit stays par + 6; Undo gives the pour back.
- **Unfinished:** today's share credit (up to 120) + up to 10 early, at most 130.
- **Older stamps:** `tubesRev` 1 to 3 replay as today.

## Solver and proof

- `tubesLevelMinimum` (A* on `tubesLowerBound`, `src/lib/duel/solverProgress.server.ts`) with two changes: the state carries the vial's pours left, and the vial is kept out of `flasksKey`'s sorting, since it is no longer a flask like the others.
- A rack is kept if: it **can't** be sorted without the vial; its minimum with the vial is in the level's band; and at least half of the vial's possible first pours leave no way to finish (each checked by the same search running dry), so the choice matters.
- `scripts/logic-1-levels-check.ts` re-proves the minimum and the dead ends.

## Multiplayer

- **Seed and moves only:** the seed deals the rack and which flask is the vial; the answer is today's pour log (pours, Undo, Reset), and the server's replay refuses a second pour into the vial.
- **Rival progress at a glance:** corked flasks (n of 8) and a brass dot for the vial, filled once it is spent.
- **The first 20 seconds:** the vial decision is the opening, so a rival's first glance already shows who spent it and on what.

## Decisions for Joe

1. **Does Undo give the vial its pour back?** Recommend **yes**, as Undo gives back pours today. A slip of the thumb shouldn't end the round.
2. **Cut Expert's hidden layers and use a colour-sealed second spare instead?** Recommend **yes**: hidden layers turn the vial's pour into a guess.
3. **Show "0 left" only, or also grey the vial's mouth?** Recommend **the tag only**, so the board itself is unchanged.
