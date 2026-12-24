# Box Six (`sudoku`), Logic

## Where the copies came from

### look/

- Branch: `codex/logic-round-one-dec`
- Commit: `b2dde1df5bb0f42d2385b7cda3a052ff16b9b9c9`
- Original path: `docs/design/mockups-dec-2026/logic/play-fixes/sudoku/`
- Copied (1):
  - `look/mid-play.png` from `mid-play.png`

### finish/

- Branch: `codex/logic-finishes-dec-session-2`
- Commit: `07622c7b722fe5e1a0397e8726864e55dd8a12ea`
- Original path: `docs/design/mockups-dec-2026/finishes/logic/final-2/sudoku/`
- Copied (1):
  - `finish/finishes.png` from `finishes.png`

### finish/loss-from-final/ (added by the packing session)

- Branch: `codex/logic-finishes-dec-session-2`
- Commit: `07622c7b722fe5e1a0397e8726864e55dd8a12ea`
- Original path: `docs/design/mockups-dec-2026/finishes/logic/final/sudoku/`
- Copied (1):
  - `finish/loss-from-final/finishes.png` from `finishes.png`

### box/

- Branch: `codex/logic-finishes-dec-session-2`
- Commit: `07622c7b722fe5e1a0397e8726864e55dd8a12ea`
- Original path: `docs/design/mockups-dec-2026/finishes/logic/performance-box/sudoku/`
- Copied (1):
  - `box/performance.png` from `performance.png`

## Notes from the packing session (not part of the block)

- **Finish:** the folder the block names (`final-2/`) redid the WIN only: `finish/finishes.png` shows the previous win and the new win, and no loss. Build the win from the rows marked New (or Revised) win. Build the loss from the LOSS rows of `finish/loss-from-final/finishes.png`; ignore the win rows there. This is the packing session's reading of the two folders, not something the block says.
- **Count:** `look/` was drawn before round 9 and still shows the count in a pill. Build rule 2: bold white text, no pill, as in `../_shared/count-overview-logic/logic.png`.

## The block from `docs/build-dec-2026/puzzle-finals.md`, word for word

The rules for every puzzle at the top of that file apply too.

### sudoku = Box Six
- Look: PR 793, branch `codex/logic-round-one-dec` @ b2dde1df, `docs/design/mockups-dec-2026/logic/play-fixes/sudoku/`
- Win and loss: PR 841, branch `codex/logic-finishes-dec-session-2` @ 07622c7b, `docs/design/mockups-dec-2026/finishes/logic/final-2/sudoku/`
- Box: PR 841, branch `codex/logic-finishes-dec-session-2` @ 07622c7b, `docs/design/mockups-dec-2026/finishes/logic/performance-box/sudoku/`
- The finish and box were drawn before the last look changes (count, background, square cells). Where they differ from the look, the LOOK wins; keep the finish idea.
- Rules, level sizes and controls in the code match the picture. Build the look only.
- NO gold tick on a finished cage (code draws one: remove). sudoku page line to correct if it asks for a tick.
