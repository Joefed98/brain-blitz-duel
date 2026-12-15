# Check review for draft 737

All changes below are proposals only. The existing checks are untouched in this pass. Each block gives the current source line at this head, then its full replacement. A replacement may add lines. Apply line numbers against the original file. Prior proposals are withdrawn.

## Historical generation pins

These comparisons require the original generator and seed distribution. The live registry is tested separately. No generated signature is edited.

### `scripts/bubble-levels-check.ts` line 84

Generate the original Overcharge deals for the revision 13 difficulty comparison. Leave the clock test live.

Current

```ts
  const deal = (seed: number, level?: "easy" | "normal" | "hard" | "expert") => withSeededRandom(seed, () => generatePuzzle("bubble", level ? { level } : {}));
```

Proposed

```ts
  const deal = (seed: number, level?: "easy" | "normal" | "hard" | "expert") => withSeededRandom(seed, () => generatePuzzle("bubble", level ? { level } : {}, { pins: ["strategyPreRedesign"] }));
```

### `scripts/bubble-rev4-check.ts` line 52

Import the scoped deal helper for the historical generation below.

Current

```ts
import { generateBubble } from "../src/lib/duel/arcade.server";
```

Proposed

```ts
import { generateBubble } from "../src/lib/duel/arcade.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
```

### `scripts/bubble-rev4-check.ts` line 306

Check the original 13 → 12 succession on the generated historical deal. Keep all arithmetic and spark checks.

Current

```ts
  ok(generateBubble().bubbleRev === BUB_REV_OC && BUB_REV_OC === BUB_REV_FAST + 1, `new rooms stamp bubbleRev ${generateBubble().bubbleRev}`);
```

Proposed

```ts
  ok(withDealOptions({ pins: ["strategyPreRedesign"] }, () => generateBubble()).bubbleRev === BUB_REV_OC && BUB_REV_OC === BUB_REV_FAST + 1, `pre-redesign rooms stamp bubbleRev ${withDealOptions({ pins: ["strategyPreRedesign"] }, () => generateBubble()).bubbleRev}`);
```

### `scripts/bubble-standard-check.ts` line 36

Import the scoped deal helper for the historical generation below.

Current

```ts
import { generateBubble } from "../src/lib/duel/arcade.server";
```

Proposed

```ts
import { generateBubble } from "../src/lib/duel/arcade.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
```

### `scripts/bubble-standard-check.ts` line 79

Check the original 13 → 12 succession on the generated historical deal. Keep all arithmetic and spark checks.

Current

```ts
ok(generateBubble().bubbleRev === BUB_REV_OC && BUB_REV_OC === BUB_REV_FAST + 1, `rooms deal bubbleRev ${BUB_REV_OC}, bubbleRev ${BUB_REV_FAST}'s play with Overcharge`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

Proposed

```ts
ok(withDealOptions({ pins: ["strategyPreRedesign"] }, () => generateBubble()).bubbleRev === BUB_REV_OC && BUB_REV_OC === BUB_REV_FAST + 1, `pre-redesign rooms deal bubbleRev ${BUB_REV_OC}, bubbleRev ${BUB_REV_FAST}'s play with Overcharge`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

### `scripts/strategy-overhaul-check.ts` line 50

Import the scoped deal helper for the historical generation below.

Current

```ts
import { generateBubble, generateInkBridge } from "../src/lib/duel/arcade.server";
```

Proposed

```ts
import { generateBubble, generateInkBridge } from "../src/lib/duel/arcade.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
```

### `scripts/strategy-overhaul-check.ts` line 75

Check the original 13 → 12 succession on the generated historical deal. Keep all arithmetic and spark checks.

Current

