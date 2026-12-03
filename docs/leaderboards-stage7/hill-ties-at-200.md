# King of the Hill: ties at 200 (for Joe's tuning session)

Stage 7 plan, approved 30 Nov 2026. A note for Joe's tuning, not a decision: nothing here changes a level,
a score or a deal.

## What King of the Hill does

- One hill per game, Expert only, each week (UK Monday to Monday). Every game plays a shared, sealed hill deal:
  - **Arcade:** one deal per game per week, unlimited tries; your best run on it counts.
  - **Puzzles and card games:** one deal per UK day, first try counts; your best day of the week counts.
- **Ranking (Joe's order):** highest score, then the fastest finish, then whoever got there first.
- **Arcade games:** a run lasts the game's full time whatever you do, so two runs at the same score tie on finish time
  too. The earliest to reach that score keeps the crown.

## The finding

A realistic elite player, held to the human limits (0.25 s to react, 0.15 s to move), scores exactly 200 on
**21–42 % of Expert runs in all 16 Retro and Action games**. Wherever a strong player is on the hill, the crown
will usually be a tie at 200, settled by who got there first.

Expert, the elite bot (`scripts/d5-ladder-lib.ts`), one run per deal, from the D5 ladder fixtures
(`scripts/fixtures/d5-ladder-<game>.json.gz`, recorded by `scripts/d5-ladder-record.ts`):

| Game | id | Runs | Runs at 200 | Share at 200 | 10th percentile | Median | 90th percentile | Lowest |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Grappler | swing | 96 | 40 | 42 % | 195 | 198 | 200 | 193 |
| Spacewalk | cross | 96 | 29 | 30 % | 152 | 180 | 200 | 83 |
| Roofbound | flip | 96 | 28 | 29 % | 164 | 188 | 200 | 145 |
| Pinball | pinball | 96 | 28 | 29 % | 45 | 175 | 200 | 6 |
| Iron Wall | bastion | 96 | 27 | 28 % | 148 | 184 | 200 | 117 |
| Tempo | beat | 288 | 82 | 28 % | 189 | 197 | 200 | 168 |
| Rally | rally | 96 | 27 | 28 % | 126 | 178 | 200 | 80 |
| High Rise | skyline | 96 | 27 | 28 % | 109 | 186 | 200 | 29 |
| Meteor | snake | 96 | 27 | 28 % | 142 | 197 | 200 | 47 |
| Fission | burst | 96 | 26 | 27 % | 147 | 188 | 200 | 113 |
| Moon Climb | ricochet | 96 | 25 | 26 % | 136 | 190 | 200 | 86 |
| Wavefront | wavefront | 96 | 25 | 26 % | 153 | 190 | 200 | 116 |
| Hover | hover | 96 | 23 | 24 % | 42 | 187 | 200 | 18 |
| Blockzone | blockfall | 288 | 62 | 22 % | 85 | 168 | 200 | 36 |
| Breaker | breaker | 96 | 21 | 22 % | 135 | 170 | 200 | 75 |
| Orbit | orbit | 96 | 20 | 21 % | 159 | 184 | 200 | 134 |

The share is runs at exactly 200 out of all runs; each run is a different Expert deal. Tempo and Blockzone have 288 runs
because their fixtures hold more deals.

To read the figures again, take each fixture's row with `level: "expert"` and `bot: "elite"`. Its `scores` list is
one score per run.

## What it means for a weekly hill

- Arcade hills allow unlimited tries on one deal, so a strong player who plays a few times will likely reach 200.
  Several players can, so first to 200 usually holds the crown for the rest of the week.
- Joe has chosen to keep that order (30 Nov 2026). Questions for the tuning session, if he wants a hill to stay open
  longer:
  - Should Expert's top score be harder to reach in some games?
  - Should the hill favour the latest run at a tied score, or the most tied runs, rather than the earliest?
- **Caveats:**
  - The elite bot is a model of a top player, not a person.
  - These are one run on each of many deals. The hill is many tries on one deal, so the chance a strong player reaches
    200 at least once in a week is higher than the share above.

## Related figures (the plan's Expert deal check)

The Stage 7 gallery also measured how much Expert deals differ from one another, game by game, which is why every hill
plays a shared deal. The gallery is linked from the Stage 7 plan report.
