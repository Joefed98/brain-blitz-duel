# Round 2 · How to read the evidence

[Return to the comparisons](README.md)

## Sources

The gallery is the signed design baseline. The redesign columns use the individual PR heads, each in isolation. No assumption of a merged application is needed.

| Group | Gallery under docs/mockups | Redesign code under src/lib/arcade |
|---|---|---|
| Action | [a625268](https://github.com/Joefed98/brain-blitz-duel/tree/a625268737e966e032b9dfa386a986a4ac92e06e/docs/mockups/action-redesign) · round 3 Grappler and Moon, round 2 High Rise | [#738 5e4d4bc](https://github.com/Joefed98/brain-blitz-duel/tree/5e4d4bc53690c07b665f53c8c18093d3b5aef361/src/lib/arcade) · swing, action/riseView and ricochetNinja renderers |
| Strategy | [eb72417](https://github.com/Joefed98/brain-blitz-duel/tree/eb724174620ef7bd150ecff67dfc14437ae49562/docs/mockups/strategy-redesign) · round 3 coralpop and round 4 rainbow screens | [#737 6ca77de](https://github.com/Joefed98/brain-blitz-duel/tree/6ca77de009965bfdf25a013db43bfd73fb6a6def/src/lib/arcade) · bubble/lagoonTransform and inkBridge renderers |
| Retro | [6bcf68e](https://github.com/Joefed98/brain-blitz-duel/tree/6bcf68e746b57dbd0cf5ed831b1c32de8caebbd8/docs/mockups/retro-redesign) · round 5 screens 09 and 10 | [#743 31144b1](https://github.com/Joefed98/brain-blitz-duel/tree/31144b14580c12bfc6c7f5f65a4fed78d0c11efa/src/lib/arcade) · wavefrontRetro/fleetCamera and burstRetro/drawAtom |

Gallery pages ran in Chromium. Action freeze times were 1.2, 3.4 and 2.0 respectively in table order below. For the two extra widths, substitute the requested size in the gallery's two-phone list in memory. These six renders extrapolate existing artwork, with no claim of separate sign-off. Strategy and Retro used their responsive pages with phone=1 and t values 1.8, 1.6, 2250 and 1240 respectively. Gallery scores, levels, times and poses are independent of gameplay.

## Gameplay frames

Run the revision's initialiser and step from 1 through the given tick. Inputs are null except as specified. No gameplay code or replay was changed. The same deterministic recipe feeds both right-hand columns at each size.

| Game and revision | Seed | Tick | Input |
|---|---:|---:|---|
| Grappler · swing 20 Easy | 1854138862 | 35 | k=12, a=1 on tick 6. |
| High Rise · skyline 14 Easy | 301794028 | 440 | Drop while fewer than nine placed and absolute left-edge difference from support is below 650 fixed-point units. |
| Moon Climb · rico 7 | 12345 | 550 | Use moonDeal(seed,7).witness at its ticks, k=1 with witness a. |
| Coral Pop · bubble 15 | 41 | 29 | Tick 4, k=2, vector (610, −1410). Warm the painter with the previous twelve ticks for the trail. |
| Rainbow Bridge · ink 18 | 41 | 72 | First reference line (347,112), (213,230), (104,570), one vertex per tick with k=8, first point flagged. Release k=13, a=1 at 4. |
| Wavefront · wav 18 | 301794028 | 210 | At ticks 1,7,13,… use k=7 and round(195 + 115 sin(t/24)). |
| Fission · burst 17 | 1453580015 | 506 | burstEdge with right at 1–13, left at 170–192, neutral otherwise. Fire at 1,19,37,… |

The isolated Chromium harness used fresh canvases at DPR 1, project fonts, real game assets and game HUDs. It checked the requested tick, active state, invalid-input flag and unchanged JSON state across drawing. The 52 px outer header, time bar, Bridge dock and Fission gesture labels are illustrative reconstructions. Do not read their timer, enabled state, personal best or input handling as live UI evidence. Other than the shot trail these are snapshot draws. A sustained camera, particles and animation history can differ. WebP plates preserve native CSS dimensions with lossy compression. No collision or ink measurements were taken from compressed pixels.

## What the drawings changed

Only temporary illustration transforms were used outside the repo. These are specific examples to critique, including unsafe upper bounds. Nothing here certifies a playable new revision. W is slot width and H is available height including in-game HUD.

| Game | Illustration recipe and source of the labelled size |
|---|---|
| Grappler | Keep 420×844 coordinates. Interpolate y through (90,90), (270,201.6), (690,672), (740,740), identity outside. Centre cropped pose at mapped y with height 48W/420. Existing mid-band height is 28 × 1.38 × current H/844. |
| High Rise | Use W/390 per logical track unit instead of the cap, floor course height round(0.054W). Width uses the actual support at tick 440. |
| Moon | Centre mapping W/390 and H/730. Counter-scale foreground art vertically around its centre to retain W/390 in both dimensions. The study does not re-author masonry, background or every effect. |
| Coral | W/344, top-left (23,26). Move launcher, loss line and sampled flight including trail up 82. Nominal diameter 34 times scale. |
| Bridge | W/390. Map rim, bird centres, stroke endpoints, coin and trail by y′ = 84 + 0.756(y − 84). Keep original HUD and coin radius 18. The printed par and ink represent the source state. |
| Wavefront | h = 390H/W. Identity to 420, then slope (h − 478)/314. Rigid enemy art, player drawing argument 54 instead of 49, scaled by W/390. |
| Fission | Same h. Floor h − 49. Map ceiling to 55 and 550 to floor − 100 linearly. Keep last 100 at unit scale. Multiply atom drawing radii and cannon pixel pitch by 1.2, then scale by W/390. |

The two tall touch regions are drawn concepts only. For a fair test, offer the same relative mode, gain, maximum deflection, equivalent origin and dead zone everywhere, including the short screen. Keep direct play available. Reject the pad if it changes precision, obscured cues or permitted gestures. A second simultaneous input must never grant an extra action.

## Gates before approval

- **Geometry.** Compare projected solids against authoritative contact edges within 2 CSS px on each side, excluding only genuine effects. Sweep rotations, seams, fastest crossings, wall clamps, all difficulties, bosses and split states. A nonlinear camera can preserve centres and still fail at edges. As a bound, a rigid radius r and local vertical factor q give edge error r × |q − 1| × W/390 in a 390-wide game. Test both edges across every breakpoint.
- **Fairness.** Compare visible IDs and first/last cue ticks, screen widths per second, time to contact, apparent target size, required drag distance, finger occlusion and success distributions across devices. Equal scores on identical events alone prove too little. Keep the same reveal mask and pause/resize policy. No device-specific seed, speed, tolerance, spawn, or look-ahead.
- **Input.** Exercise real pointer down/move/up/cancel through the exact inverse projection, including bank previews, pen endpoints, gesture capture, simultaneous thumbs and safe edges. Repeat at all four sizes, nonzero insets, changing browser height, larger HUD text, event headers, multiple DPRs and reduced motion. Keep the touch floor of 44 CSS px. The 16 px recovery is conditional on actual clearance.
- **Authority.** The server alone scores. For presentation changes, require identical canonical inputs, checkpoints, scores and finish ticks. Version changed rules, generators, controls that change recorded semantics, scoring and witnesses together. Pin one revision per match and preserve legacy simulation, event decoding and golden replay fixtures. Never derive a replay from screen coordinates.
- **Checks.** Keep the [existing constraints and failure evidence](../evidence.md#checks-that-constrain-the-choice). A full-slot projection can conflict with fixed aspect, largest-fit, centring and below-canvas button assertions even when it looks good. A shorter board needs a genuine declared world. A gesture overlay needs real clearance evidence. No hidden proxy, tolerance increase or exemption. Run the existing checks unchanged against any future implementation. The earlier results apply to their pinned heads.

This is a renderer and layout investigation. No physical device, full practice page, new gameplay, production check suite, server replay, timed playtest or end-to-end pointer test was exercised for Round 2.
