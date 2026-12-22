# Pinball `pinRev 12`: check lines waiting for Joe

Rooms deal `pinRev 12` now, so the lines below, which say "rooms deal `pinRev 11`", no longer hold. They were **not** changed in
the pull request. No assertion goes. Each says 12 where it said 11, or reads the older deal under its pin (`pinballPreTall`),
except the last: `hud-bands-check` counts the games whose top strip is cut off on a computer, and Pinball is no longer one
(its taller table starts at the top), so its floor goes from 6 games to 5. The new lines were run in a scratch copy; the pull request lists the results.

## `scripts/arcade-standard-check.ts`

Line 78, old:

```ts
{ type: "pinball", field: "pinRev", rev: 11, batch: "B" }, // pinRev 11 since 22 Dec 2026 (was rev: 10); Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```

new:

```ts
{ type: "pinball", field: "pinRev", rev: 12, batch: "B" }, // pinRev 12 since 22 Dec 2026 (the taller table; was rev: 11); Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```

## `scripts/pinball-check.ts`

Line 417, old:

```ts
ok((generatePuzzle("pinball") as any).pinRev === 11, "rooms deal pinRev 11");
```

new:

```ts
ok((generatePuzzle("pinball") as any).pinRev === 12, "rooms deal pinRev 12");
```

## `scripts/pinball-90-check.ts`

Line 151, old:

```ts
ok((generatePuzzle("pinball") as any).pinRev === 11 && pinRunTicksFor(11) === pinRunTicksFor(PIN_REV_LONG), "rooms deal pinRev 11, on the same 90 s run");
```

new:

```ts
ok((generatePuzzle("pinball") as any).pinRev === 12 && pinRunTicksFor(12) === pinRunTicksFor(PIN_REV_LONG), "rooms deal pinRev 12, on the same 90 s run");
```

Line 160, old:

```ts
ok(LIVE_BANDS.pinball.rev === 11 && playRevOf("pinball", 10) === PIN_REV_STD && pinball5Game.score === pinballGameForAny(PIN_REV_LONG).score, "the help reads pinRev 11 (pinRev 10 keeps pinRev 6's play, pinRev 5's rounds their curve)"); // pinRev 11, 22 Dec 2026 (was playRevOf("pinball", LIVE_BANDS.pinball.rev))
```

new:

```ts
ok(LIVE_BANDS.pinball.rev === 12 && playRevOf("pinball", 10) === PIN_REV_STD && pinball5Game.score === pinballGameForAny(PIN_REV_LONG).score, "the help reads pinRev 12 (pinRev 10 keeps pinRev 6's play, pinRev 5's rounds their curve)"); // pinRev 11, 22 Dec 2026 (was playRevOf("pinball", LIVE_BANDS.pinball.rev))
```

## `scripts/pinball-standard-check.ts`

Line 32, old:

```ts
import { PIN_CALL_STD, PIN_V11_BAND_CURVE } from "../src/lib/arcade/pinballCalls";
```

new:

```ts
import { PIN_CALL_STD, PIN_CALL_STD_V12, PIN_V11_BAND_CURVE } from "../src/lib/arcade/pinballCalls";
```

Line 191, old:

```ts
ok((generatePuzzle("pinball") as any).pinRev === 11, "rooms deal pinRev 11");
```

new:

```ts
ok((generatePuzzle("pinball") as any).pinRev === 12, "rooms deal pinRev 12");
```

Line 202, old:

```ts
ok(live.rev === 11 && live.std === PIN_CALL_STD && live.curve === PIN_V11_BAND_CURVE && playRevOf("pinball", 10) === PIN_REV_STD && PIN_STD_SPEC_V10.rev === 10 && JSON.stringify(PIN_STD_SPEC_V10.parts) === JSON.stringify(PIN_STD_SPEC_V9.parts) && PIN_STD_SPEC_V9.parts.length === PIN_STD_SPEC_V7.parts.length && PIN_STD_SPEC_V7.parts.length === PIN_STD_SPEC.parts.length, "LIVE_BANDS lists pinRev 11 and its spec; pinRev 10 keeps pinRev 9's parts"); // pinRev 11, 22 Dec 2026 (was live.std?.rev === 10 on pinRev 9's parts and curve)
```

new:

```ts
ok(live.rev === 12 && live.std === PIN_CALL_STD_V12 && live.curve === PIN_V11_BAND_CURVE && playRevOf("pinball", 10) === PIN_REV_STD && PIN_STD_SPEC_V10.rev === 10 && JSON.stringify(PIN_STD_SPEC_V10.parts) === JSON.stringify(PIN_STD_SPEC_V9.parts) && PIN_STD_SPEC_V9.parts.length === PIN_STD_SPEC_V7.parts.length && PIN_STD_SPEC_V7.parts.length === PIN_STD_SPEC.parts.length, "LIVE_BANDS lists pinRev 12 and its spec; pinRev 10 keeps pinRev 9's parts"); // pinRev 11, 22 Dec 2026 (was live.std?.rev === 10 on pinRev 9's parts and curve)
```

