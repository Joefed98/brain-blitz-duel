# Bonk (`whack`)

Speed · 60 s clock · Easy, Normal, Hard, Expert · written for `whackRev` 8 and the signed December look

## 1. How to play

**Goal:** Bonk every gopher wearing the hat shown under Now.

**Intro line:** Tap gophers in the Now hat.

**Controls**
- Tap a gopher whose hat matches Now at the top of the screen.
- The hat changes during the round. Next shows the hat to come and the seconds until it does.
- Never tap a hedgehog or an empty burrow.

**Score well**
- Hit each gopher as soon as its hat counts. After 0.6 s there are no quick points.
- A gopher in the Next hat? Wait for the change, then bonk it.
- Leave it if you are not sure: a wrong hat costs 3 and a hedgehog 5.

**Scoring:** Gophers hit up to 180. Quick hits up to 20. Take off 3 for a wrong hat or an empty burrow and 5 for a hedgehog.

**Levels**
- Easy: 3 by 3 burrows, gophers stay up longer, 2 hat changes, and none stays up through a change.
- Normal: 3 by 4 burrows, 3 to 5 changes, and gophers can stay up through one.
- Hard: 4 by 5 burrows, 5 to 7 changes, more hedgehogs.
- Expert: 5 by 6 burrows, 7 to 9 changes, the most hedgehogs.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: how line 2. The countdown is beside Now, in its own Next panel, and it runs all the time.
   - Old: "The colour changes 3–5 times: the next one is counted down above the banner."
   - New: "The hat changes 3 to 5 times: Next shows the hat to come and the seconds left."
2. Out of date: how line 2 on Easy, Hard and Expert, for the same reason.
   - Old: "The colour changes twice: the next one is counted down above the banner."
   - New: "The hat changes twice: Next shows the hat to come and the seconds left."
   - Old: "The colour changes 5–7 times: the next one is counted down above the banner."
   - New: "The hat changes 5 to 7 times: Next shows the hat to come and the seconds left."
   - Old: "The colour changes 7–9 times: the next one is counted down above the banner."
   - New: "The hat changes 7 to 9 times: Next shows the hat to come and the seconds left."
3. Goal: the screen says Now, so the goal does too.
   - Old: "Bonk gophers whose hats match the banner."
   - New: "Bonk every gopher wearing the hat shown under Now."
4. How line 1, to match.
   - Old: "Tap a gopher in the banner’s hat colour."
   - New: "Tap a gopher whose hat matches Now at the top of the screen."

**Checked against:** `src/lib/arcade/whack.ts` (`WHACK_AGREED`, `stepAgreed`, `whackAgreedScore`), `BONK_LEVELS` in `src/lib/levels/speedLevels.ts`; the look branch's `FairBanner.tsx`.

## 2. Intro demo

Normal deal, about 16 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Match | Now shows a gold hat. Two gold gophers pop up and are bonked at once | Bonk the hat under Now | 4 |
| 2. Leave it | A red gopher pops up and is left alone until it ducks | Leave the other hat | 3 |
| 3. Wait | Next counts down 2, 1. A red gopher is up. Now turns red and it is bonked straight away | Next hat? Wait for the change | 5 |
| 4. Hedgehog | A hedgehog comes up beside a red gopher. The gopher is bonked, the hedgehog left | Never tap a hedgehog | 4 |

**Needs:** a new recording on `whackRev` 8, cut into clips so each case comes up in turn. No overlay.

## 3. Rules page lines (`docs/gameplay/games/whack.md`)

None.

## For Joe

Nothing.
