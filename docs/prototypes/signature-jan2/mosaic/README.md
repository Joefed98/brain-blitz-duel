# Mosaic · Slide the runs

I filled a long run, crossed gaps and completed the final line on the batch board. The deductions are good. The paint and cross gestures still feel like a standard nonogram.

Each row arrives as a strip of glazed tiles that already satisfies its clue. Slide horizontally, one notch per 36 units, through all legal arrangements in binary descending order, wrapping around. A tap advances one. Runs stay in order with at least one gap. Watch the column headers light as they agree. Lift to commit. Undo counts.

A good player lights a column. A master sees which of three lit columns must go dark for one move and lands a row which repairs all three on the next slide. Try making one long stroke without hunting. The cycling order can surprise when a gap rolls over. That’s the main feel risk.

A seeded six-row pattern supplies the clues. Any matching solution counts. 48 seconds, 25 per correct column at release and 50 more on completion less six per move beyond six, minimum bonus zero. [Players](scores.csv) try moves every 265/234/215 ticks. The learner favours lit columns with decision noise. The good player also minimises cells away from legal columns. The master solves from the visible clues by prefix search and slips one notch 20% of the time. Its near-ceiling score mostly measures solver access.