## `scripts/pinball-ladder-check.ts`

Line 37, old:

```ts
import { PIN_CALL_STD, PIN_V11_BAND_CURVE } from "../src/lib/arcade/pinballCalls";
```

new:

```ts
import { PIN_CALL_STD, PIN_CALL_STD_V12, PIN_V11_BAND_CURVE } from "../src/lib/arcade/pinballCalls";
```

Line 122, old:

```ts
ok(LIVE_BANDS.pinball.rev === PIN_REV_LADDER + 2 && LIVE_BANDS.pinball.curve === PIN_V11_BAND_CURVE && LIVE_BANDS.pinball.std === PIN_CALL_STD, "LIVE_BANDS reads pinRev 11, its core line and its spec"); // pinRev 11, 22 Dec 2026 (was PIN_REV_LADDER + 1, PIN_V9_BAND_CURVE, PIN_STD_SPEC_V10)
```

new:

```ts
ok(LIVE_BANDS.pinball.rev === PIN_REV_LADDER + 3 && LIVE_BANDS.pinball.curve === PIN_V11_BAND_CURVE && LIVE_BANDS.pinball.std === PIN_CALL_STD_V12, "LIVE_BANDS reads pinRev 12, its core line and its spec"); // pinRev 11, 22 Dec 2026 (was PIN_REV_LADDER + 1, PIN_V9_BAND_CURVE, PIN_STD_SPEC_V10)
```

Line 123, old:

```ts
ok(standardPinball.spec === PIN_CALL_STD && stdSpecMax(PIN_CALL_STD) === 200 && PIN_STD_SPEC_V9.rev === PIN_REV_LADDER && PIN_STD_SPEC_V10.rev === PIN_REV_LADDER + 1 && JSON.stringify(PIN_STD_SPEC_V10.parts) === JSON.stringify(PIN_STD_SPEC_V9.parts) && stdSpecMax(PIN_STD_SPEC_V10) === 200, "the standard's spec is pinRev 11's; pinRev 10's is pinRev 9's parts; each 200 in all"); // pinRev 11, 22 Dec 2026 (was spec === PIN_STD_SPEC_V10)
```

new:

```ts
ok(standardPinball.spec === PIN_CALL_STD_V12 && stdSpecMax(PIN_CALL_STD) === 200 && PIN_STD_SPEC_V9.rev === PIN_REV_LADDER && PIN_STD_SPEC_V10.rev === PIN_REV_LADDER + 1 && JSON.stringify(PIN_STD_SPEC_V10.parts) === JSON.stringify(PIN_STD_SPEC_V9.parts) && stdSpecMax(PIN_STD_SPEC_V10) === 200, "the standard's spec is pinRev 12's; pinRev 10's is pinRev 9's parts; each 200 in all"); // pinRev 11, 22 Dec 2026 (was spec === PIN_STD_SPEC_V10)
```

Line 127, old:

```ts
ok((pinballPuzzle.generate() as any).pinRev === PIN_REV_LADDER + 2, "the practice definition deals pinRev 11"); // pinRev 11, 22 Dec 2026 (was PIN_REV_LADDER)
```

new:

```ts
ok((pinballPuzzle.generate() as any).pinRev === PIN_REV_LADDER + 3, "the practice definition deals pinRev 12"); // pinRev 11, 22 Dec 2026 (was PIN_REV_LADDER)
```

Line 128, old:

```ts
ok(/pinballArtGameForAny\(PIN_REV_CALLS\)/.test(readFileSync("src/puzzles/pinball.tsx", "utf8")), "the intro still is drawn on pinRev 11"); // pinRev 11, 22 Dec 2026 (was PIN_REV_LADDER)
```

new:

```ts
ok(/pinballArtGameForAny\(PIN_REV_TALL\)/.test(readFileSync("src/puzzles/pinball.tsx", "utf8")), "the intro still is drawn on pinRev 12"); // pinRev 11, 22 Dec 2026 (was PIN_REV_LADDER)
```

Line 129, old:

```ts
ok(/pinRev=11\b/.test(PRACTICE_STAMPS.pinball ?? ""), `the practice stamps name pinRev 11 (${PRACTICE_STAMPS.pinball})`); // pinRev 11, 22 Dec 2026 (was pinRev=10); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```

new:

```ts
ok(/pinRev=12\b/.test(PRACTICE_STAMPS.pinball ?? ""), `the practice stamps name pinRev 12 (${PRACTICE_STAMPS.pinball})`); // pinRev 11, 22 Dec 2026 (was pinRev=10); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```

## `scripts/e4-expansion-check.ts`

