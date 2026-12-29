# Iron Wall (`bastion`)

Action · 60 s clock · Easy, Normal, Hard, Expert · written for `bastionRev` 8 and the signed December look

## 1. How to play

**Goal:** Hold the wall against five waves of tanks.

**Intro line:** Drag to aim; lift to fire.

**Controls**
- Drag anywhere to aim. The crosshair sits above your thumb. Lift to fire.
- Swipe down to reload early.
- While you reload, tap when the needle is in the green to halve the wait.

**Score well**
- Shells take a moment to land. Aim ahead of a moving tank.
- Hit the tracks to stop a tank, the turret to silence its gun, the hull to destroy it.
- Hull hits needed: 1 for a Scout, 3 for a Medium, 6 for a Heavy.
- An orange ring closing at a gun means it is about to fire. Silence that one first.

**Scoring:** Armour 150, a share for every hull hit. Base health 50, the share left, only if the base stands to the end.

**Levels**
- Easy: 15 slow tanks on two roads, a wide green zone.
- Normal: 21 tanks on three roads, with columns over the bridge.
- Hard: 27 tanks, several groups at once.
- Expert: 32 tanks on four crossing roads, the smallest green zone.

**On a computer:** the mouse aims, click fires, R reloads, Space is the tap in the green.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: Three tanks: there are no pips above a tank now. A hurt tank smokes.
   - Old: "Three tanks: Scouts are fast, take 1 hit and make for the wall. Mediums take 3 and fire on it. Heavies are slow, take 6 and hit hardest. The pips above a tank show what’s left."
   - New: "Three tanks: Scouts are fast, take 1 hit and make for the wall. Mediums take 3 and fire on it. Heavies are slow, take 6 and hit hardest. A hurt tank smokes, and smokes more with every hull hit."
2. Out of date: A red ring: the ring is orange, it is at the gun, and it closes in.
   - Old: "A red ring fills over a tank as its cannon charges. It fires when the ring closes."
   - New: "An orange ring closes in on a tank’s gun as it charges. It turns white, then the gun fires."
3. Out of date: River Valley: the amber arrow is gone.
   - Old: "River Valley: tanks cross the bridge in single file, so a stopped leader holds up the column. After 4 seconds the rest find another way round (an amber arrow warns you). Roads split at the junction, and the hillside road climbs, so aim higher there."
   - New: "River Valley: tanks cross the bridge in single file, so a stopped leader holds up the column. After 4 seconds the rest find another way round, so watch the other roads. Roads split at the junction, and the hillside road climbs, so aim higher there."
4. The base: say where its health is shown.
   - Old: "The base starts on 100 health. A Medium’s shot costs 8 and a Heavy’s 16; a tank that reaches the wall costs 20 (Scout), 25 (Medium) or 40 (Heavy). At none the run ends, and you keep your armour points."
   - New: "The base starts on 100 health, shown as five gold plates at the top left, 20 each. A Medium’s shot costs 8 and a Heavy’s 16; a tank that reaches the wall costs 20 (Scout), 25 (Medium) or 40 (Heavy). At none the run ends, and you keep your armour points."

**Checked against:** `src/lib/arcade/bastionValley.ts` (tanks, hits, reload, damage, levels, points), `src/puzzles/bastion.tsx` (drag, swipe, tap, keys); the look branch's `bastionValley.renderer.ts` (smoke, ring, plates, shells in the rack).

## 2. Intro demo

Normal deal, about 22 s, then loops. The play screen has no words, so show a thumb mark under the crosshair, a trail for the swipe and a mark for the tap.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Aim and fire | A thumb drags, the crosshair moves above it to just ahead of a Scout, the thumb lifts and the Scout blows up | Drag to aim, lift to fire | 5 |
| 2. Tracks | A shell cuts the lead tank’s tracks on the bridge, it stops and the column behind it waits | Tracks: stop a tank | 5 |
| 3. Turret | An orange ring closes at a Medium’s gun, a shell hits the turret and the ring goes out | Turret: silence its gun | 4 |
| 4. Hull | Three hull hits: the Medium smokes more after each and is destroyed on the third | Hull: destroy it | 4 |
| 5. Reload | A thumb swipes down, the needle runs, a tap lands in the green and the shells are back at once | Swipe down, tap in the green | 4 |

Hard and Expert add: tanks on several roads at once and a smaller green zone.

**Needs:** one new recording on `bastionRev` 8, played in clips. The demo draws the thumb marks; play does not.

## 3. Rules page lines (`docs/gameplay/games/bastion.md`)

1. Change: the page never says how many hits each tank takes, and some build notes give the wrong number for a Heavy.
   - Old: none
   - New: "**Trial** · **Armour.** A Scout takes 1 hull hit, a Medium 3 and a Heavy 6. One hit cuts the tracks and one hit silences the turret. A hit on a part already broken counts on the hull."
2. Keep: say how the warning looks as built.
   - Old: "**Agreed** · **Incoming fire.** Cannons visibly charge before firing so the player has time to respond. Keep moving enemies and the agreed direction of changing lanes. The existing [tank simulation] changes speed within a fixed lane. Actual lane changes would be new behaviour."
   - New: "**Agreed** · **Incoming fire.** Cannons visibly charge before firing so the player has time to respond: an orange ring closes in on the gun and whitens as it fires. Tanks move along roads that bend and split, and a held-up column finds another road after four seconds."

## For Joe

Nothing. Only River Valley is built today, as the page's first playable target of one map says.
