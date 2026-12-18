# Double Take · Linked differences

**Verdict: weak.**
- Double Take is a looking game, not a planning game.
- Linked pairs ask the player to spot both halves before tapping, which is a small decision.
- But a broken pair mostly feels like a penalty for tapping in the "wrong" order.

**Recommendation: keep today's game.**
- Cut the hidden bonus difference.
- Move its 20 points into speed and the clean-taps bonus.
- Offer linked pairs on Hard and Expert only, if at all.

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Today and the upgrade

**Today** (`spotRev 5`):
- Two painted scenes per round (harbour, night market, forest camp).
- Six differences each, in two panels stacked.
- One hidden 7th difference worth 20, and clean taps worth 10.

**About the scene:** the gallery draws a flat stand-in for "Harbour at dusk". The real painted scenes stay as they are; only the rings are today's (gold and red).

## The rule (as proposed)

**What a pair is:** the same change made to two copies of the same thing, both visible. For example, both lanterns turn blue, or both boat flags vanish.
- Pairs are decided by what is drawn, never by a story ("the fisherman took the net").
- No single difference may be the same change to a thing that has a twin, so "is this a pair?" always has one answer.

**How a pair is tapped:**
- Tapping one half shows a dashed gold ring and a "1 of 2" tag. The next tap must be its partner, which joins the pair with a gold thread.
- Any other tap drops the half and costs one miss. If that other tap was a real difference, it still counts.
- The chip row above the pictures shows singles and pairs.

**Cut:** the hidden bonus difference (20). Joe's call: it only adds points.

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app | [375x667 (intro)](375x667/0-today-intro.png) | [390x844 (intro)](390x844/0-today-intro.png) |
| 1 | The twist: some differences are linked: the same change made to two copies of the same thing (both lanterns turned blue). Tap one, and your next tap must be its partner. | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: spot both lanterns before tapping, then tap them one after the other. The pair joins with a gold thread. | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: tap one lantern, then the new cloud. The cloud is a real difference and counts, but the pair breaks: the lantern half drops and costs a miss. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: all six, both pairs joined, no miss. The scene comes alive as today, and the edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: four singles found, both pairs left; the dashed white rings show where they were. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): the changed picture with every difference ringed and each pair threaded. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | 4 per picture, no pairs. |
| Normal | 6 per picture, 2 of them pairs (as drawn). The recommendation: 6 singles, as today. |
| Hard | 8 per picture, 3 pairs. |
| Expert | 9 per picture, 3 pairs, and the lower panel mirrored (today's Expert). |

## Scoring (new stamp `spotRev 6`, puzzle standard)

- **Finish:** 150 + speed up to 30 (full by 40 s) + **clean taps 20**, −5 per miss. A broken pair is a miss. Today's limit of 5 misses per picture still allows a finish.
- **Unfinished:** 10 per difference + up to 0.8 each early − 4 per miss (at most 130). The hidden difference no longer counts.
- **Older stamps:** `spotRev` 5 and older replay as today, hidden bonus included.

## Proof

No solver is needed: the differences are stored in the deal. The deal checks:
- the two halves of each pair are the same sprite kind with the same change;
- the halves are at least two tap circles apart;
- no single difference matches a pair's description;
- today's rules hold: 44 px circles and no touching differences.

## Multiplayer

- **Seed and moves only:** the seed deals the scenes and changes; the answer is today's tap log, in order, so the server can check the pairs.
- **Rival progress at a glance:** differences found (n of 12).
- **The first 20 seconds:** the large changes are found in the first seconds, as today.
