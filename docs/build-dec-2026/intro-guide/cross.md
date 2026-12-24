# Spacewalk (`cross`)

Arcade · Retro · 90 s clock · Easy, Normal, Hard, Expert · written for `crossRev` 18 and the signed December look

## 1. How to play

**Goal:** Deliver five cargoes before time runs out.

**Intro line:** Swipe to hop. Board a ship to take its cargo.

**Controls**
- Swipe up, down, left or right to hop one square.
- Hop onto a ship and you take its cargo. Ride it, or hop to the next ship.
- Hop into the bay at the top with the same sign.

**Score well**
- Rest on the two grey decks with green lights. Rockets cannot reach you there.
- The first ship you board sets your cargo, so pick one whose bay is easy to reach.
- Hop back or sideways to line up with the bay. Your cargo stays with you.
- A hit costs a life and time, never your cargo.

**Scoring:** Deliveries 100, 20 each. First deck 25 and second deck with cargo 25, 5 a trip. No life lost 20, 4 a trip. Speed up to 30, only with all five delivered.

**Levels**
- Easy: one deep cargo ship to cross on, slower traffic, 4 lives.
- Normal: four rows of cargo ships to hop between, 3 lives.
- Hard: faster, shorter ships, more traffic, rows change direction, 3 lives.
- Expert: the fastest and shortest ships, the most traffic, 2 lives.

**On a computer:** arrows or WASD.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: How line 1: the decks are grey with green lights now.
   - Old: "Swipe to hop. Dodge the ships and rest on the two purple decks."
   - New: "Swipe to hop. Dodge the rockets and rest on the two decks with green lights."

**Checked against:** `src/lib/arcade/crossCargo.ts`, `crossCargoTuning.ts`; the look branch's `crossDocks.renderer.ts` and build sheets.

## 2. Intro demo

Normal deal, about 19 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Hop | Swipes up take the astronaut through three rows of rockets, with one wait for a gap, to the first deck | Swipe to hop past the rockets | 5 |
| 2. Board | A hop onto a ship. A parcel with the ship's sign appears and that bay is outlined at the top | Board a ship to take its cargo | 3 |
| 3. Change ships | Three more swipes go from ship to ship, waiting for each to line up, and a fourth reaches the second deck | Hop from ship to ship | 4 |
| 4. Dock | Past the last rockets it hops into the bay with the same sign. The bay lights and the score goes up | Dock at the bay with your sign | 4 |
| 5. Miss a ship | On the next trip a hop lands in open space. A heart goes and it is back on the last deck | Open space costs a life | 3 |

Hard and Expert add: rows that change direction. No new rules.

**Needs:** one new recording on `crossRev` 18, cut together from one Normal run. There is no bundled demo today; the intro shows a still. The demo draws the swipe trail; play does not.

## 3. Rules page lines (`docs/gameplay/games/cross.md`)

None.

## For Joe

Nothing.
