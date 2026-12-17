# Strategy · review of all 13 failing checks

**Review only.** No existing assertion or executable file has been edited in this review. Line numbers and complete before blocks refer to [6ca77de00](https://github.com/Joefed98/brain-blitz-duel/tree/6ca77de009965bfdf25a013db43bfd73fb6a6def). The proposals below supersede earlier drafts. No proposed code was installed or used to obtain these results.

[Live revisions](#a-live-revisions) · [Historical generation](#b-historical-generation) · [Behavioural decisions](#c-behavioural-decisions) · [Presentation check](#d-presentation-check)

## Rerun results

Run each name as `bun scripts/<name>.ts`, with the indicated argument after the filename. A failure at an earlier assertion can prevent subsequent coverage. The table reports the observed outcome, without predicting a green run after edits.

| Check | Failed on rerun | Cause | Review |
|---|---:|---|---|
| `arcade-standard-check` | 3 / 6,352 | Coral roster 13 vs 15. Rainbow entry 16 vs generator and live band 18. | A, C |
| `bubble-levels-check` | 9 | Three seeds × three difficulty levels require the rev 13 deal. | B |
| `bubble-rev4-check` | 1 / 107 | Original 12 → 13 succession checked against current rooms. | B |
| `bubble-standard-check` | 1 / 106 | Same historical Overcharge requirement. | B |
| `d6-strategy-levels-check` | 16 / 248 | Four D6 deals per difficulty generated on live inkRev 18. | B |
| `ink-v11-check` | 1 / 270 | Live band still expected at 16. | A |
| `ink-v13-check` | 1 / 80 | Same live band expectation. Keep the curve and strict revision. | A |
| `ink-v14-check` | 2 / 51 | Unpinned generator and live band expected at 16. | A |
| `ink-x200-check` | 1 / 581 | Live band expected at 16. Historical oracle checks still pass. | A |
| `overcharge-o3-check bubble` | 8 / 101 | Four comparisons of 13 against 12, two current registry checks and two conflicting eligibility requirements. | A, B, C |
| `strategy-demos-check` | 7 / 55 | Two signatures, the old Rainbow example, replay score and flag, and two gate source predicates. | A, B, C |
| `strategy-overhaul-check` | **2 / 222** | Historical Coral stamp and BANK source expression at line 207. The Gemstone spark at 395 passes unchanged. | B, D |
| `strategy-redesign-check` | Stops at 81 | Default rooms now return 15 and 18. The proof bank under test is 14 and 17. | B |

The extra BANK failure was absent from the earlier report. The repeated run on the corrected renderer is authoritative. The number of failing scripts is unchanged.

## Demonstration compatibility evidence

**Recommended approach.** Keep the recorded fixture and the historical acceptance test together on the original base. Exercise genuine historical generation and replay on the current tree as a second check. Apply current eligibility only to current players. Keep all three obligations independently required.

| Evidence | Result |
|---|---|
| Base [f2d73cc27](https://github.com/Joefed98/brain-blitz-duel/tree/f2d73cc271d1d49b6712a3d84892215f53ae250d) in an isolated checkout | `overcharge-o3-check bubble` passed 100/100, including the original 303–304. `strategy-demos-check` passed 55/55. Both check sources and the old demo file are byte-identical to the review head. |
| `strategy-historical-demos-check` | PASS. Exact public examples, independently generated room signatures, unflagged scores of 186 and 193. |
| `strategy-intro-replay-check` | PASS. Both bundled rows match their full Normal examples. All 960 intro ticks match direct simulation. Full logs score 190 each with 10/10 and 8/8 checkpoint matches. Accepted live rows retain priority over bundled fallbacks. |
| Independent gate probes | Current Normal bundles accepted. Historical generated Coral 12/13/14 and Rainbow 16/17 puzzle stamps refused. Accepted fallback selected for each refusal. Easy, Hard and Expert variants refused for both games. These are eligibility probes. Historical playback is verified separately. |
| `strategy-visual-check` | PASS. 49 legacy scores and final-state digests, including four Coral 13 runs, plus 239 previous and 175 current perfect proofs. The Normal Coral 13 legacy run scores 152. It is a replay fixture, not a saved intro. |

| Source | Actual signature | Server score |
|---|---|---:|
| Original Coral Pop · `bubblePreOvercharge` | `bubbleRev=12 puzzleScoreRev=3 speedPar=1` | 186 |
| Original Rainbow Bridge · `strategyPreRedesign` | `inkRev=16 puzzleScoreRev=3 speedPar=1` | 193 |
| Current Coral Pop · unpinned | `bubbleRev=15 puzzleScoreRev=3 speedPar=1` | 190 |
| Current Rainbow Bridge · unpinned | `inkRev=18 puzzleScoreRev=3 speedPar=1` | 190 |

The legacy Rainbow log played on 18 diverges at tick 300 and scores 14 flagged. Its correct historical grade remains 193. Historical identity depends on the original generated public puzzle and recording. Preserve the real old generator pins and the exact current registry separately. Keep selection in the order used by the server, filtering the live row with `acceptIntroDemo` before passing it to `pickIntroDemo`. The evidence concerns local code and recorded fixtures. No live database rows were inspected.

## A. Live revisions

These comparisons explicitly concern the unpinned registry, practice stamp or eligibility source. Keep historical generator checks under B. The Rainbow roster and its standard entry must move together. Section C adds live oracle coverage while retaining the old oracle.

### `scripts/arcade-standard-check.ts` line 81

The live roster must match bubbleRev 15.

Before

```ts
  { type: "bubble", field: "bubbleRev", rev: 13, batch: "B" }, // bubbleRev 12 since the Strategy overhaul (15 Nov 2026), Joe's approval (routine consequence); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): bubbleRev 13
```

After

```ts
  { type: "bubble", field: "bubbleRev", rev: 15, batch: "B" }, // bubbleRev 12 since the Strategy overhaul (15 Nov 2026), Joe's approval (routine consequence); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): bubbleRev 13
```

### `scripts/arcade-standard-check.ts` line 101

The live roster must match inkRev 18.

Before

```ts
  { type: "inkbridge", field: "inkRev", rev: 16, batch: "C" }, // Changed with Joe's approval, 27 Nov 2026 (D6): inkRev 16, inkRev 15's world on each level's own figures; inkRev 15 before it, since the Strategy overhaul (15 Nov 2026), Joe's approval (routine consequence)
```

After

```ts
  { type: "inkbridge", field: "inkRev", rev: 18, batch: "C" }, // Changed with Joe's approval, 27 Nov 2026 (D6): inkRev 16, inkRev 15's world on each level's own figures; inkRev 15 before it, since the Strategy overhaul (15 Nov 2026), Joe's approval (routine consequence)
```

### `scripts/ink-v11-check.ts` line 82

Only the live band has moved. Keep historical play, strict revision and any curve checks.

Before

```ts
  ok(playRevOf("inkbridge", generateInkBridge().inkRev) === INK_REV_SPREAD && INK_REV_SPREAD === INK_REV_EXPAND + 1 && /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): LIVE_BANDS lists inkRev 15. */ /* Changed with Joe's approval, 27 Nov 2026 (D6): LIVE_BANDS lists inkRev 16. */ live.rev === INK_REV_D6 && live.strictRev === INK_REV_STRICT, "rooms dealt inkRev 11's play before inkRev 13 (inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 16 (inkRev 15's world on each level's own figures), measured against inkRev 8");
```

After

```ts
  ok(playRevOf("inkbridge", generateInkBridge().inkRev) === INK_REV_SPREAD && INK_REV_SPREAD === INK_REV_EXPAND + 1 && /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): LIVE_BANDS lists inkRev 15. */ /* Changed with Joe's approval, 27 Nov 2026 (D6): LIVE_BANDS lists inkRev 16. */ live.rev === 18 && INK_REV_D6 === 16 && live.strictRev === INK_REV_STRICT, "rooms dealt inkRev 11's play before inkRev 13 (inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 18, measured against inkRev 8");
```

### `scripts/ink-v13-check.ts` line 130

Only the live band has moved. Keep historical play, strict revision and any curve checks.

Before

```ts
  /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): LIVE_BANDS lists inkRev 15. */ /* Changed with Joe's approval, 27 Nov 2026 (D6): LIVE_BANDS lists inkRev 16. */ ok(live.rev === INK_REV_D6 && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(INK_V13_BAND_CURVE), "LIVE_BANDS lists inkRev 16 (inkRev 15's world on each level's own figures) (inkRev 13's parts, ink-v14-check) on inkRev 13's core's straight line (12 a level), still against inkRev 8");
```

After

```ts
  /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul): LIVE_BANDS lists inkRev 15. */ /* Changed with Joe's approval, 27 Nov 2026 (D6): LIVE_BANDS lists inkRev 16. */ ok(live.rev === 18 && INK_REV_D6 === 16 && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(INK_V13_BAND_CURVE), "LIVE_BANDS lists inkRev 18 (inkRev 13's parts, ink-v14-check) on inkRev 13's core's straight line (12 a level), still against inkRev 8");
```

### `scripts/ink-v14-check.ts` line 145

The unpinned room generator now returns 18. Historical checks keep their own pins.

Before

```ts
  ok(generateInkBridge().inkRev === INK_REV_D6, "with inkRev 15's pin off, rooms deal inkRev 16 (D6: inkRev 15's world on each level's own figures)"); // Changed with Joe's approval, 27 Nov 2026 (D6)
```

After

```ts
  ok(generateInkBridge().inkRev === 18 && INK_REV_D6 === 16, "with inkRev 15's pin off, rooms deal inkRev 18"); // Changed with Joe's approval, 27 Nov 2026 (D6)
```

### `scripts/ink-v14-check.ts` line 146

Only the live band has moved. Keep historical play, strict revision and any curve checks.

Before

```ts
  ok(live.rev === INK_REV_D6 && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(INK_V13_BAND_CURVE), "LIVE_BANDS lists inkRev 16 (inkRev 14's parts) on inkRev 13's straight line (12 a level), still against inkRev 8"); // Changed with Joe's approval, 27 Nov 2026 (D6)
```

After

```ts
  ok(live.rev === 18 && INK_REV_D6 === 16 && live.strictRev === INK_REV_STRICT && JSON.stringify(live.curve) === JSON.stringify(INK_V13_BAND_CURVE), "LIVE_BANDS lists inkRev 18 (inkRev 14's parts) on inkRev 13's straight line (12 a level), still against inkRev 8"); // Changed with Joe's approval, 27 Nov 2026 (D6)
```

### `scripts/ink-x200-check.ts` line 125

Only the live band has moved. Keep historical play, strict revision and any curve checks.

Before

```ts
  ok(playRevOf("inkbridge", generateInkBridge().inkRev) === INK_REV_SPREAD && INK_REV_EXPAND === 10 && INK_REV_SPREAD === 11 && /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul) */ /* Changed with Joe's approval, 27 Nov 2026 (D6) */ live.rev === INK_REV_D6 && live.strictRev === INK_REV_STRICT, "rooms dealt inkRev 11's play before inkRev 13 (inkRev 10's world, ink-v11-check; inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 16 (inkRev 15's world on each level's own figures), measured against inkRev 8");
```

After

```ts
  ok(playRevOf("inkbridge", generateInkBridge().inkRev) === INK_REV_SPREAD && INK_REV_EXPAND === 10 && INK_REV_SPREAD === 11 && /* Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Strategy overhaul) */ /* Changed with Joe's approval, 27 Nov 2026 (D6) */ live.rev === 18 && INK_REV_D6 === 16 && live.strictRev === INK_REV_STRICT, "rooms dealt inkRev 11's play before inkRev 13 (inkRev 10's world, ink-v11-check; inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 18, measured against inkRev 8");
```

### `scripts/overcharge-o3-check.ts` lines 211–212

Keep the Overcharge test configuration at 13. Only the live band and practice stamp follow 15. The other games continue to use their own configured revisions.

Before

```ts
  ok(LIVE_BANDS[c.type]?.field === c.field && LIVE_BANDS[c.type]?.rev === c.rev, `${T}: LIVE_BANDS lists ${c.field} ${c.rev}`);
  ok(new RegExp(`${c.field}=${c.rev}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`);
```

After

```ts
  const liveRev = c.type === "bubble" ? 15 : c.rev;
  ok(LIVE_BANDS[c.type]?.field === c.field && LIVE_BANDS[c.type]?.rev === liveRev, `${T}: LIVE_BANDS lists ${c.field} ${liveRev}`);
  ok(new RegExp(`${c.field}=${liveRev}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`);
```

### `scripts/strategy-demos-check.ts` lines 77–78

Retain both source predicates and require the exact named live constants. Pair with the actual selection and replay checks under C. The old substring checks covered earlier versions and did not establish eligibility on their own.

Before

```ts
ok(/data\.type === "bubble" && demo\?\.puzzle\.type === "bubble" && demo\.puzzle\.bubbleRev !== BUB_REV_FAST/.test(rules), "Coral Pop: only a bubbleRev 12 demo plays");
ok(/data\.type === "inkbridge" && demo\?\.puzzle\.type === "inkbridge" && demo\.puzzle\.inkRev !== INK_REV_HILLS/.test(rules), "Rainbow Bridge: only an inkRev 15 demo plays");
```

After

```ts
ok(/data\.type === "bubble" && demo\?\.puzzle\.type === "bubble" && demo\.puzzle\.bubbleRev !== BUB_REV_LAGOON/.test(rules), "Coral Pop: only a bubbleRev 15 demo plays");
ok(/data\.type === "inkbridge" && demo\?\.puzzle\.type === "inkbridge" && demo\.puzzle\.inkRev !== INK_REV_RIBBON/.test(rules), "Rainbow Bridge: only an inkRev 18 demo plays");
```

## B. Historical generation

Keep all existing seed, level, bank, score, identity and progression requirements. Generate their intended era inside the smallest scope. Unpinned current selection is covered by the current proofs and live comparisons. The separate 32-pair generation probe matched all non-revision fields for the eight seeds per difficulty on Coral 12 and 13.
### `scripts/bubble-levels-check.ts` line 84

Generate the original Overcharge deals for the revision 13 difficulty comparison. Leave the clock test live.

Before

```ts
  const deal = (seed: number, level?: "easy" | "normal" | "hard" | "expert") => withSeededRandom(seed, () => generatePuzzle("bubble", level ? { level } : {}));
```

After

```ts
  const deal = (seed: number, level?: "easy" | "normal" | "hard" | "expert") => withSeededRandom(seed, () => generatePuzzle("bubble", level ? { level } : {}, { pins: ["strategyPreRedesign"] }));
```

### `scripts/bubble-rev4-check.ts` line 52

Import the scoped deal helper for the historical generation below.

Before

```ts
import { generateBubble } from "../src/lib/duel/arcade.server";
```

After

```ts
import { generateBubble } from "../src/lib/duel/arcade.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
```

### `scripts/bubble-rev4-check.ts` line 306

Test the original 12 → 13 succession with the historical generator. Keep every revision relationship in the assertion.

Before

```ts
  ok(generateBubble().bubbleRev === BUB_REV_OC && BUB_REV_OC === BUB_REV_FAST + 1, `new rooms stamp bubbleRev ${generateBubble().bubbleRev}`);
```

After

```ts
  const historicalRev = withDealOptions({ pins: ["strategyPreRedesign"] }, () => generateBubble()).bubbleRev;
  ok(historicalRev === BUB_REV_OC && BUB_REV_OC === BUB_REV_FAST + 1, `pre-redesign rooms stamp bubbleRev ${historicalRev}`);
```

### `scripts/bubble-standard-check.ts` line 36

Import the scoped deal helper for the historical generation below.

Before

```ts
import { generateBubble } from "../src/lib/duel/arcade.server";
```

After

```ts
import { generateBubble } from "../src/lib/duel/arcade.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
```

### `scripts/bubble-standard-check.ts` line 79

Test the original 12 → 13 succession with the historical generator. Keep every revision relationship in the assertion.

Before

```ts
ok(generateBubble().bubbleRev === BUB_REV_OC && BUB_REV_OC === BUB_REV_FAST + 1, `rooms deal bubbleRev ${BUB_REV_OC}, bubbleRev ${BUB_REV_FAST}'s play with Overcharge`); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

After

```ts
ok(withDealOptions({ pins: ["strategyPreRedesign"] }, () => generateBubble()).bubbleRev === BUB_REV_OC && BUB_REV_OC === BUB_REV_FAST + 1, `pre-redesign rooms deal bubbleRev ${BUB_REV_OC}, bubbleRev ${BUB_REV_FAST}'s play with Overcharge`);
```

### `scripts/strategy-overhaul-check.ts` line 50

Import the scoped deal helper for the historical generation below.

Before

```ts
import { generateBubble, generateInkBridge } from "../src/lib/duel/arcade.server";
```

After

```ts
import { generateBubble, generateInkBridge } from "../src/lib/duel/arcade.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
```

### `scripts/strategy-overhaul-check.ts` line 75

Test the original 12 → 13 succession with the historical generator. Keep every revision relationship in the assertion.

Before

```ts
  ok(generateBubble().bubbleRev === BUB_REV_OC && BUB_REV_OC === BUB_REV_FAST + 1 && BUB_REV_FAST === BUB_REV_STD + 1, "rooms deal bubbleRev 13, bubbleRev 12's play with Overcharge (12 one above bubbleRev 11)"); // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
```

After

```ts
  ok(withDealOptions({ pins: ["strategyPreRedesign"] }, () => generateBubble()).bubbleRev === BUB_REV_OC && BUB_REV_OC === BUB_REV_FAST + 1 && BUB_REV_FAST === BUB_REV_STD + 1, "pre-redesign rooms deal bubbleRev 13, bubbleRev 12's play with Overcharge (12 one above bubbleRev 11)");
```

### `scripts/d6-strategy-levels-check.ts` line 31

Import the scoped deal helper for the historical generation below.

Before

```ts
import { generatePuzzle } from "../src/lib/duel/generate.server";
```

After

```ts
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
```

### `scripts/d6-strategy-levels-check.ts` line 260

The D6 witnesses and level assertions belong to inkRev 16. The explicit pre-D6 pins elsewhere retain their scope.

Before

```ts
      const p = dealAt("inkbridge", l, n);
```

After

```ts
      const p = withDealOptions({ pins: ["strategyPreRedesign"] }, () => dealAt("inkbridge", l, n));
```

### `scripts/d6-strategy-levels-check.ts` line 288

The D6 witnesses and level assertions belong to inkRev 16. The explicit pre-D6 pins elsewhere retain their scope.

Before

```ts
    const p = dealAt("inkbridge", "normal", n);
```

After

```ts
    const p = withDealOptions({ pins: ["strategyPreRedesign"] }, () => dealAt("inkbridge", "normal", n));
```

### `scripts/overcharge-o3-check.ts` line 202

Compare 13 with the same seed under bubblePreOvercharge on 12. Only Coral Pop needs the additional historical pin.

Before

```ts
      const now = quiet(() => withSeededRandom(9600 + n, () => generatePuzzle(c.type, opts as never))) as unknown as Puzzle;
```

After

```ts
      const now = quiet(() => withSeededRandom(9600 + n, () =>
        generatePuzzle(c.type, opts as never, c.type === "bubble" ? { pins: ["strategyPreRedesign"] } : undefined)
      )) as unknown as Puzzle;
```

### `scripts/strategy-redesign-check.ts` line 80

Use the shipped 14 and 17 banks for these exact seed and revision checks. The older 13 and 16 assertions remain in place.

Before

```ts
    const p = generatePuzzle(type, { level: name as never, bankSeed: 37 });
```

After

```ts
    const p = generatePuzzle(type, { level: name as never, bankSeed: 37 }, { pins: ["strategyPreVisual"] });
```

### `scripts/strategy-demos-check.ts` line 16

Generate an independent historical room deal to compare with the recorded example.

Before

```ts
import { gradeAnswer } from "../src/lib/duel/generate.server";
```

After

```ts
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
```

### `scripts/strategy-demos-check.ts` line 18

Read the version fields directly from the generated object.

Before

```ts
import { dealtSignature } from "../src/lib/duel/dealSignature";
```

After

```ts
import { dealtSignature, stampSignature } from "../src/lib/duel/dealSignature";
```

### `scripts/strategy-demos-check.ts` line 26

The Rainbow Bridge recording uses inkRev 16. Coral Pop keeps bubblePreOvercharge for its bubbleRev 12 recording.

Before

```ts
const OVERCHARGE_DEMO_PIN: Partial<Record<string, DealPin>> = { matchup: "matchupPreOvercharge", bubble: "bubblePreOvercharge", balltrack: "balltrackPreOvercharge" }; // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): Coral Pop's and Ball Tracker's, as Gemstone's
```

After

```ts
const OVERCHARGE_DEMO_PIN: Partial<Record<string, DealPin>> = { inkbridge: "strategyPreRedesign", matchup: "matchupPreOvercharge", bubble: "bubblePreOvercharge", balltrack: "balltrackPreOvercharge" };
```

### `scripts/strategy-demos-check.ts` line 60

Generate the two signatures independently. Use the exact historical signature for the existing per-field loop. The strict equality above prevents the existing play-equivalence fallback from masking a different stamp. Keep the public example, replay grade, flag, length, allowance, Normal difficulty and seed checks intact. The pin at line 26 also fixes the full puzzle used by gradeAnswer.

Before

```ts
  const sig = dealtSignature(demo.type);
```

After

```ts
  let sig = dealtSignature(demo.type);
  if (demo.type === "bubble" || demo.type === "inkbridge") {
    if (!pin) throw new Error(`Missing historical pin for ${demo.type}`);
    const history = generatePuzzle(demo.type, {}, { pins: [pin] });
    const current = generatePuzzle(demo.type);
    const historicalSig = stampSignature(history);
    ok(historicalSig === stampSignature(demo.puzzle), `${demo.type}: exact historical room stamps`);
    ok(historicalSig !== sig, `${demo.type}: the historical and current eras differ`);
    ok(stampSignature(current) === sig, `${demo.type}: live room stamps`);
    ok(stampSignature(exampleDeal(demo.type).pub) === sig, `${demo.type}: live example stamps`);
    ok(demo.score === (demo.type === "bubble" ? 186 : 193), `${demo.type}: original recorded score`);
    sig = historicalSig;
  }
```

## C. Behavioural decisions

### Historical acceptance and current eligibility

**Decision required for the tests.** The exact same synthetic Coral rows cannot both pass and fail today's version gate. A generation pin controls puzzle creation and has no authority over eligibility. Preserve the positive checks on the base and require rejection on the current implementation. Do not silently skip 303–304, accept an old live row, relabel an old recording or substitute a mocked gate.

1. Retain a required historical run from immutable commit `f2d73cc271d1d49b6712a3d84892215f53ae250d`. Run the original `bun scripts/overcharge-o3-check.ts bubble` and `bun scripts/strategy-demos-check.ts` there. The original assertions at 303–304 continue to require both old stamps to play in that implementation. This review ran both in isolation. A permanent historical job is proposed only.
2. Require `strategy-historical-demos-check` and `strategy-visual-check` on the current source, so an old implementation alone cannot hide a regression in today's historical replay. Keep the revision 13 proof under its actual replay contract. The synthetic `1|0||0|` in O3 is only a gate probe.
3. Require `strategy-intro-replay-check` on today's code for actual bundle identity, current selection, grade, checkpoint and tick parity. Keep the original O3 assertions unchanged for every other game. The proposed branch below tests actual acceptance, both old rejections and fallback for Coral. A missing bundled row must itself fail the check. Keep these changes pending until the historical job and the new test semantics are approved together.

The proposal concerns existing checks only. No player-facing changes are requested or needed.
### `scripts/overcharge-o3-check.ts` line 38

Use the real selector and genuine bundled row. The existing demo constructor remains a negative eligibility probe for Coral.

Before

```ts
import { acceptIntroDemo, type IntroDemoRow } from "../src/lib/duel/introDemo.functions";
```

After

```ts
import { acceptIntroDemo, pickIntroDemo, type IntroDemoRow } from "../src/lib/duel/introDemo.functions";
import { bundledIntroDemo } from "../src/lib/duel/bundledDemos";
```

### `scripts/overcharge-o3-check.ts` lines 303–304

This changes the meaning of the current-tree Coral assertions. Keep the historical positives as independently required tests at the immutable base. Without that paired decision leave these lines untouched and report both failures.

Before

```ts
  ok(acceptIntroDemo(c.type, demo(c.before)) !== null, `${T}: a demo recorded on ${c.field} ${c.before} still plays`);
  ok(acceptIntroDemo(c.type, demo(c.rev)) !== null, `${T}: a demo recorded on ${c.field} ${c.rev} plays`);
```

After

```ts
  if (c.type === "bubble") {
    const current = bundledIntroDemo("bubble");
    if (!current || current.puzzle.type !== "bubble") throw new Error("Missing Coral Pop intro");
    ok(current.puzzle.bubbleRev === 15 && acceptIntroDemo("bubble", current) === current, "Coral Pop: current Normal recording accepted");
    const before = acceptIntroDemo("bubble", demo(c.before));
    const overcharge = acceptIntroDemo("bubble", demo(c.rev));
    ok(c.before === 12 && before === null, "Coral Pop: rev 12 refused in the current intro");
    ok(c.rev === 13 && overcharge === null, "Coral Pop: rev 13 refused in the current intro");
    ok(pickIntroDemo("bubble", before, current) === current, "Coral Pop: rev 12 falls back to the current recording");
    ok(pickIntroDemo("bubble", overcharge, current) === current, "Coral Pop: rev 13 falls back to the current recording");
  } else {
    ok(acceptIntroDemo(c.type, demo(c.before)) !== null, `${T}: a demo recorded on ${c.field} ${c.before} still plays`);
    ok(acceptIntroDemo(c.type, demo(c.rev)) !== null, `${T}: a demo recorded on ${c.field} ${c.rev} plays`);
  }
```

### Standard entry and oracle coverage

**Recommendation.** Move the live entry to 18 as a unit with the roster. Keep the D6 oracle seeds at indices 0, 7 and 41, the D6 built state, the D6 one-point logs, no-input cases and all scoring assertions. Retain the historical 15 → 16 relationship explicitly. Add 17 → 18 and current runs. The live layout pack strips solution paths. A real oracle call requires prepareSkyOracle on the same seed and difficulty. The independent public-layout replay check remains required, so the offline oracle cache alone cannot constitute proof. No fixture or score is to be manufactured from the built-state boundary test.
### `scripts/arcade-standard/inkbridge.ts` line 14

Add the current proved bank and solver setup without replacing INK_HILLS_DEAL.

Before

```ts
import { INK_HILLS_DEAL } from "../../src/lib/duel/inkHillsDeal.server";
```

After

```ts
import { INK_HILLS_DEAL } from "../../src/lib/duel/inkHillsDeal.server";
import { visualDeals } from "../../src/lib/duel/strategyDeals.server";
import { INK_REV_RIBBON, INK_REV_SKY, INK_V18_STD, prepareSkyOracle } from "../../src/lib/arcade/inkBridge";
```

### `scripts/arcade-standard/inkbridge.ts` line 20

Run the current gameplay cases on live geometry and keep the D6 game for its historical replay cases.

Before

```ts
const game = inkBridgeGameFor(INK_REV_D6); // Changed with Joe's approval, 27 Nov 2026 (D6): rooms deal inkRev 16 (inkRev 15's world on each level's own figures)
```

After

```ts
const game = inkBridgeGameFor(INK_REV_D6);
const current = inkBridgeGameFor(INK_REV_RIBBON);
```

### `scripts/arcade-standard/inkbridge.ts` line 23

Parameterise the replay without changing the historical default.

Before

```ts
function replayed(seed: number, events: { t: number; k: number; a: number; b: number; c: number; d: number }[]): number {
```

After

```ts
function replayed(seed: number, events: { t: number; k: number; a: number; b: number; c: number; d: number }[], rev: number = INK_REV_D6): number {
  const game = inkBridgeGameFor(rev);
```

### `scripts/arcade-standard/inkbridge.ts` line 32

Match the replay version to the selected sim and reject a flagged or divergent score.

Before

```ts
  return replayInkBridgeRun(seed, raw, INK_REV_D6).score;
```

After

```ts
  const result = replayInkBridgeRun(seed, raw, rev);
  return !result.flagged && result.score === game.score(s) ? result.score : -1;
```

### `scripts/arcade-standard/inkbridge.ts` lines 44–47

The entry must describe the live simulation and use its own score specification. Verify its predecessor 17 and keep the older D6 steps separately in extra.

Before

```ts
  rev: INK_REV_D6,
  before: INK_REV_HILLS,
  parts: INK_V16_STD.parts,
  spec: INK_V16_STD,
```

After

```ts
  rev: INK_REV_RIBBON,
  before: INK_REV_SKY,
  parts: INK_V18_STD.parts,
  spec: INK_V18_STD,
```

### `scripts/arcade-standard/inkbridge.ts` line 54

Add three live Normal oracle seeds and their server replay results after the three historical runs, keeping the built state below.

Before

```ts
    const s = game.init(roomSeed(3)) as InkState;
```

After

```ts
    for (const n of [0, 7, 19]) {
      const seed = visualDeals.inkbridge.normal[n]!;
      prepareSkyOracle(seed, null, INK_REV_RIBBON);
      const o = inkOracleRun(seed, INK_REV_RIBBON);
      runs.push({ label: `inkRev 18 oracle seed ${seed} (${o.levels} levels, server replay)`, score: o.levels === INK_LEVELS && o.replayed === o.score ? o.replayed : -1, parts: partsOf(o.state) });
    }
    const s = game.init(roomSeed(3)) as InkState;
```

### `scripts/arcade-standard/inkbridge.ts` line 57

Mirror the historical built-state boundary using the actual live initial state. Both built states supplement the six oracle runs.

Before

```ts
    return runs;
```

After

```ts
    const live = current.init(visualDeals.inkbridge.normal[3]!) as InkState;
    const liveFull: InkState = {
      ...live, acted: 1, levels: INK_LEVELS, ended: 1, endedTick: 30 * 60, tick: 30 * 60,
      inkPar: 1000 * INK_LEVELS, parLevels: INK_LEVELS, tricks: INK_CLOUD_LEVELS, shamrocks: INK_V13_CLOVERS,
    };
    runs.push({ label: "inkRev 18 built state", score: current.score(liveFull), parts: partsOf(liveFull) });
    return runs;
```

### `scripts/arcade-standard/inkbridge.ts` lines 59–63

Retain the original roomSeed inputs on D6. Add the same two idle runs and two never-released strokes using live Normal bank seeds. Match the simulation and replay revision for every log.

Before

```ts
  played: () => [0, 1].map((n) => {
    const seed = roomSeed(n);
    return { label: `seed ${seed}: one stroke point, never released`, score: replayed(seed, [{ t: 30, k: INK_INPUT_STROKE, a: 100, b: 100, c: 1, d: 0 }]) };
  }),
  idle: () => [0, 1].map((n) => ({ label: `seed ${roomSeed(n)}: no input`, score: replayed(roomSeed(n), []) })),
```

After

```ts
  played: () => [INK_REV_D6, INK_REV_RIBBON].flatMap(rev => [0, 1].map((n) => {
    const seed = rev === INK_REV_D6 ? roomSeed(n) : visualDeals.inkbridge.normal[n]!;
    return { label: `seed ${seed}: one stroke point, never released`, score: replayed(seed, [{ t: 30, k: INK_INPUT_STROKE, a: 100, b: 100, c: 1, d: 0 }], rev) };
  })),
  idle: () => [INK_REV_D6, INK_REV_RIBBON].flatMap(rev => [0, 1].map(n => {
    const seed = rev === INK_REV_D6 ? roomSeed(n) : visualDeals.inkbridge.normal[n]!;
    return { label: `inkRev ${rev} seed ${seed}: no input`, score: replayed(seed, [], rev) };
  })),
```

### `scripts/arcade-standard/inkbridge.ts` line 65

Keep the historical predecessor and specification identity explicitly when the entry metadata moves to 18. The existing par and non-paying stars/silver assertions below remain untouched.

Before

```ts
  extra: (ok) => {
```

After

```ts
  extra: (ok) => {
    ok(INK_REV_D6 === INK_REV_HILLS + 1 && INK_V16_STD.rev === INK_REV_D6 && INK_V16_STD.field === "inkRev", "D6 follows Hills and keeps its original scoring revision");
    ok(JSON.stringify(INK_V16_STD.parts) === JSON.stringify(INK_V18_STD.parts), "D6 and Ribbon retain the same scoring parts");
```

## D. Presentation check

The earlier report showed one failure in strategy-overhaul-check. The current rerun also fails line 207. The historical x coordinate is still used on rev 12. The source now includes a conditional offset because current shot labels sit above the speed multiplier. [Before, corrected tick 477 and ordinary play](intros/coral-bank.png) show both viewports. The original expression no longer exists as a continuous substring.

**Recommendation.** Keep the historical assertion's 400-character scope and exact offset, plus require the current branch, multiplier placement and held state. Retain the existing screenshot evidence. A future rendered bounds check would be stronger against font changes. No renderer edit is proposed. Gemstone's spark assertion at line 395 remains unchanged.
### `scripts/strategy-overhaul-check.ts` line 207

Check the actual conditional layout, preserving the legacy side and vertical offsets while adding the separate speed row. This is a proposed source-level check. The capture evidence independently verifies the rendered spacing.

Before

```ts
  ok(/if \(state\?\.fast\)[\s\S]{0,400}BUB_SHOOTER_X \+ side \* 104/.test(coral), "Coral Pop's BANK, COMBO and TREASURE words sit beside the gun on bubbleRev 12");
```

After

```ts
  ok(/if \(state\?\.fast\)[\s\S]{0,400}BUB_SHOOTER_X \+ \(aboveSpeed \? LAGOON_SPEED_X : side \* 104\)/.test(coral)
    && /const side = gold \? 1 : -1;/.test(coral)
    && /const aboveSpeed = state\.danger && !gold;/.test(coral)
    && /bubShooterY\(state\) \+ \(aboveSpeed \? -25 : 4\)/.test(coral)
    && /born, gold, held: true/.test(coral), "Coral Pop: rev 12 keeps the held offsets and current shot feedback sits above speed");
  ok(/const LAGOON_SPEED_X = -109;/.test(coral)
    && /ctx\.fillText\(speed, LAGOON_SPEED_X, 5\)/.test(coral), "Coral Pop: speed and shot feedback share a column with separate rows");
```

## Review boundary

The only previously authorised self-replay additions are already present at indices 368 and 369. No new self-replay edits appear here. These proposals do not edit assertions for unrelated games. Keep all 13 checks visible until reviewed. After approval, run the historical and current suites separately and report every failure, including any assertion reached for the first time after the line 81 stop.
