# Downhill

[#5 of 119](README.md) · Sports · `downhill`

Link turns so the skis are already pointed downhill when the course opens.

**Three pillars**  Edge pressure · exit speed · commitment

**Normal · 200**  Course 100 · Clean gates 60 · Time 40. Full time bonus at par, then −2/s.

**Estimated edge of 0–4 / 200**  Across six Normal courses, adding pushes to tuck saved 1.9–3.3 s. Both plans earned 200 every time. Disabling both gave 192–194. A dirty gate costs two points. A miss also adds two seconds. Adjusted time wins place.

**In play**  Drag to lean. Holding within six world pixels for 0.5 s tucks. A 40 world-pixel downward swipe in 200 ms gives full push within ±67 ms, half within ±167 ms. Watching rings at the boots fights looking through the next gate.

**Keep out**  A rhythm game played at the skier’s boots.

**Changes in order**

1. Move the timing cue onto the approaching snow and let a free thumb tap for push.
2. Show exit speed and split after each linked four. Set par from a clean run that actually needs pushes.

**Rebuild options, preferred first**

- **Carving.** Drag for edge pressure, release to flatten. Experts finish the turn above the flag and accelerate across the fall line. 150 finish + 50 adjusted time, misses in seconds only.
- **Dual slalom.** Pick one of two gates each split and pump at terrain transitions. Experts sacrifice an inside gate for the following roller. 100 course + 60 clean gates + 40 elapsed on a tighter curve.

[Stage](../../../src/puzzles/downhill.tsx) · [Intent](../../../docs/gameplay/games/downhill.md) · [Rules](../../../docs/arcade-standard/downhill.md) · [Simulation](../../../src/lib/arcade/downhill.ts)

## Technical review · 30 December

[Same courses before and after](../../audit-dec30/perfect/downhill.md). On six clean Normal runs, pushes saved 88 to 196 ticks beyond a tucked 200, for no extra score. Carving and a change to the speed curve still need Joe’s card. The renderer skips hidden geometry and the saved picture now holds the signed stop.
