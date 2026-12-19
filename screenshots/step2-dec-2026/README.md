# Step 2 (18 Dec 2026): Crowns and Common Ground built, beside the signed mockups

The registered games playing in the real puzzle frame (Practice route, real taps, headless Chromium), beside the
galleries Joe signed off on 14 Dec 2026 (Crowns: the Crowns gallery on #692; Common Ground: round 2 of the Attention
gallery #719), at 375×667 and 390×844.

- `<game>-sheet-<size>.png`: every state on one sheet. `<game>-<state>-<size>.png`: one pair.
- The single frames (`raw/`) are not kept in git; the tool writes them again.
- Rebuild: `bun scripts/shots/step2-sheets.ts --attention=<checkout of claude/attention-gallery-dec-2026> [crowns|common-ground]`.
