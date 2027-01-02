# Curl Champ (`curling`)

Sports · 70 s clock of your own (about 80 s in all) · Easy, Normal, Hard, Expert · written for `curlRev` 8 and the signed December look

## 1. How to play

**Goal:** Stop your stones nearer the centre than the reds.

**Intro line:** Push up to throw, then swipe ahead to brush.

**Controls**
- Drag the gold ring in the house to aim. Slide the stone left or right along the blue line to pick its start.
- Push the stone up the ice and let go. A faster push throws harder.
- While it slides, swipe across the ice ahead of it to brush: it goes a little further and straighter.

**Score well**
- Watch the power bar as you push. In the pale blue part the stone stops in the house.
- Hook your push left or right at the end to curl the stone round one in the way.
- The red ribbon shows where the next red will go. Block its path or knock reds out.
- Finish with four stones nearer the centre than every red.

**Scoring** (curlRev 8, 26 December 2026)**:** Stones up to 120: your four, up to 30 each for how near the centre they stop. Final house up to 80: 20 for each stone nearer than every red, up to four.

**Levels**
- Easy: reds stop further from the centre, and dots show your stone's whole path.
- Normal: dots show the first third of your stone's path.
- Hard: reds stop closer to the centre.
- Expert: reds stop closest, with no dots and no pale blue part on the power bar.

**On a computer:** arrows to aim, A and D for the start, I and O for the curl, minus and plus for power, Enter to throw, Space to brush.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: how line 3: there are no In and Out buttons any more. The last hook's turn is kept.
   - Old: "Hook the push left or right as you let go to curl the stone that way, or tap In or Out first and push straight."
   - New: "Hook the push left or right as you let go to curl the stone that way. The next stone turns the same way until you hook again; the small gold arrow shows which."
2. Out of date: how line 2: the zone is pale blue and marked by a small house, with no HOUSE word.
   - Old: "Push the stone up the ice and let go: a faster push throws harder. The power shows as you push; in its gold HOUSE zone the stone stops in the house."
   - New: "Push the stone up the ice and let go: a faster push throws harder. The power shows as you push; in the pale blue part of the bar the stone stops in the house."
3. Out of date: help line "The gold zone": the same change.
   - Old: "The gold zone changes with your start, target and turn; the HOUSE mark on it stops on the tee line. A push let go too slowly throws nothing."
   - New: "The pale blue part of the power bar changes with your start, target and turn; the small house beside it marks a stone that stops level with the centre. A push let go too slowly throws nothing."
4. Out of date: help line "The red team throws": the path is a solid red ribbon.
   - Old: "The red team throws after your 2nd, 4th and 6th stones. Its planned path is dashed in red while you play the two before it; a stone in the way changes where it ends."
   - New: "The red team throws after your 2nd, 4th and 6th stones. A red ribbon shows its planned path while you play the two before it; a stone in the way changes where it ends."
5. Out of date: help line "The faint line": it is a row of dots, and how much shows depends on the level.
   - Old: "The faint line shows the first part of the stone’s way for that target and turn."
   - New: "The dots on the ice show your stone's way for that target and turn: all of it on Easy, the first third on Normal and Hard, none on Expert."
6. Out of date: help line "Levels": no HOUSE word on the bar.
   - Old: "Levels: Every level has 2 reds in the house and 3 thrown. Easy: they sit further from the button, and the stone’s whole path is shown; Hard: closer than Normal; Expert: the closest, with no HOUSE zone on the power bar and no aim line."
   - New: "Levels: Every level has 2 reds in the house and 3 thrown. Easy: they sit further from the centre, and the stone’s whole path is shown; Hard: closer than Normal; Expert: the closest, with no pale blue part on the power bar and no dots."
7. Out of date: Expert's level note (`src/lib/levels/levelNotes.ts`): the same.
   - Old: "Expert: the five red stones, two in the house and three thrown, stop the closest, with no HOUSE zone on the power bar and no aim line."
   - New: "Expert: the five red stones, two in the house and three thrown, stop the closest, with no pale blue part on the power bar and no dots."
8. Goal: the old one needs the word "button" explained.
   - Old: "Stop your stones on the button and finish nearer than every red."
   - New: "Stop your stones nearer the centre than the reds."
9. Intro line: shorter.
   - Old: "Push the stone up the ice, then swipe ahead of it to brush."
   - New: "Push up to throw, then swipe ahead to brush."

**Checked against:** `src/lib/arcade/curling.ts` (`CURL_REDS_V6`, `CURL_LEVEL_AIDS`), `curlingHand.ts`; the look branch's `curlingHall.renderer.ts` (`drawCurlPower`, `rail`, `redRibbon`) and `src/puzzles/curling.tsx`.

## 2. Intro demo

Recorded again on `curlRev` 9 (2 Jan 2027: drag a ghost stone, push up to a mark, hold to sweep), so every stage but the reds has new words. Normal deal, about 17 s, then loops. Clips cut the middle out of a slide.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Aim | The way to the button runs into a stone. A thumb drags the ghost stone to the nearest place with a clear way | Drag to aim the ghost stone | 3 |
| 2. Push | A thumb pushes up from the stone, rests on the white mark and lets go | Push up to the white mark | 3 |
| 3. Sweep | The stone comes to the frost, running short. A thumb holds the ice until the ring reaches the gold, and it stops on the button | Hold to sweep through the frost | 4 |
| 4. The reds | The red ribbon shows and the red stone runs along it | The red ribbon is their throw | 2 |
| 5. Knock one away | A push well past the mark: the stone strikes the red nearest the middle and it goes | Push past the mark to hit a red | 5 |

Expert removes the dots and the pale blue part. That needs no stage of its own.

**Needs:** new clips on `curlRev` 7 from two or three recordings. The thumb marks are drawn for the demo only. No bundled demo exists today.

## 3. Rules page lines (`docs/gameplay/games/curling.md`)

1. Controls: there is no In or Out to pick; the last hook's turn is kept.
   - Old: "**Trial** · Turning the push 25° or more as it leaves is a hook. A straighter push keeps the In or Out picked."
   - New: "**Trial** · Turning the push 25° or more as it leaves is a hook. A straighter push keeps the turn of the last hook, shown by a small gold arrow at the start."

## For Joe

Nothing.
