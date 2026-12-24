# Wavefront (`wavefront`)

Arcade · Retro · 90 s clock · Easy, Normal, Hard, Expert · written for `wavRev` 19 and the signed December look

## 1. How to play

**Goal:** Break the formations and defeat the mothership.

**Intro line:** Drag to move; firing is automatic.

**Controls**
- Drag anywhere to move. Your ship fires on its own.
- Keep your finger down for a second and the ring turns gold. Lift for a heavy blast.

**Score well**
- Shoot the gold winged leader first, up the gap beneath it. Its letter shows how it helps its ships.
- A heavy blast goes through 3 ships and breaks plates. Shots right beside you turn back.
- Attacks show before they come. Stand in the gap in a red bar, and move away from a !.
- Do not let the ships reach your line. That ends the run.

**Scoring:** Waves 150: 20, 25, 30, 35 and 40, by the share you destroy. Gunship 20. Mothership 20. Speed up to 10, only for beating the mothership.

**Levels**
- Easy: 4 lives, fewer attacks, longer warnings.
- Normal: 3 lives, every kind of attack.
- Hard: 3 lives, more attacks, tougher leaders and bosses.
- Expert: 2 lives, the most attacks, the shortest warnings.

**On a computer:** left and right arrows or A and D to move, hold Space and let go for a heavy blast.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

None: today's lines are right.

**Checked against:** `src/lib/arcade/wavefrontFleet.ts`, `wavefrontFleetTuning.ts`; the look branch's `wavefront.tsx`, `wavefrontSigned.renderer.ts` (leader letters O, A, V and F are drawn) and build sheets.

## 2. Intro demo

Normal deal, about 16 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Move | The thumb drags left and right. The ship follows, firing, and two ships fall | Drag to move, it fires for you | 3 |
| 2. Heavy blast | The finger stays down, the ring round the ship fills and turns gold. It lifts and the blast goes through three ships | Hold a second, then lift | 4 |
| 3. The leader | Shots do nothing to the ships round a leader marked O. The ship slides under the gap beneath the leader and shoots it down. Now its ships fall too | Shoot the leader first | 5 |
| 4. Dodge | A red bar with a gap flashes. The ship slides under the gap and the shots pass either side | Stand in the gap | 4 |

Hard and Expert add: nothing new to learn. The gunship after wave 3 and the mothership after wave 5 come on every level; the help covers them.

**Needs:** one new recording on `wavRev` 19, cut together from clips of Normal runs. There is no bundled demo today; the intro shows a still. The demo draws the thumb mark and shows when it lifts; play does not.

## 3. Rules page lines (`docs/gameplay/games/wavefront.md`)

None.

## For Joe

Nothing.
