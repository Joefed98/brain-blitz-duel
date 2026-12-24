# Island Link (`bridges`), Logic

## Where the copies came from

### look/

- Branch: `codex/logic-round-one-dec`
- Commit: `b2dde1df5bb0f42d2385b7cda3a052ff16b9b9c9`
- Original path: `docs/design/mockups-dec-2026/logic/play-fixes/bridges/`
- Copied (1):
  - `look/mid-play.png` from `mid-play.png`

### finish/

- Branch: `codex/logic-finishes-one-dec`
- Commit: `beb93d194620149323e2c6b1f289d07ddb5066eb`
- Original path: `docs/design/mockups-dec-2026/finishes/logic/final-2/bridges/`
- Copied (1):
  - `finish/finishes.png` from `finishes.png`

### finish/loss-from-final/ (added by the packing session)

- Branch: `codex/logic-finishes-one-dec`
- Commit: `beb93d194620149323e2c6b1f289d07ddb5066eb`
- Original path: `docs/design/mockups-dec-2026/finishes/logic/final/bridges/`
- Copied (1):
  - `finish/loss-from-final/finishes.png` from `finishes.png`

### box/

- Branch: `codex/logic-finishes-one-dec`
- Commit: `beb93d194620149323e2c6b1f289d07ddb5066eb`
- Original path: `docs/design/mockups-dec-2026/finishes/logic/performance-box/bridges/`
- Copied (1):
  - `box/performance.png` from `performance.png`

## Notes from the packing session (not part of the block)

- **Finish:** the folder the block names (`final-2/`) redid the WIN only: `finish/finishes.png` shows the previous win and the new win, and no loss. Build the win from the rows marked New (or Revised) win. Build the loss from the LOSS rows of `finish/loss-from-final/finishes.png`; ignore the win rows there. This is the packing session's reading of the two folders, not something the block says.
- **Count:** `look/` was drawn before round 9 and shows no count. See `../_shared/count-overview-logic/logic.png` for the count line (bold white, no pill).

## The block from `docs/build-dec-2026/puzzle-finals.md`, word for word

The rules for every puzzle at the top of that file apply too.

### bridges = Island Link
- Look: PR 793, branch `codex/logic-round-one-dec` @ b2dde1df, `docs/design/mockups-dec-2026/logic/play-fixes/bridges/`
- Win and loss: PR 840, branch `codex/logic-finishes-one-dec` @ beb93d19, `docs/design/mockups-dec-2026/finishes/logic/final-2/bridges/`
- Box: PR 840, branch `codex/logic-finishes-one-dec` @ beb93d19, `docs/design/mockups-dec-2026/finishes/logic/performance-box/bridges/`
- The finish and box were drawn before the last look changes (count, background, square cells). Where they differ from the look, the LOOK wins; keep the finish idea.
- Rules, level sizes and controls in the code match the picture. Build the look only.
- A finished island changes colour. NO tick (code draws one: remove).
