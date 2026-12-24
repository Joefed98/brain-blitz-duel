# The Reactor (`reactor`)

Joulz · 60 s clock · Easy, Normal, Hard, Expert · written for `reactorRev` 2 and the signed December look

## 1. How to play

**Goal:** Keep every gauge in its range and clear the alarms.

**Intro line:** Hold a key to move its gauge.

**Controls**
- Hold Rods to raise power, Coolant to lower heat, Vent to let pressure out.
- When an alarm comes up, tap its steps in order. The gold one is next.
- From Normal, hold Steam to keep the turbine at the grid’s demand.

**Score well**
- Power only makes electricity while it is in its range.
- In Peak Demand, keep power in the gold stripe and everything in range for double output.
- From Normal, Rods also heat the core, and Coolant and Vent cost a little power.
- If heat reaches the top, the core melts and the run ends.

**Scoring:** Electricity 100. Systems in range 60. Emergencies 25, for alarms cleared first try. No meltdown 15, for reaching the buzzer.

**Levels**
- Easy: 3 gauges, wide ranges, 3 alarms of 3 steps. Each key moves its own gauge only.
- Normal: adds the turbine and Steam, 5 alarms of 4 steps.
- Hard: adds the coolant reserve and Refill, 7 alarms of 5 steps.
- Expert: adds the backup and Start, 9 alarms of 6 steps, shown one at a time.

**On a computer:** hold A, S, D for Rods, Coolant, Vent. Q, W, E for Steam, Refill, Start. Tap 1 to 6 for the steps.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Goal: too long for one line.
   - Old: "Keep every system in its band and run each emergency sequence."
   - New: "Keep every gauge in its range and clear the alarms."
2. Intro goal: use the same goal line in both places.
   - Old: "Keep every system in its band."
   - New: "Keep every gauge in its range and clear the alarms."
3. Alarm: the next step is gold on screen, and Expert hides the later ones.
   - Old: "An alarm pushes one gauge out: tap its steps in order before its time runs out. A wrong tap starts it again."
   - New: "An alarm pushes one gauge out: tap its steps in order before its time runs out. The gold step is next. On Expert you see one step at a time. A wrong tap starts it again."
4. Peak Demand: say where it is announced.
   - Old: "Peak Demand: three 10-second bursts, each announced 5 seconds before; the last runs to the buzzer. Output doubles while power is in the gold stripe and every system is in range."
   - New: "Peak Demand: three 10-second bursts, one for each of the three lamps. Each counts down from 5 seconds; the last runs to the buzzer. Output doubles while power is in the gold stripe and every system is in range."
5. Keys: missing today.
   - Old: none
   - New: "On a computer: hold A, S and D for Rods, Coolant and Vent, and Q, W and E for Steam, Refill and Start. Press 1 to 6 for the alarm’s steps."
6. Levels: missing today.
   - Old: none
   - New: "Levels: Easy has three gauges with wide ranges and 3 alarms; Normal adds the turbine and has 5; Hard adds the reserve and has 7; Expert adds the backup and has 9, with the narrowest ranges."

**Checked against:** `src/lib/arcade/reactor.ts` and `reactorLevels.ts` (keys, ranges, alarms, peaks, points), `src/puzzles/reactor.tsx` (hold, tap, keys); the look branch's `reactor2.renderer.ts` (gauges, gold step, three lamps).

## 2. Intro demo

Normal deal, about 22 s, then loops. Every key is on screen with its name. Show a held thumb mark on each key and a tap mark on each step.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Hold | Power sits under its range, a thumb holds Rods, the bar rises into the range and Output starts to climb | Hold Rods to raise power | 4 |
| 2. Balance | Heat climbs too, so a second thumb holds Coolant, then Vent as pressure rises | Keep all three in range | 5 |
| 3. Turbine | The demand moves on the dial, a thumb holds Steam and the speed follows it | Hold Steam to meet demand | 4 |
| 4. Alarm | The red alarm panel lights and a thumb taps its four steps, the gold one each time | Alarm: tap the gold step | 4 |
| 5. Peak | “Peak in” counts down, a lamp lights, power goes into the gold stripe and Output shows ×2 | Peak: gold stripe doubles it | 5 |

Hard and Expert add: Refill for the reserve (Hard), and Start for the backup, held and let go in the green (Expert).

**Needs:** one new recording on `reactorRev` 2, played in clips. Easy has no turbine, so on Easy the demo skips stage 3. The demo draws the thumb marks; play does not.

## 3. Rules page lines (`docs/gameplay/games/reactor.md`)

1. Change, Timing: the first two bursts have times now.
   - Old: "**Agreed** · **Timing** — Three separate ten-second periods per round. Announce each five seconds in advance. The last always runs from 50 seconds to the buzzer, with its warning at 45 seconds. Set the first two timings during testing. Every competitor gets the same schedule and warning time."
   - New: "**Agreed** · **Timing** — Three separate ten-second periods per round. Announce each five seconds in advance. The last always runs from 50 seconds to the buzzer, with its warning at 45 seconds. **Trial** The first two start at 15 and 32 seconds. Every competitor gets the same schedule and warning time."

## For Joe

Nothing.
