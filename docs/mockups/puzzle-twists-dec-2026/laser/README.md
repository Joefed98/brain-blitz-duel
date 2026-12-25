# Lightbender · Glass splitter

**Verdict: OK.** Today's game already has a splitter you place and tap to turn, but the turn is not a choice: only one facing takes the beam. Glass makes both facings work and send the copy different ways, and its straight beam carries on, so a splitter that lights gems where it stands can still lose the rest off the board. If Joe would rather not change the piece, keep today's and cut only the first-shot bonus.

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Today and the upgrade

**Today** (`laserRev 4`):
- A 10 × 10 purple board with brick walls, six silver gems (two take light from one side only), three bombs and the brass emitter.
- A tray of brass mirrors and **one splitter**: a violet diamond. Tap a placed piece to turn it.
- The splitter is a T. It takes a beam only along its marked line and sends it out **both sides**; a beam from the other line stops dead on it.
- Three shots, the cyan beam travels when you FIRE, "Gems n / 6" under the board, mirrors against par above it.

**The upgrade** keeps all of that: the board, the bricks, the gems, the brass mirrors, the shots and the travelling beam.
- **New:** the splitter becomes **glass**: the same violet diamond, paler, with a half-silvered line across it showing its facing.
- Nothing else on the screen changes.

## The rule

- A beam that reaches the glass splitter **goes straight on through it**, and a **copy turns off one side**, exactly as a mirror would turn it.
- Both facings work from every direction. A tap turns the facing, and with it which side gets the copy.
- Both beams light gems, turn on mirrors and stop at walls as today; either one touching a bomb ends the shot.
- One splitter per board, as today. Mirrors are unchanged.

**What changes for the player:** today the question is "where does the T go"; with glass it is "where does the copy go, and where does the straight beam end up". A splitter on a gem's row can light that gem and still waste the rest of the beam off the edge.

**Cut:** the **first-shot bonus (5)**, `LASER_STD.firstShot` in `src/lib/duel/standard/patternRules.ts`. It only adds points: the shots already cost speed, and a missed shot already shows on the board. Its practice challenge "One shot" (`practiceChallenges.data.ts`) goes with it.

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app | [375x667](375x667/0-today.png) | [390x844](390x844/0-today.png) |
| 1 | The twist: the splitter is now glass. The beam goes straight on through it and a copy turns off one side, like a mirror. Tapping it turns which side gets the copy. | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: the glass splitter on the bottom-left run, facing down. The copy drops to a mirror and runs left into the corner gem; the straight beam carries on to the other five. | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: the splitter where today’s answer puts it, on the bottom row. Today it splits left and right; glass sends one copy, the straight beam runs off the board, and five gems stay dark. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: one shot lights all six through the glass splitter, with no bomb touched. The gems light as today, and the board’s edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: the average line. The splitter stayed on the bottom row and was turned each shot; the best shot lit five, and the shots ran out. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): the solution, with the glass splitter ringed and both of its beams drawn. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

**How the example was made:**
- Drawn on the **live intro example** (Normal: ten mirrors and one splitter in the tray, par 8). Every piece is placed with real taps.
- Today's engine fires a T splitter, so **no frame presses FIRE**. The beams, the lit gems and the counters ("Gems n / 6", par, shots left) are drawn over the live board in today's colours.
- The twist's answer was found by a scratch search with the glass rule: every splitter square and facing, with up to two extra mirrors added to today's eight.
  - **Exactly two layouts** light all six: the splitter on the bottom-left run facing down, with a mirror under it and one more on the bottom row.
  - Both use all ten mirrors, so this board's par becomes **10**.
  - Today's answer, with its splitter read as glass, lights 1 gem facing one way and 5 the other.
- The search was the scratch script, not the app's solver. **Not proved** by `countLaserSolutions`.

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | No splitter, as today (a short beam, one bomb, five shots). |
| Normal | One glass splitter. The copy has a single sensible side; the question is where to put it. |
| Hard | One glass splitter whose **straight beam must also be steered**: the board puts a bomb or the edge in line with the obvious spot. |
| Expert | **The beam meets the splitter twice** (it comes back across it), and glass copies on every pass, so the facing must suit both passes. No spare mirrors, two shots, as today. |

