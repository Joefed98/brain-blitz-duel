# Stampede (`stampede`, `stampedeRev` 2), an Action game

**Retired on 31 Dec 2026** (Joe, `docs/roster-moves-dec26.md` section 8), with nine others: in `RETIRED_TYPES`, so nothing new deals it. Its code, art,
sounds and this page stay for a possible return after a rework; its stored rounds replay and score as before, and its checks stay.

New on 27 Dec 2026 (one of the two games Joe picked from the idea rounds; pitch and mockup on PRs 986 and 1005). Five men run
up a road at pairs of gates. **A gate works only on the men who go through it, and one gate of most rows has a limit**: “max 12” takes
twelve and any more are lost. So the game is how many go each way: +20 pays twenty for a single man, ×3 wants its twelve and not a man more, −15 wants
nobody. Three walls, each with its number: bring fewer
and the run ends there; bring enough and they pile over it, and one in five runs on.

## Playing

- **Drag to steer** (← → or A D on a computer). The squad crosses the whole road in well under the shortest gap between rows,
  so no row is lost to slow fingers.
- **Hold for a tight pack, lift to fan out** (hold Space on a computer). Fanned, the squad sweeps up the men waiting on the road and
  reaches both outside gates of a row of three; tight, it slips past saws and mobs.
- **The count over each gate** says how many are heading for it (“9 of 12”), at every level. It turns gold when the limit is just
  met and orange when it is passed.
- Saws and red mobs take whoever touches them. Losing everyone ends the run.

## Scoring (200)

| Part | Max | How it pays |
| --- | ---: | --- |
| Gates (core) | 100 | each row pays up to 100, averaged, on **who is left past the saw or mob after it**: the better gate for everyone pays 20, the split earns the rest, full at 95 in 100 of the best |
| Walls | 50 | 16, 33, 50 for one, two and all three walls, each only if more than half its gates were steered to |
| Clean passes | 30 | the saws and mobs passed without losing a man |
| Men picked up | 20 | full at 80 in 100 of those waiting |
| **Total** | **200** | a played run is at least 1, an untouched one 0 |

**Nothing pays on a stretch nobody steered**: between one row and the next the thumb must have moved the squad's target 12 px in
all, or that gate, its clean passes and its men pay nothing. One tap, or one drag, and then nothing scores 5 at most.

## Levels

The pace hardly rises (3 px of road a tick on Easy, 3.7 on Expert). A harder level takes the help away and asks for a better eye:

| | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Rows of gates | 5, 5, 5 | 5, 6, 6 | 6, 6, 7 | 6, 7, 7 |
| Help | the count to come, over the squad | the counts on the gates | the same | the same |
| Multiply gates | ×2 | ×2, ×3 | ×2, ×3 | ×2, ×3, ×4 |
| Line off centre / sliding / three gates (in 100) | 0 / 0 / 0 | 25 / 0 / 0 | 40 / 25 / 25 | 50 / 40 / 40 |
| Gaps with a saw or mob (in 100) | 45 | 60 | 75 | 92 |
| A trap right behind the gate, in the way of the crowd (in 100) | 0 | 25 | 35 | 45 |
| Each wall, from "always the better gate" (0) to "every split best" (100) | −25, −20, −10 | −5, 5, 20 | 10, 20, 35 | 20, 35, 50 |

Median scores of the test players (`scripts/stampede-players.ts`, 24 deals a level, `stampede-check`):

| Player | Easy | Normal | Hard | Expert |
| --- | ---: | ---: | ---: | ---: |
| random drags | 12 | 9 | 10 | 5 |
| beginner | 98 | 25 | 52 | 21 |
| good | 163 | 144 | 92 | 85 |
| great | 198 | 195 | 195 | 197 |
| twitching in the middle | 55 | 13 | 8 | 7 |
| perfect hands, limits ignored (a man or two left behind at every gate) | 148 | 146 | 142 | 135 |

Between two thirds and four fifths of the rows want a split and the rest one gate for everyone, so whether to split is itself a
choice at every row. Codex's review of the sketch (PR 1015) found 125 of 200 for touching nothing and every split worth the same;
the limits, the steering rule and scoring past the trap are the answer, and `stampede-check` holds all three.

## The deal

The road is dealt from the seed at init by playing it through with the best split at every gate, so every number fits the squad
that reaches it. Rooms deal one of 120 seeds a level (`src/lib/duel/stampedeDeal.server.ts`, built by
`scripts/stampede-deal.ts`), each proved to reach 200 through the server replay. `stampede-check` plays all 480 again.

## Rev 2 (30 Dec 2026)

**One rule changed.** In the last 10 ticks before a row of gates, a squad the thumb has brought to rest eases up to 4 px (1 px a
tick) to the nearest place that splits it better, at the fan it will have by then. It never eases to a worse split, off the road, or
on a stretch nobody steered, and it runs back to the thumb after. A thumb covers more than 4 px, so a split missed by a hair was
luck. The road, the gates, the pay and the parts are revision 1's, on the same seeds.

**Revision 1** replays and scores as before (`scripts/fixtures/stampede-rev1.json`, 24 logs graded by the tree before the change).
**Proof:** `scripts/stampede-polish-check.ts` plays all 480 dealt seeds to 200 through the server at revision 2. Two Hard seeds (120, 254)
are proved by their revision 1 run: there the perfect player's bigger squad makes it set off for a gate too late.

| Player (median of 24, rev 1 → rev 2) | Easy | Normal | Hard | Expert |
| --- | ---: | ---: | ---: | ---: |
| beginner | 98 → 113 | 25 → 31 | 52 → 56 | 21 → 22 |
| good | 163 → 166 | 144 → 153 | 92 → 135 | 85 → 94 |
| great | 198 → 200 | 195 → 195 | 195 → 195 | 197 → 198 |
| limits ignored | 148 → 150 | 146 → 147 | 142 → 143 | 135 → 136 |

**Drawn differently, on both revisions:** the counts stand on plates over the next gates, clear of the crowd; the line between them runs
down the road and under the squad, where it will be cut; a saw or mob marks the lane it will be in as the squad arrives, hot while
any of them are in it; a wall with no gate left before it turns gold once they are enough and says how many short until then; the
picture knocks as they hit a wall or a trap (not with reduced motion), a trap throws the men it took and is named (“−12 to the saw”);
men over a limit are counted; a clean split goes up in gold; a run that falls short says “15 more needed”.

## Art and bounds

Baked figures, gates, saws, mobs and walls (`docs/design/looks-dec-2026/new-games-e/`, `public/action/stampede/`), drawn by
`src/lib/arcade/stampede.renderer.ts` over a road projected by `stampedeLayout.ts`. Every man is drawn where the sim counts him,
the line between two gates is where the sim cuts, and saws and mobs are drawn at their own widths.

**The setting is its own** (Joe, 27 Dec 2026): a sunlit canyon in sand and terracotta, with banded buttes going by, dust, flags
and forts of baked blocks. A won run ends in a burning gold evening, a lost one in red dust.

## Files

Sim `src/lib/arcade/stampede.ts`, levels `stampedeLevels.ts`, codec and replay `src/lib/duel/stampede.ts`, stage
`src/puzzles/stampede.tsx`, box `src/puzzles/boxes/stampedeBox.tsx`, entry `scripts/arcade-standard/stampede.ts`, sounds
`docs/sound-cues/stampede.md` (all silent slots until recorded).
