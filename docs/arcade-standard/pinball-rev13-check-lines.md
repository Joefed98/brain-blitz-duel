# Pinball `pinRev 13`: check lines for Joe to answer

38 proposed lines. **None is applied**, so 11 checks fail on this branch until Joe answers. "Old" is the line as it stands now on
the batch and on this branch. With all 38 in a scratch copy, every Pinball line passed.

- **RULE** (5, listed first): changes what is asserted, a limit, a threshold, a fixture, or removes a line.
- **STAMP** (33): a stamp number, count, name or pin that only follows the new stamp. Imports and comments are here too.

No assertion is removed. Numbers are the ones used before.

# RULE

**P20.** `scripts/arcade-review-fixes-check.ts` line 194 · **RULE**: the help must say 'pull down and let go' where it had to say 'any press'

Old:

````ts
  check(!/tap to plunge/.test(how) && /any press/.test(how), "Pinball: the help says any press launches the ball, not a tap");
````

New:

````ts
  check(!/tap to plunge/.test(how) && /pull down and let go/.test(how), "Pinball: the help says a pull let go launches the ball, not a tap");
````

**P28.** `scripts/arcade-standard/pinball.ts` line 12 · **RULE**: fixture: the proved runs are pinRev 13's

Old:

````ts
import { LEVELS, readWins } from "../pinball12-deal";
````

New:

````ts
import { LEVELS, readWins } from "../pinball13-deal";
````

**P29.** `scripts/arcade-standard/pinball.ts` line 17 · **RULE**: comment for P30

Old:

````ts
/** Both flippers up and down on a beat. */
````

New:

````ts
/** A full pull let go every 5 s, and both flippers up and down on a beat. */
````

**P30.** `scripts/arcade-standard/pinball.ts` line 18 · **RULE**: the test player pulls the plunger every tenth input, where it only flipped

Old:

````ts
const beat = (): ArcadeInputEvent[] => Array.from({ length: 170 }, (_, i) => ({ t: 40 + i * 30, k: PIN_INPUT_FLIPPERS, a: i % 2 ? 0 : 1 + (Math.trunc(i / 2) % 2), b: 0, c: 0, d: 0 }));
````

New:

````ts
const beat = (): ArcadeInputEvent[] => Array.from({ length: 170 }, (_, i) => (i % 10 ? { t: 40 + i * 30, k: PIN_INPUT_FLIPPERS, a: i % 2 ? 0 : 1 + (Math.trunc(i / 2) % 2), b: 0, c: 0, d: 0 } : { t: 40 + i * 30, k: PIN_INPUT_PLUNGER, a: 61, b: 1, c: 1, d: 0 }));
````

**P38.** `scripts/arcade-standard/pinball.ts` line 51 · **RULE**: the field that must be missing on the older stamp is the plunger, not the taller table

Old:

````ts
  older: () => (pinballGameForAny(PIN_REV_CALLS).init(4242) as Pin4State).tall === undefined,
````

New:

````ts
  older: () => (pinballGameForAny(PIN_REV_TALL).init(4242) as Pin4State).plunge === undefined,
````

# STAMP

**P1.** `scripts/arcade-standard-check.ts` line 83 · **STAMP**

Old:

````ts
  { type: "pinball", field: "pinRev", rev: 12, batch: "B" }, // pinRev 12 since 22 Dec 2026 (the taller table; was rev: 11); Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

New:

````ts
  { type: "pinball", field: "pinRev", rev: 13, batch: "B" }, // pinRev 13 since 23 Dec 2026 (the plunger; was rev: 12); Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

**P2.** `scripts/pinball-check.ts` line 417 · **STAMP**

Old:

````ts
  ok((generatePuzzle("pinball") as any).pinRev === 12, "rooms deal pinRev 12");
````

New:

````ts
  ok((generatePuzzle("pinball") as any).pinRev === 13, "rooms deal pinRev 13");
````

**P3.** `scripts/pinball-90-check.ts` line 151 · **STAMP**

Old:

````ts
  ok((generatePuzzle("pinball") as any).pinRev === 12 && pinRunTicksFor(12) === pinRunTicksFor(PIN_REV_LONG), "rooms deal pinRev 12, on the same 90 s run");
````

New:

````ts
  ok((generatePuzzle("pinball") as any).pinRev === 13 && pinRunTicksFor(13) === pinRunTicksFor(PIN_REV_LONG), "rooms deal pinRev 13, on the same 90 s run");
