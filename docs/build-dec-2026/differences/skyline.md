# High Rise: differences left from the signed pictures

Built 24 December 2026 for skylineRev 15 (the pairs), the stamp dealt today. Sheets: `../sheets/skyline.jpg` (signed over
built: play, win, loss and box at 390×844, then 375×667), `../sheets/skyline-levels.jpg` (Easy, Hard, Expert). Most visible
first. Files: `src/lib/arcade/skyline15Look.renderer.ts`, `skyline15End.renderer.ts`, `src/puzzles/boxes/skylineBox.tsx`, art
`public/action/skyline/` (built by `docs/design/looks-dec-2026/action-2d/skyparts.py`, then `bake_skyline.py`).

The finish and box pictures still show the older orange building, three hearts and the lit cone's hard edges. The look
pictures win, so the finishes and the box stand over the silver, yellow and dark blue building and the crane's lamps.

1. **Loss, first second: the camera is still standing back.** The signed strip starts on the whole tower; built, it eases
   from the play camera to the whole tower in 1.0 s, so nothing jumps when the last life goes.
2. **Loss: the bursts are smaller.** Signed: about 30 sparks and a 70 px glow where the floor clips the roof and again where
   it breaks on the street. Built: about 12 sparks and a 36 px glow at the roof; dust only at the street.
3. **Loss: the fallen floor is the one really missed**, at its real width, so after many trims it is shorter than the signed one.
4. **Win: the city's lift is cooler.** Signed: the sky behind the tower turns pink (about #c77bc0) and the city's windows go
   white. Built: violet (#6a55c8), windows about 20 % brighter.
5. **The moon stands left or right by the round's seed.** Signed: right in the start, mid, trim and finish pictures.
6. **The folded steel on a hanging narrow floor sits inside the floor's own edge** (signed: folded outside it, 15 px wide),
   because drawn art must stay within 2 px of what the sim collides.
7. **Tiled roof at the top floor only.** Signed roofs show their tiles' lines on the floor in the air; built is a plain
   shaded deck.
8. **Rooms behind the lamp's cone are not lit by it** (signed: the top two floors about 10 % brighter under it).
9. **Skyline's own shapes differ**: the towers are the same models in another order, with the helipad low at the left only.
10. **Box: the sign has no fine metal grain**, and its shadow is one soft shadow, not one a part.