Line 200, old:

```ts
ok(LIVE_BANDS.pinball.rev === 11 && (generatePuzzle("pinball") as any).pinRev === 11 && (LIVE_BANDS.pinball as { std?: unknown }).std !== undefined, "the Pinball help reads the dealt pinRev 11's standard"); // pinRev 11, 22 Dec 2026 (was playRevOf("pinball", LIVE_BANDS.pinball.rev) === PIN_REV_STD)
```

new:

```ts
ok(LIVE_BANDS.pinball.rev === 12 && (generatePuzzle("pinball") as any).pinRev === 12 && (LIVE_BANDS.pinball as { std?: unknown }).std !== undefined, "the Pinball help reads the dealt pinRev 12's standard"); // pinRev 11, 22 Dec 2026 (was playRevOf("pinball", LIVE_BANDS.pinball.rev) === PIN_REV_STD)
```

## `scripts/retro-overhaul-check.ts`

Line 338, old:

```ts
ok((generatePuzzle("pinball") as any).pinRev === PIN_REV_JOULZ + 4 && PIN_REV_JOULZ === PIN_REV_STD + 1, "pinball: rooms deal pinRev 11 (pinRev 7 four below it)"); // pinRev 11, the gameplay build, 22 Dec 2026 (was PIN_REV_JOULZ + 3); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```

new:

```ts
ok((generatePuzzle("pinball") as any).pinRev === PIN_REV_JOULZ + 5 && PIN_REV_JOULZ === PIN_REV_STD + 1, "pinball: rooms deal pinRev 12 (pinRev 7 five below it)"); // pinRev 11, the gameplay build, 22 Dec 2026 (was PIN_REV_JOULZ + 3); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```

Line 342, old:

```ts
ok(LIVE_BANDS.pinball.rev === PIN_REV_JOULZ + 4 && ARCADE_STANDARD.pinball.spec?.rev === PIN_REV_JOULZ + 4 && playRevOf("pinball", PIN_REV_JOULZ + 3) === playRevOf("pinball", PIN_REV_STD), "pinball: the help reads pinRev 11; pinRev 10 keeps pinRev 6's play"); // pinRev 11, the gameplay build, 22 Dec 2026 (was PIN_REV_JOULZ + 3 twice); // Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```

new:

```ts
ok(LIVE_BANDS.pinball.rev === PIN_REV_JOULZ + 5 && ARCADE_STANDARD.pinball.spec?.rev === PIN_REV_JOULZ + 5 && playRevOf("pinball", PIN_REV_JOULZ + 3) === playRevOf("pinball", PIN_REV_STD), "pinball: the help reads pinRev 12; pinRev 10 keeps pinRev 6's play"); // pinRev 11, the gameplay build, 22 Dec 2026 (was PIN_REV_JOULZ + 3 twice); // Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
```

## `scripts/overcharge-o2-check.ts`

Line 24, old:

```ts
import { PIN_CHECKPOINT_INTERVAL, PIN_REV_CALLS, PIN_REV_OVERCHARGE } from "../src/lib/arcade/pinball";
```

new:

```ts
import { PIN_CHECKPOINT_INTERVAL, PIN_REV_OVERCHARGE, PIN_REV_TALL } from "../src/lib/arcade/pinball";
```

Line 116, old:

```ts
later: { pin: "pinballPreCalls", rev: PIN_REV_CALLS, demos: false }, // pinRev 11 since 22 Dec 2026
```

new:

```ts
later: { pin: "pinballPreCalls", rev: PIN_REV_TALL, demos: false }, // pinRev 12 since 22 Dec 2026 (was PIN_REV_CALLS)
```

## `scripts/retro-demos-check.ts`

Line 48, old:

```ts
rally: [16, 17, false, true], beat: [15, 16, false, true], pinball: [9, 11, false, true],
```

new:

```ts
rally: [16, 17, false, true], beat: [15, 16, false, true], pinball: [9, 12, false, true],
```

## `scripts/pinball11-check.ts`

Line 38, old:

```ts
const puzzle = dealAt("pinball", level, 11) as PinballPuzzleData;
```

new:

```ts
const puzzle = withDealOptions({ pins: ["pinballPreTall"] }, () => dealAt("pinball", level, 11)) as PinballPuzzleData;
```

Line 49, old:

```ts
const base = dealAt("pinball", level, 0) as PinballPuzzleData;
```

new:

```ts
const base = withDealOptions({ pins: ["pinballPreTall"] }, () => dealAt("pinball", level, 0)) as PinballPuzzleData;
```

## `scripts/hud-bands-check.ts`

Line 61, old:

```ts
assert.ok(entries.length >= 6, "the bands cover the arcade games that have one");
```

new:

```ts
assert.ok(entries.length >= 5, "the bands cover the arcade games that have one");
```
