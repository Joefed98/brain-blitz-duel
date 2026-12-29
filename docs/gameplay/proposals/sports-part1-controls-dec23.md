# Control changes, 23 December 2026: Puck Rush, Home Run, Cue Ball, Crazy Golf

**Agreed by Joe on 23 December 2026.** Each game's page in `docs/gameplay/games/` changes in the commit that builds it.
Built: Puck Rush, Home Run, Crazy Golf, Cue Ball. Every figure here is a Trial value for Joe's tuning. Work is on `claude/sports-part1-controls-dec23`,
cut from `claude/gameplay-batch-dec22` at 3d55db2c8.

| Game | Type id | Stamp on the batch | New stamp |
| --- | --- | --- | --- |
| Puck Rush | `puckrush` | `puckRev` 2 | 3 |
| Home Run | `homerun` | `homerunRev` 8 | 9 |
| Cue Ball | `pool` | `poolRev` 8 | 9 |
| Crazy Golf | `minigolf` | `golfRev` 6 | 7 |

## Puck Rush

- **Control.** The stick follows the thumb inside your own half, a little ahead of it. Lift off and it stays put, still
  solid. It strikes when it meets the puck: the puck leaves along the line from the stick's centre to the puck's centre,
  at a speed set by how fast the stick was moving into it. A soft touch nudges or stops the puck. One top speed for touch
  and mouse. Keys: arrows move the stick, Space drives it forward. No curl (the sideways flick goes with the old release).
- **Input log.** The thumb's target position and whether it is touching, once a tick at most and only when it changes: at
  most 3,600 entries in 60 s, under the engine's 6,000. The phone never sends a shot; the replay works out each strike.
- **Moves with it.** Goals 150, Accuracy 30, Speed 20 stay. A shot is a strike that sends the puck over halfway, so nudges
  and stops cost no accuracy. The keeper keeps its delay after the hit, and repeated taps cannot reset it. Quotas
  8/10/10/12, rails, rebounds, pillars and the bar stay; the stick stops short of the bar. Every serve is proved again with
  a stick moving at a person's speed; the 3 s a goal for full Speed may need to rise.

## Home Run

- **Control.** The Contact and Power buttons go. The bat starts on the tick the swipe starts and meets the plate 6 ticks
  later, as now. The swipe's angle is the direction, its timing the quality, its speed the strength, blending between
  today's two strokes. Leaving a pitch is still not swinging.

| | Smooth swipe | Full swipe |
| --- | --- | --- |
| Window, Easy / Normal / Hard / Expert (ticks either side) | 8 / 6 / 5 / 4 | 6 / 4 / 3 / 2 |
| Longest hit | 340 ft | 450 ft |

- **Input log.** Two entries a swing: the start tick, then the angle and speed read over the next 3 ticks, before the bat
  arrives. A pitch left alone logs nothing.
- **Moves with it.** Runs 150 and Hits and walks 50 stay, as do pitches, fielders, windows and the three practice
  challenges. Each deal is proved twice, with smooth swipes only and with full swipes only. The speeds that count as
  smooth and full need Joe's phone.

## Cue Ball

- **Views.** Aim from behind the white, or rise to the top-down table and back at any time (pinch, a button, V on a
  computer); aim and shoot from either. After the strike the camera lifts to top-down (about 0.35 s), and once the balls
  stop it returns behind the white (about 0.45 s). Aiming works while it returns.
- **Aim from behind.** A sideways drag turns the aim, right for right; the cue and camera turn on the same tick, with no
  smoothing and no drift. Under 40 px/s a pixel is 0.03°, over 400 px/s it is 0.30°, blended between. Vertical movement
  never changes the aim. From above, a drag round the white turns the cue as now, with the same fine control. A tap points
  the cue at the spot in both views.
- **Shoot.** Take hold of the cue, pull back, push through. Pull length is the power, the same in both views; push speed
  is not used. The aim is locked during the pull. Letting go without pushing cancels, and a second finger never shoots.
  The tip is placed on a small cue-ball target that stays on screen and returns to centre after each shot.
- **Input log.** One entry a shot in today's format, on the tick of the strike: aim direction, power, tip offset. The view,
  the aiming and the pull are never logged.
- **Moves with it.** Nothing in the sim. The table, physics, scoring, fouls, clock and layouts are `poolRev` 8's, so follow
  and draw still act in one step at the first contact; the balls are drawn turning, slowing and dropping. 200 is proved
  again on every layout with time for a person to aim, pull and push.
- **Waits for** Joe's sign-off of the views on #796. The view behind the white needs the 3D view, which is off for players
  today (`THREE_ENGINE_GAMES` is empty). Phones on reduced motion, battery saver or low-end mode, or without WebGL, get the
  top-down table only.

## Crazy Golf

- **Control.** Pull back and release, as now. A putter, or a wedge for a chip, draws back with the pull, starts down on the
  release tick, strikes 6 ticks (0.1 s) later, follows through and lifts away. The club only, no golfer.
- **Input log.** Unchanged: putt or chip, direction and power on the release tick. The sim adds the fixed 6 ticks.
- **Moves with it.** Holes 120, Par 80, stroke limits and layouts stay. Every hole is proved again because the windmill's
  timing shifts by 0.1 s; any par that changes is listed. A stroke released in time still plays out at the buzzer.

## All four

- Runs on the batch's stamps are recorded first and join the legacy check; older stamps replay and score exactly as before.
- 200 is proved on every dealt deal through the server replay, under the real clock and a person's limits.
- New self-replay entries go after the batch's last one.
- Existing check lines and fixtures change only after Joe has seen the exact old and new text.
- Order: Puck Rush, Home Run, Crazy Golf, then Cue Ball.