## Scoring (new stamp `laserRev 5`, puzzle standard)

| Part | Today (`laserRev 4`) | Proposed (`laserRev 5`) |
| --- | --- | --- |
| Speed | up to 40, full by 30 s on Normal; each extra shot cuts it | up to **30**, same timing and shot cut |
| Bonus | fewer mirrors 5 + first-shot solve 5 | **par mirrors 20**: full at the board's par, 0 at twice it |

- **Finish:** 150 + speed up to 30 + par mirrors up to 20.
- **Unfinished:** 20 per gem the best shot without a bomb lit, + up to 1.5 each early, as today (at most 129).
- **Older stamps:** `laserRev` 1 to 4 replay and score as today.

## Solver and proof

The glass rule goes into `traceBeam` (`src/lib/duel/laser.ts`): at a glass splitter, the beam carries on, and a copy is queued with `reflect(heading, facing)`. That is the same queue today's T uses.

On top of that:
- **Generator:** `generateLaser` / `generateLaserLevel` (`laser.server.ts`) keep their proofs: the stored layout lights every gem, and no subset of its pieces does. One more test: the board is kept only if **no layout without the splitter** lights all six, so the splitter is needed.
- **Par:** `countLaserSolutions` (`laserSolve.server.ts`) gives the fewest mirrors over the glass rule.
- **Level floors:** `solveLaserLikeAPerson` tries both facings as two pieces and keeps the level's `humanMinTurns` / `humanTurns` floors.
- The Hard and Expert banks are rebuilt under the new stamp (`scripts/laser-bank.ts`). Older banks stay for older stamps.

## Multiplayer

- **Seed and moves only:** the seed deals the board, and the answer is today's action log (`alogRev 1`) with the splitter's facing in each place / turn.
- **Rival progress at a glance:** gems lit on their best shot (n of 6), as today.
- **The first 20 seconds:** the emitter's first run of mirrors goes down at once, as today; the splitter question comes when the beam reaches the bottom rows.

## Against Lamplighter

Joe asked whether this overlaps with Lamplighter's corner lamps from round 1: a lamp on a bracket square lights two neighbouring sides, and a tap turns it.

**Yes, on the surface they overlap:**
- both are one piece you tap to aim light two ways;
- glass sends light straight on and to one side, which is two neighbouring sides, like a corner lamp.

**The play is different:**
- **Where the light comes from.** Lightbender's light travels from one emitter, and the splitter only acts on a beam that reaches it, from whichever way it arrives. A corner lamp is its own source.
- **What the light does.** Lightbender's beam bounces on mirrors and is fired a limited number of times. Lamplighter's light is fixed: it fills straight rows to the first wall, nothing bounces, and nothing is fired.
- **What the puzzle asks.** Lightbender is routing: get one beam past bombs to six gems. Lamplighter is coverage with exclusion: light every square, with no lamp lighting another and the wall numbers met.

**What keeps them apart on screen:**
- the glass splitter is a violet diamond on a beam, never a bulb;
- it has two facings, where the corner lamp cycles through four;
- the copy always comes off a beam you can see.

**If Joe wants no overlap at all:** keep today's T splitter (opposite sides, not neighbouring), and cut only the first-shot bonus. That is decision 1.

## Decisions for Joe

1. **Glass splitter or today's T?** Glass makes the turn a real choice, but it looks more like Lamplighter's corner lamp. Recommended: glass. The overlap is only in the gesture; the puzzles ask different things.
2. **Bonus.** Par mirrors 20 alone (recommended), or par mirrors 15 + no bomb touched 5? The bomb part would reward a careful first shot, but it is close to the first-shot bonus being cut.
3. **Hard's straight-beam rule.** Should Hard's generator insist that the obvious splitter spot sends the straight beam into a bomb or off the board? Recommended: yes, as a floor on a share of boards (half), not on every board.
