# Ringer (`alleyroll`)

Sports · 60 s clock · Easy, Normal, Hard, Expert · written for `alleyRollRev` 4 and the signed December look

## 1. How to play

**Goal:** Roll nine balls up the lane into the cups.

**Intro line:** Swipe up; a curve adds spin.

**Controls**
- Swipe up the lane to roll. The ball starts where your finger starts.
- A faster swipe rolls harder. The way you swipe is the way it goes.
- Bend the swipe to bend the ball the same way.

**Score well**
- Go for the gold cup on the turning wheel. It pays 24 and moves after each ball.
- The two side pockets pay 20 and do not move.
- Watch the small lights on the rim. They flash orange just before the wheel turns back.
- Roll over a strip on the lane while it is lit for extra speed.

**Scoring:** Ring points up to 200: gold cup 24, side pocket 20, other cups 12, gold steps 4, 6, 8 or 10, outer ring 2. Time out: you keep what you scored.

**Levels**
- Easy: one slow wheel of six wide cups. The lane strips are always lit.
- Normal: a second ring of cups. The wheel turns back and the strips blink on and off.
- Hard: the two rings turn opposite ways, faster, with narrower cups.
- Expert: faster again, the narrowest cups, and a brass pin on the lane that knocks the ball aside.

**On a computer:** Left and Right to move the start, hold Space for power and let go to roll straight.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: help line "Levels": Easy has no aim guide on the signed screen.
   - Old: "Levels: Easy has one slow ring with wider cups, both lanes always lit and an aim guide. From Normal the rings turn back, the lanes pulse and a second ring joins in. On Hard and Expert the two rings turn opposite ways and the cups are narrower; Expert adds a brass pin in the lane."
   - New: "Levels: Easy has one slow ring with wider cups and both lanes always lit. From Normal the rings turn back, the lanes pulse and a second ring joins in. On Hard and Expert the two rings turn opposite ways and the cups are narrower; Expert adds a brass pin in the lane."
2. Out of date: how line 2: six cups is Easy only, and the arrow is now small lights round the rim.
   - Old: "The ring of six cups turns on the board: a cup scores 12, the one gold cup 24. An arrow shows which way it turns, and warns you a second before it turns back."
   - New: "The wheel turns: each cup on it scores 12 and the one gold cup 24. Small lights run round its rim the way it turns, and flash orange a second before it turns back."
3. Out of date: how line 4: there is no tower, and a pocket can be hit directly as well as off the cushion.
   - Old: "Bank off the back cushion into a corner pocket for 20: every part of the cushion sends the ball back the same way. The tower scores 4, 6, 8 or 10, the outer ring around it 2."
   - New: "The two side pockets pay 20: roll straight into one, or bounce off the pink cushion at the back. The gold steps below the wheel score 4, 6, 8 or 10, the outer ring 2."
4. How line 1: plainer.
   - Old: "Swipe up the lane to roll: where you start sets the release, the speed is the power, a curve in the swipe puts spin on the ball."
   - New: "Swipe up the lane to roll: the ball starts where your finger starts, a faster swipe rolls harder, and a bend in the swipe bends the ball."

**Checked against:** `src/lib/arcade/ringer3.ts`, `alleyroll.ts` (`AR4_EXPERT_PIN`), `alleyrollSwipe.ts`, and a scratch run of the game that reached the pockets both ways; the look branch's `ringerLook.renderer.ts`.

## 2. Intro demo

Normal deal, about 17 s, then loops. There is no aim guide and no words on screen. Draw a thumb mark and leave each swipe's trail on screen while the ball rolls.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Roll | A thumb swipes straight up the lane: the ball rolls up and drops in a cup | Swipe up to roll | 3 |
| 2. Power | A soft swipe drops on the low steps. A quicker one reaches the wheel | A faster swipe goes further | 5 |
| 3. Bend | The swipe bends right: the ball curves right into the side pocket, which glows green | Bend the swipe to add spin | 4 |
| 4. Gold cup | The rim lights run round, the thumb waits, then swipes as the gold cup comes round: the ball drops in | Time it for the gold cup | 5 |

Expert adds: the brass pin on the lane. It needs its own short stage only if Expert gets its own demo.

**Needs:** new clips on `alleyRollRev` 4. Swipe trails are drawn for the demo only. No bundled demo exists today.

## 3. Rules page lines (`docs/gameplay/games/alleyroll.md`)

None.

## For Joe

Expert's brass pin is still an open question on the rules page, and the code keeps it. Recommend keeping it: it is Expert's only new obstacle.
