# Ballpark (`numline`): differences from the signed pictures

Built for today's rounds (`ballparkRev` 1 and 2). **The ruler was already upright** in those rounds (since 14 Dec), so nothing
was turned: the drawing changed and the scale's two ends moved. An answer is still each marker's share of the line, bottom to
top. Proof (first pass): the same 15 key presses submit the same string and score on the old ruler and the new one; 15 taps at known shares of
the new scale submit exactly those shares; the intro's saved demo still submits its stored answer. Rounds before
`ballparkRev` 1 keep the flat tape. Compared with `scripts/shots/signed-compare.ts numline` at 375x667 and 390x844; both ends
were played in the running app. Sheets: `docs/design/build-sheets-dec-2026/numline/`. Ruler, handle, pins and button stand
within 2 px of the pictures. Most visible first.

1. **The box's words are the stored ones.** Win: "Finish", "Consistency" and "Speed" where the picture has "Accuracy",
   "Speed" and "Consistency", and "All 15 inside the band" (or "13 of 15 inside the band") for "All 15 inside the 3% band" (the
   band is stored as 0.03, not as a figure to show). Loss: "Progress", "Time" and "Placed 14 of
   15 numbers" where it has "Placement accuracy", "Early placements" and "14 placed, 1 pin left".
2. **The deals differ.** "7,500 × 2/3" is not a form this game deals; a dealt fraction ("5/6 of 1,000") stands upright in the
   title as the picture's does. Hard has no picture; it is built like the others.
3. **The win's light** is drawn in code: the flare at the head of the gold column is about half as bright as the painted one,
   the pins' streaks are thinner, and the last star at the scale's corner fades instead of staying.
4. **The loss's cool light** crosses the steel only; in the picture it also crosses the room behind.
5. **The loss's average is of the pins placed** ("0.6%" for four close pins); the picture's 4.6% counts the pin that is missing.
6. **Easy's numbers** (1 to 9) are edged in steel and drawn over a pin's line, so a pin at 9 never strikes the 9 out.
7. **Two badges close together** are pushed apart, each with its own line to its pin.
8. **A number outside the full-credit band** shows its error in soft orange instead of mint. The pictures have only close ones.
9. **Which of the three lines is up** is not shown (the pictures have no place for it); a screen reader still hears it.
10. **Between lines** the finished line's true spots open for 1.5 s, as today, drawn like the loss picture, with that line's average.
11. **"Average error" and the errors by the pins** are worked out on the phone from the numbers on the screen with the server's
    own formula, as this game already did (they are on the finish, not in the box). The server stores the average, not each pin's error.
12. **The answer reveal** keeps its layout, so its line lies on its side, in the same steel, blue pins and green true spots.

**One more end, played but with no picture of its own:** all 15 placed for a stored score under 150 is a loss. It plays the
loss finish with "15 placed" and no empty seat; its box has "Finish", "Consistency", "Speed" and "0 of 15 inside the band".