````

**P4.** `scripts/pinball-90-check.ts` line 160 · **STAMP**

Old:

````ts
  ok(LIVE_BANDS.pinball.rev === 12 && playRevOf("pinball", 10) === PIN_REV_STD && pinball5Game.score === pinballGameForAny(PIN_REV_LONG).score, "the help reads pinRev 12 (pinRev 10 keeps pinRev 6's play, pinRev 5's rounds their curve)"); // pinRev 11, 22 Dec 2026 (was playRevOf("pinball", LIVE_BANDS.pinball.rev))
````

New:

````ts
  ok(LIVE_BANDS.pinball.rev === 13 && playRevOf("pinball", 10) === PIN_REV_STD && pinball5Game.score === pinballGameForAny(PIN_REV_LONG).score, "the help reads pinRev 13 (pinRev 10 keeps pinRev 6's play, pinRev 5's rounds their curve)"); // pinRev 11, 22 Dec 2026 (was playRevOf("pinball", LIVE_BANDS.pinball.rev))
````

**P5.** `scripts/pinball-standard-check.ts` line 32 · **STAMP**

Old:

````ts
import { PIN_CALL_STD, PIN_CALL_STD_V12, PIN_V11_BAND_CURVE } from "../src/lib/arcade/pinballCalls";
````

New:

````ts
import { PIN_CALL_STD, PIN_CALL_STD_V13, PIN_V11_BAND_CURVE } from "../src/lib/arcade/pinballCalls";
````

**P6.** `scripts/pinball-standard-check.ts` line 191 · **STAMP**

Old:

````ts
  ok((generatePuzzle("pinball") as any).pinRev === 12, "rooms deal pinRev 12");
````

New:

````ts
  ok((generatePuzzle("pinball") as any).pinRev === 13, "rooms deal pinRev 13");
````

**P7.** `scripts/pinball-standard-check.ts` line 202 · **STAMP**

Old:

````ts
  ok(live.rev === 12 && live.std === PIN_CALL_STD_V12 && live.curve === PIN_V11_BAND_CURVE && playRevOf("pinball", 10) === PIN_REV_STD && PIN_STD_SPEC_V10.rev === 10 && JSON.stringify(PIN_STD_SPEC_V10.parts) === JSON.stringify(PIN_STD_SPEC_V9.parts) && PIN_STD_SPEC_V9.parts.length === PIN_STD_SPEC_V7.parts.length && PIN_STD_SPEC_V7.parts.length === PIN_STD_SPEC.parts.length, "LIVE_BANDS lists pinRev 12 and its spec; pinRev 10 keeps pinRev 9's parts"); // pinRev 11, 22 Dec 2026 (was live.std?.rev === 10 on pinRev 9's parts and curve)
````

New:

````ts
  ok(live.rev === 13 && live.std === PIN_CALL_STD_V13 && live.curve === PIN_V11_BAND_CURVE && playRevOf("pinball", 10) === PIN_REV_STD && PIN_STD_SPEC_V10.rev === 10 && JSON.stringify(PIN_STD_SPEC_V10.parts) === JSON.stringify(PIN_STD_SPEC_V9.parts) && PIN_STD_SPEC_V9.parts.length === PIN_STD_SPEC_V7.parts.length && PIN_STD_SPEC_V7.parts.length === PIN_STD_SPEC.parts.length, "LIVE_BANDS lists pinRev 13 and its spec; pinRev 10 keeps pinRev 9's parts"); // pinRev 11, 22 Dec 2026 (was live.std?.rev === 10 on pinRev 9's parts and curve)
````

**P8.** `scripts/pinball-ladder-check.ts` line 37 · **STAMP**

Old:

````ts
import { PIN_CALL_STD, PIN_CALL_STD_V12, PIN_V11_BAND_CURVE } from "../src/lib/arcade/pinballCalls";
````

New:

````ts
import { PIN_CALL_STD, PIN_CALL_STD_V13, PIN_V11_BAND_CURVE } from "../src/lib/arcade/pinballCalls";
````

**P9.** `scripts/pinball-ladder-check.ts` line 122 · **STAMP**

Old:

````ts
  ok(LIVE_BANDS.pinball.rev === PIN_REV_LADDER + 3 && LIVE_BANDS.pinball.curve === PIN_V11_BAND_CURVE && LIVE_BANDS.pinball.std === PIN_CALL_STD_V12, "LIVE_BANDS reads pinRev 12, its core line and its spec"); // pinRev 11, 22 Dec 2026 (was PIN_REV_LADDER + 1, PIN_V9_BAND_CURVE, PIN_STD_SPEC_V10)
