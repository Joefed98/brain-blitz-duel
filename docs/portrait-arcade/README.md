# Portrait arcade layout · Round 1 archive

> **Superseded.** [Read Round 2 and view all 28 comparisons](round-2/README.md). Option C below was an earlier recommendation and has not been approved.

**Keep a uniformly fitted competitive view. Give each game a full-screen environmental painter, and lay out the HUD and controls independently in CSS pixels (C).** Start with A for games that already have usable controls. Use B only for intervals that can be proved irrelevant to play. High Rise is the strongest candidate. Never scale a sprite away from its contact shape to match a reference.

The hardest constraint is mathematical. At 375 × 667 Moon Climb has 599 px after the header and clearance. A full-width 390 × 730 world needs 702 px. The missing 103 px cannot come from a 16 px gutter. Fit gives a 320 px shaft and a 21.3 × 42.7 player. Filling both axes gives a 25 × 42.7 player. The signed pose is 25 × 50. We can preserve the whole shaft, or redesign its world for everyone. A larger picture of the player alone would misrepresent a collision.

[Camera and check details](evidence.md) · [How the images were made](method.md)

**Latest revision.** #738 now fills the 16 px gap in all twelve sampled Action frames. The earlier head reproduced the strip on the short phone. The extra layer corrects those pixels while leaving the camera and assertion conflicts in place. #737 now paints beneath the dock and lights the seabed.

![The exposed 16 pixel gap on the short phone, compared with extended scenery](strip.png)

## Inspect a game

Open the full image to inspect individual pixels. The first two columns are the approved example and the corresponding redesign PR capture. Compare **columns 3–6** for precisely the same simulated state. The two additional sizes start at column 3. All layouts use the same CSS pixel scale within a row.

| Game | 390 × 844 and 375 × 667 | 360 × 800 and 430 × 932 | Decision |
|---|---|---|---|
| Grappler | [Primary](grappler.webp) | [Edges](grappler-edges.webp) | Keep the same held view and visible anchors. Remove the variable height of the contact band. |
| High Rise | [Primary](high-rise.webp) | [Edges](high-rise-edges.webp) | Keep horizontal timing and contact intervals exact. Recompose the non-contact skyline, tower depth and cable. |
| Moon Climb | [Primary](moon-climb.webp) | [Edges](moon-climb-edges.webp) | Preserve the vertical look-ahead and wall contacts. Continue masonry outside the shaft. |
| Coral Pop | [Primary](coral-pop.webp) | [Edges](coral-pop-edges.webp) | Keep the lagoon camera and inverse. Carry reef and sand through the margins. |
| Rainbow Bridge | [Primary](rainbow-bridge.webp) | [Edges](rainbow-bridge-edges.webp) | Keep one scale for the entire drawing surface. Give the dock its own safe row. |
| Wavefront | [Primary](wavefront.webp) | [Edges](wavefront-edges.webp) | Extend space only. Keep the entire fleet, projectile paths and drag zone in a common view. |
| Fission | [Primary](fission.webp) | [Edges](fission-edges.webp) | Keep round atoms and use a separate hold row. Budget for two simultaneous fingers. |

## What actually shrank?

These are the PRs’ reference measurements, in CSS px, in **gallery → redesign** order. A camera can meet the width target while deforming the body. The last column estimates the cost of the safer uniform alternative from the nominal geometry. It is a projection, not another measured run.

| Piece | 390 × 844 | 375 × 667 | C at 375 |
|---|---|---|---|
| Grappler, middle-band height | 36 → 35.5 | 28 → 27.4 | 19.9 high, linear 28-unit body |
| High Rise, Easy carried piece | 51 × 16 → 51 × 15 | 49 × 12 → 49 × 12 | ~42 wide at 13% of the fitted track frame |
| Moon Climb, body | 26 × 52 → 26 × 55.3 | 25 × 50 → 25 × 42.7 | 21.3 × 42.7 |
| Coral Pop, bubble | 37.9 → 38.5 | 36.4 → 31.5 | 31.5 diameter |
| Rainbow Bridge, Easy coin ink | 34.5 → 34.0 | 32.6 → 25.7 | 24.9 diameter |
| Wavefront, hull width | 52.7 → 52.0 | 50.6 → 50.0 | 38.9 |
| Fission, base width | 33 → 33 | 31.7 → 31.7 | 26.1 |

