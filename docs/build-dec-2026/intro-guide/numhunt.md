# Ascend (`numhunt`)

Speed · 60 s clock (Hard 42 s, Expert 55 s) · Easy, Normal, Hard, Expert · written for `ascendRev` 2 and the signed December look

## 1. How to play

**Goal:** Tap all 24 numbers from lowest to highest.

**Intro line:** Tap the lowest number left.

**Controls**
- Find the lowest number that is not gold and tap it. It turns gold.
- The arrow at the top shows the order: up for lowest first, down for highest first.
- The dial at the top counts down to a shuffle, when every number moves.

**Score well**
- Look for the next two or three numbers while you tap this one.
- Gaps are normal: 23 may be followed by 27.
- Watch the dial. Tap what you have found before the numbers move.
- A wrong tap costs 5 points and the game goes on, so check before you tap.

**Scoring:** Finish 150. Speed up to 30, all of it within 40 s on Normal. Accuracy 20, less 5 for each wrong tap. Not finished: up to 130 for the numbers you reached.

**Levels**
- Easy: 16 numbers, 1 to 16. They never move.
- Normal: 24 numbers. They move every 15 s.
- Hard: 32 numbers in 42 s. They move every 10 s.
- Expert: 40 numbers in 55 s, highest first. They move every 8 s.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: help line. The ring round the edge is now a dial at the top.
   - Old: "The edge ring empties as the next shuffle approaches."
   - New: "The dial at the top counts the seconds to the next shuffle."
2. Out of date: the same help line on Hard and Expert.
   - Old: "The edge ring empties over 10 seconds."
   - New: "The dial at the top counts the seconds to the next shuffle."
   - Old: "The edge ring empties over 8 seconds."
   - New: "The dial at the top counts the seconds to the next shuffle."
3. Out of date: the score line shows Normal's 24 numbers and 40 s at every level. Each level needs its own figures: Easy 16 and 15 s, Hard 32 and 34 s, Expert 40 and 52 s.
   - Old: "Finish: tap all 24 numbers in order, 150. Speed: finish within 40 s for all of it, falling to 0 at the buzzer, up to 30."
   - New: "Finish: tap all 40 numbers in order, 150. Speed: finish within 52 s for all of it, falling to 0 at the buzzer, up to 30."
4. Missing: the arrow, which is new on screen.
   - Old: none
   - New: "The arrow at the top shows the order: up for lowest first, down for highest first."

On Expert the goal keeps the agreed words "Highest to Lowest" before the round starts, and the intro line is "Tap the highest number left."

**Checked against:** `src/lib/duel/standard/attention.ts` (`ASCEND_AGREED`), `ASCEND_LEVELS` in `src/lib/levels/speedLevels.ts`; the look branch's `AscendClimb.tsx` (dial and arrow).

## 2. Intro demo

Normal deal, about 15 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Lowest first | The up arrow pulses, then the three lowest numbers are tapped in turn and go gold | Lowest first, then the next | 5 |
| 2. Wrong tap | A higher number is tapped: it is refused. The right one is tapped next | Too high costs 5 points | 4 |
| 3. Shuffle | The dial counts 3, 2, 1, every coin slides to a new place, and the next number is found again | Dial empty? They all move | 6 |

Expert adds: highest first. The Expert demo needs its own first stage, with the arrow pointing down and the caption "Expert: highest first".

**Needs:** a new recording on `ascendRev` 2 from the intro example, in clips (the first shuffle comes at 15 s), and one short Expert clip. The arrow's pulse is drawn over the demo only.

### On `ascendRev 3` (26 Dec 2026)

This replaces the table above; recorded in `scripts/staged-demos/games/numhunt.ts`.

| What the demo does | Caption |
|---|---|
| The three lowest numbers are tapped in turn | Lowest first, then the next |
| Two lit rows slide one place; the next two numbers are tapped, one in its new place | Lit rows slide along the arrows |
| The next rows slide round a gold number | Gold numbers stand still |
| A higher number is tapped and refused, then the right one | Too high costs 5 points |

## 3. Rules page lines (`docs/gameplay/games/numhunt.md`)

1. Keep: the ring is a dial with an arrow in the signed look.
   - Old: "**Agreed** · **Shuffles** — Keep the countdown ring. The same numbers move to new positions at fixed intervals. All players get the same numbers, starting positions, subsequent layouts and shuffle timings."
   - New: "**Agreed** · **Shuffles** — Show the countdown as a dial at the top, with an arrow for the order: up for lowest first, down for highest first. The same numbers move to new positions at fixed intervals. All players get the same numbers, starting positions, subsequent layouts and shuffle timings."

## For Joe

Nothing.
