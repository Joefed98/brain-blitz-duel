# Fission (`burst`)

Arcade · Retro · 90 s clock · Easy, Normal, Hard, Expert · written for `burstRev` 18 and the signed December look

## 1. How to play

**Goal:** Split and fuse every atom in five waves.

**Intro line:** Hold the arrows to move, tap higher up to fire.

**Controls**
- Hold the left or right arrow at the bottom to move.
- Tap anywhere above them to fire a beam straight up.

**Score well**
- Hit an atom's left side to send both halves right, its right side to send them left.
- An atom in a broken ring joins with another of its size, and both are gone.
- A join gives you a shield. It takes one hit for you.
- One beam at a time, and a miss climbs all the way up. Aim before you fire.

**Scoring:** Waves 150: 20, 25, 30, 35 and 40, by the share of atoms cleared. Speed up to 30 and accuracy up to 20, for waves you clear.

**Levels**
- Easy: bigger, fewer atoms, 4 lives.
- Normal: 3 lives, some atoms bounce higher or lower.
- Hard: 3 lives, more atoms, high and low bounces mixed.
- Expert: 2 lives, the most atoms, the strictest speed and accuracy.

**On a computer:** arrows or A and D to move, Space to fire.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: How line 3: the ring is broken into four pieces and takes the atom's own colour.
   - Old: "White-ringed atoms fuse with another of their size. Both go."
   - New: "Atoms in a broken ring fuse with another of their size. Both go."
2. Intro line: the first how line is too long for one line, and the buttons now show arrows.
   - Old: "Hold bottom left or right to move, tap higher up to fire."
   - New: "Hold the arrows to move, tap higher up to fire."
3. Help line "Wave 5": says how to tell the big atom's rings from the ones above.
   - Old: "Wave 5 is one big atom with 2 rings. Break them, then aim the third hit: it splits in two."
   - New: "Wave 5 is one big atom with 2 whole gold rings. Break them, then aim the third hit: it splits in two."

**Checked against:** `src/lib/arcade/burstFusion.ts`, `burstFusionTuning.ts`, `burstControls.ts`; the look branch's `burst.tsx` (the two glass arrow keys), `burstChamber.renderer.ts` and build sheets.

## 2. Intro demo

Normal deal, about 16 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Move and fire | The left thumb holds the right arrow and the cannon slides under an atom. The right thumb taps above and the beam splits it | Hold to move, tap to fire | 4 |
| 2. Aim the split | A beam hits an atom's left side and both halves go right | Hit its left, halves go right | 3 |
| 3. Fuse | A split sends a small atom in a broken ring into another of its size. Both go and a shield forms over the cannon | Ringed atoms join and vanish | 5 |
| 4. A touch | An atom lands on the shield, which breaks. The next touch takes a heart | A touch costs a life | 4 |

Hard and Expert add: more atoms with high and low bounces. The big ringed atom in wave 5 comes on every level; the help covers it.

**Needs:** one new recording on `burstRev` 18, cut together from waves 1 and 2 of a Normal run. There is no bundled demo today; the intro shows a still. The still's caption in `src/puzzles/burst.tsx` says "a white ring" and needs "a broken ring". The demo draws the thumb marks; play does not.

## 3. Rules page lines (`docs/gameplay/games/burst.md`)

None.

## For Joe

Nothing.
