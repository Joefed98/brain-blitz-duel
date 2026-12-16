# Logic redesign build (Dec 2026)

**[Merge Captain handover and final comparisons](final-sizing.md)** · [Round 4](round-4.md) · [Previous review](round-3.md) · [Verification and pending approvals](round-3-checks.md) · [Shared observations](shared-observations.md)

The build of Joe's agreed Logic picks (14 Dec 2026). The reference is the Logic gallery, draft PR 721
(`docs/mockups/logic-galleries/` on `claude/logic-gallery-dec-2026`): round 3 for Lamplighter, Loopline, Minefield,
Shikaku and Mosaic, round 2 for the other nine.

Base: the foundations batch (draft PR 729), which brings the puzzle frame (PR 727: the centred board,
`useFrameFigure`, `useBoardFinish`) and the 3D engine (PR 726).

## Games and stamps

| Game | Id | Pick | New stamp |
|---|---|---|---|
| Shikaku | `shikaku` | Cards on today's pale grid; Easy turned the long way up (display only) | No |
| Colour Flood | `flood` | Liquid paint; cells at least 34 px, boards 10 wide growing taller | Yes |
| Mosaic | `nonogram` | Glossy tiles; the board grows; a full-colour picture on a win | No |
| Lamplighter | `lightup` | Walls, dark floor, crisp lit floor | No |
| Tents and Trees | `tents` | Campsite | No |
| Island Link | `bridges` | Sea and wooden bridges; gold Joulz cars on a win | No |
| Loopline | `fences` | Neon wire; the board grows | No |
| Regions | `fillomino` | Every region size given at least once | Yes |
| Trail | `trail` | Glowing path over basalt stones | No |
| Polypotions | `tubes` | Glass flasks | No |
| Safe Cracker | `safe` | 3D vault; the Expert dial strip kept on screen | No |
| Minefield | `minesweeper` | The board fills the space; a big Reveal / Flag toggle | No |
| Hanoi | `tower` | Scattered start, gold target post, 4 posts | Yes |
| Box Six | `sudoku` | Killer Sudoku | Yes |

Every game: the board centred and growing with the level, the one big figure through `useFrameFigure`, its own win and
loss through `useBoardFinish`, a sound and a small effect per action, a small shake on a mistake (none under reduced
motion), particles on a win, number pads with only the digits the deal uses, no text cut with "…", nothing under 11 px.

## Review frames

```bash
bun scripts/shots/logic-redesign-shots.ts --out=<dir> --tag=today|after [games…]
```

```bash
python3 -I scripts/shots/logic-redesign-sheet.py <today dir> <after dir> <out dir> [games…]
```

Today's frames are drawn from the base (f2d73cc2) in a separate worktree. Sheets are in
`screenshots/redesign-logic-dec-2026/`.

## Progress

Each game is one commit; the PR body lists each game's head, sheet, stamps and checks.
