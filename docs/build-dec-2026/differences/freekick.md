# Top Bins (`freekick`): built against signed

Sheets: `docs/design/build-sheets-dec-2026/freekick/`. Start with `match.jpg`: the signed picture beside ours at the same moment, both
sizes. The others are made by `bun scripts/shots/signed-compare.ts freekick --3d` from real play. They show the 3D view, which is what
players see (`src/config/threeConfig.ts`). `2d/` is the earlier build's flat view (reduced motion, Battery saver, weak phones), not made
again in this pass. Built on freekickRev 10, view only: no stamp, input or score changed.

The signed pack holds two rounds. Every finish and box picture is from the older one: white and dark rounded buttons in the bottom
corners, a wider stadium with tall masts, a black and white ball and no number 10. The later signed look has the slanted blue "Direct" and
"Short pass" plates in the middle, and that is the one built, so items 8 to 10 are the finishes seen in the later look.

Most visible first.

## The pitch and goal

1. **The goal is lower.** Signed mouth at 390x844: about 370 x 180 px. Ours: 374 x 125 px, because it is the sim's real goal, 7.32 x
   2.44 m. A taller goal changes what is a goal, so it needs a new stamp.
2. **The keeper stands where the sim puts him**, often half behind the wall. Signed: always clear, to the wall's right.
3. **The corner targets are full rings**, the ones the sim scores. Signed: a gold quarter circle in each corner.
4. **Number 10, his ball and the wall stand about 20 to 40 px higher** at 390x844, at the signed sizes, because the kick is read through the
   sim's own camera.
5. **The wall has as many men as the deal gives it**: three on the easy sheet, four signed.
6. **Two gold pennants on poles behind the net** show the wind on a windy kick. No signed picture has them; the look allows no
   wind words.
7. **The pitch's lines are the sim's**: the box line crosses in front of number 10 at 390x844, where the signed one is behind the wall.

## Finishes

8. **The stadium is seen through the play camera**: the lamp banks show at the top edge, where the signed finishes show whole masts,
   and the goal is about 110 px higher up the picture. The win's two crossed beams fall from those banks.
9. **Number 10 stays in the picture**, arms up on a win, hands on his head on a loss. The signed finishes have no kicker.
10. **The ball is the look's own** red, white and blue one, not the finishes' black and white one, and at the end of a miss about two
    thirds of the signed size.
11. **Save: he lies with the ball in his hands where the save was made**, so the wall can hide part of him. The signed one lies clear on
    the right.
12. **Woodwork plays for every last kick that missed without a save** (post, bar, wide or into the wall): the ball comes back to the
    kicker from where it ended. The signed one always hits the bar.

## Box

13. **The result line is the stored count**: "10 of 10 scored" or "6 of 10 scored" for "Curled into the top corner", "Keeper saved the
    last kick", "Last kick struck the bar" and "Time ran out before the kick". The last kick's own story is not stored. The two
    plates read as signed ("10 goals", "1 top corner"), from the stored counts.
14. **The figures sit 3 to 6 px higher in their row** and the plates' second line is about 1 px larger, to stay at 12 px. The board's
    place and size match to 3 px at both sizes.

Fixed in this pass: number 10 is the signed size and clear of the buttons; mown bands and thick grass over the whole pitch; plain blue
boards behind the net; the crowd's mix and its flags; the win's crossed beams, gold net and number 10's lit wall; the masts going out bank by
bank on a loss; the keeper lying with the ball; the last spotlight in plain green; the box over a dimmed picture.

Taken off the play screen because the look carries no text or labels: "Kick 1 of 10", "Goals 0", "Wind", "Rain: less curl",
"Keeper reads left", "Wall jumps", "Late jumper", the flick coach, the hint line and the finish word.
