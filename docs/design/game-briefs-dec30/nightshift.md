# Night Shift

[#29 of 119](README.md) · Action · `nightshift`

Plan a theft around the building’s changed escape route.

**Three pillars**  Patrol reading · pathing · reversibility

**Normal · 200**  Gold and escapes 90 · Speed 60 · Unseen 50.

**Estimated edge of 15–20 / 200**  One clean floor is fifteen and a full clean sweep adds five. Detection also resets that floor, so one routing slip can cost both stealth credit and a share of the 60 time points.

**In play**  Tap a destination and tap yourself to stop. Gold flips shutters. The overhead cones are clear, yet an automatically chosen path can pass a corner on the wrong beat despite choosing a safe endpoint.

**Keep out**  An autoplay pathfinder with surprise detection.

**Changes in order**

1. Preview the actual first turn and allow a waypoint.
2. Let a tap on the moving path stop at the preceding safe cell.

[Stage](../../../src/puzzles/nightshift.tsx) · [Intent](../../../docs/gameplay/games/nightshift.md) · [Rules](../../../docs/arcade-standard/nightshift.md) · [Simulation](../../../src/lib/arcade/nightshift.ts)

## [30 December technical review](../../audit-dec30/perfect/nightshift.md)

Joe keeps tap to walk. Do not infer a waypoint or a safe stop from the route. The heist’s renderer now reuses the sight calculation while the light and character keep moving. The good and great medians were 180 and 200 in a sample of 16 Normal deals.
