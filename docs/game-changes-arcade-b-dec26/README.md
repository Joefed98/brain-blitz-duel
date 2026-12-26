# Game changes, Arcade B (26 December 2026)

Five arcade games that were good but ran long, or buried their best decision. Each has one change on a new stamp. Rounds already
dealt keep their old stamp and score exactly as before; the deal pin `arcadePreB` deals all five old stamps again.

This is for the batch **after** the current one. Joe plays all five on his phone before anything merges.

| Game | Stamp | Round before | Round after | The 200 |
| --- | --- | --- | --- | --- |
| [Curl Champ](curling.md) | `curlRev` 8 | 120 s of your own, up to about 140 s in all | 70 s of your own, about 80 s in all | Stones 120 + Final house 80 |
| [Downhill](downhill.md) | `downhillRev` 4 | 120 s clock, average bot 103 s | 75 s clock, average bot 63 s | Course 100 + Clean gates 60 + Time 40 |
| [Home Run](homerun.md) | `homerunRev` 10 | 40 to 117 s, ended by three outs | always 80 s: three innings of 25 s | Runs 110 + Hits and walks 45 + Outs left 45 |
| [Rainbow Bridge](inkbridge.md) | `inkRev` 20 | 120 s, ten levels | 75 s, six levels | Coins potted 120 + Ink efficiency 48 + Completion speed 32 |
| [Mahjong Solitaire](mahjong.md) | `mahjongRev` 7 | 120 s (Expert 110 s), 56 to 88 tiles | 75 s, 48 tiles | Pairs 144 + Speed 56 |

Every existing check line that changed, old and new, is in [check-lines.md](check-lines.md).

## For Joe to decide

1. **Home Run: a ball outside the box that is hit fair now pops up for an out.** This goes past the critic's row. Without it,
   swinging at everything was the best way to play (bots on Normal: 175 for swinging at everything, 136 for leaving balls alone).
   With it, 111 and 142.
2. **Mahjong: is 75 s enough?** The "great" bot clears 95 / 80 / 55 / 52 % of stacks from Easy to Expert, and the "good" bot almost
   never does. If a clear feels out of reach, try 85 to 90 s first.
3. **Rainbow Bridge: is 75 s enough above Easy?** The average bot pots 5.0 / 3.6 / 3.0 / 2.8 of the six coins from Easy to Expert. If
   the last level feels out of reach, try 85 s first.

A clock changed after rooms have dealt a stamp needs a new stamp, so these are best settled before the merge.

## Where this differs from the critic's row

- **Curl Champ:** the start slide stays (the row asked for fixed starts), because Joe asked to keep the game as it is.
- **Downhill:** a missed gate loses its points and still adds 2 s, because rooms place finishers by the adjusted time.
- **Rainbow Bridge:** three of the six questions are different, a moving pot is a step up on the harder levels instead of a
  question of its own, and every proved line must also pot when a finger draws it unevenly.
- **Mahjong:** both bridges' gold-capped pairs lie outside both bridges, so either can go first and choosing is the decision.

## After the deploy

The five intro demos are recorded here as files. Joe saves them on the live site by the steps in
`docs/build-dec-2026/intro-guide/SAVE.md`.
