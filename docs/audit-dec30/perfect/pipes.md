# Pipeline · two input faults

Pipeline is outside the ten performance picks. This is the separate control repair. The [shared sweep](performance.md) measures its starts, frame times and input before and after the common changes.

## Reproduction and plan

I used the public Normal deal for seed 41 with a controlled browser clock. With water running, press Reset twice, turn two dry tiles, use Undo on one and turn it again. Let the three-second drain finish. Both tiles return to their dealt positions. The turns counted and their sounds played. This happened with a mouse and emulated touch. On desktop, Space changed the first corner from west to north. Shift + Space left it north, with the counter still at three.

- Reset must drain first. The server takes turns during a drain immediately and returns the pipes to their starting positions at the end **only** for an explicit reset. An ordinary spill preserves the turns. The stage currently passes the same input to both paths.
- Keep turns on dry pipes made during a confirmed reset for the first instant after the drain. Show them straight away against the reset layout. Respect the remaining clock, locked wet pipes, the event cap, Undo and another Reset. Keep future input out of the draft. Test both a fresh reset and a reset during a spill.
- The desktop cursor sends a secondary mouse press for Shift + Space. The board listens for a primary click alone. Handle that secondary press once and preserve the left and right halves of each tile.

Replay already drains before applying any turns at the same timestamp. The planned change belongs in the stage. Keep the event format, water simulation, grades and deals intact. Verify with the existing server grader.

## Repair

The stage keeps turns made on dry tiles during a confirmed reset in round state. They preview immediately. The valve, wet tiles, spill count and clock still use the live simulation. The stage includes those inputs in the answer from the end of the drain, in order. It reads the input clock again if a tap beats the draw at that boundary. An ordinary spill still accepts dry turns immediately. If the clock will expire before the drain, the current layout stands for the rest of the round.

The first local attempt cleared waiting turns on another Reset. That would refund their cost. The final stage keeps the second Reset in sequence with the turns. Pressing the secondary mouse button on a tile now handles the existing reverse command once. A touch and a primary click still use the two halves of a pipe.

No deal, time limit, score, event encoding, server or replay change. The existing key legend already lists Shift + Space. The game guide, demo and tile show the same half-tile action as before.

## Checks

- **Pass** · Mouse and keyboard, 25 control observations. Emulated touch, 21. The first turn, inverse, undo and new inverse were logged once each, exactly 3,000 ms after Reset, in order. Another test put a second Reset between two turns and kept all three at the release time. The finished rounds had 71 and 67 events respectively. Practice and room grades matched at 188 on desktop and 190 on the touch run. The extra desktop actions were the checks of keyboard and secondary input. Both runs deliberately spilled once.
- The first diagnostic read the previous React render and tried to decode the whole submitted timeline as one event list. It failed even when both server graders accepted the solution. I corrected the diagnostic to read the canvas painter's committed state and split the answer with the repository's timeline reader before decoding the log.
- **Pass** · Targeted TypeScript, `game-controls-check`, `pipeline-auto-check`, `pipeline-valve-check`, `pipes-check`, `pipes-undo-check`, `speed-pipes-nov7-check`, `pattern-overhaul-pipes-check` and `pattern-overhaul-pipes-levels-check` with full depth enabled. The automatic water check scored 200 through room and Practice grading on 160 Easy, 240 Normal, 160 Hard and 120 Expert deals. The earlier stamps kept their checks.
- **Pass** · Another 104 observations on Easy, Normal, Hard and Expert with mouse and emulated touch. I opened a completed layout and waited for a layer of water. During Reset the wet joint stayed put, tapping the source left the valve shut and a turn of a dry joint survived when the drain finished. I also triggered a spill, turned one tile, confirmed Reset and turned a second tile. Only the second change survived on the dealt layout.

## Second look at the first tap

A repeated turn revealed a display fault in the first repair. I turned a dry corner right once, opened the valve, confirmed Reset and turned the same corner right once while the water drained. The stored turn survived and had the correct cost, but the corner showed north before and after that last tap. The stage waited for the tap to show *both* the reset and the turn. Those two changes cancelled each other on screen.

Show the dealt positions of dry pipes as soon as a reset is confirmed and can complete inside this round. Keep the actual wet positions and the running server layout separate until release. Verify the change of direction on screen, the draft before release, the resulting layout, the counter and a reset with no follow-up.

On both desktop and emulated touch the first repair passed 4 of 7 observations for this sequence. With the dry tiles returning at Reset it passed 7 of 7 on each. A further run including the Practice draft passed 17 of 17 on each. The draft kept the old sides and the Reset event during the drain. At release it gained one turn at exactly the release time. In a second drain with no tap it returned to the dealt layout with no extra event. I checked that layout against the server simulation.

I reran the eight named repository checks and targeted TypeScript on the final repair. **Pass** on all nine. The two complete solves, 46 control observations and 104 checks of drains and wet locks also passed again. The two complete solves produced the same event counts and grades as in the earlier run.

## Same quick test

One Normal deal, with the same public data in every run. Each cell gives milliseconds before the shared work, after that work and after this repair. [Method and full table](performance.md).

| Viewport | Play | Start max | Frame | Input |
|---|---:|---:|---:|---:|
| 390 × 844 | 3540 → 3366 → 4418 | 175 → 220 → 387 | 24.8 → 18.2 → 19.7 | 68 → 47 → 39 |
| 1440 × 900 | 4286 → 3970 → 3328 | 322 → 297 → 187 | 18.6 → 34.5 → 18.5 | 27 → 80 → 33 |

## Alternating builds

The first narrow run took longer than the baseline. I repeated the test in two pairs at each size, reversing the order between passes. Medians in ms, original → shared work plus control repair. The last two columns measure processor time on the way to play and during the two seconds that follow.

| Viewport | Play | Start max | Frame | Input | Start CPU | Live CPU |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 3532→3337 | 220→196 | 16.9→17.2 | 39→46 | 4325→3450 | 1250→1465 |
| 1440 × 900 | 3915→3431 | 533→282 | 22.8→20.5 | 25→21 | 5850→4590 | 2850→2325 |

In both narrow pairs the repair build reached play sooner. The frame intervals were within half a millisecond at the median and the input sample was 7.5 ms later. The single quick test went the other way on input, so I could not establish a consistent gain there. Both desktop repeats reached play sooner. The paired measurements and the original observations are retained separately.
