# Pattern checks awaiting review

These are observations and proposed diffs only. No existing assertion, fixture or earlier proposal changed. The patches were checked for applicability with `git apply --check`. They have not been applied or executed as revised tests.

## Scoped runs on the proposed build

TypeScript passed with `tsc --noEmit`. The [measurement log](pattern-geometry-measurements.json) includes the board and finish bounds.

The independent pattern-redesign-gravity-browser-check passed all cases. The first warm-up request preceded server readiness. The subsequent runs sent identical 13-tilt answers from 3D swipes, 2D buttons and 2D swipes. Server replay cleared every board. All 14 3D samples rendered. The disabled switch skipped the 3D bundle. Reduced motion, battery saver, unavailable WebGL and lost context all selected the fallback. There were no page errors.

| Existing check | Result | Outstanding expectations |
| --- | --- | --- |
| pattern-redesign-flow-check | 159 passed | None |
| pattern-redesign-blockparty-check | 66 passed, 1 failed | Direct frame figure call |
| pattern-redesign-laser-check | 48 passed, 2 failed | Direct frame figure call and the former conditional that omitted the gem status |
| pattern-redesign-iceslide-check | 41 passed, 2 failed | Old stamp list and the former Moves figure |
| pattern-redesign-unblock-check | 6,485 passed, 3 failed | Mutation observer, prohibition on a local finish handler and direct frame figure call |
| pattern-redesign-gravity-check | 6 failed | Byte equality across the clock revision, three sizes, former Moves figure and the 2D fallback observer |
| pattern-redesign-push-check | 650 passed, 17 failed | 16 comparisons omit the clock field. The other check expects the Undo sentence in a board-only example. The live help explains both Undo cost and Reset retention. |

The [geometry and presentation diff](pattern-geometry-checks.patch) gives the exact before and after lines for the counters, gem display, Heave help, sizing and both board lights. It supersedes the earlier Topsy cells patch. The new desktop expectations keep the existing 44 px target and 84% floor. The phone cases keep the height bound. The geometry diff does not cover stamp or demo assertions.

The [separate timing and demonstration diff](pattern-final-checks.patch) covers the remaining stamp comparisons and preserves the archived demo comparisons alongside current examples. The [previous verification](pattern-final.md) recorded two failures in pattern-overhaul-demos-check and 34 in pattern-demos-check with local PostgreSQL (18 offline). Those suites were not rerun in this pass. The separate intro-wide run was incomplete. No new demo or history changes are proposed here.

Two inherited review items remain unverified in this pass, the [era count](pattern-era-count-check-diffs.patch) and [phone gap](pattern-phone-gap-check-diffs.patch). Their historical comments do not constitute approval. Recheck whether the phone gap proposal is still necessary with counters above the board. No full suite was run.
