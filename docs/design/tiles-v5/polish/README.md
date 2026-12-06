# Tile polish (4 Dec 2026, Joe's polish list)

Display only, no stamps. Before (left) / after (right) on the Games page's All view, at Word, Pattern, Retro and
Sports, in `tile-polish-<size>-<theme>.webp` (375×667 and 390×844, dark and light; `bun scripts/shots/tiles-v5-shots.ts
--at=word,pattern,retro,sports` on each tree).

1. **Cue Ball**: the window starts on the felt (top 6) and turns 3° (was 5°, top 4, zoom 0.92), so no wedge of table
   edge shows along the top; the cue ball stays whole.
2. **Roundabout and Strikeout**: tighter windows (Roundabout rows −1–66, was −1–74; Strikeout 13–74, was 10–82), so
   their pieces are drawn larger. Rule C holds: a whole row at the top, nothing readable under the stars.
3. **Tessellate's name**: `TileName` judged "one line" by width alone, so a long one-word name wrapped at its
   `TILE_NAME_BREAKS` point while counted as one line ("TESSEL-LATE", and the same for Roundabout, Cryptogrid,
   Counterweight, Lightbender, Polypotions, Lamplighter and others, on the 132 px shelves and the 104 px grid). It now
   counts the text's line boxes, and a one-word name narrows on one line (Archivo width 112 %, then 100 %, at 80 %, never
   under 10 px) before it takes two. Every name the probe saw that was broken on one line is now whole; Counterweight on
   the 104/109 px tiles takes two lines broken cleanly ("COUNTER-/WEIGHT"), and Mahjong Solitaire on the shelves two
   lines at its space. `names-before.txt` / `names-after.txt`: `bun scripts/shots/tile-name-probe.ts` on each tree.
4. **Rally's motif**: a court seen from above, a paddle at each end, the dashed centre line and the ball; it reads as
   Rally at 16 px and no longer echoes Breaker's paddle.
5. **King of the Hill's avatar** lives in #585 (not on this branch); the change is proposed there.
