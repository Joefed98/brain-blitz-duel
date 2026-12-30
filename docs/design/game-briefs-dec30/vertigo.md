# Vertigo

[#3 of 119](README.md) · Action · `vertigo`

Roll a weighted ball onto a faster branch and land with enough grip to stay there.

**Three pillars**  Traction · launch angle · landing sightline

**Normal · 200**  Course 150 · Speed 50. 45 s.

**Estimated edge of 0–5 / 200**  Across six courses, the reference line scored 200, no boosts with necessary detours 187–192, wide without boosts 183–184. The target gives one second of slack against four 0.8 s savings. Even three can max out.

**In play**  Drag sets a target. The ball chases it at a capped rate without lateral inertia. Tap hops for 0.8 s, flick 26 px up in 150 ms to boost. The ball fills the near deck while the lens widens 6°. Falling costs two seconds plus lost ground.

**Keep out**  An aircraft following a cursor with a rolling skin.

**Changes in order**

1. Replace target chase with lateral acceleration, grip and limited air correction.
2. Hold horizon and lens steady. Look through the bend to touchdown with the ball low in frame.

**Rebuild options, preferred first**

- **Banked descent.** Steer torque and brake. Experts climb the outside wall for a gravity-assisted exit onto the short road. 150 finish + 50 time.
- **Vault course.** Pull back to load a jump, release for range. Experts skim the lip and land parallel to the next ramp, eliminating a bounce. 150 finish + 50 time, missed landings cost recovery only.

[Stage](../../../src/puzzles/vertigo.tsx) · [Intent](../../../docs/gameplay/games/vertigo.md) · [Rules](../../../docs/arcade-standard/vertigo.md) · [Simulation](../../../src/lib/arcade/vertigo.ts) · [Camera](../../../src/lib/arcade/vertigoView.ts)

### 30 December · presentation on revision 3

The current race keeps its steering, hops, boost cells and camera. The road skips scenery beyond the view. A completed replay holds the arch, falling ball or closed gate from the signed finish. The proposed banked descent and time curve await an agreed card. [Measurements and pictures](../../audit-dec30/perfect/vertigo.md).
