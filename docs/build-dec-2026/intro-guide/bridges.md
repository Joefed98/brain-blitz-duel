# Island Link (`bridges`)

Logic · 90 s clock (Hard and Expert 120 s) · Easy, Normal, Hard, Expert · written for `bridgesRev` 2 and the signed December look

## 1. How to play

**Goal:** Link all islands in one network and match every reef.

**Intro line:** Drag from island to island to build a bridge.

**Controls**
- Drag from one island to the next for a bridge, again for a double, again to clear it.
- An island’s number is how many bridges it still needs. At none left, it turns green.
- A reef’s number is exactly how many planks must cross its buoys. A double bridge is two planks.

**Score well**
- Start with islands that have only one way to use up their number.
- Before you double a bridge over a reef, check that every other island still gets the planks it needs.
- Every different wrong bridge costs points, even if you take it off.
- A plank too many on a reef is refused. That costs nothing but time.

**Scoring:** Finish 150. Speed up to 30, all of it within 45 s on Easy and Normal, 51 s on Hard, 83 s on Expert. No wrong bridges 20, less 5 for each different one. Not finished: up to 130 for right bridges less wrong ones; a double with only one plank counts as wrong.

**Levels**
- Easy: 6 × 6, no reef.
- Normal: 7 × 7, one reef.
- Hard: 8 × 8, two reefs side by side. One long bridge can cross both.
- Expert: 8 × 8, two reefs and a short one that counts only the bridges through its buoys.

**On a computer:** drag with the mouse, Z or Backspace to undo, R to reset.

**Lines that change in the app** (`src/lib/duel/logicDec22/text.ts`)

1. Out of date: help line "The number counts down". The signed look has no tick.
   - Old: "The number counts down to a gold tick when an island has all its bridges."
   - New: "The number counts down as you build. A finished island turns green and shows its full number again."
2. Goal: shorter, so it fits on one line of the intro.
   - Old: "Link every island into one network, and meet every reef’s total."
   - New: "Link all islands in one network and match every reef."
3. Intro line: "towards" left out where the bridge goes.
   - Old: "Drag towards an island to build a bridge."
   - New: "Drag from island to island to build a bridge."

**Checked against:** `src/lib/duel/logicDec22/bridgesRules.ts`, `grade.server.ts` (`reefsGame`), `src/lib/duel/bridges.ts`; the look branch's `src/puzzles/bridges.tsx` and `IslandBoard.tsx` (countdown, green finish, no tick).

## 2. Intro demo

Normal deal (the fixed example, one upright reef that needs 7 planks), about 17 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Build | A finger drags from the top left 4 to the 2 on its right, twice: one bridge, then a double. The 4 drops to 2; the 2 is finished and turns green | Drag to build, again to double | 4 |
| 2. Reef | The reef's count now reads 2/7. A double on the row below makes it 4/7, and its crossing buoys turn gold | Each plank counts on the reef | 4 |
| 3. Full reef | Cut to 7/7. A drag from the bottom 2 to the 1 on its right tries an eighth plank: the reef shakes and nothing changes | Too many planks are refused | 4 |
| 4. Join up | The last bridge goes in, the last islands turn green, everything is joined and the board wins | Link them all to win | 5 |

Hard and Expert add: a bridge that crosses two reefs and a short reef. Expert's short reef needs a stage of its own: one bridge passes its end and does not count, one goes through its buoys and does.

**Needs:** one new recording on `bridgesRev` 2, cut into clips (the middle of the solve is skipped). A drag trail drawn over the demo only. No demo is bundled with the app.

## 3. Rules page lines (`docs/gameplay/games/bridges.md`)

1. Keep, Feedback: a finished island changes colour, with no tick.
   - Old: "**Agreed** · **Feedback** — Keep the numbered brass islands, blue water and wooden bridges. Count down the connections left on each island and show a gold tick when the number is satisfied. Cars travel across the completed network on a win."
   - New: "**Agreed** · **Feedback** — Keep the numbered brass islands, blue water and wooden bridges. Count down the connections left on each island. A finished island turns green and shows its own number, with no tick; one with too many turns coral. Cars travel across the completed network on a win."
2. Scoring, Speed: the built full-speed times are longer on Hard and Expert.
   - Old: "| **Agreed** | Speed | 30 | Reward an earlier finish. Validate the existing **Trial** 45-second full-speed target against the new boards. |"
   - New: "| **Agreed** | Speed | 30 | Reward an earlier finish. Full speed within **Trial** 45 seconds on Easy and Normal, 51 on Hard and 83 on Expert. |"

## For Joe

Nothing.
