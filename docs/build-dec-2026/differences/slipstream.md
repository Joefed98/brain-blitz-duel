# Slipstream (`slipstream`): built against signed

Sheets: `docs/design/build-sheets-dec-2026/slipstream/`, made by `bun scripts/shots/signed-compare.ts slipstream` from real play.
The top level is what players get today, the flat view, because the 3D switch is off for every arcade game
(`src/config/threeConfig.ts`); its riders, bell, judges, crowd and banners are pictures cut from the 3D view. `3d/` holds the
3D view, switched on for the shot. Built on slipstreamRev 2, view only: no stamp, input or score changed.

Most visible first.

## The track

1. **The line stands at a bend's end.** Signed: he races at it down a long straight. Ours: the race puts the line where a bend
   ends, so on the look sheets the track curls away to the left, the blue apron fills the left 35 to 40% of the picture, and
   the line runs up to the right at about 25 degrees where the signed one is nearly level. Moving it changes the race, so it needs a
   new stamp.
2. **The crowd is nearer and higher on the bend.** Signed: a band about 70 px high at the far end of the hall. Ours: 60 to 190 px
   on the look sheets and down to the fence on the right of both finishes, with people up to twice the signed size.
3. **There is less roof.** At 390x844 it shows for the top 40 to 150 px against about 200 px signed; at 375x667 the crowd
   reaches the top of the picture. The clouds are out of the picture on the look sheets.
4. **The bell and its judge** stand 22 m past the line, not beside it. They are out of sight on the look sheets and stand at the
   left edge in the finishes: half in the picture on the win, whole on the loss.
5. **The boards along the track are longer** and the shadows across them wider and softer.

## The riders

6. **The pack is wherever the race has it.** Signed: five riders fanned out just ahead. On the look sheets one rider is close in
   front of him, half hidden by his cape, and the rest are round the bend.
7. **The cape is wider**: about 115 px across at 390x844 against 95 px signed, because it is the shared final Captain's
   own cloth. Its foot swings out to the right with his lean.
8. **The slipstream is a pale fan of fine threads** exactly as wide and long as the game counts it, behind the rider who
   makes it. The signed one is a brighter curl running across to the Captain.
9. **Gold arrows on the high boards** at both bends' ends and **the gold ring** round a wheel to cover: no signed picture shows
   them. The how-to page names both, so they stay, faint until they matter.

## Finishes

10. **Win: he is at the right edge.** His cape ends 5 to 15 px from the side of the picture, where the signed one is 45 px in,
    because the straight opens to his left as the bend ends.
11. **Win: no rival beside him.** The signed picture has the beaten rider close on his left. Ours shows one only if he was that close.
12. **Both: the finish line is about 90 px deep** at 390x844 against 35 px signed. It is drawn at the depth the game uses.
13. **Win: the light is four soft beams over the crowd.** The signed one is a gold band along the stand with a flash round the bell.
14. **Outsprinted: the winner is about 25 m up the track**, not a wheel ahead. In a live race this end only comes when nobody
    touched the screen: with any touch, reaching the line in any place is worth 150 or more, which the shared rule counts as a win.
15. **Out of time cannot be reached in a live race**: even an unridden race gets home before the clock. Its sheets are
    the shared tool's "asked for" picture, so they show him past the line with a score of 0. Signed: the line just ahead of him.
16. **The header keeps the shared clock (0) and the score.** The signed finishes show the game's sign and "1st 58.42" there.

## Box

17. **The part names are the stored ones**: "Race" and "Finish time" for "Course" (or "Progress") and "Time".
18. **The result line is the stored one**: "finished" for "1st place, 58.42 s", "Outsprinted, 58.76 s" and "Buzzer on the final
    bend". Neither the place nor the time is in the stored parts.
19. **Outsprinted with a score of 0 shows one row**, "Finish time", with its stored time in words: the server stores no figures
    for a race nobody rode.
20. **The figures are Archivo, slanted**, not the picture's digital face (one font for the app).
21. **The photo strip shows his own wheel** on the line. The signed win has the beaten rider's wheel beside it.
22. **The win's score, parts and photo come in one after the other**, so on the box sheets, taken as they land, a row or half the
    photo can still be on its way. The settled box has all of them.

Taken off the play screen because the look carries no text or labels: the place, lap and speed strip, SPRINT and the other
words, the metres left in the tank, the attack's prompts and the confetti.
