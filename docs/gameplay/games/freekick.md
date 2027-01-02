# Top Bins

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `freekick` | Arcade · Sports | `freekickRev=10` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Arcade · Sports**  
**Agreed** · 20–21 December 2026 · Arcade record

## Objective

**Agreed** · Beat the wall and keeper while aiming for the top corners.

## Keep

**Agreed** · Ten free kicks in 90 seconds from varying angles and distances. Lift, bend around the wall, drive under a jump or short pass for a timed strike. Keeper adapts to shot history under common rules.

## Cut

**Agreed** · Remove the single hoop and technique or streak awards.

## Change

**Agreed** · Adapt the keeper to previous shots under common rules.

## Add

**Agreed** · Use subtle targets in both upper corners, subject to visual review.

## Controls

**Trial** · 30 December 2026, `freekickRev` 11 · Draw the shot from the ball: it goes where the line ends, bends as the line bows, and flies harder the more briskly it is drawn. The path shown is the ball's own flight. (Joe asked for it after playing `freekickRev` 10; `docs/arcade-standard/freekick.md`. The rest of this section, the flick, is `freekickRev` 10.)

**Agreed** · 23 December 2026, `freekickRev` 10 · Flick through the ball. The ball goes the way the flick points, on a screen of any shape, and a faster flick hits it harder. Striking the ball low lifts it. Striking it off centre or curving the flick bends it. The number 10 starts his run-up as the finger lands and strikes on the tick it lifts. No aim line before the flick; the ball's path is traced after it. (Replaces drawing the shot.)

**Agreed** · On the short pass the flick is the timed strike.

**Agreed** · A low camera behind the ball, from the signed mockup (`sports/round-4/freekick`).

## Flight and keeper

**Agreed** · The ball flies on gravity, drag and spin. The wall jumps for real. The keeper throws himself full stretch at the place the ball will cross. The gloves and body on the screen are what save it.

**Trial** · Flick speed is softened: 10% faster strikes about 4% harder. A flick at 4 screen widths a second is about 25 m/s.

**Trial** · Keeper's reaction and top speed: Easy 0.40 s and 2.8 m/s, Normal 0.33 s and 3.2 m/s, Hard 0.28 s and 3.6 m/s, Expert 0.25 s and 4.0 m/s. His gloves reach up to 2.45 m from his chest.

**Trial** · Corner targets: Easy 65 cm, Normal 55 cm, Hard 48 cm, Expert 42 cm in radius.

**Trial** · All of these are for Joe's phone tuning (`FK10_` in `src/lib/arcade/freekickV10.ts` and `freekickV8.ts`).

## Levels

**Agreed** · Easy has three defenders, forgiving timing and a slower keeper. Normal adds adaptation, weather, delayed jumpers and pressure. Increase angles, deception and combinations. Test score saturation. Future alternating live goalkeeper duel.

## Scoring

**Agreed** · Each goal 16. Either top corner adds 10 for the first four such goals. Ten goals including four top corners give 200. Replace the single hoop with two subtle net targets in later visual review. No technique or streak awards.

## At time or failure

**Agreed** · Count credited goals until the kick allowance or time runs out.

## Open details

**Agreed** · Test how often the corner and total scores saturate.

## Mode fit

**Trial** · **Ranked** · Candidate  /  **Best fit** · Rooms  /  Possible striker against keeper.
