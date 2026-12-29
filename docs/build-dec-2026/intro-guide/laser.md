# Lightbender (`laser`)

Pattern · 60 s clock, 90 s on Easy, 75 s on Expert · Easy, Normal, Hard, Expert · written for `laserRev` 5 and the signed December look

## 1. How to play

**Goal:** Light all six gems with one shot.

**Intro line:** Place mirrors, then tap Fire.

**Controls**
- Drag a mirror onto the grid. Tap it to turn it. Drag it off the grid to take it back.
- The splitter lets the beam straight on and sends a copy to one side. Tap it to swap sides.
- Tap Fire to shoot. Only a shot is used up. Moving pieces is free.

**Score well**
- Follow the beam square by square before you fire. You have only a few shots.
- Keep both beams off the bombs. A bomb spoils the whole shot.
- An arrow-shaped gem lights only from the way it points. A round one lights from any side.
- Use few mirrors. Par on the screen is the fewest. The splitter is free.

**Scoring:** Finish 150. Speed up to 30, all of it by 30 s on Normal. Mirrors up to 20, all of it at the fewest and nothing at twice that. Not finished: up to 130 for the gems lit by your best shot that met no bomb.

**Levels**
- Easy: 5 shots, 1 bomb, no splitter.
- Normal: 3 shots and a splitter.
- Hard: 3 shots. The straight beam meets a bomb unless you turn it.
- Expert: 2 shots, no spare mirrors, and the beam comes back through the splitter.

**On a computer:** M picks a mirror, S the splitter, Enter or Space fires, R resets.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: How line 3: three shots is right only on Normal and Hard. The screen shows the shots left.
   - Old: "Tap FIRE: three shots; a bomb on either branch spoils one."
   - New: "Tap Fire: a bomb on either beam spoils the shot. The shots left are shown above the grid."
2. Help line "Your last shot": it fades once a piece moves.
   - Old: "Your last shot stays drawn on the board until you fire again. Moving, turning and taking pieces back is free; only a shot is spent."
   - New: "Your last shot stays on the board, fainter once you move a piece. Moving, turning and taking pieces back is free; only a shot is spent."
3. Help line "Levels": missing, Easy's longer clock.
   - Old: "Levels: Easy has no splitter, one bomb and five shots; Hard sends the straight branch at a bomb unless you turn it; Expert has two shots, no spare mirror, a way back through the glass and 75 seconds."
   - New: "Levels: Easy has no splitter, one bomb, five shots and 90 seconds; Hard sends the straight beam at a bomb unless you turn it; Expert has two shots, no spare mirror, a way back through the splitter and 75 seconds."
4. Goal: a shot is what the player spends, and the splitter makes two beams.
   - Old: "Light all six gems with one beam."
   - New: "Light all six gems with one shot."
5. Intro line: how line 1 leaves out Fire.
   - Old: none
   - New: "Place mirrors, then tap Fire."

No line mentions Undo, so its removal changes no text.

**Checked against:** the `laserRev` 5 rules, deals and scorer in `src/lib/duel/`; the look branch's `src/puzzles/laser.tsx` (Mirror, Splitter, Fire, Reset; Z does nothing) and `lightLook.tsx`.

## 2. Intro demo

Normal deal, about 18 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Mirror | A thumb drags a mirror onto the grid, then taps it and it turns | Drag a mirror, tap to turn it | 4 |
| 2. Splitter | A thumb drags the splitter into the beam's way. Its arrows show straight on and one side | The splitter makes two beams | 4 |
| 3. Bomb | A tap on Fire: the beam splits, some gems light, one beam hits a bomb. The shot count drops by one | A bomb spoils the shot | 5 |
| 4. All six | One mirror is moved. A tap on Fire lights all six gems | Light all six in one shot | 5 |

Hard and Expert add: a beam that comes back through the splitter on Expert. It needs no stage of its own.

**Needs:** a new recording on `laserRev` 5, played in clips, with one shot that meets a bomb. Today's bundled demo has the right stamp, but it taps the old button row.

## 3. Rules page lines (`docs/gameplay/games/laser.md`)

1. Controls: Undo is removed, as signed.
   - Old: "**Trial** · 60 seconds on Normal. Drag optics, tap to rotate, return to tray or press Fire. Only a fired layout spends a shot."
   - New: "**Trial** · 60 seconds on Normal. Drag optics, tap to rotate, return to tray or press Fire. Reset clears the grid. There is no Undo. Only a fired layout spends a shot."
2. Levels, Easy: missing, its longer clock.
   - Old: "| **Trial** | Easy | Five shots, no splitter, one bomb |"
   - New: "| **Trial** | Easy | Five shots, no splitter, one bomb, 90 s |"

## For Joe

Nothing.
