# High Rise · counterbalanced floors (+ reinforcement)

Sheets: [`390 × 844`](sheets/highrise-390x844.webp) · [`375 × 667`](sheets/highrise-375x667.webp) · clip: [`clips/highrise-signature.webp`](clips/highrise-signature.webp) · today: `skylineRev 14` (main). Everything here goes on one new stamp (the next free `skylineRev`); rounds on 14 and older replay and score as now.

**Signed off by Joe (18 Dec) as drawn.**

## The signature

Every floor shifts the tower's centre of mass. The tower **leans** towards it (about 1° per 4 px, at most 7°), and the
balance point is always on screen: a ring at the centre of mass, a plumb line down to a five-zone footprint gauge on the
street (centre green, amber, red) and the same gauge in the HUD. Before every drop the crane shows a dashed **BALANCE**
outline where the next floor would bring the centre of mass home. An offset drop that lands there rebalances the tower.
Nothing is hidden: lean, gauge and balance outline are all drawn from the sim's own numbers.

Layered on it, **reinforcement**: today's gold blocks become steel-braced reinforcement floors. A floor dropped on a
reinforcement floor may overhang it further before it is trimmed (the bracket arms show the extra overhang), so steel is
where you take the big counterbalancing offsets. Wide and narrow blocks stay (they also weigh more and less, so they move
the centre of mass more or less). The **wind for the next drop is forecast** on the hanging block (streaks and the
landing curve, and the NEXT WIND pill), so a wind drop is read, not guessed.

## Trimmed set

| | |
|---|---|
| **Kept** | Floors, lives, wide and narrow blocks, the trim of overhang (today's), wind (now forecast). |
| **Changed** | Gold blocks → reinforcement floors (bigger overhang allowed on them). Wind → forecast before each drop. Gold rule: the balance ring and outline use gold because they are "where you act"; steel is not gold. |
| **Cut** | Perfect streak (and its PERFECT pop as a score), the automatic wide-block rescue (a wide block is now only dealt by the seed, never handed out when you are failing). |
| **Unchanged** | Overcharge stays as it is (decided later in the scoring pass). |

## Levels

| Level | Adds |
|---|---|
| **E** | Balance outline always shown, wind only on every fifth drop, reinforcement every 6th floor. Lean zones wide. |
| **N** | Wind on about a third of drops (always forecast), wide and narrow blocks dealt. |
| **H** | Heavier wide blocks (weight 1.5), wind strength 2, reinforcement every 10th floor, so offsets must be planned two floors ahead. |
| **X** | Gusts that change between forecast and drop (the forecast shows both arrows), the balance outline only while the trolley is still, narrow zones. |

## The 200 (Joe's split; every part is a sim count)

| Part | Pts | What the server counts in the replay |
|---|---|---|
| Floors | 85 | Floors landed (`floors`), on the standard curve to the deal's full line. |
| Floors within balance | 55 | Floors whose landing left the centre of mass inside the centre zone (`|com| ≤ 0.35 × base half-width`), counted on the landing tick. |
| Reinforcement landings | 35 | Floors landed on a reinforcement floor, of those the deal offers. |
| Width left | 25 | The top floor's width at the run's end as a share of the starting width (integer px). |

Toppling costs a life (no score part). All four are counts the sim keeps; none depends on intent.

## Multiplayer (race, ghost, live, Versus)

1. **Seeded and input-only.** Block widths, reinforcement floors and every wind (and its forecast) are dealt from the room seed; the only input is the drop tick. A ghost replay of another player's input log reproduces their tower exactly.
2. **The rival at a glance** (mid-play frame, bottom-left card): a mini tower drawn at the rival's real lean, their floor count, a word for the zone ("leaning left") and the same five-zone gauge with their marker.
3. **Ticks up live.** Floors, floors in balance and reinforcement landings rise on the landing tick; width left is shown live (it only falls), so the race strip and the opponent's score move with every drop.
4. **Versus hook:** *Crosswind* — your rebalance sends a one-drop gust to the rival's forecast (named only, not built).
5. **First 20 seconds:** the tower leans from the third floor, the first balance outline appears on drop 4 and the first reinforcement floor by floor 6 on N, so the mechanic is in play inside 20 s.

## Risks

- A lean that is too large reads as the tower falling; capped at 7° and the topple only happens past the red zone.
- Two kinds of "overhang allowance" (trim vs reinforcement) must be explained in one line: the bracket arms are that line.
- Wind forecast plus balance outline could make drops solvable by eye; H and X answer by moving weight (heavy wides) and gusts.
- Width left rewards safe straight drops, balance rewards offsets: the tension is intended, but the bands need a check once built.

## Alternative (close)

Drop the **dashed BALANCE outline** on N and above and keep only the plumb line and gauge: harder to learn, purer skill.
Shown here with the outline because the brief says "nothing hidden".
