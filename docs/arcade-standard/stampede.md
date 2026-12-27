# Stampede (`stampede`, `stampedeRev` 1), an Action game

New on 27 Dec 2026 (one of the two games Joe picked from the idea rounds; pitch and mockup on PRs 986 and 1005). Five men run
up a road at pairs of gates. **A gate works only on the men who go through it**, so the game is where the squad straddles the
line: +20 pays twenty for a single man, ×3 wants the crowd, −15 wants nobody. Three walls, each with its number: bring fewer
and the run ends there; bring enough and they pile over it, and one in five runs on.

## Playing

- **Drag to steer** (← → or A D on a computer). The squad crosses the whole road in well under the shortest gap between rows,
  so no row is lost to slow fingers.
- **Hold for a tight pack, lift to fan out** (hold Space on a computer). Fanned, the squad sweeps up the men waiting on the road and
  reaches both outside gates of a row of three; tight, it slips past saws and mobs.
- Saws and red mobs take whoever touches them. Losing everyone ends the run.

## Scoring (200)

| Part | Max | How it pays |
| --- | ---: | --- |
| Gates (core) | 100 | each row pays up to 100, averaged: the better gate for everyone pays 35, the split earns the rest, full at 95 in 100 of the best |
| Walls | 50 | 16, 33, 50 for one, two and all three walls |
| Clean passes | 30 | the saws and mobs passed without losing a man |
| Men picked up | 20 | full at 80 in 100 of those waiting |
| **Total** | **200** | a played run is at least 1, an untouched one 0 |

## Levels

The pace hardly rises (3 px of road a tick on Easy, 3.7 on Expert). A harder level takes the help away and asks for a better eye:

| | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Rows of gates | 5, 5, 5 | 5, 6, 6 | 6, 6, 7 | 6, 7, 7 |
| Help on the gates | what you would come out with | how many go through each | none | none |
| Multiply gates | ×2 | ×2, ×3 | ×2, ×3 | ×2, ×3, ×4 |
| Line off centre / sliding / three gates (in 100) | 0 / 0 / 0 | 25 / 0 / 0 | 40 / 25 / 25 | 50 / 40 / 40 |
| Gaps with a saw or mob (in 100) | 45 | 65 | 80 | 95 |
| Each wall, from "always the better gate" (0) to "every split best" (100) | 0, 0, 5 | 10, 15, 25 | 20, 30, 40 | 30, 40, 55 |

Median scores of the test players (`scripts/stampede-players.ts`, 24 deals a level, `stampede-check`):

| Player | Easy | Normal | Hard | Expert |
| --- | ---: | ---: | ---: | ---: |
| random drags | 20 | 13 | 15 | 17 |
| beginner | 135 | 55 | 34 | 31 |
| good | 175 | 161 | 160 | 149 |
| great | 195 | 200 | 200 | 200 |

About half the rows want a split and the rest one gate for everyone, so whether to split is itself a choice at every row.

## The deal

The road is dealt from the seed at init by playing it through with the best split at every gate, so every number fits the squad
that reaches it. Rooms deal one of 120 seeds a level (`src/lib/duel/stampedeDeal.server.ts`, built by
`scripts/stampede-deal.ts`), each proved to reach 200 through the server replay. `stampede-check` plays all 480 again.

## Art and bounds

Baked figures, gates, saws, mobs and walls (`docs/design/looks-dec-2026/new-games-e/`, `public/action/stampede/`), drawn by
`src/lib/arcade/stampede.renderer.ts` over a road projected by `stampedeLayout.ts`. Every man is drawn where the sim counts him,
the line between two gates is where the sim cuts, and saws and mobs are drawn at their own widths.

## Files

Sim `src/lib/arcade/stampede.ts`, levels `stampedeLevels.ts`, codec and replay `src/lib/duel/stampede.ts`, stage
`src/puzzles/stampede.tsx`, box `src/puzzles/boxes/stampedeBox.tsx`, entry `scripts/arcade-standard/stampede.ts`, sounds
`docs/sound-cues/stampede.md` (all silent slots until recorded).
