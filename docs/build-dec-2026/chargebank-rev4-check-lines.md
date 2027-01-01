# Charge & Bank `bankRev` 4: the check lines that changed (1 Jan 2027)

Every line below only follows the new stamp, which Joe approved in the brief. No limit is loosened, no assertion is removed and no fixture of an
older stamp is recorded again. bankRev 3's entry on the scoring standard keeps its assertions: `chargebank4-legacy-check` runs them now.

## `scripts/action-feel-check.ts`

Still proves bankRev 3's own deal, which is now asked for by its era.

```diff
- const deal = () => generatePuzzle(g.type as never, (level === "normal" ? undefined : { level }) as never) as unknown as Record<string, number>;
+ const deal = () => generatePuzzle(g.type as never, (level === "normal" ? undefined : { level }) as never, g.type === "chargebank" ? { pins: ["chargebankPreCatch"] } : undefined) as unknown as Record<string, number>;
```

## `scripts/arcade-standard-check.ts`

```diff
- { type: "chargebank", field: "bankRev", rev: 3, batch: "Joulz" },
+ { type: "chargebank", field: "bankRev", rev: 4, batch: "Joulz" },
```

## `scripts/arcade-standard/chargebank.ts`

The dealt entry is bankRev 4's; the one it replaces is kept under another name.

```diff
- export const entry: StdEntry = {   // bankRev 3
+ export const entryV3: StdEntry = { // bankRev 3, unchanged, run by chargebank4-legacy-check
+ export const entry: StdEntry = {   // bankRev 4: the same assertions on the new stamp's state and target
```

## `scripts/chargebank2-check.ts`

```diff
- ok(BANK_REV_DEALT === BANK_REV_BEAT, "deal: new rounds are dealt on bankRev 3");
+ ok(BANK_REV_DEALT === BANK_REV_CATCH && BANK_REV_BEAT === 3, "deal: new rounds are dealt on bankRev 4, after bankRev 3");
```

```diff
- ... && chargebankDealOf({ type: "chargebank", seed: 5, bankRev: 4 }) === null, "deal: bankRev 1 rounds still open, an unknown stamp does not");
+ ... && chargebankDealOf({ type: "chargebank", seed: 5, bankRev: 5 }) === null, "deal: bankRev 1 rounds still open, an unknown stamp does not");
```

## `scripts/deal-identity-check.ts` and `scripts/deal-identity-lib.ts`

```diff
- ok(names.size === 236, `236 era switches (${names.size})`);
+ ok(names.size === 237, `237 era switches (${names.size})`);
```

`POST_RECORDING_PINS` gains `"chargebankPreCatch"` at its end.

## `scripts/haptics-check.tsx`

The new stamp's sounds are their own, with a success (a catch or a last-moment bank) and an impact (a wipe), as the older stamps' have.

```diff
- const FEEL = { success: 35, error: 16, impact: 60, tick: 10, go: 2, celebrate: 9 };
+ const FEEL = { success: 36, error: 16, impact: 61, tick: 10, go: 2, celebrate: 9 };
```

## Added, with nothing taken away

- `scripts/arcade-self-replay-check.ts`: `chargebank/v4-easy`, `-normal`, `-hard` and `-expert`, last in the list.
- `scripts/fixtures/replay-runs.json`: one bankRev 4 run at the end of `runs` (`scripts/chargebank4-replay-entry.ts`); every stored run is unchanged.
- `scripts/fixtures/staged-demos/chargebank.json`: the intro demo recorded again on bankRev 4 (a demo plays only on the stamp rooms deal).
- New: `chargebank4-check`, `chargebank4-legacy-check`, and their fixtures.
