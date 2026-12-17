# Shared observations for later review

These are local measurements and recommendations for Merge Captain. No shared layout, background, clock, timeline, route or submission policy changed on #730.

## Empty space above a board

In `src/components/frame/PuzzleFrame.tsx` lines 270–284, the group is measured with `hasFigure = true` even when `filled` is false. In `src/lib/frame/puzzleFrame.ts` lines 21–23 and 74–88, 88 px of spare room qualifies the group for a 72 px slot with 8 px gaps. The extra reservation shifts an otherwise centred group down 36 px before clamping. This is intentional for figures that publish late.

At 390×844 on seed 41 the following stages published their count in the goal line. The separate figure box had no text. Values are CSS pixel coordinates from the top of the viewport.

| Easy | Board top | Board bottom | Controls top | Space below board |
|---|---:|---:|---:|---:|
| Colour Flood | 178 | 733 | 758 | 25 |
| Lamplighter | 241 | 668 | 776 | 108 |
| Tents and Trees | 236 | 679 | 776 | 97 |
| Polypotions, single resting flask | 305 | 620 | 766 | 146 |

The empty slot accounts for part of the gap. The other constraints are the number of rows and the limits on tile and flask proportions. For stages declaring that all progress lives in the goal line, consider an explicit option to skip the slot on the first layout. Preserve the reservation for asynchronous figures. Check orientation changes, late publication and the bottom dock before adopting it across categories. Do not compensate with negative game offsets.

## Clock and submission ownership

The two new timing revisions use the same clocks and starts as the existing routes. Practice keys begin with `practice-` and use Date.now. Room keys use serverNow. Demo keys use local time. The stage publishes a legal draft synchronously and guards further actions at D. Practice's `grading.current` and the duel's `sender.claimed` remain the network claims. The room timeout can still send a saved draft during reveal. Transport retries retain the original payload.

In `src/components/duel/FeedbackStage.tsx` lines 74–82 the common timeline records `p.now - p.phaseStartedAt`, the last rendered tick. A permitted edit at D−1 during a stalled render can therefore get an earlier timeline timestamp. The draft body and zero-time expiry passed on both routes. A future shared change could supply a synchronous clock reader, deadline and claimed flag alongside the stage props, then record the event time on that same basis. Check stored timeline compatibility and competitive versioning before changing that behaviour. Leave Minefield on its simulation clock.

For a device check, suspend a two-player room across the deadline and inspect the persisted timeline and answer after reconnect. This pass exercised the real route with a simulated network and result store. It did not exercise a live backend or phone OS suspension.
