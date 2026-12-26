# Cue Ball (`pool`): built against signed

## Polish review, 24 December

The 3D cloth is cooler and darker. The winning pocket casts a broader glow and both views have a stronger beam, wash and ring. The light still falls differently with the pocket and camera angle. The scoreboard is 9 px lower with larger score and result type. The shot, spin markings, map, foul explanation and stored breakdown remain as described below. The clock comparison uses the scratch picture because the pack has no standalone timeout. Joe’s behind-the-white phone review remains open.

The earlier comparison follows for context.

Sheets: `docs/design/build-sheets-dec-2026/pool/` (made by `bun scripts/shots/signed-compare.ts pool`). `3d/` holds what
players get since 24 December, the view from behind the white. The top level is the view from above, kept for weak phones.
Struck items are closed.

Most visible first.

## The whole screen

1. ~~Players see the table from above.~~ Closed: 3D is on for everyone since 24 December, so they get the signed view from
   behind the white. On a weak phone, with reduced motion or Battery saver, the
   same room, burr wood, brass pockets, cloth, plain line, footer, finishes and box are drawn from straight above.
2. **From above there is no corner map and no view button.** Both belong to the view from behind the white.
3. **At 375x667 the table from above is 272 px wide**, with about 50 px of dark room each side. Its length fits the
   screen's height; making it wider would crop it.

## Play screen

4. **The balls carry their numbers, and the white its dots.** The signed balls are plain. They stay because the feel note
   asks for the spin to be seen, and a plain ball shows none.
5. ~~The footer is about 82 px tall.~~ Closed: it is now 68 px, level with the signed 67 px at 390x844. At 375x667 it is
   11 px taller than signed, because the shared stage keeps 16 px under it for the phone's home strip and the finger
   targets stay 44 px or more.
6. ~~3D: the map sits about 10 px higher.~~ Closed at 390x844; at 375x667 it follows the footer's 11 px.
7. **A foul still shows its small red word** (what it was and what it cost) over the far rail for about two seconds. The
   signed pictures show no foul. It is the only place the screen says why the score fell. "POT!" and "POSITION!" are gone.
8. ~~From above the aim line has a ring where the white will meet the ball.~~ Closed: it ends in the signed small dot, in
   both views.

## Finishes

9. **From above the beam crosses the table from the pocket** and the ring runs out over the cloth, as signed, seen from
   overhead. The signed light on the dark room behind the corner cannot be seen from there.
10. ~~3D: when the black's pocket is out of the picture the camera lifts.~~ Closed: it stays behind the white, as signed, and
    turns about it (0.9 s) until the pocket is in the picture. It does so for a pot, a scratch and a black that rattles.
11. **The jaw loss from above** lights the pocket the black rattled in and leaves the black where it stopped, which can be
    far from the pocket. Signed, it stops beside it.
12. **The black potted too soon has no signed picture.** It uses the time-out finish with a short light at that pocket.
13. ~~The clock ring reads 0 in every finish.~~ Closed by the foundations: it holds the time left when play ended, and 0 only
    after a time-out.

## Performance box

14. **The score is in Archivo**, not the signed serif (one font, DESIGN.md).
15. ~~The part names are the stored ones.~~ Closed: "Colours", "Clear shots" and "Black", as signed. They are the same three stored
    parts.
16. **The scratch loss has no "-10 Scratch" row.** The server stores no penalty row, so the third rail shows its beads
    pushed aside, as the signed jaw loss does.
17. ~~The result line is the answer reveal's own.~~ Closed as far as the server's stored results go: "Seven down, then the
    black" on a win, "Seven down, but not the black" on a loss with only the black left. Which pocket the black fell in,
    and whether the jaws or the white lost the round, is not stored, so the picture's own words cannot be used.
    The arcade playthrough (24 December) made two corrections: the count is the stored one ("Five down, then the black" on
    Easy, where five open the black), and fouls are counted in the line ("1 of the 5 needed spots, less 20 fouls"),
    because they take points off the three parts and are no part of their own.
18. ~~The view button left the footer at the finish.~~ Closed: it stays in the bar, resting, as signed.

## What is left, and why

- **Joe's decision:** none.
- **Only in the weak-phone view from above:** 2, 3, 9 and 11.
- **To know:** an earlier note kept the view from behind the white off until Joe's phone test. The 3D switch of 24 December
  turned it on; that test is still to do.
- **By a note or a rule:** 4 (the spin must be seen), 7 (the only place a foul is explained), 14 (one font), 16 (only
  stored parts), 17 (only stored results).
- **The round itself:** 11 (where the black stopped), 12 (no signed picture exists).
- **Painted art needed:** none.
