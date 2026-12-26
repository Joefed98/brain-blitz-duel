# Spacewalk (`cross`)

Arcade · Retro · 75 s clock · Easy, Normal, Hard, Expert · written for `crossRev` 19 (the timetable, 26 Dec 2026) and the signed December look

## 1. How to play

**Goal:** Deliver five cargoes before time runs out.

**Intro line:** Swipe to hop. Board a ship to take its cargo.

**Controls**
- Swipe up, down, left or right to hop one square.
- Hop onto a ship and you take its cargo. Ride it, or hop to the next ship.
- Hop into the bay at the top with the same sign.
- Each bay's strip shows when it opens: its bars slide left, and when one arrives a safe bridge lies all the way to the bay.

**Score well**
- Rest on the two grey decks with green lights. Rockets cannot reach you there.
- The first ship you board sets your cargo, so pick one whose bay will be open when you get there.
- Each bay opens twice. Plan the order from the strips: docking at an open bay is worth more each time.
- Nothing hits you on a bridge. Empty-handed, wait on it and its own ship brings the cargo.
- Hop back or sideways to line up with the bay. Your cargo stays with you.
- A hit costs a life and time, never your cargo.

**Scoring:** Deliveries 50, 10 each. Open bays 85: 13, 15, 17, 19 and 21. Safe decks 30, 3 each. No life lost 15, 3 a trip. Speed up to 20, only with all five delivered.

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

Normal deal, 15.8 s, then loops. Recorded 26 Dec 2026 on `crossRev` 19 (`scripts/staged-demos/games/cross.ts`), cut from one run.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Hop | Swipes up take the astronaut through three rows of rockets to the first deck | Swipe to hop past the rockets | 2 |
| 2. A bay opens | It steps in front of the ring's bay while that bay's bar slides the last of its way, pulsed. The bar arrives and the bridge lies | A bay opens when its bar arrives | 2 |
| 3. The bridge | Up the bridge over the ships. The ring's own ship passes below and the parcel appears | Its bridge is safe all the way | 3 |
| 4. Dock | On over the last rockets and into the bay before the bar runs out | Dock with its cargo in time | 3 |
| 5. Miss a ship | On the next trip a hop lands in open space. A heart goes and it is back on the deck | Open space costs a life | 2 |
| 6. Ride | Along the deck to where no bridge lies, then from ship to ship to the second deck | With no bridge, ride the ships | 4 |

Hard and Expert add: rows that change direction. No new rules.

**Needs:** nothing. Only a recording on `crossRev` 19 plays.

## 3. Rules page lines (`docs/gameplay/games/cross.md`)

None.

## For Joe

Nothing.
