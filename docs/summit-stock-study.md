# Summit stock and visible play

This is a read-only study of tripeaksRev 6. Run `bun scripts/summit-stock-study.ts` from the repository root. The script sends complete logs and checkpoints through the revision 6 server replay, verifies the grade against the client and then projects a different stock term on the replayed state. No revision 7 game or grader exists in this change.

## Decision

Use the stock actually available at the start of each difficulty as the zero-credit endpoint. **Replace five Normal deals before switching** if all 300 Normal seeds must still admit 200. Keep the other 295 indexes stable. A smaller alternative would remove those five deals from the new Normal bank, leaving 295.

The stock array always contains 24 cards, including the starting discard. Hard and Expert rotate the unavailable cards behind the starting position. The array length alone therefore gives the wrong denominator. Revision 6 uses 23 turns for every level. For a finished run with par P, turns T and initial available turns C, the proposal awards zero when T reaches C, 25 when T is at most P, and otherwise the integer floor of 25 × (C − T) / (C − P). An unfinished run still earns zero for stock. Testing exhaustion first matters because the shared integer helper returns full credit at equal endpoints.

Two legal clears found and replayed by the study reproduce both reports. The table shows the entire score for these particular lines. Other clearing lines can earn different run and speed points.

| Level and seed | Par | Turns | Stock points now → projected | Total now → projected |
|---|---:|---:|---:|---:|
| Expert 6 | 7 | 14 | 14 → 0 | 180 → 166 |
| Hard 4 | 12 | 18 | 11 → 0 | 183 → 172 |

## Complete bank proof

Each level counts its own seed indexes, even where the underlying deals overlap. The stored par witnesses play one tap per 24 ticks. All 589 server replays scored 200 and included a run of at least ten. The projected column is arithmetic on those same replays. The exhaustion range is the current formula evaluated at the cap across all pars, independent of whether a given deal can clear on its last turn.

| Level | Turns | Par min / median / max | Current points at exhaustion | Current 200 | Projected 200 |
|---|---:|---:|---:|---:|---:|
| Easy | 23 | 5 / 10 / 12 | 0 | 96/96 | 96/96 |
| Normal | 23 | 5 / 15 / 23 | 0 or 25 | 300/300 | 295/300 |
| Hard | 18 | 5 / 11 / 13 | 6–12 | 124/124 | 124/124 |
| Expert | 14 | 5 / 10 / 11 | 12–18 | 69/69 | 69/69 |

Normal seeds **24, 115, 183, 252 and 264** have par 23. Their stored solutions fall to 175. For each, the existing solver ran without a node limit and found no clear with a ten-card run in 22 or fewer turns. This rules out 200 under strict exhaustion. It does not establish that 175 is their highest possible score.

A change would require **tripeaksRev 7** because identical inputs would grade differently. Keep revision 6 replay, seed mapping and score intact. Gate the new Normal bank and endpoint together, add a pre-change deal pin, capture revision 6 exhaustion and par witnesses, append self-replay coverage, regenerate practice signatures and help, and repeat the entire bank proof through the new server replay. Preserve the current clock, stock counts, Overcharge and scoring of the other parts. No such changes were made here.

## Visible-only play

The policy in `scripts/cards/summitVisible.ts` gets only the discard and the face-up cards, backs and empty spaces. It receives no seed, stock order, hidden faces or solution. It searches chains up to four already visible cards, breaks ties by the number of backs exposed, then uses slot order. It turns stock only when no play is visible and stops tapping on a dead end. It never uses hints or Undo. The policy is deterministic and assumes accurate taps. There is no per-deal retry or memorization.

The table shows one run per deal per pace, 1,767 runs total. Quantiles use the sorted value at floor(q × (n − 1)). A constant tap interval varies both the clock pressure and which cards fall inside Overcharge. These are simulated achievable examples, not human success rates or upper bounds. In particular, the 400 ms pace is optimistic on Expert, which has no playable-card glow.

| Level | ms/tap | Clears | 200s | Current P10 / P50 / P90 | Projected P10 / P50 / P90 | Mean now → projected | Scores lower | Largest drop |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Easy | 400 | 71/96 | 4 | 133 / 172 / 192 | 133 / 172 / 192 | 167.33 → 167.33 | 0 | 0 |
| Easy | 700 | 71/96 | 4 | 133 / 170 / 192 | 133 / 170 / 192 | 166.65 → 166.65 | 0 | 0 |
| Easy | 1000 | 71/96 | 0 | 138 / 164 / 187 | 138 / 164 / 187 | 163.50 → 163.50 | 0 | 0 |
| Normal | 400 | 176/300 | 8 | 126 / 168 / 191 | 126 / 168 / 191 | 160.01 → 159.84 | 2 | 25 |
| Normal | 700 | 176/300 | 1 | 135 / 162 / 186 | 135 / 161 / 186 | 159.35 → 159.18 | 2 | 25 |
| Normal | 1000 | 176/300 | 0 | 135 / 152 / 177 | 135 / 151 / 177 | 153.77 → 153.60 | 2 | 25 |
| Hard | 400 | 44/124 | 4 | 126 / 144 / 192 | 126 / 144 / 188 | 154.02 → 152.35 | 31 | 10 |
| Hard | 700 | 44/124 | 4 | 135 / 147 / 192 | 135 / 147 / 188 | 156.98 → 155.31 | 31 | 10 |
| Hard | 1000 | 40/124 | 0 | 135 / 144 / 173 | 135 / 144 / 171 | 149.52 → 148.13 | 27 | 10 |
| Expert | 400 | 13/69 | 3 | 135 / 141 / 190 | 135 / 141 / 181 | 149.16 → 147.97 | 7 | 17 |
| Expert | 700 | 13/69 | 2 | 135 / 141 / 185 | 135 / 141 / 176 | 149.43 → 148.25 | 7 | 17 |
| Expert | 1000 | 0/69 | 0 | 126 / 138 / 150 | 126 / 138 / 150 | 138.59 → 138.59 | 0 | 0 |

The number of perfect visible runs stayed the same under the projection at every pace. At 700 ms Expert cleared 13 of 69 deals and scored 200 twice. Seven scores fell, by up to 17 points. At one second per tap no Expert deal cleared. Even the lowest par requires 28 plays and five stock turns for a perfect run, exceeding the 32-second clock at that pace. The 69 perfect bank witnesses prove solvability with advance knowledge. The visible results show why that alone cannot predict a player's experience.
