# The bigger Captain: Grappler and Moon Climb (24 December 2026)

Joe asked for a small increase in the hero's size. The bodies are bigger on new stamps, so the art grows and still collides
honestly. Rules: `docs/arcade-standard/swing.md` "swingRev 22", `docs/arcade-standard/ricochet.md` "ricoRev 10".
Sheets, both sizes, Normal, the same course and tick: `swing-before-after-signed.jpg`, `ricochet-before-after-signed.jpg`.

## Sizes

| | Before | After | Signed |
|---|---|---|---|
| Grappler's body (sim px) | 28 across | 44 across | |
| Grappler, on a platform (375x667, 390x844) | 26, 29 px tall | 42, 50 | 90 to 110 |
| Grappler, swinging | 19, 22 | 33, 36 | 90 to 110 |
| Grappler, flying | 19, 22 | 34, 41 | 90 to 110 |
| Moon Climb's body (sim px) | 26 by 52 | 44 by 52 | |
| Moon Climb, on a wall | 48, 50 | 65, 67.5 | about 113 |
| Moon Climb, leaping | 53, 55 | 68, 71 | about 113 |

Heights are the man's standing height in that pose, on the screen. He is at most 1.9 px past the body in any pose
(`action-hero-check --sizes`). His cape flies past it, as before.

## Check lines and fixtures (approved and applied, 24 December 2026)

Joe's yes covered both patches and the two intro demos. `check-lines.patch` and `check-lines-batch-health.patch` are the record of
what was applied, before and after. `deal-identity-check` also fails on the batch without this branch (83 lines); with these lines
this branch adds none.

| File | Before | After |
|---|---|---|
| `scripts/arcade-standard-check.ts` 118 | `type: "swing", field: "swingRev", rev: 21` | `rev: 22` |
| `scripts/arcade-standard-check.ts` 212 | `type: "ricochet", field: "ricoRev", rev: 9` | `rev: 10` |
| `scripts/arcade-standard/swing.ts` | entry on swingRev 21, `before: 20`, swingRev 21's deal | swingRev 22, `before: 21`, swingRev 22's deal |
| `scripts/arcade-standard/ricochet.ts` | entry on ricoRev 9, `before: 8`, ricoRev 9's deal | ricoRev 10, `before: 9`, ricoRev 10's deal |
| `scripts/swing-race-check.ts` 76 | `p.swingRev === 21 && SWING_V21_DEAL[level].includes(p.seed)` | `p.swingRev === 22 && SWING_V22_DEAL[level].includes(p.seed)` |
| `scripts/moon-race-check.ts` 68 | `p.ricoRev === 9 && MOON_V9_DEAL[level].includes(p.seed)` | `p.ricoRev === 10 && MOON_V10_DEAL[level].includes(p.seed)` |
| `scripts/moon-gestures-check.ts` 99 | `[[], 9],` | `[["ricoPreHero"], 9],` and `[[], 10],` |
| `scripts/ricochet-overhaul-check.ts` 390 | `generateRicochet().ricoRev === 9` | `=== 10` |
| `scripts/ricochet-overhaul-check.ts` 399 | `LIVE_BANDS.ricochet!.rev === 9 && … .std === MOON_RACE_STD_SPEC` | `=== 10 && … MOON_HERO_STD_SPEC` |
| `scripts/ricochet-overhaul-check.ts` 400 | `ARCADE_STANDARD.ricochet!.spec === MOON_RACE_STD_SPEC` | `MOON_HERO_STD_SPEC` |
| `scripts/ricochet-overhaul-check.ts` 401 | `/ricochet": "[^"]*ricoRev=9/` | `ricoRev=10` |
| `scripts/deal-identity-lib.ts` 157 | the last pin in the list | `… , "swingPreHero", "ricoPreHero"]` |
| `scripts/deal-identity-check.ts` 184 | `names.size === 215`, "215 era switches" | `names.size === 217`, "217 era switches" |

**The two intro demos** are recorded on swingRev 22 and ricoRev 10 (`bun scripts/action-demos-record.ts swing ricochet`), 200 each through
the server replay; the other four entries of `scripts/fixtures/action-demos.json` are as they were. The swingRev 21 and ricoRev 9 runs are kept in
`scripts/fixtures/archive/dec-2026/action-demos-swing21-ricochet9.json`. `ACTION_DEMO_REVS`, the two stop rules and Grappler's intro still moved with
them. The live app shows the still until the demos are saved (`scripts/action-demos-save.ts`, `docs/demo-replay-audit.md`). Lines that moved with them:

| File | Before | After |
|---|---|---|
| `scripts/swing-x200-check.ts` 343 | `SWING_REV_RACE`, "swingRev 21 ... 13 to 20" | `SWING_REV_HERO`, "swingRev 22 ... 13 to 21" |
| `scripts/swing-overhaul-check.ts` 28, 222 | `SWING_REV_RACE`, "swingRev 21" | `SWING_REV_HERO`, "swingRev 22" |
| `scripts/swing-dark-check.ts` 580, `swing-rework-check.ts` 543, `swing-slide-check.ts` 536 (the demo line, over the patch) | `SWING_REV_RACE`, "swingRev 21" | `SWING_REV_HERO`, "swingRev 22" |
| `scripts/ricochet-mid-check.ts` 188 (the demo line, over the patch) | `MOON_REV_RACE`, "ricoRev 9" | `MOON_REV_HERO`, "ricoRev 10" |
| `scripts/action-demos-check.ts`, the stamps whose demos stay stopped | from 20 and from 8 | 21 and 9 added |

## The batch health report's lines, on these stamps

`docs/batch-health-dec24.md` (branch `claude/batch-health-dec24`) proposes new lines for five Grappler checks and `ricochet-mid-check`.
It was written against the batch, which deals swingRev 21 and ricoRev 9. With this branch merged, use
`check-lines-batch-health.patch` for those files instead: the same lines, naming 22 and 10. `swing-rev8-check` is the same in both.
Tried in a scratch copy first, then applied:

| Check | The report's lines as written | This patch |
|---|---|---|
| `swing-dark-check` | fail (1 of 16,579) | pass |
| `swing-rework-check` | fail (1 of 2,926) | pass |
| `swing-slide-check` | fail (1 of 996) | pass |
| `swing-ladder-check` | not finished | pass (100) |
| `ricochet-mid-check` | not tried | pass (90) |
| `swing-rev8-check` | pass | pass |

The report's High Rise lines (`skyline-rev12`, `-levels`, `-ladder`, `-overhaul`) pass here as written.
