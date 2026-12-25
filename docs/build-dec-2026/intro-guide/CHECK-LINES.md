# Check lines changed for the agreed words

Joe approved these edits on 25 December 2026. The agreed how to play words changed what these checks read; each edit keeps its assertion and only follows the new words. Eighteen are on the branch as listed below. The nineteenth, for Chroma Lines, turned out not to be needed.

Each changed check was run 10 times; the results are at the foot of this page.

## `scripts/alleyroll-check.ts`

The help now says the side pockets pay 20.

Line 146, before:

```ts
ok(/Swipe up/.test(how) && /pocket for 20/.test(how), "help: the swipe up and the corner pockets are named");
```

After:

```ts
ok(/Swipe up/.test(how) && /side pockets/.test(how) && /pay 20/.test(how), "help: the swipe up and the corner pockets are named");
```

## `scripts/arcade-tuning-f-check.ts`

The help now gives both bumper times.

Line 538, before:

```ts
if (want("rally")) ok(/second bumper/.test(help("rally")) && /45 s/.test(help("rally")) && PUZZLE_INSTRUCTIONS.rally.score.includes(liveStdHelp("rally")) && /Setups/.test(PUZZLE_INSTRUCTIONS.rally.score) && !/counts 6|5 a hit/.test(help("rally")), "Rally: the second bumper from 45 s, the standard's parts new rooms score on (rallyRev 17, setups on the pink pads)"); // rallyRev 17 since 22 Dec 2026 (was a pink pad worth RALLY_V16_PAD_PTS); Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14); 21 Dec 2026 (full-suite fallout: #761's rallyRev 16 help)
```

After:

```ts
if (want("rally")) ok(/one comes at 30 seconds and another at 45/.test(help("rally")) && PUZZLE_INSTRUCTIONS.rally.score.includes(liveStdHelp("rally")) && /Setups/.test(PUZZLE_INSTRUCTIONS.rally.score) && !/counts 6|5 a hit/.test(help("rally")), "Rally: the second bumper from 45 s, the standard's parts new rooms score on (rallyRev 17, setups on the pink pads)"); // rallyRev 17 since 22 Dec 2026 (was a pink pad worth RALLY_V16_PAD_PTS); Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14); 21 Dec 2026 (full-suite fallout: #761's rallyRev 16 help)
```

## `scripts/bastion-valley-check.ts`

The agreed line "A hurt tank smokes" trips the ban on the old storm of battle smoke. The ban now names that storm.

Line 376, before:

```ts
ok(!/overcharge|drone|weak spot|\bjam|smoke/i.test(help), "words: the help names nothing the stamp dropped");
```

After:

```ts
ok(!/overcharge|drone|weak spot|\bjam|battle smoke/i.test(help), "words: the help names nothing the stamp dropped");
```

## `scripts/ink-flex-entry.ts`

"Ink par" is now "ink target".

Line 34, before:

```ts
help: { terms: ["40 s", "12", "ink par"] },
```

After:

```ts
help: { terms: ["40 s", "12", "ink target"] },
```

## `scripts/ink-v13-check.ts`

"Ink par" is now "ink target".

Line 132, before:

