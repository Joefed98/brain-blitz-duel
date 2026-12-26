# Slipstream (`slipstream`): built against signed

Sheets: `docs/design/build-sheets-dec-2026/slipstream/`. Start with `match.jpg`: the signed picture beside ours at the same kind of
moment, both sizes. The others are made by `bun scripts/shots/signed-compare.ts slipstream --3d` from real play. They show the 3D view,
which is what players see (`src/config/threeConfig.ts`). `2d/` is the earlier build's flat view (reduced motion, Battery saver, weak
phones), not made again in this pass. Built on slipstreamRev 2, view only: no stamp, input or score changed.

Most visible first.

## The track

1. **The line stands at a bend's end.** Signed: he races at it down a long straight. Ours: the race puts the line where a bend
   ends, so as he nears it the track curls away to the left and the line runs up to the right at an angle where the signed one is nearly
   level. Moving it changes the race, so it needs a new stamp.
2. **On a bend the crowd is nearer and deeper**, because the stand is right beside the track there. On the straights it is the signed level
   band, about 80 px high at 390x844 against 65 px.
3. **There is a little less roof**: about 60 px of it over the crowd on a straight at 390x844 against 75 px, and at 375x667 only its edge.
4. **At the finish the bell and its judge stand past the line**, not beside it: about two thirds of the signed size. The judge stands on
   the infield, clear of the blue apron.
5. **The shadows across the boards are a little softer.**

## The riders

6. **The pack is wherever the race has it.** Signed: five riders fanned out just ahead. In a race one is often close in front of
   him, half hidden by his cape. The energy bar's white mark shows only once a sprint from here could last to the line.
7. **The cape is wider**: about 115 px across at 390x844 against 80 px signed, because it is the shared final Captain's own cloth.
8. **The slipstream runs straight back from the rider who makes it**, exactly as wide and long as the game counts it. The signed one curls
   across to the Captain from a rider on his left.
9. **Gold arrows on the high boards** at both bends' ends and **the gold ring** round a wheel to cover: no signed picture shows
   them. The how-to page names both, so they stay, faint until they matter.

## Finishes

10. **Both: he leans.** He crosses as the bend ends, so he and the line are tipped where the signed ones are nearly upright, and the
    line is deeper, about 45 px against 25 px at 390x844.
11. **Win: no rival beside him** unless one was that close. The signed picture has the beaten rider on his left.
12. **Win: the gold band lies on the curved stand ahead**, about as wide as signed, with its beams rising from it; the one bright shaft
    from the roof is fainter.
13. **Outsprinted: the winner is about 25 m up the track**, not a wheel ahead. In a live race this end only comes when nobody
    touched the screen: with any touch, reaching the line in any place is worth 150 or more, which the shared rule counts as a win.
14. **Out of time cannot be reached in a live race**: even an unridden race gets home before the clock. Its sheets are the tool's "asked
    for" picture, so they show him past the line with a score of 0. Signed: the line just ahead of him.
15. **The header keeps the shared clock, held where play ended, and the score.** The signed finishes show "1st 58.42" there.

## Box

16. **The part names are the stored ones**: "Race" and "Finish time" for "Course" (or "Progress") and "Time".
17. **Outsprinted: a score of 0 and no parts**, with "Outsprinted" alone on the line. The server stores 150 and 17 beside a score
    of 0 for a race nobody rode, and the box does not show figures that contradict the score.
18. **The figures are Archivo, slanted**, not the picture's digital face (one font for the app).
19. **The photo strip's line rises more steeply**, and only our own wheel is certain to be in it.

Fixed in this pass: the camera stays level round the bends, so the roof and the hall show; he is no longer at the edge of the picture at the
finish; the bell and judge are in sight on both ends; brighter, curling threads in the slipstream; warmer boards and light; the win's gold
band along the stand, its beams, and the gold rings round the bell; the box over a dimmed picture with a bigger score.

Taken off the play screen because the look carries no text or labels: the place, lap and speed strip, SPRINT and the other
words, the metres left in the tank, the attack's prompts and the confetti.
