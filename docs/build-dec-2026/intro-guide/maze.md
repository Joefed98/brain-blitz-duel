# Labyrinth (`maze`)

Attention · 60 s clock (Hard 100 s, Expert 120 s) · Easy, Normal, Hard, Expert · written for `mazeRev` 8 and the signed December look

## 1. How to play

**Goal:** Lead the marble through the maze to the flag.

**Intro line:** Drag along the path. The marble follows.

**Controls**
- Drag your finger along the path. The marble follows it, and stops when you let go.
- Gates open and shut in turn. Hold your finger past a shut gate and the marble goes in when it opens.
- Hard and Expert: collect every gold key before you go to the flag.

**Score well**
- Trace the way to the flag with your eyes before you move.
- Watch the ring on a gate's post: when it runs out, the gate changes.
- Gate nearly open? Wait. Just shut? The longer way round may be quicker.
- Steps back count, waiting does not. Use no more steps than the fastest way out.

**Scoring:** Finish 150 at the flag. Speed up to 30, all of it within 34 s. Steps up to 20, all of it when you use no more than the fastest way out needs. Not finished: up to 130 for how much of the way you covered.

**Levels**
- Easy: a small maze and one gate with a clear way round, 60 s.
- Normal: a bigger maze and 3 gates, 60 s.
- Hard: 2 keys and 3 gates, 100 s.
- Expert: 4 keys in different corners and 4 gates, 120 s.

**On a computer:** drag with the mouse, or hold the arrows or WASD.

**Lines that change in the app** (`src/lib/duel/attentionPlay/`)

1. Out of date: how line 1. There is no joystick or arrow pad any more.
   - Old: "Drag, or use the arrows or joystick. Let go to stop; the clock runs on."
   - New: "Drag along the path and the marble follows. Let go to stop; the clock runs on."
2. Out of date: gates have no number now. A ring on the post runs down.
   - Old: "The number on a shut gate is the seconds until it opens."
   - New: "The ring on a gate’s post runs down to its next change, open or shut."
3. Out of date: no joystick, and no choice in the menu or in Settings.
   - Old: "Same speed however you move: finger, arrows or joystick (choose in the game menu or in Settings)."
   - New: "On a computer, hold the arrows or WASD. The marble moves at the same speed as with a finger."
4. Out of date: par is not shown on the screen. Say it in plain words.
   - Old: "Par is the steps of the fastest way out, the same for everyone."
   - New: "All the step points: use no more steps than the fastest way out. It is the same for everyone."
5. Out of date: the score line for steps, for the same reason.
   - Old: "Steps: all of it at par or fewer, up to 20."
   - New: "Steps: all of it with no more steps than the fastest way out, up to 20."
6. Missing: how to wait at a gate without letting go.
   - Old: none
   - New: "Hold your finger past a shut gate and the marble goes in as soon as it opens."
7. Goal: the look shows a marble and a flag, and nothing is drawn.
   - Old: "Draw a path from the start to the exit."
   - New: "Lead the marble through the maze to the flag."

**Checked against:** the Labyrinth rules and scorer in `src/lib/duel/attentionPlay/`; the look branch's play sheets (hedges, gate posts, key row).

## 2. Intro demo

Normal deal, about 17 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Drag | A thumb goes down by the marble and slides along the path round two corners. The marble follows it | Drag along the path | 5 |
| 2. Wait | The marble reaches a shut gate with the thumb held past it. The ring runs out, the gate opens and the marble goes in | Hold, and it goes when open | 4 |
| 3. Go round | The next gate has just shut. The thumb takes the other path and the marble comes out beyond the gate | Just shut? Go round | 4 |
| 4. Out | The marble rolls to the flag | Reach the flag | 4 |

Hard and Expert add: gold keys. One extra stage of 4 s at those levels: the marble rolls over a key, the key row under the maze fills, then it goes to the flag. Caption: "Collect every key first".

**Needs:** a new recording on `mazeRev` 8, in clips, with a thumb mark and its trail. The old demo taps an arrow pad that is no longer there, so it cannot be used. One short Hard clip for the keys.

## 3. Rules page lines (`docs/gameplay/games/maze.md`)

1. Controls: there is no joystick.
   - Old: "**Trial** · 60 seconds on Normal. Drag along passages or use the joystick or direction keys. Release to pause movement while time continues."
   - New: "**Trial** · 60 seconds on Normal. Drag along passages with a finger or the mouse, or hold the direction keys on a computer. No joystick, arrow pad or Undo. Release to stop while time continues."
2. Add: where the gate's timing and the keys are shown.
   - Old: "**Agreed** · Show a gate’s next opening and required keys beside the exit. A closing gate stops new entry, never traps a player already across. Show rivals key counts and finish status only."
   - New: "**Agreed** · Show a gate’s next change as a ring running down on its post, and the keys to collect in a row under the maze. A closing gate stops new entry, never traps a player already across. Show rivals key counts and finish status only."
3. Open details: "both controls" now means the finger and the keys.
   - Old: "**Agreed** · Solve with the real movement speed and gate clock. Test entry at the opening and closing ticks, a human reaction margin and matching movement rates on both controls."
   - New: "**Agreed** · Solve with the real movement speed and gate clock. Test entry at the opening and closing ticks, a human reaction margin and matching movement rates by finger and by keys."

## For Joe

Nothing.
