# Meteor (`snake`)

Arcade · Retro · 60 s clock · Easy, Normal, Hard, Expert · written for `snakeRev` 18 and the signed December look

## 1. How to play

**Goal:** Circle the stars with your tail.

**Intro line:** Swipe to turn. Off one edge, on at the other.

**Controls**
- Swipe to turn. The comet never stops.
- Fly round some stars, then cross your bright tail to take them all.
- Go off one edge and you come back on at the other.

**Score well**
- Bright tail is safe to cross. The dark blue part and the rocks are a crash.
- Every star you circle pays 1 more than one you fly through.
- Circle the whole group, gold star too. The loop goes, so your tail gets shorter.
- Crossing with no star inside pays nothing and turns that tail dark.

**Scoring:** Stars up to 140, 4 each. Gold stars up to 40, 5 each. Circled stars 1 more each, up to 20.

**Levels**
- Easy: no wormholes, 4 rocks, 2 saves after a crash.
- Normal: one pair of wormholes, 8 rocks and a shower of 3, 1 save.
- Hard: 6 rocks at the start and more to come, two pairs of wormholes, 1 save.
- Expert: 10 rocks at the start, three pairs of wormholes, the fastest comet, no saves.

**On a computer:** arrows or WASD.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: How line 3: the old part of the tail is dark blue now.
   - Old: "Red tail, rocks: touch one and you crash."
   - New: "Dark tail and rocks: touch one and you crash."
2. Out of date: Help line "Bright tail": the colours are new and there is no white bar.
   - Old: "Bright tail: the last 30 squares behind you glow blue and are safe to cross. Everything past the white bar is dark red blocks, and hitting it is a crash."
   - New: "Bright tail: up to 30 squares behind you glow gold, pink and violet and are safe to cross. The rest is dark blue beads, and hitting it is a crash."
3. Out of date: Help line "An empty loop": the same colour.
   - Old: "An empty loop is safe but pays nothing, and the tail you crossed turns red at once."
   - New: "An empty loop is safe but pays nothing, and the tail you crossed turns dark at once."
4. Out of date: Help line "Rocks": the warning is a ring.
   - Old: "Rocks hit only your head. A red square shows where one will land. Your tail passes over rocks, and a loop does nothing to them."
   - New: "Rocks hit only your head. A red ring shows where one will land. Your tail passes over rocks, and a loop does nothing to them."
5. Out of date: Help line "Wormholes": they carry no number now.
   - Old: "Wormholes: go into a mouth and you come out of the one with the same number and colour, still heading the same way. You can still crash as you come out."
   - New: "Wormholes: go into a mouth and you come out of the one in the same colour, still heading the same way. You can still crash as you come out."

**Checked against:** `src/lib/arcade/snakeLoops.ts`, `snakeLoopsTuning.ts`; the look branch's `meteorLoops.renderer.ts` and build sheets.

## 2. Intro demo

Normal deal, about 18 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Turn | The thumb swipes right, then up. The comet turns each time and flies through a star | Swipe to turn | 3 |
| 2. Circle a star | Four swipes take it round one star. The head crosses the bright tail, the star is taken and the loop goes | Cross your bright tail to loop | 4 |
| 3. Take a group | A wider loop goes round a gold star and the stars beside it. All are taken at once | Circle the gold star's group | 5 |
| 4. Crash | The head runs into the dark part of the tail. It stops for 1 s, a shield goes and the tail is halved | Dark tail is a crash | 3 |
| 5. Wormhole | The comet goes into a wormhole and out of the other in the same colour, still heading the same way | In one, out of its twin | 3 |

Hard and Expert add: more pairs of wormholes and bigger rock showers. No new rules.

**Needs:** new recording on `snakeRev` 18, cut together from clips of Normal runs. There is no bundled demo today; the intro shows a still. The still's caption in `src/puzzles/snake.tsx` says "the red tail" and needs "the dark tail". The demo draws the swipe trail; play does not.

## 3. Rules page lines (`docs/gameplay/games/snake.md`)

None.

## For Joe

Nothing.
