# Action review

Gallery a62526873 and practice renderers. These are Chromium comparisons, with no physical device testing.

## Remaining differences and reasons

- All four use the shared practice header, timer, typography, crop radius and 16 px bottom safety strip. The gallery uses a 60 px illustrative header, category border and no bottom strip. The measured canvas starts at 52 px and ends 16 px above the bottom. The phone layout fills that slot, which conflicts with the fixed aspect expected by arcade-play-check. The desktop rotor keeps the existing aspect.
- HUD values, piece locations, poses, spacing and the skyline follow the live deal and tick. The canvas pills use compact Archivo labels and actual counters in place of the gallery's HTML overlays. Existing room timing, score reveal and Overcharge apply. Old intro recordings stay stopped for incompatible stamps.
- End scenes use gallery animation paths selected by the result. They cut from the live geometry to a staged close-up, compress 4.4 s into 1.98 s and hold RUN BANKED until the stage releases. Reduced motion jumps to the end. The shared reveal owns points. Finish criteria are all stretches, reaching the full height line, surviving the tower, and a crash-free corridor respectively.
- **Grappler** keeps the proved terrain, platforms, gates, vine and hazard shapes. The gallery uses a hand-placed two-swing scene. Background layers are cached between pans. Framing holds on a catch or platform change, with an edge follow on arcs longer than a screen to keep the hero visible. The Captain is capped at 32 world px including the two-pixel allowance on each side of the 28 px body. On a tall screen this is smaller than the gallery. The HUD follows the actual stretch and gate counts. The mock’s faint arc, leaf details and streak pulse differ from the live rope and streak effects.
- **Moon Climb** uses the live tower, moon, scrolls and hazards. Height and flow are shown. Vines slide one pixel per tick until the bottom and climb two per tick while held. A press of eight ticks or less on a vine is a tap. The hold ring and catch label follow input and landing ticks. Ice keeps its slippery timing with new surface art. The 26 × 52 world box scales with the slot in each direction, so its height varies from the reference on short screens. The gallery bounds demonstration is excluded from play.
- **High Rise** uses the actual block widths and cut stack in place of a scripted 13% cap and predetermined taper. The pickup height follows that stack. LIVES and gust direction remain visible to explain saves and drift. NEXT is a mini block. The gold counter shows landed blocks. A perfect adds one more scoring unit. The level's existing gold ceiling applies. GOLD and PERFECT callouts omit the illustrative +2 so the server reveal remains the only points display.
- **Roofbound** uses a seeded series of twelve-tick intervals with one clear wall per row. A tap crosses, and swipes change to a neighbouring wall. The sequence, row timing, crash border, flow values and wall indicator differ from the scripted fly-through so that inputs and the grade refer to the same row. The 19-tick roll has a continuous lift. Rock draw distance, scene sampling resolution, grain blending and bloom are reduced for frame cost. Lit strips match the depth of the dangerous rows. Contact uses wall and depth intervals, with a four-tick transition region at either end of the move. The individual decorative spikes have no independent hit boxes. Pixel-level agreement of the perspective projection with these intervals has not been established.
- These are visual review sheets. They do not certify every legacy sprite or every animation frame against the two-pixel rule.

## Reading the sheets

Each column uses native CSS pixels. Arena share is canvas area divided by viewport area including the HUD. Piece dimensions are the design box or nominal sprite height, before pose and effects. The left images are gallery snapshots at 0.74, 1.42 and 2.15 s, then win and loss. The gallery has no difficulty switch. The right images composite actual draw calls on seeded simulation states inside the measured Chromium practice frame. The header clock is a static capture, independent of the pictured tick. Easy and Expert are early play, mid-play and finishes are Normal. Finish references use round 2, except Roofbound uses round 4.

[Grappler](grappler.webp) · [Moon Climb](moon-climb.webp) · [High Rise](high-rise.webp) · [Roofbound](roofbound.webp)

## Replay coverage

The base fixture contains two grades per game and level from f2d73cc27. Only telemetry fields are excluded. The new check plays all 112 listed Grappler courses and 1,040 High Rise deals. Moon Climb validates a witness in generation with a bounded retry and a proved fallback. Roofbound always changes the clear wall by one, two or three quarter-turns. Even Expert leaves 42 ticks from the last blocked tick to the next row. Two 19-tick moves with a three-tick gap fit, and the oracle alternates double and direct routes. The server sample covers 16 seeds per level for each of these two games.

[Proposed expectation changes for review](checks.md)
