# Pinball

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `pinball` | Arcade · Retro | `pinRev=10` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Arcade · Retro**  
**Agreed** · 20–21 December 2026 · Arcade record

## Objective

**Agreed** · Light every table objective through controlled launches, calls and combinations.

## Keep

**Agreed** · 90 seconds. Keep the physical table, independent flippers, power-meter skill launch, letters, bumpers, slingshots, spinner, drops, ramps, locks, ball saves, outlane recoveries and three-ball 20-second multiball. Avoid unrestricted incidental farming.

## Table

**Agreed** · 22 December 2026 · A taller table that fills the play box from top to bottom at full width on a 390 × 844 phone, so the ball travels further and there is more time to aim. Every feature, rule and score stays as above. The extra length goes in the middle, between the slingshots and the drops and bumpers. The eight objective lamps are lit inserts on the table, with nothing above it.

**Trial** · Built as `pinRev 12` at every level: a 390 × 776 table (the whole play box on a 390 × 844 phone, which is 776 px high, not 780). The positions are Trial numbers in `src/lib/arcade/pinballTallTuning.ts`. `pinRev 11` and older rounds keep their own tables.

## Cut

**Agreed** · Prevent incidental farming. Retire the earlier call-heavy split.

## Change

**Agreed** · **Calls.** Left/right launch nominates that ramp, both together can launch uncalled. Light the opposite ramp after success. Both left–right and right–left combinations matter. Preserve a pending sequence across a lock. No new call selection during frantic multiball. Jackpot target behind drops. End on 200, last ball or timeout.

## Add

**Agreed** · Keep objective lamps lit and show compact progress throughout play.

## Controls

**Agreed** · Operate independent flippers and time the launch meter. Use the launch side to nominate the ramp.

## Levels

**Trial** · Trial 4/3/3/2 balls. Teach timing and calls on Normal, then demand tighter sequence control. Ranked requires repeatable skill separation.

## Scoring

**Agreed** · General table 40, J-O-U-L-Z letters 25, drops 20, skill shots 15, called ramps 30, ramp combinations 30, starting multiball 15, jackpots 25. This replaces the 105-point call/sequence proposal. Validate calls and skill-shot opportunities on two-ball Expert, lock behaviour, score caps and time conditions.

## At time or failure

**Agreed** · End on the maximum, the last drain or expiry.

## Open details

**Trial** · Demonstrate all 8 scoring parts together on 2-ball Expert. Check Normal exposes every core shot, lock and recovery.

## Mode fit

**Trial** · **Ranked** · Strong  /  **Best fit** · Ranked  /  Parallel table, possible called-shot race.
