# Hanoi (`tower`)

Logic · 90 s clock (Expert 120 s) · Easy, Normal, Hard, Expert · written for `towerRev` 3 and the signed December look

## 1. How to play

**Goal:** Move every ring onto the gold post.

**Intro line:** Tap a post to lift its ring, then tap another.

**Controls**
- Tap a post to lift its top ring, then tap another to drop it.
- Tap the same post to put the ring back.
- Never put a ring on a smaller one.

**Score well**
- The biggest ring has to go to the bottom of the gold post, so clear the way for it first.
- Rings that are already in order can often wait. Don't move them just to tidy up.
- Par is the fewest moves possible from this start. Match it for full move points.
- Undo and Reset give your moves back, but the clock runs on.

**Scoring:** Finish 150. Speed up to 30, all of it within 45 s on Normal. Moves 20 at par, falling to none at twice par. Not finished: up to 130 for how much closer you got.

**Levels**
- Easy: 7 rings. The biggest gets home early.
- Normal: 9 rings.
- Hard: 10 mixed-up rings, with one stack worth leaving alone.
- Expert: 12 rings, and a tidy-looking first move that is a trap.

**On a computer:** 1 to 4 for the posts, Z or Backspace to undo, R to reset.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: the score line gives Normal's 45 s at every level. Hard is 43 s and Expert 66 s.
   - Old: "Speed: finish within 45 s for all of it, falling to 0 at the buzzer, up to 30."
   - New: "Speed: finish within 45 s for all of it, falling to 0 at the buzzer (Hard 43 s, Expert 66 s), up to 30."
2. Intro line: it stopped halfway through a move.
   - Old: "Tap a post to lift its ring."
   - New: "Tap a post to lift its ring, then tap another."

**Checked against:** `src/lib/duel/agreed/tower.ts`, `tower.server.ts` (`dealTowerAgreed`, `gradeTowerAgreed`), `tower.ts` (`towerCanMove`); the look branch's `src/puzzles/tower.tsx` and `logicC/TowerBoard.tsx`.

## 2. Intro demo

Normal deal, about 17 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Move | A post is tapped and its top ring lifts. The gold post is tapped and the ring drops onto it | Tap to lift, tap to drop | 4 |
| 2. Refused | A bigger ring is lifted and the gold post tapped. It shakes and stays up. Its own post is tapped and it goes back | Never on a smaller ring | 4 |
| 3. Biggest first | Cut to the gold post standing empty again. The biggest ring is lifted and dropped onto it, and it glints | The biggest ring goes home first | 4 |
| 4. Finish | Cut to the last few rings. They land on gold with the moves level with Par, and the sun comes up | Match Par for full move points | 5 |

**Needs:** a new recording on `towerRev` 3, played in clips from one solve at par (a refused drop and a ring put back cost no moves). The bundled demo is on this stamp, but it was recorded on the old screen, so its taps may miss the posts.

## 3. Rules page lines (`docs/gameplay/games/tower.md`)

None.

## For Joe

Nothing.
