# Retro comparison

[Spacewalk](Spacewalk.jpg) · [Wavefront](Wavefront.jpg) · [Fission](Fission.jpg) · [Check differences](checks.md)

The reference is [gallery 6bcf68e7](https://github.com/Joefed98/brain-blitz-duel/tree/6bcf68e7/docs/mockups/retro-redesign). Spacewalk uses round 4, Wavefront and Fission round 5.

## Remaining differences and reasons

### All three

- The app keeps its shared header, smaller type, icon, menu, live charge bar, corner clipping and 16 px bottom clearance. The gallery has its own title and timer styling and uses the full height below the header. The new portrait stages use the entire available slot, so their aspect changes with the viewport. The computer arena keeps the existing fit.
- The HUD shows actual lives, time, bonuses and level state. Its chip widths, font sizes, line weights, number spacing and pips differ to accommodate the widest values and minimum text size. The gold edge shows Overcharge. Floating scripted score increments and the mock’s scanline treatment are omitted for readability.
- The real deals determine the number, type, spacing and position of objects, the character’s location and the point of impact. The illustrative mockups have no Easy or Expert variants. Their same reference frame appears twice so differences between the two real levels are visible.
- The build uses a 1.05 s in-world outcome followed by the shared RUN BANKED treatment. It has fewer particles, flashes and trails, different ring sizes and timing, and no scripted camera cuts, shakes or replay of the lead-up. This keeps control positions fixed, respects reduced motion and uses the actual last frame. Reduced motion holds a still first. The sheets show the in-world outcome before banking.
- These are Chromium viewport captures. The app shell is paused while each decoded run advances the actual game and renderer on its canvas. Consequently the outer score, timer bar and shell effects stay at their starting values. The in-world HUD follows the replay. The shots compare rendering and layout, not a full live round or physical devices. Pixel rounding, glow, antialiasing and font rasterization also differ between the gallery and the game canvas.

### Spacewalk · crossRev 16

- The brief keeps no-stop scoring, which the gallery text removes. A small deck counter shows the streak. A 1.5 s pause is allowed, platform travel counts as movement and automatic pauses are free. No close-call points.
- The mock shows six crossings, a middle bay and illustrative DOCKED +12 and FAST +8 amounts. The playable goal here is five crossings in 60 s, with any of the five bays valid on each trip. The fifth dock ends the run. Every new row and crossing adds to the 150-point core, so the dock shows the actual speed award, up to four, without a second fixed docking award. Three links pay 30. The witness shown ends on the right.
- One cargo track uses broken-up grey debris in place of another container train to make both requested rides visible. The seeded widths, gaps, directions and phases vary for passability. Boarding carries the player, while gaps in the cargo belt are traversable. The two purple decks stay safe. Astronaut position and hop height follow the current lane, including the raised boots while riding. The planet, star pattern, haze and exhaust are generated separately from the mock’s backdrop.
- The loss shown is a fatal traffic hit, with the actual suit spinning away from that lane. The gallery uses its own collision location, zero clock and fragment choreography. A timeout also counts as a loss before five docks.

### Wavefront · wavRev 18

- A ringed planet remains behind the layered stars per the brief, even though the final gallery frame is plainer. The gradient, glints and parallax follow the simulation clock.
- Six columns carry the full wave manifest. There are more rows than in the partially cleared gallery formation. Even spacing keeps the enlarged collision cells separate. The build retains armour, power-up carriers, the gunship, divers, pickups and a charge meter. Armour, carrier letters, bolts and shield follow the deal. The gallery shows a particular wave, a shield and a saucer on cue.
- The hero and enemy silhouettes fit the stamped hulls. They project vertically with the arena, most noticeably on the short viewport. Enemy cells are 44 px across at 390. The mock uses roughly 45 and 49 px. The flagship is 334 × 114 world units, with cannon lights and a segmented health bar tied to live damage.
- The mothership fades in place through the core explosion. The player breaks into fragments on loss. Surviving enemies, shots and saucers stay where the simulation ended. The mock thins or clears them and uses a brighter wash.

### Fission · burstRev 16

- The separate 44 px label strip keeps the cannon and contacts clear. The two hold surfaces extend up into the bottom 18% of the column. A tap above fires. The gallery draws the entire strip inside the canvas at 5% of world height. The dashed seams, hint, text and arrow sizes differ to retain accessible controls.
- The cannon has the same 33 px stepped body but is about 36 px tall instead of 42, matching the collision height. The glass, star specks, wall highlights, floor and glow use live canvas gradients. Beam length, muzzle flare and the red miss mark follow real shots.
- Atom sizes, count, colours and split paths follow the game. Normal radii are 35, 24, 15 and 9, with the original violet, blue, green and gold palette. The gallery stages mint and cream examples with a gold atom. The build projects both edges of each atom so some appear slightly oval away from the floor. Near the cannon the projection is one-to-one.
- The final split emits green and gold rings and two fading fragments at the actual last pop. The loss tips and dissolves the cannon under a red flash, retaining live atoms. The gallery scripts a longer calm, drop and shatter sequence.

## Size and screen use

The main piece is measured across the body, excluding lighting, exhaust, shield and the cannon plinth. Spacewalk uses the nominal 40 px suit span (13 columns of 3 px plus outline), Wavefront uses the gallery's 13.5% hero size versus the 52 px hull, and Fission uses the 11-step base width. The percentages after each width are relative to viewport width. Screen use is the full-width world canvas area divided by viewport area, including the in-world HUD. Fission's separate strip brings its combined area to the same share as the other two.

| Game | Viewport | Mock piece | Build piece | Mock world | Build world |
|---|---|---|---|---|---|
| Spacewalk | 390 × 844 | 40.0 px · 10.3% | 40.0 px · 10.3% | 390 × 792 · 93.8% | 390 × 776 · 91.9% |
| Spacewalk | 375 × 667 | 38.5 px · 10.3% | 38.5 px · 10.3% | 375 × 615 · 92.2% | 375 × 599 · 89.8% |
| Wavefront | 390 × 844 | 52.7 px · 13.5% | 52.0 px · 13.3% | 390 × 792 · 93.8% | 390 × 776 · 91.9% |
| Wavefront | 375 × 667 | 50.6 px · 13.5% | 50.0 px · 13.3% | 375 × 615 · 92.2% | 375 × 599 · 89.8% |
| Fission | 390 × 844 | 33.0 px · 8.5% | 33.0 px · 8.5% | 390 × 792 · 93.8% | 390 × 732 · 86.7% |
| Fission | 375 × 667 | 31.7 px · 8.5% | 31.7 px · 8.5% | 375 × 615 · 92.2% | 375 × 555 · 83.2% |

## Capture and replay notes

The gallery was served locally with phone mode and fixed times of 1300, 3650 and 930 ms for opening, mid-play and outcomes. Build frames use the first proved seed of each level. Mid-play and the two endings are Normal. Losses use idle play or repeated forward hops. Both outcomes are shown 420 ms into the build finish. Captures use the CSS viewport at 1×, without cropping or resizing.

The fixture in `scripts/fixtures/retro-b-base.json.gz` was recorded on f2d73cc2. Run `bun scripts/retro-b-legacy.ts` for both era pins and stored grades. Run `bun scripts/retro-b-check.ts` to replay every winning input log through server grading. Rebuild proofs with `bun scripts/retro-b-deals.ts`. The bank uses simulated players with the project's reaction and movement limits for Wavefront and Fission. The Spacewalk search plans from safe decks, waits 15 ticks and spaces decisions by 12 ticks. It checks all five bay routes at each approach and takes a different bay each trip. This demonstrates feasible timing with planning, without measuring actual players.

## Results with human timing limits

These are the median server grades on the first nine room draws per level (`dealAt` indices 0 through 8, including any repeats), using `playDealt` with `HUMAN_LIMITS`. Each pair is the near-perfect bot followed by the flawless bot. No selection for a successful run was made for this sample.

| Game | Easy | Normal | Hard | Expert |
|---|---:|---:|---:|---:|
| Spacewalk | 200 / 200 | 200 / 200 | 200 / 200 | 200 / 200 |
| Wavefront | 197 / 200 | 193 / 196 | 131 / 193 | 63 / 189 |
| Fission | 200 / 195 | 195 / 200 | 192 / 195 | 171 / 195 |

Wavefront Expert is the biggest difficulty jump. Its near-perfect bot scored 33–184 and the flawless bot scored 62–200 on this sample. The winning input logs separately establish that a 200 is possible on each offered seed. Those logs use the best successful strategy found for each seed, so they do not measure typical performance. Spacewalk has the opposite risk of frequent perfect scores among strong players. A six-second delay at the start of a complete Spacewalk run produced 197, 197, 196 and 196 across the four levels.

| Proved deals | Easy | Normal | Hard | Expert | Total |
|---|---:|---:|---:|---:|---:|
| Spacewalk | 50 | 50 | 50 | 50 | 200 |
| Wavefront | 90 | 46 | 22 | 18 | 176 |
| Fission | 95 | 89 | 88 | 86 | 358 |
