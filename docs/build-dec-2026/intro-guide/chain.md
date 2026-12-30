# Don’t Break the Chain (`chain`)

Speed · `chainDepthRev=6` · [Game brief](../../design/game-briefs-dec30/chain.md) · [Rules](../../gameplay/games/chain.md)

## How to play

Link 40 charms in order on Normal.

* Follow the top row. Tap the charm below that matches both shape and colour.
* Beat the ring. Each match starts the next countdown.
* Watch the arrow. When it points left, start on the right.
* Found two? Press the first and lift on the next. Only the ends count.
* A wrong charm or an empty ring restarts this board. Finished rows are safe.

Let the gold arrow beside “Next” guide your eyes to the start of the coming row. It appears two matches before a turn. The blue arrow still shows which way to read the current row. With a keyboard, move using the arrows and select with Enter or Space.

After a break, you have time to find your first match again. The round clock keeps running.

## Levels and scores

| Level | Links | Row size | Read backwards on rows | Clock | All 30 speed points by |
|---|---:|---:|---|---:|---:|
| Easy | 24 | 4 | None | 60 s | 19 s |
| Normal | 40 | 5 | 5 | 45 s | 32 s |
| Hard | 48 | 6 | 4 and 7 | 60 s | 39 s |
| Expert | 56 | 7 | 3, 5 and 7 | 70 s | 47 s |

A complete chain earns 150 plus speed and accuracy. Each break costs five of the 20 accuracy points. An unfinished chain earns up to 130 for the links still standing.

## Intro demo

The [Normal recording](../../../scripts/staged-demos/games/chain.ts) runs 14.6 seconds on the new stamp.

| Caption | Action |
|---|---|
| Match shape and colour | Tap the first two matching charms. |
| Press one, lift on the next | Join the next pair in one stroke and finish the row. |
| A break restarts this row | Pick the right shape in the wrong colour. Link the first two again. |
| Next shows the turn | The gold arrow points left as the last two matches of row four go in. |
| Read this row from the right | Start row five from the right and make three matches in reverse. |

The [guide](../../../src/lib/duel/instructions.ts) and [level lines](../../../src/lib/levels/speedLevels.ts) use the same actions. Easy omits the turn instructions.