````

New:

````ts
  ok(LIVE_BANDS.pinball.rev === PIN_REV_LADDER + 4 && LIVE_BANDS.pinball.curve === PIN_V11_BAND_CURVE && LIVE_BANDS.pinball.std === PIN_CALL_STD_V13, "LIVE_BANDS reads pinRev 13, its core line and its spec"); // pinRev 11, 22 Dec 2026 (was PIN_REV_LADDER + 1, PIN_V9_BAND_CURVE, PIN_STD_SPEC_V10)
````

**P10.** `scripts/pinball-ladder-check.ts` line 123 · **STAMP**

Old:

````ts
  ok(standardPinball.spec === PIN_CALL_STD_V12 && stdSpecMax(PIN_CALL_STD) === 200 && PIN_STD_SPEC_V9.rev === PIN_REV_LADDER && PIN_STD_SPEC_V10.rev === PIN_REV_LADDER + 1 && JSON.stringify(PIN_STD_SPEC_V10.parts) === JSON.stringify(PIN_STD_SPEC_V9.parts) && stdSpecMax(PIN_STD_SPEC_V10) === 200, "the standard's spec is pinRev 12's; pinRev 10's is pinRev 9's parts; each 200 in all"); // pinRev 11, 22 Dec 2026 (was spec === PIN_STD_SPEC_V10)
````

New:

````ts
  ok(standardPinball.spec === PIN_CALL_STD_V13 && stdSpecMax(PIN_CALL_STD) === 200 && PIN_STD_SPEC_V9.rev === PIN_REV_LADDER && PIN_STD_SPEC_V10.rev === PIN_REV_LADDER + 1 && JSON.stringify(PIN_STD_SPEC_V10.parts) === JSON.stringify(PIN_STD_SPEC_V9.parts) && stdSpecMax(PIN_STD_SPEC_V10) === 200, "the standard's spec is pinRev 13's; pinRev 10's is pinRev 9's parts; each 200 in all"); // pinRev 11, 22 Dec 2026 (was spec === PIN_STD_SPEC_V10)
````

**P11.** `scripts/pinball-ladder-check.ts` line 127 · **STAMP**

Old:

````ts
  ok((pinballPuzzle.generate() as any).pinRev === PIN_REV_LADDER + 3, "the practice definition deals pinRev 12"); // pinRev 11, 22 Dec 2026 (was PIN_REV_LADDER)
````

New:

````ts
  ok((pinballPuzzle.generate() as any).pinRev === PIN_REV_LADDER + 4, "the practice definition deals pinRev 13"); // pinRev 11, 22 Dec 2026 (was PIN_REV_LADDER)
````

**P12.** `scripts/pinball-ladder-check.ts` line 128 · **STAMP**

Old:

````ts
  ok(/pinballArtGameForAny\(PIN_REV_TALL\)/.test(readFileSync("src/puzzles/pinball.tsx", "utf8")), "the intro still is drawn on pinRev 12"); // pinRev 11, 22 Dec 2026 (was PIN_REV_LADDER)
````

New:

````ts
  ok(/pinballArtGameForAny\(PIN_REV_PLUNGER\)/.test(readFileSync("src/puzzles/pinball.tsx", "utf8")), "the intro still is drawn on pinRev 13"); // pinRev 11, 22 Dec 2026 (was PIN_REV_LADDER)
````

**P13.** `scripts/pinball-ladder-check.ts` line 129 · **STAMP**

Old:

````ts
  ok(/pinRev=12\b/.test(PRACTICE_STAMPS.pinball ?? ""), `the practice stamps name pinRev 12 (${PRACTICE_STAMPS.pinball})`); // pinRev 11, 22 Dec 2026 (was pinRev=10); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

New:

````ts
  ok(/pinRev=13\b/.test(PRACTICE_STAMPS.pinball ?? ""), `the practice stamps name pinRev 13 (${PRACTICE_STAMPS.pinball})`); // pinRev 11, 22 Dec 2026 (was pinRev=10); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

**P14.** `scripts/e4-expansion-check.ts` line 200 · **STAMP**

Old:

