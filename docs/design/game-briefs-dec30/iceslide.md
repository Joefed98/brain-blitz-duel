# Skid

[#92 of 119](README.md) · Pattern · `iceslide`

Use walls as brakes and save breakable ice for the final approach.

**Three pillars**  Stopping points · sequencing · economy

**Normal · 200**  Finish 150 · Speed 30 · Slides 20. Full time bonus by 30 s.

**Estimated edge of 2–6 / 200**  At sample par 15, avoiding two portal slides saves about 2.7. The six-seed solver medians rose from 191 to 196. Reading backwards from the final stop is the edge.

**In play**  One swipe commits the full slide. Chevrons and portals give satisfying chains but a hole restores the ice too, erasing the visual evidence of the bad choice.

**Keep out**  A collectible maze.

**Changes in order**

1. Leave a short ghost of the failed slide on reset.
2. Benchmark random progress against deliberate near-solves on the same exits.

[Stage](../../../src/puzzles/iceSlide.tsx) · [Intent](../../../docs/gameplay/games/iceslide.md) · [Scoring](../../../docs/scoring-standard.md)
