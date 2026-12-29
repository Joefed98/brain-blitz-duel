# Pull! (`clayshoot`)

Speed · 60 s clock · Easy, Normal, Hard, Expert · written for `clayRev` 14 and the signed December look

## 1. How to play

**Goal:** Shoot all 25 clays. Miss the birds.

**Intro line:** Tap clays to shoot. Swipe down to reload.

**Controls**
- Tap a clay to shoot it. The shot lands exactly where you tap.
- You have two shells. Swipe down on the gun to reload.
- Marks at the sides show where the next clays come from: one mark for each clay.

**Score well**
- Two marks? Reload now, so you have a shell for each clay.
- Shoot early. A clay is worth less the longer it flies.
- Do not fire at nothing: a wasted shot or an empty gun costs 4.
- Never hit a white bird: it costs 8.

**Scoring:** Clays hit up to 150. Quick hits up to 30. Accuracy 20, less 4 for each wasted shot and 8 for each bird. Hit nothing and you score 0.

**Levels**
- Easy: 20 slower clays, mostly one at a time, 6 birds.
- Normal: 25 clays, 11 alone and 7 pairs, 15 birds.
- Hard: 30 fast clays in crossing pairs, one high and one low, 24 birds.
- Expert: 36 of the fastest clays in pairs and threes, 32 birds. Reload before the third.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: how line 3. The sign beside the shells is gone; marks at the sides of the range replace it.
   - Old: "Read the sign beside the shells: how many clays come next, and from which sides. Keep two shells for a pair."
   - New: "Marks at the sides show the next clays: one mark for each. Keep two shells for a pair."
2. Out of date: the same line on Hard.
   - Old: "Read the sign beside the shells: the sides the next pair comes from. Reload in time to have both shells."
   - New: "Marks at the sides show where the next pair comes from. Reload in time to have both shells."
3. Out of date: the same line on Expert.
   - Old: "Read the sign beside the shells: how many clays come next, and from which sides."
   - New: "Marks at the sides show the next clays: one mark for each."
4. Intro line: today it leaves out the shooting.
   - Old: "Swipe down to reload."
   - New: "Tap clays to shoot. Swipe down to reload."

**Checked against:** `src/lib/arcade/clayShoot.ts` (`CLAY_AGREED`, `clayAgreedScore`, `CLAY_AGREED_NORMAL`), `PULL_AGREED_LEVELS` in `src/lib/levels/speedLevels.ts`; the look branch's `RangeGun.tsx` (marks and shells).

## 2. Intro demo

Normal deal, about 18 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Shoot | One mark shows on the left. A clay flies from there; a tap lands on it and it bursts | Tap a clay to shoot it | 4 |
| 2. Reload | One shell is spent. A swipe goes down the gun, it opens, and both shells are back | Swipe down to reload | 4 |
| 3. Pair | Two marks show. Two clays fly and are shot one after the other | Two marks, two clays | 5 |
| 4. Bird | A white bird crosses near a clay. The shot waits until the bird is clear, then hits the clay | Never hit a bird | 5 |

Expert adds: threes. Two shots, a quick reload, then the third clay. It needs its own stage at that level.

**Needs:** a new recording on `clayRev` 14, in clips, and one short Expert clip. Show a tap mark and a swipe trail: nothing on the range says the gun can be swiped.

## 3. Rules page lines (`docs/gameplay/games/clayshoot.md`)

1. Add: the next launch shows at the sides of the range in the signed look.
   - Old: "**Agreed** · Show the next group’s size and entry sides beside the shell counter. Hide the exact arcs. Show opponents’ hits only. Offer the same Speed game through Sports in Practice and Rooms, subject to category sign-off."
   - New: "**Agreed** · Show the next group’s size and entry sides as marks at the sides of the range, one for each clay. Hide the exact arcs. Show opponents’ hits only. Offer the same Speed game through Sports in Practice and Rooms, subject to category sign-off."

## For Joe

Nothing.
