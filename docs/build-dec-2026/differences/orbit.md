# Orbit (`orbit`): what still differs from the signed pictures

Most visible first. Sizes are at 390x844. The signed compare tool had not landed; these were read by eye, side by side, with
the sky's colours measured at 18 points.

1. **The craft is about 21 px long; the picture's is 61 px.** Everywhere it flies. The game crashes a 20 px wide circle, and
   drawn art must stay within 2 px of it, so the signed size would show wings passing through worlds and rocks unharmed.
   It wears a pale halo and brighter metal to stay easy to find. **Joe's call:** keep it, allow the bigger drawing, or make
   the crash size match the picture (a rule change with a new stamp). It is one number, `CRAFT_LONG` in
   `src/lib/arcade/orbitSun.renderer.ts`. Once the run is over it grows to 46 px as it flies into the sun.
2. **Asteroid belts are thinner.** Rocks up to 7 px across against the picture's 12 to 15. The game's belt is a 4 px line, and
   drawn rocks stay within 2 px of it.
3. **The river between worlds is a painted run of dust**, not thousands of moving grains: straighter, about 10% dimmer near
   the sun.
4. **The rings are a little whiter and their glow a little tighter** (about 4 px less spread on the nearest ring).
5. **The craft steps between 24 headings and three banks**, turned the rest of the way flat. It is a picture of the mockup's
   own model, not live 3D.
6. **The sun does not throw rays** past its edge at the upper right; the glow round it is even.
7. **No far drift of rocks at the right edge** beside the sun (signed: some 20 specks).
8. **Finishes use the grey-metal craft** of the signed look; the finish pictures still show the older red rocket (look wins).
   The win's craft leaves from the last ring, where a finished run really is, not from the world the picture shows.
9. **Loss: the wreck is lit from below by a glow**, without the picture's flying sparks.
10. **Box:** the result line shows with the button, once the score has settled into place; the rim has one brown band where
    the picture has two hairlines.
11. **On a phone that falls behind**, the rings lose their haze, the far course has fewer dust runs and the far belts are plain
    chips. Everything a player can hit stays drawn at the same place and size.