````ts
  ok(LIVE_BANDS.pinball.rev === 12 && (generatePuzzle("pinball") as any).pinRev === 12 && (LIVE_BANDS.pinball as { std?: unknown }).std !== undefined, "the Pinball help reads the dealt pinRev 12's standard"); // pinRev 11, 22 Dec 2026 (was playRevOf("pinball", LIVE_BANDS.pinball.rev) === PIN_REV_STD)
````

New:

````ts
  ok(LIVE_BANDS.pinball.rev === 13 && (generatePuzzle("pinball") as any).pinRev === 13 && (LIVE_BANDS.pinball as { std?: unknown }).std !== undefined, "the Pinball help reads the dealt pinRev 13's standard"); // pinRev 11, 22 Dec 2026 (was playRevOf("pinball", LIVE_BANDS.pinball.rev) === PIN_REV_STD)
````

**P15.** `scripts/retro-overhaul-check.ts` line 338 · **STAMP**

Old:

````ts
  ok((generatePuzzle("pinball") as any).pinRev === PIN_REV_JOULZ + 5 && PIN_REV_JOULZ === PIN_REV_STD + 1, "pinball: rooms deal pinRev 12 (pinRev 7 five below it)"); // pinRev 11, the gameplay build, 22 Dec 2026 (was PIN_REV_JOULZ + 3); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

New:

````ts
  ok((generatePuzzle("pinball") as any).pinRev === PIN_REV_JOULZ + 6 && PIN_REV_JOULZ === PIN_REV_STD + 1, "pinball: rooms deal pinRev 13 (pinRev 7 six below it)"); // pinRev 11, the gameplay build, 22 Dec 2026 (was PIN_REV_JOULZ + 3); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

**P16.** `scripts/retro-overhaul-check.ts` line 342 · **STAMP**

Old:

````ts
  ok(LIVE_BANDS.pinball.rev === PIN_REV_JOULZ + 5 && ARCADE_STANDARD.pinball.spec?.rev === PIN_REV_JOULZ + 5 && playRevOf("pinball", PIN_REV_JOULZ + 3) === playRevOf("pinball", PIN_REV_STD), "pinball: the help reads pinRev 12; pinRev 10 keeps pinRev 6's play"); // pinRev 11, the gameplay build, 22 Dec 2026 (was PIN_REV_JOULZ + 3 twice); // Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

New:

````ts
  ok(LIVE_BANDS.pinball.rev === PIN_REV_JOULZ + 6 && ARCADE_STANDARD.pinball.spec?.rev === PIN_REV_JOULZ + 6 && playRevOf("pinball", PIN_REV_JOULZ + 3) === playRevOf("pinball", PIN_REV_STD), "pinball: the help reads pinRev 13; pinRev 10 keeps pinRev 6's play"); // pinRev 11, the gameplay build, 22 Dec 2026 (was PIN_REV_JOULZ + 3 twice); // Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
````

**P17.** `scripts/overcharge-o2-check.ts` line 24 · **STAMP**

Old:

````ts
import { PIN_CHECKPOINT_INTERVAL, PIN_REV_OVERCHARGE, PIN_REV_TALL } from "../src/lib/arcade/pinball";
````

New:

````ts
import { PIN_CHECKPOINT_INTERVAL, PIN_REV_OVERCHARGE, PIN_REV_PLUNGER } from "../src/lib/arcade/pinball";
````

**P18.** `scripts/overcharge-o2-check.ts` line 116 · **STAMP**

Old:

````ts
    later: { pin: "pinballPreCalls", rev: PIN_REV_TALL, demos: false }, // pinRev 12 since 22 Dec 2026 (was PIN_REV_CALLS)
````

New:

````ts
    later: { pin: "pinballPreCalls", rev: PIN_REV_PLUNGER, demos: false }, // pinRev 13 since 23 Dec 2026 (was PIN_REV_TALL)
````

**P19.** `scripts/retro-demos-check.ts` line 50 · **STAMP**

Old:

````ts
  rally: [17, 17, true, true], beat: [16, 16, true, true], pinball: [11, 12, false, true],
````

New:

````ts
  rally: [17, 17, true, true], beat: [16, 16, true, true], pinball: [11, 13, false, true],
````

**P21.** `scripts/pinball12-check.ts` line 41 · **STAMP**

Old:

````ts
  const puzzle = dealAt("pinball", level, 11) as PinballPuzzleData;
````

New:

````ts
  const puzzle = withDealOptions({ pins: ["pinballPrePlunger"] }, () => dealAt("pinball", level, 11)) as PinballPuzzleData;
````

