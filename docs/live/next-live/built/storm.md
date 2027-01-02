# The Storm for two, as built

2 January 2027. Off in the repo. No pictures were drawn for it first, so there is nothing to compare with: this sheet is every state
of the real screens, played by two scripted players in a browser. Nothing here has been on a phone.

| Phone 390 × 844 | Small phone 375 × 667 |
|---|---|
| [storm-390.webp](storm-390.webp) | [storm-375.webp](storm-375.webp) |

On the 390 sheet "Time nearly up" was missed: that match had already ended, so its picture is the result. The 375 sheet has it.
The sheets were made before the last shared code was merged in.

Remade with `bun scripts/live-storm-sheets.ts` (`docs/live/games/storm.md` has the rules).

## What to look at

- **The arena** is Practice's: the same place and size, the same drawing, the same drag. The live header (52 px) has both names, points,
  hits left this storm and the seconds.
- **What is coming** lights your two side walls from the floor up, in orange, and drains as its three seconds run out. The top right
  corner says how many and how long, what you sent, what you cancelled and your streak. The walls, what flies, the words and the
  sounds are the shared ones, the same as in Blockzone.
- **Where it lands** is a dashed orange column for 0.9 s, then an orange and white striped bar. The storm's own warnings are
  red, so the two never look alike.
- **The rival** is a small orange ring with a tail, in your own arena at their own place. It touches nothing. When they are out it goes,
  and the header counts the seconds until they are back.
- **Out of a storm**, you see Practice's own count until the next one. Out of the last one, you watch the rival's arena.
- **The result** shows the three storms, one line a player: how long each lasted, their gold, their hits, and which hits were sent.
- **The replay** plays from either side, at full or half speed, and steps from moment to moment.

## How far behind the rival is drawn

| Line, there and back | Rival drawn behind, usually | At most |
|---|---|---|
| 20 ms | 310 ms | 320 ms |
| 40 ms | 318 ms | 332 ms |
| 80 ms | 340 ms | 351 ms |
| 150 ms | 378 ms | 386 ms |
| 60 ms with stalls | 347 ms | 497 ms |

Your own spark is drawn on the frame your phone plays it, with no delay, on every line. The rival is only ever something to watch, so a
third of a second behind costs nobody anything. After a stall their ring hurries to its place, at most twice its own speed, and
never jumps.