```ts
ok(!/star|silver|wind|three failed/i.test(how) && !/clover/i.test(how) && /ink par/i.test(how) && !/trick shot/i.test(how) && /anchor/i.test(how) && /bounces the coin/i.test(how), "the help names the ink par, the anchors and the bounce, and no clovers, trick shots, stars, silver coins, wind or a three-miss limit");
ok(/* Changed 22 Dec 2026 (routine consequence of inkRev 19): its three parts */ ["12 for each level’s coin in the pot", "Coins potted", "Ink efficiency", "Completion speed", "ink par", /* Changed with Joe's approval, 27 Nov 2026 (D6): Normal's speed is full with 40 s left on inkRev 16 */ "40 s", "Total 200."].every((w) => help.score.includes(w)) && hasScorePart(help.score, "Coins potted", 120) && hasScorePart(help.score, "Ink efficiency", 50) && hasScorePart(help.score, "Completion speed", 30), `the help's SCORE states every part and its maximum (${help.score})`);
```

After:

```ts
ok(!/star|silver|wind|three failed/i.test(how) && !/clover/i.test(how) && /ink target/i.test(how) && !/trick shot/i.test(how) && /anchor/i.test(how) && /bounces the coin/i.test(how), "the help names the ink par, the anchors and the bounce, and no clovers, trick shots, stars, silver coins, wind or a three-miss limit");
ok(/* Changed 22 Dec 2026 (routine consequence of inkRev 19): its three parts */ ["12 for each level’s coin in the pot", "Coins potted", "Ink efficiency", "Completion speed", "ink target", /* Changed with Joe's approval, 27 Nov 2026 (D6): Normal's speed is full with 40 s left on inkRev 16 */ "40 s", "Total 200."].every((w) => help.score.includes(w)) && hasScorePart(help.score, "Coins potted", 120) && hasScorePart(help.score, "Ink efficiency", 50) && hasScorePart(help.score, "Completion speed", 30), `the help's SCORE states every part and its maximum (${help.score})`);
```

## `scripts/ink-v14-check.ts`

The screen shows a rainbow bar, not the "Ink 18 · par 54" readout.

Line 148, before:

```ts
ok(how.includes("Ink 18 · par 54") && !how.includes("Ink 84 / par 90"), "the help quotes the new readout (\"Ink 18 · par 54\")");
```

After:

```ts
ok(/the rainbow bar at the top is the ink you have left/.test(how) && !how.includes("Ink 84 / par 90"), "the help names the ink bar the screen shows");
```

## `scripts/number-word-review-fixes-check.ts`

The words follow what the screens show: holes, coral, a coloured band.

Line 78, before:

```ts
ok(/notch/i.test(help), "Counterweight: the help names the notches");
```

After:

```ts
ok(/a hole on any scale/i.test(help), "Counterweight: the help names the holes");
```

Line 298, before:

```ts
ok(!/Red runs need fixing/.test(help) && /After Done/.test(help) && /flash red/.test(help), "Interlock: the help says bad runs flash red after Done");
```

After:

```ts
ok(!/Red runs need fixing/.test(help) && /after Done/.test(help) && /turns coral/.test(help), "Interlock: the help says bad runs turn coral, on Expert only after Done");
```

Line 337, before:

```ts
ok(!/is struck through/.test(help) && /turns gold on the grid/.test(help), "Lookout: the help describes the found word as the screen shows it");
```

After:

```ts
ok(!/is struck through/.test(help) && /gets a coloured band on the grid/.test(help), "Lookout: the help describes the found word as the screen shows it");
```

## `scripts/pattern-attention-speed-review-fixes-check.ts`

The screen has a Defuse button and a round arrow, no "Reset".

Line 170, before:

```ts
check(/Reset/.test(help) && /DEFUSE/.test(help), "Bomb Defusal: the help doesn't say Reset and DEFUSE");
```

After:

```ts
check(/Tap Defuse/.test(help) && /round arrow puts the panel back/.test(help), "Bomb Defusal: the help doesn't say Defuse and the round arrow");
```

## `scripts/pattern-overhaul-flow-check.ts` (not changed)

An earlier copy of this page said the edited line passed. It did not. The check reads the help that older rounds show, which must keep its line about the beads' symbols; the new words had taken that line out by mistake. The line is back for older rounds only, so the check passes that assertion as it was written, and new rounds still have the agreed marble words.

## `scripts/pattern-overhaul-iceslide-check.ts`

The arrow pad is gone from the game, so the help no longer names it.

Line 278, before:

```ts
check(/game menu \(⋮\)/.test(live) && /Settings → Game controls/.test(live), "the live help doesn't say where the arrow pad / swipe choice lives");
check(/Swipe or tap an arrow/.test(live) && /Chevron tiles turn you/.test(live) && /holes send you back to the start/.test(live), `the live help doesn't name the arrow pad and the chevron tiles: ${live}`);
```

After:

```ts
check(!/arrow pad|tap an arrow/i.test(live), "the live help still names the arrow pad, which is gone");
check(/Swipe to slide until something stops you/.test(live) && /Chevron tiles turn you/.test(live) && /holes send you back to the start/.test(live), `the live help doesn't name the swipe, the chevron tiles and the holes: ${live}`);
```

## `scripts/pattern-overhaul-pipes-check.ts`

The agreed new goal.

Line 344, before:

```ts
check(PUZZLE_INSTRUCTIONS.pipes.goal === "Connect every pipe to the source.", "intro: the GOAL changed");
```

After:

```ts
check(PUZZLE_INSTRUCTIONS.pipes.goal === "Join every pipe to the red valve and fill them all.", "intro: the GOAL changed");
```

## `scripts/practice-challenge-numbers.ts`

The ten is now in the goal, not in the "targets" line.

Line 211, before:

```ts
"tendrop.ten-out-of-ten": { th: [[10, helpCount("tendrop", "targets")]] },
"tendrop.no-overshoot": { th: [[10, helpCount("tendrop", "targets")]] },
"tendrop.gold-tens": { th: [[10, helpCount("tendrop", "targets")]] },
```

After:

```ts
"tendrop.ten-out-of-ten": { th: [[10, numbersIn(PUZZLE_INSTRUCTIONS.tendrop.goal)[0] ?? NaN]] },
"tendrop.no-overshoot": { th: [[10, numbersIn(PUZZLE_INSTRUCTIONS.tendrop.goal)[0] ?? NaN]] },
"tendrop.gold-tens": { th: [[10, numbersIn(PUZZLE_INSTRUCTIONS.tendrop.goal)[0] ?? NaN]] },
```

## `scripts/ringer-check.ts`

Same words as alleyroll-check.

Line 226, before:

```ts
ok(/Swipe up/.test(how) && /gold cup/i.test(how) && /pocket for 20/.test(how) && !/Slide the ball/.test(how), "help: the swipe, the gold cup and the pockets are named; no slide step");
```

After:

```ts
ok(/Swipe up/.test(how) && /gold cup/i.test(how) && /side pockets/.test(how) && /pay 20/.test(how) && !/Slide the ball/.test(how), "help: the swipe, the gold cup and the pockets are named; no slide step");
```

## `scripts/ringer3-check.ts`

"Spin" and "Bank" are now said in plain words.

Line 190, before:

```ts
ok(/Swipe up/.test(how) && /spin/.test(how) && /gold cup/.test(how) && /Speed lanes/.test(how) && /Bank/.test(how), "help: the swipe, spin, the gold cup, the speed lanes and banks are named");
```

After:

```ts
ok(/Swipe up/.test(how) && /a bend in the swipe bends the ball/.test(how) && /gold cup/.test(how) && /Speed lanes/.test(how) && /bounce off the pink cushion/.test(how), "help: the swipe, spin, the gold cup, the speed lanes and banks are named");
```

## `scripts/roundabout-play-check.ts`

Same fact, plainer words.

Line 80, before:

```ts
ok(!/jar|bonus word/i.test(help) && /how many unsolved words it crosses/.test(help), "the help says the new rules and no jar");
```

After:

```ts
ok(!/jar|bonus word/i.test(help) && /give letters to the words they cross/.test(help), "the help says the new rules and no jar");
```

## `scripts/server-input-check.ts`

An added entry for the new save function; nothing is removed.

After line 311, added:

```ts
{
file: PR,
name: "saveStagedDemoFn",
good: { puzzle: PUZZLE, sealed: "x", log: { clips: [] }, dev: false, key: "k" },
fields: { puzzle: "object", sealed: "text", log: "object", dev: "bool", key: "text" },
},
```

## `scripts/swerve4-check.ts`

The Lance is the blue button on the screen; the help names it so.

Line 151, before:

```ts
ok(/tap Lance/.test(how) && /Orange rocks/.test(how) && /final storm/.test(how) && /never spends the charge/.test(how), "help: the Lance's own tap, orange rocks and the final storm are explained");
```

After:

```ts
ok(/tap the blue button/.test(how) && /Orange rocks/.test(how) && /final storm/.test(how) && /never spends the charge/.test(how), "help: the Lance's own tap, orange rocks and the final storm are explained");
```

## `scripts/whack-agreed-check.ts`

The help now names the Next box, where the countdown shows.

Line 194, before:

```ts
ok(!/overcharge|diamond|combo/i.test(help) && /counted down/.test(help) && /pointed cone/.test(help), "the help drops Overcharge, diamonds and the combo, and names the countdown and the two hats");
```

After:

```ts
ok(!/overcharge|diamond|combo/i.test(help) && /Next shows the hat to come and the seconds left/.test(help) && /pointed cone/.test(help), "the help drops Overcharge, diamonds and the combo, and names the countdown and the two hats");
```

## `scripts/tilt-plates-entry.ts`

The screen has no "par", so the agreed score text says it plainly.

Line 40, before:

```ts
help: { terms: ["equal share for each maze", "how near home", "within its par time"] },
```

After:

```ts
help: { terms: ["equal share for each maze", "how near home", "before its own time runs out"] },
```

## `scripts/arcade-batch5-check.ts` (not changed)

Its limits stay at 34 characters for a goal and 46 for an intro line. Five lines were shortened to fit:

| Game | Was | Now | Length |
|---|---|---|---|
| Swish, goal | Bounce paper balls off things into the bucket. | Bounce paper balls into a bucket. | 33 of 34 |
| Flightpath, goal | Shoot arrows into the middle of the target. | Shoot arrows into the bullseye. | 31 of 34 |
| Tempo | Hold long notes, swipe arrows, tap joined notes twice. | Hold long ones, swipe arrows, tap pairs twice. | 46 of 46 |
| Tempo | Two panels? Tap left for Standard, right for Advanced: harder, more points. | Tap a panel: left is easier, right pays more. | 45 of 46 |
| Rainbow Bridge | Draw a line, then tap the gold button to drop the coin. | Draw a line, then tap the gold button to drop. | 46 of 46 |

Rainbow Bridge's help also said "the two round arrows", which this check reads as calling its levels rounds. It now says "the two curved arrows".

## Seven more lines shortened for the same limits

`arcade-batch2-check`, `arcade-batch4-check` and `swing-race-check` hold four more games to the same 34 and 46 characters. Their limits are not changed either.

| Game | Was | Now | Length |
|---|---|---|---|
| Gemstone, goal | Meet the colour goals and bring down the chests. | Meet the goals, bring chests down. | 34 of 34 |
| Gemstone | Bring chests down: clear the gems below, or swap one aside if that makes a line. | Bring chests down: clear the gems below them. | 45 of 46 |
| Coral Pop | Drag to aim, let go to shoot; drag further for a faster shot. | Drag to aim, further for speed; lift to shoot. | 46 of 46 |
| Grappler | Low ring or long flight: the low one is safe, flying past it is faster. | The low ring is safe; flying past is faster. | 44 of 46 |
| Tilt, goal | Roll each marble into the cup of its colour. | Roll marbles into matching cups. | 32 of 34 |
| Tilt | Drag the dial to lean the table. Further leans it more. | Drag the dial to lean; further leans it more. | 45 of 46 |
| Tilt | Two marbles, on some mazes, roll at once: blue to the blue cup, amber to the amber cup. | Two marbles at once? Each to its own colour. | 44 of 46 |

## Ten runs of each changed check

| Check | Passed |
|---|---|
| `alleyroll-check` | 10 of 10 |
| `arcade-standard-check` for Rainbow Bridge (reads `ink-flex-entry.ts`) | 10 of 10 |
| `arcade-standard-check` for Tilt (reads `tilt-plates-entry.ts`) | 10 of 10 |
| `arcade-tuning-f-check` | 10 of 10 |
| `bastion-valley-check` | 10 of 10 |
| `ink-v13-check` | 10 of 10 |
| `ink-v14-check` | 10 of 10 |
| `number-word-review-fixes-check` | 10 of 10 |
| `pattern-attention-speed-review-fixes-check` | 10 of 10 |
| `pattern-overhaul-flow-check` | 0 of 10: 8 older assertions fail in every run, the same on the batch without this work; the words pass |
| `pattern-overhaul-iceslide-check` | 0 of 10: 3 older assertions fail in every run ("slideRev 5 deals a different board"), the same on the batch without this work; the changed lines pass |
| `pattern-overhaul-pipes-check` | 10 of 10 |
| `practice-goals-check` (reads `practice-challenge-numbers.ts`) | 10 of 10 |
| `ringer-check` | 10 of 10 |
| `ringer3-check` | 10 of 10 |
| `roundabout-play-check` | 10 of 10 |
| `server-input-check` | 10 of 10 |
| `swerve4-check` | 10 of 10 |
| `whack-agreed-check` | 10 of 10 |

## Five more lines that need Joe's yes (not on the branch)

The first search covered about a third of the checks that read the how to play words. A sweep of the rest found five more that fail on the agreed words. Each edit keeps its assertion and was run 10 times in a separate copy: four checks pass 10 of 10. `arcade-tuning-c-check` passes the edited line each time but still fails 3 older ones, the same as on the batch.

| Check, line | Before | After | Why |
|---|---|---|---|
| `coral-roots-check`, 238 | `["root", "swap", "chest", "rings"]` | `["root", "swap", "chest", "light up"]` | The bubbles a shot would pop now light up; there are no rings. |
| `skyline-pairs-check`, 249 | `help.includes("NEXT")` | `help.includes("Next floors")` | The next floors hang under the crane; the word NEXT is not on the screen. |
| `arcade-tuning-c-check`, 534 | `h.action.includes("Par:")` | `h.action.includes("Maze time:")` | Tilt's "par" is now "maze time". |
| `gemstone-rev12-check`, 135, and `gemstone-standard-check`, 151 (goals) | `all of it at ${…normal.full.goals} goals, up to` | `all of it at ${…normal.full.goals} goals, or ${…hard.full.goals} on Hard and Expert, up to` | The help now gives every level's number, still read from the game. |
| the same two lines (refills) | `all of it at ${…normal.full.refills} gems, up to` | `all of it at ${…easy.full.refills} gems on Easy, ${…normal.full.refills} Normal, ${…hard.full.refills} Hard, ${…expert.full.refills} Expert, up to` | The same. |

Here `…` stands for `MATCHUP_V16_LEVELS`.
