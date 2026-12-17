# Step 1 of the second half (17 Dec 2026): today beside the signed mockup

Today's first-half stage, on this branch after merging main (with the Codex release #750), beside the gallery Joe
signed off on 14 Dec 2026, at 375×667 and 390×844. Nothing under `src/` changed for this.

- `<game>-sheet-<size>.png`: every state on one sheet. `<game>-<state>-<size>.png`: one pair. `raw/`: the single frames.
- Today's stage is unregistered, so it has no game frame (header, figure, controls) and no finish yet: a "win" is the
  board once the goal is met, a "loss" is the board at the end (Crowns, Common Ground) or a wrong pick (Three Cups).
- Rebuild: `bun scripts/shots/step1-sheets.ts --attention=<checkout of claude/attention-gallery-dec-2026>`.
