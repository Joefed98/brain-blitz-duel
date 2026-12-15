# Retro comparison

[Round 3 · Spacewalk scoring and Wavefront Expert experiment](round3.md) · [Fast HUD](Spacewalk-Fast.jpg) · [Current check review](checks.md)

Spacewalk now deals crossRev 17. The approved comparison sheets below record revision 16. The only subsequent visual changes are Fast timing and award feedback on Spacewalk. The historical 734-proof run requires the old deal era. See the current check review for the unchanged check failure.

## Round 2 · approved artwork

[Spacewalk](Spacewalk.jpg) · [Wavefront](Wavefront.jpg) · [Fission](Fission.jpg) · [Illustrated Rule 3 bounds](Bounds.png) · [Full-bank balance study](balance.md) · [Individual check lines and results](checks.md)

The reference is [gallery 6bcf68e7](https://github.com/Joefed98/brain-blitz-duel/tree/6bcf68e7/docs/mockups/retro-redesign). Spacewalk uses round 4, Wavefront and Fission round 5.

## Remaining differences and reasons

### All three

- Both viewport sizes now use the whole area below the 52 px header when the safe inset is zero. Unlike the gallery, the app reserves the actual device safe area. The other games and desktop fit keep their original layout. The shared header has its own icon, menu, type, charge bar and timer treatment.
- The HUD shows actual lives, time, bonuses and level state. Its chip widths, font sizes, line weights, number spacing and pips differ to accommodate the widest values and minimum text size. The gold edge shows Overcharge. Floating scripted score increments and the mock’s scanline treatment are omitted for readability.
- The real deals determine the number, type, spacing and position of objects, the character’s location and the point of impact. The illustrative mockups have no Easy or Expert variants. Their same reference frame appears twice so differences between the two real levels are visible.
- The build uses a 1.05 s in-world outcome followed by the shared RUN BANKED treatment. Its particle counts, flash intensity, ring sizes, trails and colour washes differ because the effects start from the final contacts. There are no scripted cuts, shakes or replay of the lead-up. Reduced motion holds a still first. The shared gold bank card uses a different position, typography and actual result rows in place of the gallery’s bespoke colours, subtitles and statistics. The banked captures follow wins.
- These are Chromium viewport captures. The app shell is paused while each decoded run advances the actual game and renderer on its canvas. Consequently the outer score, timer bar and shell effects stay at their starting values. The in-world HUD follows the replay. The shots compare rendering and layout, not a full live round or physical devices. Pixel rounding, glow, antialiasing and font rasterization also differ between the gallery and the game canvas.

### Spacewalk · crossRev 16

- The brief keeps no-stop scoring, which the gallery text removes. A small deck counter shows the streak. A 1.5 s pause is allowed, platform travel counts as movement and automatic pauses are free. No close-call points.
- CROSSINGS now includes the target. The mock shows six crossings, a middle bay and illustrative DOCKED +12 and FAST +8 amounts. The playable goal remains five crossings in 60 s. I chose one crossing per visible bay for the proof route. The actual game permits reusing any bay. This explains the difference without requiring five as a technical limit. The fifth dock ends the run. Rows and crossings contribute to the 150-point core, so the dock shows the actual speed award, up to four. Three links pay 30. The witness shown ends on the right.
- One cargo track uses broken-up grey debris in place of another container train to make both requested rides visible. The seeded widths, gaps, directions and phases vary for passability. Boarding carries the player, while gaps in the cargo belt are traversable. The two purple decks stay safe. Astronaut position and hop height follow the current lane, including the raised boots while riding. The planet, star pattern, haze and exhaust are generated separately from the mock’s backdrop.
- The loss shown is a fatal traffic hit, with the actual suit spinning away from that lane. The gallery uses its own collision location, zero clock and fragment choreography. A timeout also counts as a loss before five docks.

### Wavefront · wavRev 18

- The planet is gone. The dark starfield uses generated layers, subtle haze and simulation-clock glints, so individual stars and their movement differ.
- Six columns carry the full wave manifest. There are more rows than in the partially cleared gallery formation. Even spacing keeps the enlarged collision cells separate. The build retains armour, power-up carriers, the gunship, divers, pickups and a charge meter. Armour, carrier letters, bolts and shield follow the deal. The gallery shows a particular wave, a shield and a saucer on cue.
- The new canopy, wings, engine and longer flame follow the 52 × 40 player hull. The opening hero has no scripted shield. The build's enemy cells are 44 px across at 390. The mock uses roughly 45 and 49 px. The flagship is 334 × 114 world units, with cannon lights and a segmented health bar tied to live damage. The camera changes gaps first to keep proportions on short screens. Extremely crowded frames can still compress occupied spans to preserve contact alignment.
- The boss flash is brighter and broader than the sampled gallery frame, centred on the real flagship. The deep red loss keeps remaining enemies, projectiles, ship fragments and explosion at their final positions. The mock thins the fleet and places the impact elsewhere.

### Fission · burstRev 16

- Hold labels sit over continuous green glass. The dashed seams, hint, arrow sizes and brighter border differ to keep the 44 px controls legible. Both hold targets extend up to cover the bottom 18% while taps above fire. The floor reserves at least 32 world pixels for the labels instead of always using 5% as in the mock. Controls remain visible in the outcome and bank frames because they belong to the stage.
- The 33 px stepped body has a 36 px contact height instead of the gallery's roughly 42. The plinth, glass, star specks, wall highlights, floor and glow use live canvas gradients. Beam length, muzzle flare and the red miss mark follow real shots.
- Atom count, colours, sizes and split paths follow the real deal. Normal radii are 35, 24, 15 and 9, in the original violet, blue, green and gold palette. The gallery stages mint and cream examples with a gold atom. The camera now preserves round atoms by adjusting free space first. As with Wavefront, very crowded frames can compress occupied spans to stay within projected contacts.
- The larger gold rings can exceed the gallery sample and appear lower because they start at the last pop. The red wash, fragments and dissolving cannon retain the actual end state. The mock uses a longer calm, drop and shatter sequence.

## Size and screen use

The main piece is measured across the body, excluding lighting, exhaust, shield and the cannon plinth. Spacewalk uses the nominal 40 px suit span (13 columns of 3 px plus outline), Wavefront uses the gallery's 13.5% hero size versus the 52 px hull, and Fission uses the 11-step base width. The percentages after each width are relative to viewport width. Screen use is the full-width world canvas area divided by viewport area, including the in-world HUD.

| Game | Viewport | Mock piece | Build piece | Mock world | Build world |
|---|---|---|---|---|---|
| Spacewalk | 390 × 844 | 40.0 px · 10.3% | 40.0 px · 10.3% | 390 × 792 · 93.8% | 390 × 792 · 93.8% |
| Spacewalk | 375 × 667 | 38.5 px · 10.3% | 38.5 px · 10.3% | 375 × 615 · 92.2% | 375 × 615 · 92.2% |
| Wavefront | 390 × 844 | 52.7 px · 13.5% | 52.0 px · 13.3% | 390 × 792 · 93.8% | 390 × 792 · 93.8% |
| Wavefront | 375 × 667 | 50.6 px · 13.5% | 50.0 px · 13.3% | 375 × 615 · 92.2% | 375 × 615 · 92.2% |
| Fission | 390 × 844 | 33.0 px · 8.5% | 33.0 px · 8.5% | 390 × 792 · 93.8% | 390 × 792 · 93.8% |
| Fission | 375 × 667 | 31.7 px · 8.5% | 31.7 px · 8.5% | 375 × 615 · 92.2% | 375 × 615 · 92.2% |

## Capture and bounds evidence

The [bounds illustration](Bounds.png) shows the projected collision shapes over actual frames. A separate isolated sprite readback at integer centres measured opaque body edges at alpha ≥ 128, excluding glows, trails and effects. Coordinates below are half-open spans in world pixels. These are sampled checks of the three redesign stamps. Older renderers and hit tests were unchanged in Round 2.

| Body | Contact | Solid drawing | Largest sampled edge difference |
|---|---|---|---|
| Suit | x ±20 on its lane | x ±21 | 1 px. Height is decorative in the lane model |
| Fighter | x ±26, y ±20 | x −28 to 26, y ±21 | 2 px |
| Three fleet types | x and y ±22 | both −21 to 22 | 1 px |
| Flagship | x ±167, y ±57 | x ±166, y −58 to 55 | 2 px |
| Cannon from base | x ±17, y −36 to 0 | x ±18, y −37 to 2 | 2 px |
| Atoms | radii 9, 15, 24, 35, 43 | outer electron extends up to 2 px | 2 px |

Gallery phone mode used 1300, 3650, 930 and 4300 ms for opening, mid-play, outcomes and banked. Build frames use the first proved seed of each level. Mid-play and endings use Normal. Losses use idle play or repeated forward hops. Outcomes are shown 420 ms into the finish and banking at 2300 ms. Captures use the CSS viewport at 1× without cropping or resizing.

In Chromium all 42 build captures including the bounds frames preserved serialized simulation state. The worlds ended at the viewport edge at both sizes. Separate 34 px safe-area emulation reserved exactly 34 px on all six layouts. In Fission the 79% height samples hit the canvas and both halves at 84% and 98% hit their respective direction controls. The reduced-motion check compared both outcomes at both sizes for all three games. Frames at 0, 420 and 1049 ms were pixel-identical, changed at 1051 ms and then held through 2250 ms.

## Replay evidence

The fixture in `scripts/fixtures/retro-b-base.json.gz` was recorded on f2d73cc2. Run `bun scripts/retro-b-legacy.ts` for both era pins and stored grades. Run `bun scripts/retro-b-check.ts` to replay every winning input log through server grading. Rebuild proofs with `bun scripts/retro-b-deals.ts`. The bank uses simulated players with the project's reaction and movement limits for Wavefront and Fission. The Spacewalk search plans from safe decks, waits 15 ticks and spaces decisions by 12 ticks. It checks all five bay routes at each approach and takes a different bay each trip. This demonstrates feasible timing with planning, without measuring actual players.

The [balance study](balance.md) supersedes the earlier nine-draw Spacewalk and Wavefront estimates. For Fission the original first nine room draws per level yielded near/perfect median scores of 200/195, 195/200, 192/195 and 171/195 respectively. The 734 perfect logs below separately prove feasibility on each dealt seed.

| Proved deals | Easy | Normal | Hard | Expert | Total |
|---|---:|---:|---:|---:|---:|
| Spacewalk | 50 | 50 | 50 | 50 | 200 |
| Wavefront | 90 | 46 | 22 | 18 | 176 |
| Fission | 95 | 89 | 88 | 86 | 358 |
