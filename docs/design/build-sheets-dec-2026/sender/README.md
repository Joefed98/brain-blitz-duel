# Return to Sender (`sender`): build beside its mockup

## senderRev 3, one at a time (1 January 2027)

The prototype Joe passed (`docs/design/prototypes-dec-2026/sender/shots/`) over the built game, drawn by the game's own code: [rev3-390x844.jpg](rev3-390x844.jpg),
[rev3-375x667.jpg](rev3-375x667.jpg). The two losses and the box, the box taken in the running app: [rev3-ends.jpg](rev3-ends.jpg). Another deal in every
frame, and the full house caught a moment later (its rings fading, its fireworks open), so those are not differences. The frames' tool draws a bare title bar and, at 375x667, no sky at the sides; the app has both.

| # | Difference | 375x667 | 390x844 |
| --- | --- | --- | --- |
| 1 | The header is the app's own: the menu's three dots stand where the prototype had its speaker. | yes | yes |
| 2 | Full house: the sky dims from its middle outwards, so the dim has no edge at the side of the arena. | yes | no |
| 3 | Rings and bursts near the edge are cut where the 390 by 780 sky ends, as the signed win's are. | yes | no |
| 4 | The box has the real box's sky behind it, and its four rows are 23 px apart, with the line under them clear of the fourth. | yes | yes |
| 5 | The win, the lost city and the clock are the signed finishes, unchanged. | none | none |

## senderRev 1, beside the signed mockup

The sheets and the list below are from before one at a time; the sky, hulls, domes and finishes they show are still the game's.

Made by `bun scripts/shots/signed-compare.ts sender` from real play on the live deals. The mockup is the stage 2 frame on PR 986
(`docs/design/new-games-dec26/`), which was drawn at 390x844 only: at 375x667 it is shown at the same scale. Two things in
every pair are the moment, not a difference: another deal, and so other places, scores and clocks.

Return to Sender has no signed clock loss: its two sheets sit beside the lost city.

| Sheet | Differences at 375x667 | Differences at 390x844 |
| --- | --- | --- |
| [look-easy.jpg](look-easy.jpg) | 1 to 3, 5 to 9, 11, 19 | 1 to 3, 5 to 8, 10, 11, 19 |
| [look-expert.jpg](look-expert.jpg) | 1 to 9, 19 | 1 to 8, 10, 19 |
| [finish-win.jpg](finish-win.jpg) | 1, 2, 8, 9, 12 to 14, 19 | 1, 2, 8, 10, 12 to 14, 19 |
| [box-win.jpg](box-win.jpg) | 1, 2, 8, 9, 16, 17, 19 | 1, 2, 8, 10, 16, 17, 19 |
| [finish-loss-city.jpg](finish-loss-city.jpg) | 1, 7 to 9, 15, 19 | 1, 7, 8, 10, 15, 19 |
| [box-loss-city.jpg](box-loss-city.jpg) | 1, 7 to 9, 16, 17, 19 | 1, 7, 8, 10, 16, 17, 19 |
| [finish-loss-clock.jpg](finish-loss-clock.jpg) | 1, 2, 7 to 9, 18, 19 | 1, 2, 7, 8, 10, 18, 19 |
| [box-loss-clock.jpg](box-loss-clock.jpg) | 1, 2, 7 to 9, 16 to 18, 19 | 1, 2, 7, 8, 10, 16 to 18, 19 |

## The differences

1. **Header icon.** The game's own motif (a missile swung round and sent back) in the Action red. The mockup had a cyan and gold hook.
2. **Domes.** Larger, each on a brass base, and a dome takes two hits: it cracks, then falls. The mockup's were smaller, with no base, and fell at once.
3. **Aim line.** A short line on a missile that is yours shows the way it would fly if you let go now, shorter on each level and never as far as a ship. New (Joe, 27 December).
4. **Armour.** On Hard the twins, heavies and flagship, and on Expert every ship, can be hurt only by their own missiles, and a ship that needs more than one hit shows small bars above it. New.
5. **Yours ring.** A ring closes round a missile once it has swung far enough to be yours, when it will hit ships. The mockup only changed its glow.
6. **Well above the thumb.** The well opens a little above the finger, so the thumb never covers it.
7. **Fire.** Each ship's shots are dealt with the round, so the frames show other spreads, colours and numbers of missiles.
8. **Wave dots.** 13 ships on Easy and Normal, 14 on Hard and 15 on Expert, one dot each.
9. **Side strips.** At 375x667 the sky carries on, dimmed, at both sides. The mockup was not drawn at this size.
10. **Foot strip.** The arena is 390 by 780, so about 14 px more ground shows below it.
11. **Trails.** The sheet's machine is slow, so some frames show the lighter effects tier, with flatter trails.
12. **Win, trail colour.** The trails are the colour of the last ship, whose own fire sank it. The mockup's was always pink.
13. **Win, the well.** Closed: the last shot has been let go. The mockup still had a well open at the left with more missiles in it.
14. **Win, the wreck.** The ship sits on the fire in one piece and fades; the mockup's was already turning over, in yellower fire.
15. **Lost city, the well.** No well is open in the shot, so there is no gold ring over the fires; all three fires burn on their domes.
16. **Box, behind it.** The sky stays sharp and bright behind the box, as in every other game; the mockup blurred and darkened it.
17. **Box, place.** The same dome, narrower and higher, with the rows closer together and the plinth shorter.
18. **Clock loss.** Not in the mockup: the sky and the ships still in it go dark, and the domes that still stand keep their light.
19. **Colours (Joe, 27 December).** An emerald and yellow nebula instead of a navy and purple one, amber when the city falls; brass hulls and dome bases instead of blue steel; yellow windows and wave dots; the ships are blue, orange, pink, white and violet, with no green one to lose in the sky.