**P22.** `scripts/pinball12-check.ts` line 131 · **STAMP**

Old:

````ts
  const base = dealAt("pinball", level, 0) as PinballPuzzleData;
````

New:

````ts
  const base = withDealOptions({ pins: ["pinballPrePlunger"] }, () => dealAt("pinball", level, 0)) as PinballPuzzleData;
````

**P23.** `scripts/arcade-standard/pinball.ts` line 2 · **STAMP**

Old:

````ts
 * Pinball on the arcade scoring standard (docs/arcade-standard/pinball.md): pinRev 12 since 22 Dec 2026, pinRev 11's
````

New:

````ts
 * Pinball on the arcade scoring standard (docs/arcade-standard/pinball.md): pinRev 13 since 23 Dec 2026, pinRev 12's
````

**P24.** `scripts/arcade-standard/pinball.ts` line 3 · **STAMP**

Old:

````ts
 * calls on the taller table (general table, letters, drop targets, skill shots, called ramps, combinations, multiball, jackpots). Perfect runs are the deal's
````

New:

````ts
 * table and rules with a plunger (general table, letters, drop targets, skill shots, called ramps, combinations, multiball, jackpots). Perfect runs are the deal's
````

**P25.** `scripts/arcade-standard/pinball.ts` line 4 · **STAMP**

Old:

````ts
 * own witnesses (scripts/pinball12-deal.ts), replayed by the server. Played: the planner's plain run with no second
````

New:

````ts
 * own witnesses (scripts/pinball13-deal.ts), replayed by the server. Played: the planner's plain run with no second
````

**P26.** `scripts/arcade-standard/pinball.ts` line 8 · **STAMP**

Old:

````ts
import { PIN_INPUT_FLIPPERS, PIN_REV_CALLS, PIN_REV_TALL } from "../../src/lib/arcade/pinball";
````

New:

````ts
import { PIN_INPUT_FLIPPERS, PIN_INPUT_PLUNGER, PIN_REV_PLUNGER, PIN_REV_TALL } from "../../src/lib/arcade/pinball";
````

**P27.** `scripts/arcade-standard/pinball.ts` line 9 · **STAMP**

Old:

````ts
import { PIN_CALL_STD_V12 } from "../../src/lib/arcade/pinballCalls";
````

New:

````ts
import { PIN_CALL_STD_V13 } from "../../src/lib/arcade/pinballCalls";
````

**P31.** `scripts/arcade-standard/pinball.ts` line 20 · **STAMP**

Old:

````ts
  const r = served(seed, "normal", pinRunOf(seed, "normal", events, PIN_REV_TALL).raw, PIN_REV_TALL);
````

New:

````ts
  const r = served(seed, "normal", pinRunOf(seed, "normal", events, PIN_REV_PLUNGER).raw, PIN_REV_PLUNGER);
````

**P32.** `scripts/arcade-standard/pinball.ts` line 27 · **STAMP**

Old:

````ts
  rev: PIN_REV_TALL,
````

New:

````ts
  rev: PIN_REV_PLUNGER,
````

**P33.** `scripts/arcade-standard/pinball.ts` line 28 · **STAMP**

Old:

````ts
  before: PIN_REV_CALLS,
````

New:

````ts
  before: PIN_REV_TALL,
````

**P34.** `scripts/arcade-standard/pinball.ts` line 29 · **STAMP**

Old:

````ts
  parts: PIN_CALL_STD_V12.parts,
````

New:

````ts
  parts: PIN_CALL_STD_V13.parts,
````

**P35.** `scripts/arcade-standard/pinball.ts` line 30 · **STAMP**

Old:

````ts
  spec: PIN_CALL_STD_V12,
````

New:

````ts
  spec: PIN_CALL_STD_V13,
````

**P36.** `scripts/arcade-standard/pinball.ts` line 35 · **STAMP**

Old:

````ts
      const r = replayPinballRun(seed, raw, PIN_REV_TALL, level);
````

New:

````ts
      const r = replayPinballRun(seed, raw, PIN_REV_PLUNGER, level);
````

**P37.** `scripts/arcade-standard/pinball.ts` line 46 · **STAMP**

Old:

````ts
    { label: `seed ${seed}: the plain player`, score: played(seed, play(seed, "normal", 1, PIN_REV_TALL)) },
````

New:

````ts
    { label: `seed ${seed}: the plain player`, score: played(seed, play(seed, "normal", 1, PIN_REV_PLUNGER)) },
````
