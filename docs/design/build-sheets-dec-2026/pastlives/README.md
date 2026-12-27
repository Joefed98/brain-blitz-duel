# Past Lives (`pastlives`): build beside its mockup

Made by `bun scripts/shots/signed-compare.ts pastlives` from real play on the live deals. The mockup is the stage 2 frame on PR 986
(`docs/design/new-games-dec26/`), which was drawn at 390x844 only: at 375x667 it is shown at the same scale. Two things in
every pair are the moment, not a difference: another deal, and so other places, scores and clocks.

Past Lives has no signed clock loss: its two sheets sit beside the touched loss.

| Sheet | Differences at 375x667 | Differences at 390x844 |
| --- | --- | --- |
| [look-easy.jpg](look-easy.jpg) | 1, 3, 5 to 7, 10, 11, 13 | 1, 3, 5 to 7, 10, 12, 13 |
| [look-expert.jpg](look-expert.jpg) | 1, 3 to 8, 10, 11 | 1, 3 to 8, 10, 12, 13 |
| [finish-win.jpg](finish-win.jpg) | 1, 3, 4, 10, 11, 14, 15 | 1, 3, 4, 10, 12, 14, 15 |
| [box-win.jpg](box-win.jpg) | 1, 3, 4, 10, 11, 16, 17 | 1, 3, 4, 10, 12, 16, 17 |
| [finish-loss-touched.jpg](finish-loss-touched.jpg) | 2 to 4, 10, 11, 14 | 2 to 4, 10, 12, 14 |
| [box-loss-touched.jpg](box-loss-touched.jpg) | 2 to 4, 10, 11, 16, 17 | 2 to 4, 10, 12, 16, 17 |
| [finish-loss-clock.jpg](finish-loss-clock.jpg) | 2 to 4, 10, 11, 18 | 2 to 4, 10, 12, 18 |
| [box-loss-clock.jpg](box-loss-clock.jpg) | 2 to 4, 10, 11, 16 to 18 | 2 to 4, 10, 12, 16 to 18 |

## The differences

1. **Header icon.** The game's own motif (a runner and his two fading selves) in the Action red, as every game's is. The mockup had a cyan and gold pair.
2. **The clock's number.** In the last ten seconds the header shows the seconds in red, as in every game. The mockup kept the icon.
3. **Lives row.** Easy deals 10 lives, Normal 11, Hard 12 and Expert 12; the mockup drew 9 on Easy and 13 or 14 on Expert.
4. **Shields.** Four on every level. The mockup's Expert frame and finishes had three.
5. **Next life's cells.** Dim rings show where the next life's cells will be, so a good player can plan a life ahead. New.
6. **Cover ring.** A pale ring round the hero for the moment he can't be touched, at the start of a life and after a hit. New.
7. **Life-end rings.** A thin ring where a finished life's cells and its ghost left off. New.
8. **Ghosts on Expert.** They run back along their path at its end instead of starting again, so they come from both ways. The look is the same.
9. **Dotted paths.** Easy and Normal show where each ghost goes next; Hard and Expert don't. The mockup's Easy frame had them, its Expert frame didn't.
10. **World's edge.** A thin blue line marks where the hero stops. The mockup had none.
11. **Side strips.** At 375x667 the arena is as tall as the screen allows and the deck carries on, dimmed, at both sides. The mockup was not drawn at this size.
12. **Foot strip.** The arena is 390 by 780, so about 14 px of deck shows below its line.
13. **Trails.** The sheet's machine is slow, so some frames show the lighter effects tier: flatter trails with fewer beads. A phone that keeps up gets the full trail.
14. **Bursts at the edge.** A finish against the arena's side is cut there, as the arena ends. The mockup's bursts were in the open.
15. **Speed target.** 40, 42, 45 and 45 seconds by level.
16. **Box, behind it.** The arena stays sharp and bright behind the box, as in every other game; the mockup blurred and darkened it.
17. **Box, spacing.** The same pod, a little narrower and higher, with the text larger in it and Continue lower down.
18. **Clock loss.** Not in the mockup: the hero stands where he was, his last path lit in gold and the ghosts' paths dim.
