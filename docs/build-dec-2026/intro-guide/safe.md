# Safe Cracker (`safe`)

Logic · 75 s clock (Hard 90 s, Expert 120 s) · Easy, Normal, Hard, Expert · written for `safeRev` 1 and the signed December look

Dealt today: the rules page's version to test, with sealed clues and keys. The fallback, with every clue shown, is not in the game.

## 1. How to play

**Goal:** Open the right clues, work out the code, crack the safe.

**Intro line:** Tap a clue with a key on it to open it.

**Controls**
- Tap a clue with a key on it to spend a key and see its answer.
- Turn each dial with its arrows, or swipe it up or down. Hold an arrow to keep turning.
- Press Try once your open clues leave only one code.

**Score well**
- Every dial needs an open clue about it. Choose clues that link the dials you know least about.
- “4 apart” doesn't say which dial is higher. Look for a > to settle it.
- Each clue past your free keys costs 5 points, and so does each wrong Try.
- Spare keys earn nothing, so use them all if you need them.

**Scoring:** Finish 150. Speed up to 30, all of it within 30 s on Normal. Clean crack 20, less 5 for each extra clue or wrong Try. Not finished: up to 100 for narrowing the code, up to 30 more for right dials once one code is left.

**Levels**
- Easy: 3 dials of 0 to 9, 4 sealed clues, 3 keys.
- Normal: 4 dials of 0 to 9, 5 sealed clues, 3 keys. Only one choice of three is sure to work.
- Hard: 5 dials of 0 to 15, 8 sealed clues, 4 keys.
- Expert: 6 dials of 0 to 15, 10 sealed clues, 5 keys. The clue with a padlock opens only after the one it is joined to.

**On a computer:** Left and Right to choose a dial, Up and Down to turn it, Enter to Try.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: how line 1. The clue shows a key to tap, and a “which is higher” clue gives no number.
   - Old: "Tap a sealed clue to spend a key and see its number."
   - New: "Tap a clue with a key on it to spend a key and see its answer."
2. Out of date: help line on sealed clues. The card now shows signs in place of words.
   - Old: "Each sealed clue shows its dials and what it compares. A clue about ① and ② can’t tell two codes apart that differ only on ④."
   - New: "Each sealed clue shows its dials and a sign: + is their sum, − how far apart they are, ? which is higher. A clue about ① and ② can’t tell two codes apart that differ only on ④."
3. Out of date: help line on the gap. The card says “4 apart”, and a > shows the higher dial.
   - Old: "“Differ by” gives the gap, not which dial is higher; look for a clue that says which is higher."
   - New: "“4 apart” gives the gap, not which dial is higher; look for a clue with a >. After a minus, “= 4” means the first dial is 4 higher."
4. Out of date: help line on a wrong try. A red cross marks the clue now.
   - Old: "A wrong try marks the open clues it breaks; try as often as you like."
   - New: "A wrong try puts a red cross by the open clues it breaks. Try as often as you like, at 5 points each."

**Checked against:** `src/lib/duel/logicDec22/safeRules.ts` (`SAFE_SLIP_LEVELS`, `replaySlips`), `safeSlips.server.ts`, `grade.server.ts` (`safeSlipsGame`); the look branch's `src/puzzles/safeCracker.tsx` and `logicB/safeParts.tsx`, and its sheets of the built screen.

## 2. Intro demo

Normal deal, about 18 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Spend a key | A sealed clue with a key is tapped. Its answer shows, and 3 keys become 2 | Tap a key to open a clue | 3 |
| 2. Choose | Two more clues are opened. “Need another clue” goes out and Try brightens | Open clues until one code is left | 5 |
| 3. Set the dials | The arrows are held to turn each of the four dials to its number | Turn the dials to the code | 7 |
| 4. Try | Try is pressed and the safe opens | Press Try to crack it | 3 |

Hard and Expert add: the padlock on Expert, which needs its own stage there (3 s): the joined clue is opened, the padlock becomes a key and is tapped, caption "This clue opens the locked one".

**Needs:** one new recording on `safeRev` 1, in one take, with a code whose dials need few turns. The bundled demo is on the old rules and no longer plays, so the intro shows a still. On the look branch the demo is also still drawn on the old board, which has no sealed clues or keys (`legacyBoard` in `safeCracker.tsx`), so the new demo needs the live card and door.

## 3. Rules page lines (`docs/gameplay/games/safe.md`)

None.

## For Joe

Nothing.
