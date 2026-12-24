# Home Run (`homerun`)

Sports · 117 s clock · Easy, Normal, Hard, Expert · written for `homerunRev` 9 and the signed December look

## 1. How to play

**Goal:** Score runs before three outs.

**Intro line:** Swipe as the ball arrives to swing.

**Controls**
- Swipe as the ball arrives. The swipe is the swing, and the ball goes the way you swipe.
- A faster swipe hits further but must be timed more closely.
- Do nothing to let a pitch go by.

**Score well**
- Swipe towards a pale blue gap. A ball hit at a fielder is caught.
- Leave balls outside the four white corners. Four of them walk you to first base.
- Use a smooth swipe for safe hits and a fast one to clear the wall.
- Read the trail: green is slow, so wait for it.

**Scoring:** Runs up to 150: 15 each, up to ten. Hits and walks up to 50: 5 each, up to ten. The round ends at three outs or when time runs out, and you keep what you scored.

**Levels**
- Easy: fast and slow straight pitches, with a white ring that closes as the ball arrives.
- Normal: five kinds of pitch, fielders who move for each batter, one who climbs the wall.
- Hard: quicker pitches that look alike at first, and tighter timing.
- Expert: the quickest pitches, deeper fielders and the tightest timing.

**On a computer:** Left and Right to aim, hold Up for a full swing, Space to swing.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: intro line: there is no pad any more.
   - Old: "Swipe the pad to swing into a gap."
   - New: "Swipe as the ball arrives to swing."
2. Out of date: help line "The strike zone": it is drawn as four white corners.
   - Old: "The strike zone: the dashed box. A ball that touches it is a strike if you leave it; four wholly outside it are a walk."
   - New: "The strike zone: the box between the four white corners. A ball that touches it is a strike if you leave it; four wholly outside it are a walk."
3. Out of date: help line "Read the pitch": nothing names the pitch on screen now.
   - Old: "Read the pitch: each kind leaves its own coloured wake (fastball white, curveball red, slider cyan, changeup green, splitter gold). On Easy and Normal the lens shows its seams and names it."
   - New: "Read the pitch: each kind leaves its own coloured trail (fastball white, curveball red, slider cyan, changeup green, splitter gold)."
4. Out of date: how line 4: the radar has gone, and the fielders themselves show it.
   - Old: "Gaps: the lit gaps between the fielders are hits; a ball into a fielder is caught. From Normal up the fielders shift for each batter (the radar shows how)."
   - New: "Gaps: the pale blue gaps between the fielders are hits; a ball into a fielder is caught. From Normal up the fielders move for each batter."
5. Out of date: help line "Levels": no lens and no names on any level.
   - Old: "Levels: Easy throws fastballs and changeups, names every pitch and closes a timing ring on the ball; Normal adds curveballs, sliders, splitters, a low arm slot, the shifts and the climbing centre fielder; Hard takes the lens away, tunnels pitches and tightens the timing; Expert is quicker again, with a deeper shift and the tightest timing."
   - New: "Levels: Easy throws fastballs and changeups and closes a white ring on the ball; Normal adds curveballs, sliders, splitters, a low throwing arm, moving fielders and a centre fielder who climbs the wall; Hard has pitches that look alike at first and tighter timing; Expert is quicker again, with deeper fielders and the tightest timing."
6. Goal: short enough to read at a glance.
   - Old: "Bat through one innings: bring home ten runs on ten hits and walks before three outs."
   - New: "Score runs before three outs."

**Checked against:** `src/lib/arcade/homerunInnings.ts` (timing windows, walks, outs), `homerunSwipe.ts`; the look branch's `homerunPark.renderer.ts` and `src/puzzles/homerun.tsx`.

## 2. Intro demo

Normal deal, about 19 s, then loops. The screen has no words, so the demo teaches the swing. Draw a thumb mark and leave the swipe's trail on screen while the ball is in the air. Pitches come about 3 s after each result.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Swing | A pitch comes in. As it reaches the plate a thumb swipes up towards a pale blue gap: the ball lands there and the batter runs | Swipe as the ball arrives | 5 |
| 2. Leave it | The next pitch flies outside the four white corners. The thumb stays still and a ball lamp lights | Leave balls outside the box | 4 |
| 3. Too early | A thumb swipes well before the ball arrives: a miss, and a strike lamp lights | Too early, you miss | 4 |
| 4. Go long | A quick swipe, well timed: the ball clears the wall, the runners come home and run lamps light | A faster swipe hits further | 6 |

Hard and Expert add: no new control. They need no stage of their own.

**Needs:** new clips on `homerunRev` 9. Swipe trails are drawn for the demo only. No bundled demo exists today.

## 3. Rules page lines (`docs/gameplay/games/homerun.md`)

None.

## For Joe

Nothing.
