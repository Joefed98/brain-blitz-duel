# Curl Champ

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `curling` | Arcade · Sports | `curlRev=5` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Arcade · Sports**  
**Agreed** · 20–21 December 2026 · Arcade record

## Objective

**Agreed** · Place stones close to the centre and protect the final house.

## Keep

**Changed** · 2 January 2027, `curlRev` 10 · 100 seconds to aim, which wait three seconds after each stone; a line before each throw says what the stone is for and a green ring shows where to put it; the gold stone waits out to one side each time, so every stone has to be aimed; frost builds over the four stones; stones pay 35 each and the best three in the final house 20 each.

**Agreed** · 26 December 2026, `curlRev` 8 · **Parallel.** Four player stones with 70 seconds of player time, about 80 seconds in all. (Was eight stones and 120 seconds.) Start position, aim, curl, power and brushing. Two initial red stones. After player throw 2 add one scheduled red throw. Preview its intended path before the pair. Pause player time during accelerated opponent throws. Seed releases, collisions reflect play. No ice wear.

## Cut

**Agreed** · Leave out ice wear.

## Change

**Agreed** · The camera is raised over the sheet while aiming, swings in behind the hero as he pushes off and follows the stone (signed drawings, `sports/review-fix/curling`).

**Agreed** · Preview the scheduled red throws. Earlier stones can alter their results.

## Add

**Agreed** · Include a shared-ice duel after the independent opening contest.

## Controls

**Agreed** · 23 December 2026, `curlRev` 7 · One flowing delivery. Drag the target in the house, slide the stone sideways to its start, then push it up the ice: how fast the push is sets the power, shown live as you push. Hook the push left or right as you let go to curl the stone that way. The hero slides out with the stone and lets go at the hog line, the camera follows the stone, and you swipe across the ice ahead of it to brush. (Replaces the power bar, the Throw button and the sweep taps.)

**Agreed** · The same start, aim, curl, power and brush strokes give exactly the result they gave on `curlRev` 6.

**Agreed** · The slide out does not use the player's 70 seconds.

**Trial** · The slide out takes 1 second, so a round of four stones is up to 4 seconds longer.

**Trial** · A push of 1,000 px a second (2.6 screen widths) is a draw to the tee. 10% faster throws about 2.5% faster. Slower than 350 px a second throws nothing, and the hero goes back.

**Trial** · Turning the push 25° or more as it leaves is a hook. A straighter push keeps the turn of the last hook, shown by the way the waiting stone's handle turns.

**Trial** · One brush stroke is 70 px across the ice; a finger's first counts after 24 px.

**Trial** · All of these are for Joe's phone tuning (`CURL7_` in `src/lib/arcade/curling.ts` and `curlingHand.ts`).

## Levels

**Agreed** · Normal teaches all shot types. Tighten openings and tactical dependencies thereafter.

## Scoring

**Agreed** · 26 December 2026 · Every delivery's proximity at rest, up to 30 each. (Was the best six of eight, up to 20 each.) Then 20 per own stone in the house closer than the nearest red, up to four. Define no-red and exact-distance cases. Normal teaches all shot types, then tighten openings and tactical dependencies.

## At time or failure

**Agreed** · Use settled positions for the house. Equal or empty live houses draw.

## Open details

**Agreed** · Define the nearest-red comparison with no red stones or exact ties.

## Mode fit

**Trial** · **Ranked** · Priority  /  **Best fit** · Ranked  /  Alternating throws on shared ice.

**Trial** · **Live.** Simultaneous hidden independent closest-to-centre opener, reveal together, retake ties, clear ice. Winner chooses order. Two ends of three stones each, alternating on shared ice; the other player goes first in the second end, so each has the last stone once (Joe, 24 December 2026; it was one end of five). Trial ten seconds to release. After settling, each end is counted as curling counts it. More points over the two wins, level draws.
