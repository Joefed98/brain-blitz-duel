# Puck Rush (`puckrush`)

Sports · 60 s clock · Easy, Normal, Hard, Expert · written for `puckRev` 3 and the signed December look

## 1. How to play

**Goal:** Score your goals past the keeper before time runs out.

**Intro line:** Slide the stick and strike the puck.

**Controls**
- Slide your thumb to move the stick. It stays in your half.
- Run the stick into the puck to strike it. A faster stick hits harder.
- Hit the puck on its left side to send it right, or square behind to send it straight.

**Score well**
- Shoot past the keeper's reach. It moves only after you strike.
- Bounce the puck off a side rail to go round the keeper.
- Line up first. Only a shot over halfway counts, and wild ones cost points.
- A puck that glows on its way back is yours to hit again.

**Scoring:** Goals 150 for reaching your target (10 on Normal), a share for fewer. Accuracy up to 30 for shots that score. Speed up to 20, only if you reach the target.

**Levels**
- Easy: 8 goals, a smaller and slower keeper, nothing in the way.
- Normal: 10 goals. Some serves have a pillar in the middle, some a sliding bar.
- Hard: 10 goals, a quicker keeper, a pillar and a sliding bar on every serve.
- Expert: 12 goals, the quickest keeper, two pillars and a sliding bar.

**On a computer:** arrows to move the stick, Space to drive it forward.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: help line "Rebounds": the puck now glows; there is no ring round it.
   - Old: "Rebounds: strike a puck coming back while it still moves. A ring round it shows the moment it is yours."
   - New: "Rebounds: strike a puck coming back while it still moves. It glows the moment it is yours."
2. Goal: shorter.
   - Old: "Score the target of goals past the keeper bot before time runs out."
   - New: "Score your goals past the keeper before time runs out."

**Checked against:** `src/lib/arcade/puckrush.ts`, `puckrushView.ts`; the look branch's `puckrushLook.renderer.ts` and `src/puzzles/puckrush.tsx`.

## 2. Intro demo

Normal deal, about 17 s, then loops. The screen has no words, so the demo teaches the stick. Draw a thumb mark just behind it.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Strike | A thumb slides the stick up into the puck: it flies straight and beats the keeper. A lamp lights over the goal | Slide the stick into the puck | 4 |
| 2. Direction | The stick meets the left side of the puck and it goes off to the right, past the keeper | Hit the left, it goes right | 4 |
| 3. Saved, then again | A straight shot is saved. The puck comes back, glows, and is struck in | It glows? Hit it again | 5 |
| 4. Off the rail | Cut to a serve with the pillar: the puck is struck into the side rail, bounces behind the pillar and in | Bounce it off the side | 4 |

Hard and Expert add: the pillar and the bar together. They need no stage of their own.

**Needs:** new clips on `puckRev` 3, stage 4 from serves 3 to 6. The thumb mark is drawn for the demo only. No bundled demo exists today.

## 3. Rules page lines (`docs/gameplay/games/puckrush.md`)

None.

## For Joe

Nothing.