```ts
  ok(generateBubble().bubbleRev === BUB_REV_OC && BUB_REV_OC === BUB_REV_FAST + 1 && BUB_REV_FAST === BUB_REV_STD + 1, "rooms deal bubbleRev 13, bubbleRev 12's play with Overcharge (12 one above bubbleRev 11)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

Proposed

```ts
  ok(withDealOptions({ pins: ["strategyPreRedesign"] }, () => generateBubble()).bubbleRev === BUB_REV_OC && BUB_REV_OC === BUB_REV_FAST + 1 && BUB_REV_FAST === BUB_REV_STD + 1, "pre-redesign rooms deal bubbleRev 13, bubbleRev 12's play with Overcharge (12 one above bubbleRev 11)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

### `scripts/d6-strategy-levels-check.ts` line 31

Import the scoped deal helper for the historical generation below.

Current

```ts
import { generatePuzzle } from "../src/lib/duel/generate.server";
```

Proposed

```ts
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
```

### `scripts/d6-strategy-levels-check.ts` line 260

The D6 witnesses and level assertions belong to inkRev 16. The explicit pre-D6 pins elsewhere retain their scope.

Current

```ts
      const p = dealAt("inkbridge", l, n);
```

Proposed

```ts
      const p = withDealOptions({ pins: ["strategyPreRedesign"] }, () => dealAt("inkbridge", l, n));
```

### `scripts/d6-strategy-levels-check.ts` line 288

The D6 witnesses and level assertions belong to inkRev 16. The explicit pre-D6 pins elsewhere retain their scope.

Current

```ts
    const p = dealAt("inkbridge", "normal", n);
```

Proposed

```ts
    const p = withDealOptions({ pins: ["strategyPreRedesign"] }, () => dealAt("inkbridge", "normal", n));
```

### `scripts/overcharge-o3-check.ts` line 202

Compare 13 with the same seed under bubblePreOvercharge on 12. Only Coral Pop needs the additional historical pin.

Current

```ts
      const now = quiet(() => withSeededRandom(9600 + n, () => generatePuzzle(c.type, opts as never))) as unknown as Puzzle;
```

Proposed

```ts
      const now = quiet(() => withSeededRandom(9600 + n, () => c.type === "bubble" ? withDealOptions({ pins: ["strategyPreRedesign"] }, () => generatePuzzle(c.type, opts as never)) : generatePuzzle(c.type, opts as never))) as unknown as Puzzle;
```

### `scripts/strategy-redesign-check.ts` line 80

Use the shipped 14 and 17 banks for these exact seed and revision checks. The older 13 and 16 assertions remain in place.

Current

```ts
    const p = generatePuzzle(type, { level: name as never, bankSeed: 37 });
```

Proposed

```ts
    const p = generatePuzzle(type, { level: name as never, bankSeed: 37 }, { pins: ["strategyPreVisual"] });
```

### `scripts/strategy-demos-check.ts` line 16

Generate an independent historical room deal to compare with the recorded example.

Current

```ts
import { gradeAnswer } from "../src/lib/duel/generate.server";
```

Proposed

```ts
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
```

### `scripts/strategy-demos-check.ts` line 18

Read the version fields directly from the generated object.

Current

```ts
import { dealtSignature } from "../src/lib/duel/dealSignature";
```

Proposed

```ts
import { dealtSignature, stampSignature } from "../src/lib/duel/dealSignature";
```

### `scripts/strategy-demos-check.ts` line 26

The Rainbow Bridge recording uses inkRev 16. Coral Pop keeps bubblePreOvercharge for its bubbleRev 12 recording.

Current

```ts
const OVERCHARGE_DEMO_PIN: Partial<Record<string, DealPin>> = { matchup: "matchupPreOvercharge", bubble: "bubblePreOvercharge", balltrack: "balltrackPreOvercharge" }; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): Coral Pop's and Ball Tracker's, as Gemstone's
```

Proposed

```ts
const OVERCHARGE_DEMO_PIN: Partial<Record<string, DealPin>> = { inkbridge: "strategyPreRedesign", matchup: "matchupPreOvercharge", bubble: "bubblePreOvercharge", balltrack: "balltrackPreOvercharge" }; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): Coral Pop's and Ball Tracker's, as Gemstone's
```

### `scripts/strategy-demos-check.ts` line 60

Compare the actual generated stamps independently of exampleDeal. Retain public puzzle equality, sameStamp, replay grade, flag, length and seed assertions. Also require a fresh example to agree with the live registry.

Current

```ts
  const sig = dealtSignature(demo.type);
```

Proposed

```ts
  const archived = demo.type === "bubble" || demo.type === "inkbridge";
  const sig = archived && pin
    ? stampSignature(generatePuzzle(demo.type as "inkbridge" | "bubble", {}, { pins: [pin] }))
    : dealtSignature(demo.type);
  if (archived) {
    ok(sig === stampSignature(demo.puzzle), `${demo.type}: exact historical room stamps`);
    ok(stampSignature(exampleDeal(demo.type).pub) === dealtSignature(demo.type), `${demo.type}: live example stamps`);
  }
```

## Live stamp numbers and oracle coverage

The live table and new deals must describe 15 and 18. The extra oracle cases below use the original solver on procedural reference paths. The unchanged revision 16 oracle cases at indices 0, 7 and 41 still execute. The separate strategy-visual-check also verifies every packed deal through server replay without the reference paths.

### `scripts/arcade-standard-check.ts` line 81

The live roster must match bubbleRev 15.

Current

```ts
  { type: "bubble", field: "bubbleRev", rev: 13, batch: "B" }, // bubbleRev 12 since the Strategy overhaul (15 Nov 2026), Joe's approval (routine consequence); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): bubbleRev 13
```

Proposed

```ts
  { type: "bubble", field: "bubbleRev", rev: 15, batch: "B" }, // bubbleRev 12 since the Strategy overhaul (15 Nov 2026), Joe's approval (routine consequence); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): bubbleRev 13
```

### `scripts/arcade-standard-check.ts` line 101

The live roster must match inkRev 18.

Current

```ts
  { type: "inkbridge", field: "inkRev", rev: 16, batch: "C" }, // Changed with Joe's approval, 27 Nov 2026 (D6): inkRev 16, inkRev 15's world on each level's own figures; inkRev 15 before it, since the Strategy overhaul (15 Nov 2026), Joe's approval (routine consequence)
```

Proposed

```ts
  { type: "inkbridge", field: "inkRev", rev: 18, batch: "C" }, // Changed with Joe's approval, 27 Nov 2026 (D6): inkRev 16, inkRev 15's world on each level's own figures; inkRev 15 before it, since the Strategy overhaul (15 Nov 2026), Joe's approval (routine consequence)
```

### `scripts/ink-v11-check.ts` line 82

Only the live band has moved. Keep historical play, strict revision and any curve checks.

Current

```ts
  ok(playRevOf("inkbridge", generateInkBridge().inkRev) === INK_REV_SPREAD && INK_REV_SPREAD === INK_REV_EXPAND + 1 && /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): LIVE_BANDS lists inkRev 15. */ /* Changed with Joe's approval, 27 Nov 2026 (D6): LIVE_BANDS lists inkRev 16. */ live.rev === INK_REV_D6 && live.strictRev === INK_REV_STRICT, "rooms dealt inkRev 11's play before inkRev 13 (inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 16 (inkRev 15's world on each level's own figures), measured against inkRev 8");
```

Proposed

```ts
  ok(playRevOf("inkbridge", generateInkBridge().inkRev) === INK_REV_SPREAD && INK_REV_SPREAD === INK_REV_EXPAND + 1 && /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): LIVE_BANDS lists inkRev 15. */ /* Changed with Joe's approval, 27 Nov 2026 (D6): LIVE_BANDS lists inkRev 16. */ live.rev === 18 && INK_REV_D6 === 16 && live.strictRev === INK_REV_STRICT, "rooms dealt inkRev 11's play before inkRev 13 (inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 18, measured against inkRev 8");
```

### `scripts/ink-v13-check.ts` line 130

Only the live band has moved. Keep historical play, strict revision and any curve checks.

Current

```ts
  /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): LIVE_BANDS lists inkRev 15. */ /* Changed with Joe's approval, 27 Nov 2026 (D6): LIVE_BANDS lists inkRev 16. */ ok(live.rev === INK_REV_D6 && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(INK_V13_BAND_CURVE), "LIVE_BANDS lists inkRev 16 (inkRev 15's world on each level's own figures) (inkRev 13's parts, ink-v14-check) on inkRev 13's core's straight line (12 a level), still against inkRev 8");
```

Proposed

```ts
  /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): LIVE_BANDS lists inkRev 15. */ /* Changed with Joe's approval, 27 Nov 2026 (D6): LIVE_BANDS lists inkRev 16. */ ok(live.rev === 18 && INK_REV_D6 === 16 && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(INK_V13_BAND_CURVE), "LIVE_BANDS lists inkRev 18 (inkRev 13's parts, ink-v14-check) on inkRev 13's core's straight line (12 a level), still against inkRev 8");
```

### `scripts/ink-v14-check.ts` line 146

Only the live band has moved. Keep historical play, strict revision and any curve checks.

Current

```ts
  ok(live.rev === INK_REV_D6 && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(INK_V13_BAND_CURVE), "LIVE_BANDS lists inkRev 16 (inkRev 14's parts) on inkRev 13's straight line (12 a level), still against inkRev 8"); // Changed with Joe's approval, 27 Nov 2026 (D6)
```

Proposed

```ts
  ok(live.rev === 18 && INK_REV_D6 === 16 && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(INK_V13_BAND_CURVE), "LIVE_BANDS lists inkRev 18 (inkRev 14's parts) on inkRev 13's straight line (12 a level), still against inkRev 8"); // Changed with Joe's approval, 27 Nov 2026 (D6)
```

### `scripts/ink-x200-check.ts` line 125

Only the live band has moved. Keep historical play, strict revision and any curve checks.

Current

```ts
  ok(playRevOf("inkbridge", generateInkBridge().inkRev) === INK_REV_SPREAD && INK_REV_EXPAND === 10 && INK_REV_SPREAD === 11 && /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul) */ /* Changed with Joe's approval, 27 Nov 2026 (D6) */ live.rev === INK_REV_D6 && live.strictRev === INK_REV_STRICT, "rooms dealt inkRev 11's play before inkRev 13 (inkRev 10's world, ink-v11-check; inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 16 (inkRev 15's world on each level's own figures), measured against inkRev 8");
```

Proposed

```ts
  ok(playRevOf("inkbridge", generateInkBridge().inkRev) === INK_REV_SPREAD && INK_REV_EXPAND === 10 && INK_REV_SPREAD === 11 && /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul) */ /* Changed with Joe's approval, 27 Nov 2026 (D6) */ live.rev === 18 && INK_REV_D6 === 16 && live.strictRev === INK_REV_STRICT, "rooms dealt inkRev 11's play before inkRev 13 (inkRev 10's world, ink-v11-check; inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 18, measured against inkRev 8");
```

### `scripts/ink-v14-check.ts` line 145

The unpinned room generator now returns 18. Historical checks keep their own pins.

Current

```ts
  ok(generateInkBridge().inkRev === INK_REV_D6, "with inkRev 15's pin off, rooms deal inkRev 16 (D6: inkRev 15's world on each level's own figures)"); // Changed with Joe's approval, 27 Nov 2026 (D6)
```

Proposed

```ts
  ok(generateInkBridge().inkRev === 18 && INK_REV_D6 === 16, "with inkRev 15's pin off, rooms deal inkRev 18"); // Changed with Joe's approval, 27 Nov 2026 (D6)
```

### `scripts/overcharge-o3-check.ts` line 211

The live band and practice signature follow 15. Keep c.rev at 13 for historical gameplay.

Current

```ts
  ok(LIVE_BANDS[c.type]?.field === c.field && LIVE_BANDS[c.type]?.rev === c.rev, `${T}: LIVE_BANDS lists ${c.field} ${c.rev}`);
```

Proposed

```ts
  const liveRev = c.type === "bubble" ? 15 : c.rev;
  ok(LIVE_BANDS[c.type]?.field === c.field && LIVE_BANDS[c.type]?.rev === liveRev, `${T}: LIVE_BANDS lists ${c.field} ${liveRev}`);
```

### `scripts/overcharge-o3-check.ts` line 212

The live band and practice signature follow 15. Keep c.rev at 13 for historical gameplay.

Current

```ts
  ok(new RegExp(`${c.field}=${c.rev}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`);
```

Proposed

```ts
  ok(new RegExp(`${c.field}=${liveRev}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`);
```

### `scripts/strategy-demos-check.ts` line 77

The live demo gate requires the current geometry. This assertion still checks the actual rejection predicate.

Current

```ts
ok(/data\.type === "bubble" && demo\?\.puzzle\.type === "bubble" && demo\.puzzle\.bubbleRev !== BUB_REV_FAST/.test(rules), "Coral Pop: only a bubbleRev 12 demo plays");
```

Proposed

```ts
ok(/data\.type === "bubble" && demo\?\.puzzle\.type === "bubble" && demo\.puzzle\.bubbleRev !== BUB_REV_LAGOON/.test(rules), "Coral Pop: only a bubbleRev 15 demo plays");
```

### `scripts/strategy-demos-check.ts` line 78

The live demo gate requires the current geometry. This assertion still checks the actual rejection predicate.

Current

```ts
ok(/data\.type === "inkbridge" && demo\?\.puzzle\.type === "inkbridge" && demo\.puzzle\.inkRev !== INK_REV_HILLS/.test(rules), "Rainbow Bridge: only an inkRev 15 demo plays");
```

Proposed

```ts
ok(/data\.type === "inkbridge" && demo\?\.puzzle\.type === "inkbridge" && demo\.puzzle\.inkRev !== INK_REV_RIBBON/.test(rules), "Rainbow Bridge: only an inkRev 18 demo plays");
```

### `scripts/arcade-standard/inkbridge.ts` line 14

Add the current proved bank and solver setup without replacing INK_HILLS_DEAL.

Current

```ts
import { INK_HILLS_DEAL } from "../../src/lib/duel/inkHillsDeal.server";
```

Proposed

```ts
import { INK_HILLS_DEAL } from "../../src/lib/duel/inkHillsDeal.server";
import { visualDeals } from "../../src/lib/duel/strategyDeals.server";
import { INK_REV_RIBBON, INK_REV_SKY, INK_V18_STD, prepareSkyOracle } from "../../src/lib/arcade/inkBridge";
```

### `scripts/arcade-standard/inkbridge.ts` line 20

Run the current gameplay cases on live geometry and keep the D6 game for its historical replay cases.

Current

```ts
const game = inkBridgeGameFor(INK_REV_D6); // Changed with Joe's approval, 27 Nov 2026 (D6): rooms deal inkRev 16 (inkRev 15's world on each level's own figures)
```

Proposed

```ts
const game = inkBridgeGameFor(INK_REV_D6); // Changed with Joe's approval, 27 Nov 2026 (D6): rooms deal inkRev 16 (inkRev 15's world on each level's own figures)
const current = inkBridgeGameFor(INK_REV_RIBBON);
```

### `scripts/arcade-standard/inkbridge.ts` line 23

Parameterise the replay without changing the historical default.

Current

```ts
function replayed(seed: number, events: { t: number; k: number; a: number; b: number; c: number; d: number }[]): number {
```

Proposed

```ts
function replayed(seed: number, events: { t: number; k: number; a: number; b: number; c: number; d: number }[], rev = INK_REV_D6): number {
  const game = inkBridgeGameFor(rev);
```

### `scripts/arcade-standard/inkbridge.ts` line 32

Match the replay version to the selected sim and reject a flagged or divergent score.

Current

```ts
  return replayInkBridgeRun(seed, raw, INK_REV_D6).score;
```

Proposed

```ts
  const result = replayInkBridgeRun(seed, raw, rev);
  return !result.flagged && result.score === game.score(s) ? result.score : -1;
```

### `scripts/arcade-standard/inkbridge.ts` line 44

Check revision 18 against its immediate predecessor 17 and the actual 18 spec.

Current

```ts
  rev: INK_REV_D6,
```

Proposed

```ts
  rev: INK_REV_RIBBON,
```

### `scripts/arcade-standard/inkbridge.ts` line 45

Check revision 18 against its immediate predecessor 17 and the actual 18 spec.

Current

```ts
  before: INK_REV_HILLS,
```

Proposed

```ts
  before: INK_REV_SKY,
```

### `scripts/arcade-standard/inkbridge.ts` line 46

Check revision 18 against its immediate predecessor 17 and the actual 18 spec.

Current

```ts
  parts: INK_V16_STD.parts,
```

Proposed

```ts
  parts: INK_V18_STD.parts,
```

### `scripts/arcade-standard/inkbridge.ts` line 47

Check revision 18 against its immediate predecessor 17 and the actual 18 spec.

Current

```ts
  spec: INK_V16_STD,
```

Proposed

```ts
  spec: INK_V18_STD,
```

### `scripts/arcade-standard/inkbridge.ts` line 54

Add three live Normal oracle seeds and their server replay results after the three historical runs, keeping the built state below.

Current

```ts
    const s = game.init(roomSeed(3)) as InkState;
```

Proposed

```ts
    for (const n of [0, 7, 19]) {
      const seed = visualDeals.inkbridge.normal[n]!;
      prepareSkyOracle(seed, null, INK_REV_RIBBON);
      const o = inkOracleRun(seed, INK_REV_RIBBON);
      runs.push({ label: `inkRev 18 oracle seed ${seed} (${o.levels} levels, server replay)`, score: o.replayed === o.score ? o.replayed : -1, parts: partsOf(o.state) });
    }
    const s = game.init(roomSeed(3)) as InkState;
```

### `scripts/arcade-standard/inkbridge.ts` line 57

Also test the built perfect state on the current revision.

Current

```ts
    return runs;
```

Proposed

```ts
    const liveFull = { ...full, rev: INK_REV_RIBBON, list: current.init(visualDeals.inkbridge.normal[3]!).list };
    runs.push({ label: "inkRev 18 built state", score: current.score(liveFull), parts: partsOf(liveFull) });
    return runs;
```

### `scripts/arcade-standard/inkbridge.ts` line 59

Keep the original cases and exercise the same input condition on live seeds too.

Current

```ts
  played: () => [0, 1].map((n) => {
```

Proposed

```ts
  played: () => [INK_REV_D6, INK_REV_RIBBON].flatMap(rev => [0, 1].map((n) => {
```

### `scripts/arcade-standard/inkbridge.ts` line 63

Keep the original cases and exercise the same input condition on live seeds too.

Current

```ts
  idle: () => [0, 1].map((n) => ({ label: `seed ${roomSeed(n)}: no input`, score: replayed(roomSeed(n), []) })),
```

Proposed

```ts
  idle: () => [INK_REV_D6, INK_REV_RIBBON].flatMap(rev => [0, 1].map(n => {
    const seed = rev === INK_REV_D6 ? roomSeed(n) : visualDeals.inkbridge.normal[n]!;
    return { label: `inkRev ${rev} seed ${seed}: no input`, score: replayed(seed, [], rev) };
  })),
```

### `scripts/arcade-standard/inkbridge.ts` line 60

Select the matching seed bank.

Current

```ts
    const seed = roomSeed(n);
```

Proposed

```ts
    const seed = rev === INK_REV_D6 ? roomSeed(n) : visualDeals.inkbridge.normal[n]!;
```

### `scripts/arcade-standard/inkbridge.ts` line 61

Carry the actual version into replay.

Current

```ts
    return { label: `seed ${seed}: one stroke point, never released`, score: replayed(seed, [{ t: 30, k: INK_INPUT_STROKE, a: 100, b: 100, c: 1, d: 0 }]) };
```

Proposed

```ts
    return { label: `seed ${seed}: one stroke point, never released`, score: replayed(seed, [{ t: 30, k: INK_INPUT_STROKE, a: 100, b: 100, c: 1, d: 0 }], rev) };
```

### `scripts/arcade-standard/inkbridge.ts` line 62

Close both maps.

Current

```ts
  }),
```

Proposed

```ts
  })),
```

### `scripts/arcade-self-replay-check.ts` line 248

Import the current deals alongside the original bank. No index changes.

Current

```ts
import { strategySeed } from "../src/lib/duel/strategyDeals.server";
```

Proposed

```ts
import { strategySeed, visualDeals } from "../src/lib/duel/strategyDeals.server";
```

### `scripts/arcade-self-replay-check.ts` line 1445

Append these two entries after the current final case, preserving every existing entry and its position. This awaits approval and is separate from the passing unmodified four-shard run.

Current

```ts
  { key: "ink/sky", game: inkBridgeGameFor(17), seedFor: n => strategySeed("inkbridge", null, n), checkpoint: inkCheckpoint, mode: "events", rate: 400, encode: encodeInkBridgeRun, replay: (seed: number, raw: string) => replayInkBridgeRun(seed, raw, 17) },
```

Proposed

```ts
  { key: "ink/sky", game: inkBridgeGameFor(17), seedFor: n => strategySeed("inkbridge", null, n), checkpoint: inkCheckpoint, mode: "events", rate: 400, encode: encodeInkBridgeRun, replay: (seed: number, raw: string) => replayInkBridgeRun(seed, raw, 17) },
  { key: "bubble/lagoon", game: bubbleGameFor(15), seedFor: n => strategySeed("bubble", null, n, visualDeals), checkpoint: bubCheckpoint, mode: "events", rate: 15, encode: encodeBubbleRun, replay: (seed: number, raw: string) => replayBubbleRun(seed, raw, 15) },
  { key: "ink/ribbon", game: inkBridgeGameFor(18), seedFor: n => strategySeed("inkbridge", null, n, visualDeals), checkpoint: inkCheckpoint, mode: "events", rate: 400, encode: encodeInkBridgeRun, replay: (seed: number, raw: string) => replayInkBridgeRun(seed, raw, 18) },
```

## Unresolved compatibility policy

The Overcharge gate assertions require both historical demos to play today. Current play uses a different launcher, danger line and trajectory. A generation pin cannot make the live gate accept those older recordings. Simulating acceptance, editing the stored log or reversing the expectation would change what these assertions guarantee. The historical demo check verifies exact generation and scoring independently. It does not clear these failures.

### `scripts/overcharge-o3-check.ts` line 303

Requires an explicit decision about live playback of historical demos.

Current

```ts
  ok(acceptIntroDemo(c.type, demo(c.before)) !== null, `${T}: a demo recorded on ${c.field} ${c.before} still plays`);
```

**No change proposed.**

### `scripts/overcharge-o3-check.ts` line 304

Requires an explicit decision about live playback of historical demos.

Current

```ts
  ok(acceptIntroDemo(c.type, demo(c.rev)) !== null, `${T}: a demo recorded on ${c.field} ${c.rev} plays`);
```

**No change proposed.**
