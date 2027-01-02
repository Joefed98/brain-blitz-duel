# Shikaku · One clean cut

I dragged corners around an 8, left space for neighbouring clues and covered the batch board. The puzzle is elegant but the hand only reports one rectangle at a time. Here it divides a whole sheet.

Start near a seam and swipe along it. The cut extends across the board. In every piece it crosses, it goes through only if the clues on each side sum to that side’s area. All other pieces stay whole. A single-clue piece takes colour. Undo if an apparently balanced cut strands a clue.

A good player checks the sums. A master delays a tempting cut until two other divisions expose the same seam in three places, then finishes all three in one stroke. Try cutting a strip of area eight containing a 3 and a 5. It can be divided later even though neither rectangle is ready now.

60 seconds. Floor 150 × finished area / 64 plus 50 for finishing, reduced by five per stroke after nine to zero. Empty strokes and undo count. Recursive seeded partitions are checked for a complete cut route. [Players](scores.csv) act every 216/176/142 ticks. The learner tries a random line one time in five and otherwise any balanced one. The good player maximises immediate splits. The master rejects moves without a finishing route.
