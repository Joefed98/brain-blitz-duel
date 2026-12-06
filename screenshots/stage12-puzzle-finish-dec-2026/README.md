# Stage 12: the shared puzzle finish (Dec 2026)

Four contact sheets, 375×667 and 390×844, dark and light. Each one covers practice on the intro example deal for nine
games: Strikeout, Kakuro, Forage, Matchmaker, Bomb Defusal, Tally, Pipeline, Tents and Trees and Lightbender.

Columns:
1. **solve (last frame)**: the driver's solve.
2. **solved reveal**: the reveal after a solve. The moment name (from `moments.ts`) is drawn over the score on a perfect
   run, e.g. CLEAN CUT, NO PENCIL, EVERY TARGET, CLEAN CAMP, FULL FLOW.
3. **at the buzzer (0.65 s in)**: the time-out finish over the board. The category flash shows the game's motif and
   "AT THE BUZZER", the ring sweeps to the share done, the count races up, and the unit line names what was counted.
4. **time-out reveal**: the reveal's headline says what was achieved ("1 of 5 words", "Defused 3 of 6 steps"). There is
   no "Not solved", no red ✗ and no "Exploded at step 4".

The game screens stay dark in the light theme by design (DESIGN.md: game screens are dark in either theme).

The capture tool's timeout phase was given a "buzzer" frame for this, kept outside the repo: it runs the last seconds of
the clock in real time and takes the frame 0.65 s into the moment.

The 8-second clips (18 of them: each game's solve finish and buzzer finish at 390×844 dark) aren't in the repo. They
are linked from the PR (a private page with the clips).
