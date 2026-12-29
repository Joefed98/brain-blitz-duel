# Polypotions (`tubes`)

Logic · 90 s clock (Expert 120 s) · Easy, Normal, Hard, Expert · written for `tubesRev` 4 and the signed December look

## 1. How to play

**Goal:** Pour until every flask holds one colour.

**Intro line:** Tap a flask, then tap where to pour.

**Controls**
- Tap a flask, then where to pour: onto the same colour or into an empty flask.
- All the matching layers that fit move together, as one pour.
- The vial, the spare with studs on its gold cap, takes only 1 pour in all game (2 on Easy).

**Score well**
- Save the vial for a colour that is still in your way later on.
- Emptying the vial does not give its pour back. Undo does.
- Par is the fewest pours that sort the rack. Match it for full pour points.
- Stuck? Undo and Reset are free, but the clock runs on.

**Scoring:** Finish 150. Speed up to 30, all of it within 45 s on Normal. Pours 20 at par or under, falling to none at 6 over. Not finished: up to 130, half for full flasks and half for colours parted.

**Levels**
- Easy: 6 flasks, 4 colours, 4 layers. The vial takes 2 pours.
- Normal: 10 flasks, 8 colours, 5 layers. The vial takes 1 pour.
- Hard: 12 flasks, 10 colours, 6 layers. The vial is best kept for later.
- Expert: as Hard, but the second spare takes only the colour shown on its cap.

**On a computer:** 1 to 9 for the first nine flasks and 0 for the tenth. Z or Backspace to undo, R to reset.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: how line 2. The collar is now a gold cap with a stud for each pour.
   - Old: "The vial is the spare with a collar. It takes one pour in all game (2 on Easy), so save it; the collar counts down."
   - New: "The vial is the spare with studs on its gold cap. It takes one pour in all game (2 on Easy), so save it. Each bright stud is a pour left."
2. Out of date: the score line gives Normal's 45 s at every level. Hard is 40 s and Expert 62 s.
   - Old: "Speed: finish within 45 s for all of it, falling to 0 at the buzzer, up to 30."
   - New: "Speed: finish within 45 s for all of it, falling to 0 at the buzzer (Hard 40 s, Expert 62 s), up to 30."
3. Out of date: help line "Levels". The second spare's colour is shown on its cap.
   - Old: "Expert the same with a second spare that takes only its marked colour, 120 seconds."
   - New: "Expert the same, but the second spare takes only the colour on its cap, 120 seconds."
4. Intro line: one tap pours nothing, so it needs both.
   - Old: "Tap a flask to pour."
   - New: "Tap a flask, then tap where to pour."

**Checked against:** `src/lib/duel/agreed/potions.ts`, `vials.ts` (`vialPourAmount`, `replayVials`), `potions.server.ts` (`gradePotionsAgreed`); the look branch's `src/puzzles/sortTubes.tsx` and `logicC/PotionRack.tsx`.

## 2. Intro demo

Normal deal, about 18 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Pour | A flask is tapped, then an empty one, and the top colour pours across. A second flask with the same colour on top is poured onto it | Tap a flask, then where to pour | 5 |
| 2. Refused | A flask is tapped, then one with another colour on top. It tips, shakes and nothing pours. The flask is tapped again to put it down | Only onto the same colour | 4 |
| 3. The vial | A colour in the way is poured into the gold-capped vial, and its stud goes dark | Save the vial: it takes one pour | 4 |
| 4. Finish | Cut to the last two pours. Both flasks fill and are corked, and the corks pop | Fill every flask with one colour | 5 |

Hard and Expert add: Expert's second spare, which needs its own stage there (3 s): a colour that is not on its cap is refused, then the right one goes in, caption "This one takes only its colour".

**Needs:** a new recording on `tubesRev` 4, played in clips. The bundled demo is on this stamp, but it was recorded on the old screen, so its taps no longer land on the right flasks.

## 3. Rules page lines (`docs/gameplay/games/tubes.md`)

1. Add: the collar is a gold cap with studs in the signed look.
   - Old: "**Agreed** · Show a collar and remaining uses. A four-layer transfer counts as one pour. Save that use for the colour obstructing two stacks later. Rivals see corked flasks only."
   - New: "**Agreed** · Give the vial a gold cap with a stud for each use. A stud goes dark once spent. On Expert the second spare's gold cap shows the one colour it takes. A four-layer transfer counts as one pour. Save that use for the colour obstructing two stacks later. Rivals see corked flasks only."

## For Joe

Nothing.
