# Supplementary TypeScript review

The expanded scripts probe on the installed files reproduced the following 15 diagnostics. This is separate from the release app tsconfig, which passed after installation. Bun executes the scripts directly. An expanded strict typecheck would block on all 15.

* Inspect WordSlide first. Joining an absent words array can throw when that helper receives such a deal. Check stored grid-only shapes. Push only maps cardinal opposites and could return undefined for X or Y. Confirm the walk only hands it cardinal moves.
* The Trail spam walker sometimes returns the count from array push. Its callers use the accumulated array. The duplicate puzzleLevel import may block other compilers. Bun loaded the scoring graph successfully.
* The Swing cast warrants a shape check before relying on limits. The remaining index access and optional-property diagnostics concern static typing. No demonstrated release crash from these diagnostics. No suppressions proposed.

```text
scripts/action-demos-lib.ts(207,18): error TS4111: Property 'inputs' comes from an index signature, so it must be accessed with ['inputs'].
scripts/action-demos-lib.ts(207,48): error TS4111: Property 'inputs' comes from an index signature, so it must be accessed with ['inputs'].
scripts/action-demos-lib.ts(211,18): error TS4111: Property 'inputs' comes from an index signature, so it must be accessed with ['inputs'].
scripts/action-demos-lib.ts(211,48): error TS4111: Property 'inputs' comes from an index signature, so it must be accessed with ['inputs'].
scripts/arcade-skill-bands/bots/cross.ts(74,44): error TS4111: Property 'CROSS_ELITE_CUSHION' comes from an index signature, so it must be accessed with ['CROSS_ELITE_CUSHION'].
scripts/arcade-skill-bands/bots/swingRework.ts(45,28): error TS2352: Conversion of type 'Human' to type '{ limits?: boolean; }' may be a mistake because neither type sufficiently overlaps with the other. If this was intentional, convert the expression to 'unknown' first.
scripts/arcade-skill-bands/games.ts(8,10): error TS2300: Duplicate identifier 'puzzleLevel'.
scripts/arcade-skill-bands/games.ts(11,10): error TS2300: Duplicate identifier 'puzzleLevel'.
scripts/arcade-skill-bands/games.ts(224,17): error TS2375: Type '{ type: PuzzleType; live: number; next: number | undefined; seedFor: (n: number) => number; gameFor: (rev: number | null) => ArcadeGame<any, any>; checkpoint: (s: any) => unknown; encode: (run: any) => string; replay: (seed: number, raw: string, rev: number | null) => any; taps: boolean; }' is not assignable to type 'GameSpec' with 'exactOptionalPropertyTypes: true'. Consider adding 'undefined' to the types of the target's properties.
scripts/arcade-standard/entry.ts(95,5): error TS2375: Type '{ fullAt: number; at: (v: number) => any; parts: (state: any) => StdPart[] | null; finishParts: readonly string[] | undefined; }' is not assignable to type '{ fullAt: number; at: (v: number) => any; parts: (state: any) => StdPart[] | null; finishParts?: readonly string[]; }' with 'exactOptionalPropertyTypes: true'. Consider adding 'undefined' to the types of the target's properties.
scripts/arcade-standard/freecell.ts(21,30): error TS4111: Property 'freecell' comes from an index signature, so it must be accessed with ['freecell'].
scripts/arcade-standard/tripeaks.ts(18,30): error TS4111: Property 'tripeaks' comes from an index signature, so it must be accessed with ['tripeaks'].
scripts/puzzle-fairness/kits-logic.ts(273,7): error TS2739: Type '{ U: "D"; D: "U"; L: "R"; R: "L"; }' is missing the following properties from type 'Record<SlideDir, SlideDir>': X, Y
scripts/puzzle-fairness/kits-number.ts(601,18): error TS7030: Not all code paths return a value.
scripts/puzzle-fairness/kits-word.ts(433,41): error TS18048: 'd.words' is possibly 'undefined'.
```
