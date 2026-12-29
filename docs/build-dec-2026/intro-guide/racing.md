# Apex (`racing`)

Sports · 96 s clock · Easy, Normal, Hard, Expert · written for `racingRev` 6 and the signed December look

## 1. How to play

**Goal:** Finish two laps before everyone else.

**Intro line:** Go when the lights go out. Push up to drive.

**Controls**
- Press low on the screen: a stick appears under your thumb. Push up to go, pull down to brake.
- Slide your thumb left or right to steer. Let go and the car rolls.
- Tap the round push button on the pit straight for two seconds of extra speed. You get one a race.

**Score well**
- Brake before the bend. The red-ringed sign shows the speed it can be taken at.
- Stay on the tarmac. Gravel and walls cost more time than a slow corner.
- Each circuit has a shorter lane inside one bend. Take it only if you can hit its opening.
- Keep off the brake during the push: braking ends it.

**Scoring:** Race 150 for finishing both laps; not finished: up to 149 for how far you got. Finish time up to 50: all of it at the circuit's target time, none at 90 s.

**Levels**
- Easy: wider road, stopping points painted before sharp corners, gravel keeps 80% of your speed.
- Normal: normal road, gravel keeps about two thirds of your speed.
- Hard: narrower road and lane, gravel keeps half your speed.
- Expert: narrowest road and lane, tighter hairpins on two circuits, only the speed signs to help.

**On a computer:** arrows or W, A, S, D to drive, Space for the push.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: help line "Sector times": they are no longer drawn. The lap ring took their place.
   - Old: "Sector times show as you drive. They are for you alone and score nothing."
   - New: "The ring at the top right shows your lap and how much of it is done, a quarter at a time. The dial at the bottom left is your speed."
2. Out of date: how line 3: the button has an icon and no word, and it is always on screen. It pulses when it can be used.
   - Old: "PUSH: one two-second burst of extra speed a race. Its button comes on along the pit straight; braking ends it early."
   - New: "The push button: one two-second burst of extra speed a race. It pulses along the pit straight, when you can use it; braking ends it early."
3. How line 2: the stick is not drawn until the thumb lands, so say where to press.
   - Old: "Joystick: left and right steer, push up to go, pull down to brake."
   - New: "Press low on the screen: a stick appears under your thumb. Left and right steer, push up to go, pull down to brake."
4. Goal: says how the race is won.
   - Old: "Drive two laps faster than everyone else."
   - New: "Finish two laps before everyone else."
5. Intro line: adds the way to move.
   - Old: "Go when the lights go out."
   - New: "Go when the lights go out. Push up to drive."

**Checked against:** `src/lib/arcade/racing.ts` (`RACING_V6_TRIAL`, `racingPushReady`), `racing.renderer.ts` (`RACING_STICK_TOP`), `src/lib/levels/gameLevels.ts`; the look branch's `racing6Hud.renderer.ts` and `src/puzzles/racing.tsx`.

## 2. Intro demo

Normal deal, about 23 s, then loops. The screen has no words, so the demo teaches the stick. Draw a thumb mark on the stick throughout. Use Sunset Park.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Go | The fifth red light is on. All five go out, a thumb lands low and pushes up, the car pulls away | Push up when the lights go out | 4 |
| 2. Brake and turn | Cut to a sharp corner: the thumb pulls down before the speed sign, then slides over to steer round and pushes up again | Brake first, then steer | 6 |
| 3. Too fast | The same corner with no braking: the car runs into the gravel and slows | Too fast, you hit the gravel | 4 |
| 4. Push | Cut to the pit straight at the end of lap 1: the round button pulses, a finger taps it and the car surges | Tap the button on the straight | 4 |
| 5. The lane | Cut to the park gate: the car steers into the shorter lane at its opening and rejoins ahead of the ghost car | One bend has a shorter lane | 5 |

Hard and Expert add: narrower roads only, no new control. They need no stage of their own.

**Needs:** new clips on `racingRev` 6, cut from two or three recordings. The thumb mark and the ghost car in stage 5 are drawn for the demo only. No bundled demo exists today.

## 3. Rules page lines (`docs/gameplay/games/racing.md`)

1. Scoring: sector times are not on the signed screen. The code still keeps them, so only the display changes.
   - Old: "**Agreed** · **Result.** First over the line. Progress 0–149 before finishing, 150 plus up to 50 on time. Sector times for feedback. Photo finishes. Add solid-looking non-contact rivals when supported. Later test gentle contact and anti-ram safeguards in 1v1."
   - New: "**Agreed** · **Result.** First over the line. Progress 0–149 before finishing, 150 plus up to 50 on time. A ring of four arcs shows the lap; no sector times are drawn. Photo finishes. Add solid-looking non-contact rivals when supported. Later test gentle contact and anti-ram safeguards in 1v1."

## For Joe

Nothing.
