# Regions (`fillomino`), Logic

## Where the copies came from

### look/

- Branch: `codex/logic-round-one-dec`
- Commit: `b2dde1df5bb0f42d2385b7cda3a052ff16b9b9c9`
- Original path: `docs/design/mockups-dec-2026/logic/round-7/fillomino/`
- Copied (2):
  - `look/comparison.png` from `comparison.png`
  - `look/mid-play.png` from `mid-play.png`

### finish/

- Branch: `codex/logic-finishes-one-dec`
- Commit: `beb93d194620149323e2c6b1f289d07ddb5066eb`
- Original path: `docs/design/mockups-dec-2026/finishes/logic/final-2/fillomino/`
- Copied (1):
  - `finish/finishes.png` from `finishes.png`

### box/

- Branch: `codex/logic-finishes-one-dec`
- Commit: `beb93d194620149323e2c6b1f289d07ddb5066eb`
- Original path: `docs/design/mockups-dec-2026/finishes/logic/performance-box/fillomino/`
- Copied (1):
  - `box/performance.png` from `performance.png`

## Notes from the packing session (not part of the block)

- **Count:** `look/` was drawn before round 9 and shows no count. See `../_shared/count-overview-logic/logic.png` for the count line (bold white, no pill).
- **Look:** some sheets in `look/` put a Before column beside an After column. Build the After.

## The block from `docs/build-dec-2026/puzzle-finals.md`, word for word

The rules for every puzzle at the top of that file apply too.

### fillomino = Regions
- Look: PR 793, branch `codex/logic-round-one-dec` @ b2dde1df, `docs/design/mockups-dec-2026/logic/round-7/fillomino/`
- Win and loss: PR 840, branch `codex/logic-finishes-one-dec` @ beb93d19, `docs/design/mockups-dec-2026/finishes/logic/final-2/fillomino/`
- Box: PR 840, branch `codex/logic-finishes-one-dec` @ beb93d19, `docs/design/mockups-dec-2026/finishes/logic/performance-box/fillomino/`
- The finish and box were drawn before the last look changes (count, background, square cells). Where they differ from the look, the LOOK wins; keep the finish idea.
- Rules, level sizes and controls in the code match the picture. Build the look only.
- OUT OF DATE IN THE PICTURE: the Easy board has tall cells. Build square cells on a game background (Joe, 24 Dec).
- Use the round 7 region colours (the gentler set); no dashes under given numbers.
