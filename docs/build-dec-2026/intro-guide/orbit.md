# Orbit (`orbit`)

Action · 90 s clock · Easy, Normal, Hard, Expert · written for `orbitRev` 20 and the signed December look

## 1. How to play

**Goal:** First to the sun wins the race.

**Intro line:** Circle to charge up, then tap to launch.

**Controls**
- The rocket circles by itself. Tap to launch it straight ahead.

**Score well**
- A quick launch reaches the next planet. A full charge can fly past one or two.
- Fly in near a planet’s middle for a close, fast orbit that charges sooner.
- Fly through the pale ring round a small moon for extra speed. Hitting the moon is a crash.
- A crash or a miss sends you back to the last checkpoint. There is one every five planets.

**Scoring:** Course 150 at the sun. Speed up to 50, all of it at 50 s or quicker on Normal. Not finished: up to 149 for how far you got.

**Levels**
- Easy: big, slow orbits, two moons, no rocks or black holes.
- Normal: rocks, turning belts, four moons and two black holes.
- Hard: smaller orbits, more belts, tighter gaps.
- Expert: the smallest orbits, the most belts, three black holes.

**On a computer:** Space or a click to launch.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: The charge: the exhaust and trail are blue or orange in the new look, to stand out from each planet’s ring.
   - Old: "The charge shows in the rocket’s exhaust and in the trail along the orbit: longer and more gold as it fills. A quick launch reaches the next planet; a full charge can fly past one or two."
   - New: "The charge shows in the rocket’s exhaust and in the trail along the orbit: both grow longer as it fills. A quick launch reaches the next planet; a full charge can fly past one or two."
2. Out of date: Moons: say how the ring looks, and that it turns gold once it has worked.
   - Old: "Moons: fly through the ring round a small moon and it slings you on faster. Touching the moon itself is a crash."
   - New: "Moons: fly through the pale ring round a small moon and it slings you on faster. The ring turns gold. Touching the moon itself is a crash."
3. Figure-of-eight orbits: missing today, and a launch from the red part crashes.
   - Old: none
   - New: "Two planets together: you fly a figure of eight round both. The crossing in the middle is marked red. Launch there and you crash."
4. Keys: missing today.
   - Old: none
   - New: "On a computer: Space or a click launches."

**Checked against:** `src/lib/arcade/orbitRace.ts` (charge, catches, moons, holes, belts, checkpoints, levels, points), `orbitSlips.ts` (the crossing); the look branch's `orbitSun.renderer.ts` (trail and ring colours).

## 2. Intro demo

Normal deal, about 20 s, then loops. This demo is the only place the control is taught: the play screen shows no buttons and no words. Show a thumb mark on each tap.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Launch | The rocket goes part way round a planet, points at the next one, a thumb taps and it flies across and is caught | Tap to launch | 4 |
| 2. Charge | It keeps circling while its trail grows long, then a tap sends it past one planet to the one beyond | Wait for a longer flight | 5 |
| 3. Aim deep | It flies in near a planet’s middle and whips round in a small orbit, the trail filling sooner | Near the middle charges faster | 4 |
| 4. Moon | A flight passes through a moon’s pale ring, the ring turns gold and the rocket speeds up | Moon rings speed you up | 3 |
| 5. Miss | A tap comes too soon, the rocket flies into empty space and starts again from the checkpoint | Miss, back to the checkpoint | 4 |

Hard and Expert add: belts of rock turning round more of the planets.

**Needs:** one new recording on `orbitRev` 20, played in clips. The demo draws the thumb mark; play does not.

## 3. Rules page lines (`docs/gameplay/games/orbit.md`)

None.

## For Joe

Nothing. The rocket is drawn larger in the signed picture than in the build; the look branch's `orbit.md` differences page already asks about that.
