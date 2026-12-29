# Spacewalk (`cross`): what still differs from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/cross/` (made by `bun scripts/shots/signed-compare.ts cross` in the running app: every finish and box is a played round). Most visible first. CSS px; "at 390" is 390x844, "at 375" is 375x667.

1. **Lives top left** (Joe's note); the picture has them bottom left. The bays, both decks and all twelve rows stand about 14 px lower to make room, and the start pad is 45 px deep against 59 at 390.
2. **Finish pictures' older ships and bays.** They show container ships 64 px tall and bays 62 px; the final look, which is built, has 36 and 44.
3. **Astronaut.** The final sprite (rounder helmet), 44 px wide; signed about 56 and squarer in the finishes. The sim hits at 40 px and art stays within 2 px a side.
4. **Ships.** Lengths, places and gaps are the deal's (rockets 74 to 100 px, container ships 120 to 170), so a row holds more or fewer than the picture. A finished bay's ships have their sign dimmed to 42%, because they give no more cargo; the picture keeps it bright.
5. **Finishes start from the real place.** The astronaut, parcel, fireball and the tear in the rows sit where the run ended. When a time out catches the astronaut on the second deck, the box's row of signs covers it.
6. **Time out.** The lock closes on the bay the carried parcel is for, in that bay's colour (pale green in the sheet); signed pink on the second bay.
7. **Box, the decks' plates.** FIRST DECK, 25 and SECOND DECK WITH CARGO, 25, side by side with DELIVERIES; signed one plate, DECK CROSSINGS, 50. The two decks are stored as 25 each and the box adds nothing up. DAMAGE-FREE DELIVERIES and COMPLETION SPEED are the stored names of CLEAN DELIVERIES and SPEED BONUS.
8. **Box, the line after a last life.** "4 OF 5 DELIVERIES" (the reveal's own). Signed MISSED THE DECK and HIT IN TRAFFIC: which of the two took the last life is not stored. ALL FIVE BAYS SUPPLIED and TIME RAN OUT WITH CARGO are the signed ones.
9. **Timer after time ran out.** The 0 is red in a dimmed ring; the picture has it white in a bright red ring. Shared header, both sizes. On every other end the ring holds the time left, as signed.
10. **Behind the box.** The build dims the whole board evenly; the picture leaves the board above RUN BANKED at full strength. Shared stage.
11. **Box figures' font.** The app's one font in place of the picture's monospaced one.

## Closed in the 24 Dec 2026 polish pass

- Win: the container rows leave as in the clip, three partly gone half way, and the opening rings have their colour.
- The astronaut and every ship are hard-edged at both sizes; nothing is softened by scaling.
- Bay light, engine trails and deck lines carry the signed glow.
- Both life-lost finishes and the time out run on the clips' timing.
