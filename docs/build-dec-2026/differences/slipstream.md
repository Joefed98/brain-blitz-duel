# Slipstream (`slipstream`): built against signed

Sheets: `docs/design/build-sheets-dec-2026/slipstream/`, made by `bun scripts/shots/signed-compare.ts slipstream --3d` from real play. The top
level is the 3D view, which is what players see since the 3D switch came on (`src/config/threeConfig.ts`). `2d/` holds the flat
view, for reduced motion, Battery saver and weak phones; its riders, bell, judges, crowd and banners are pictures cut from the 3D view.
Built on slipstreamRev 2, view only: no stamp, input or score changed.

Most visible first.

## The track

1. **The line stands at a bend's end.** Signed: he races at it down a long straight. Ours: the race puts the line where a bend
   ends, so on the look sheets the track curls away to the left, the blue apron fills the left 35 to 40% of the picture, and
   the line runs up to the right at about 25 degrees where the signed one is nearly level. Moving it changes the race, so it needs a
   new stamp.
2. **The crowd is nearer and higher on the bend.** Signed: a level band about 70 px high at the far end of the hall. Ours slopes
   down to the right and is 100 to 300 px deep, reaching the fence on the right of the win.
3. **There is less roof.** At 390x844 it shows for the top 60 to 150 px against about 200 px signed; at 375x667 the crowd reaches
   the top of the picture on the left. The hall's ribs are thinner and darker.
4. **The bell and its judge** stand 22 m past the line, not beside it: smaller, at the left edge on the win (half out of the
   picture at 390x844) and whole on the loss.
5. **The boards along the track are longer** and the shadows across them wider and softer.

## The riders

6. **The pack is wherever the race has it.** Signed: five riders fanned out just ahead. On the look sheets one rider is close in
   front of him, half hidden by his cape, and the rest are round the bend. The energy bar's white mark is
   missing there only because it shows once a sprint from here could last to the line, and those frames are further out.
7. **The cape is wider**: about 115 px across at 390x844 against 95 px signed, because it is the shared final Captain's
   own cloth. Its foot swings out to the right with his lean.
8. **The slipstream is a pale fan of fine threads** exactly as wide and long as the game counts it, behind the rider who
   makes it. The signed one is a brighter curl running across to the Captain.
9. **Gold arrows on the high boards** at both bends' ends and **the gold ring** round a wheel to cover: no signed picture shows
   them. The how-to page names both, so they stay, faint until they matter.

## Finishes

10. **Win: he is at the right edge.** His cape ends 10 to 15 px from the side of the picture, where the signed one is 45 px in,
    because the straight opens to his left as the bend ends.
11. **Win: no rival beside him.** The signed picture has the beaten rider close on his left. Ours shows one only if he was that close.
12. **Both: the finish line slopes at about 20 degrees**, where the signed one slopes at 8, because he crosses it as the bend ends. It is
    45 px deep with its two red edges against about 25 px signed.
13. **Win: the light is white beams over the crowd with a gold glow on the left.** The signed one is a gold band along the whole stand
    with a flash round the bell; ours has a thin white ring there.
14. **Outsprinted: the winner is about 25 m up the track**, not a wheel ahead. In a live race this end only comes when nobody
    touched the screen: with any touch, reaching the line in any place is worth 150 or more, which the shared rule counts as a win.
15. **Out of time cannot be reached in a live race**: even an unridden race gets home before the clock. Its sheets (`2d/` only) are
    the tool's "asked for" picture, so they show him past the line with a score of 0. Signed: the line just ahead of him.
16. **The header keeps the shared clock, held where play ended, and the score.** The signed finishes show "1st 58.42" there.

## Box

17. **The part names are the stored ones**: "Race" and "Finish time" for "Course" (or "Progress") and "Time".
18. **Outsprinted: a score of 0 and no parts**, with "Outsprinted" alone on the line. The server stores 150 and 17 beside a score
    of 0 for a race nobody rode, and the box does not show figures that contradict the score.
19. **The figures are Archivo, slanted**, not the picture's digital face (one font for the app).
20. **The photo strip** shows two wheels on the line as signed, seen from a little further back, with the line rising more steeply.
    The box's size and place match to 3 px at both sizes.

Taken off the play screen because the look carries no text or labels: the place, lap and speed strip, SPRINT and the other
words, the metres left in the tank, the attack's prompts and the confetti.