The largest short-screen loss in the existing Strategy pair is the coin, about 21% on Easy. The Expert reference zooms to 36 px against the same 25.7 px. The Retro widths already track the gallery. Returning them to a fixed view has a visible price. Treat these differences as art-direction decisions before rollout.

## Three trials

### A · Fit the whole world and paint past it

Set `s = min(slotW / W, slotH / H)`. Centre horizontally and anchor at the top. Draw every contact and the corresponding sprite with the same uniform matrix. Keep the existing fixed view rectangle, touch surface and in-world HUD. The scene behind it owns everything down to the physical bottom. Carry the same horizon, stone courses, water, cloud bank or stars across the boundary. Reuse the camera origin, palette, phase and two-unit overlap. Never mirror a hazard, repeat a gate or reveal another ledge.

This is the least disruptive path for #737. It fixes the empty edge without making a short phone wider. In the Fission trial it retains the overlay to isolate the effect of fit. That overlay still conflicts with the control placement rule.

### B · Adapt the camera to protected spans

Give visible contact intervals, projectiles, moving targets and HUD space a common uniform scale. Spend only the remaining height on empty intervals. The study compresses individual gaps down to a quarter of their original height before reducing **both** axes. No protected interval needs to be squashed. [The sample bands and fallback maths](method.md) make this an upper bound on achievable size.

The pictures show why it is attractive and where it fails. A still frame can find space between reef and gun, between two birds or below a swinging character. A shot, stroke or fall can cross that space on the next tick. Repacking each frame makes stationary geometry move, changes perceived speeds and can alter the apparent aiming angle. An inverse map alone cannot restore those cues. Require a common visibility set and a proof over the whole interaction, including swept contacts, before choosing the bands. Lock the camera for that interaction. If proof fails, fit the complete view from the start.

A responsive full-slot canvas also fails the existing aspect contract. Keep any production use **inside** the real fitted canvas. In High Rise, use one x transform for the entire crane track, support and falling piece. The skyline and non-contact stack can occupy the scene independently. The full-width B plate illustrates the upper bound, not permission to move contacts into the margins.

### C · Split scene, play, and interface

![Proposed world, environment and touch zones](layers.png)

Use one layout calculation per resize. Publish the measured shell, safe bounds, slot, fitted rectangle, projection and inverse together. The game supplies its canonical visible region and camera state. The renderer, effects, ghosts, input and surrounding art consume that same snapshot. Keep one authoritative play canvas. The existing scene portal handles decoration and the existing frame owns the single timer. Lay out readable stats in a reserved non-contact HUD band. Keep the row independent of the world zoom. Never obscure a target to make a label larger.

A fixed control housing can end 16 px up on every phone while **the buttons inside it** finish higher. C budgets 64 px for Bridge and 76 px for Fission, each after an 8 px separation. With top-aligned 44 px targets that gives 36 and 48 px of actual bottom clearance. Bridge can retain its 48 px tools component inside the housing, with its existing 4 px internal allowance. Fission can reuse the established pad and home-bar lift. Keep the row measured and present through state changes. Preserve the three or four Bridge actions as appropriate. Confirm real control bounds, simultaneous movement/fire and all source guards before adoption.

This is the recommended common architecture. It makes the safety cost explicit. On Bridge it takes another 16 px of height relative to A. For larger insets, require a supported maximum and reserve enough fixed space for the whole profile, or use an independently safe control layout. Never silently let a button enter the gesture zone. An unbounded inset cannot be reconciled with a finite fixed row and unchanged arena. Keep all non-decorative content inside the safe region, including the lowest required touch and HUD on games without a dock. Reserve internal clearance across the whole device class if a game's natural margins are insufficient. The zero-inset plates illustrate the separation, not certification for arbitrary hardware.

## Release decision

1. Restore the foundation geometry and fix the environment join first. Use #737 as the control. Check ordinary play, transitions, held finishes and reduced effects.
2. Test C on Bridge and Fission first, where the dock changes what players can reach. Verify the same visible IDs, positions in canonical space, input payloads and replay grades on every device. Reject hidden look-ahead, moving hit regions, hand-dependent access or meaningful differences in target opportunity.
3. Give High Rise a dedicated projection. Keep Grappler and Moon Climb on the full common information window. If larger heroes, a wider stroke surface, more readable fleet formations or larger atoms remain mandatory, commission a **single, device-independent gameplay revision** sized for the shortest supported slot. Re-prove generation, difficulty, timing, old replay identity and scoring. A phone-specific world would break competition.

No production change, check edit, simulation revision or deployment is part of this study.
