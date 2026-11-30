# Check lines this build changes

**Approved by Joe, 30 Nov 2026 (the proposal branch `claude/frame-2a-pr6-check-proposals`, 24b5f314, approved as written) and folded into this PR**: the three files below carry the changes, every changed line marked "Changed with Joe's approval, 30 Nov 2026". The tables are the before and after as proposed. Lane C's four `feel-*-check` lines and `room-rounds-check` pass unchanged: they use fixed boxes standing in for a 60 px header (`feel-*`) and a source match on the route's `label=` prop (`room-rounds-check` line 118, which the route still passes), so neither is touched. The stripe and dot changes alter no line outside lane A's own score-bug-check (below); the intro's `.game-frame-dot` (theme-check line 638) is lane B's and unchanged.

## 1. `scripts/safe-area-screens-check.tsx` (room play-header cases; 6 cases × 6 sizes; one section, 4 lines + comments)

Why it fails today: the live round's header is 52 px, has no "Round n of N" context line, and the arena and goal line start 52 px down.

| Line (main) | Before | After |
|---|---|---|
| 545 header size | `!near(g.header.h, 60) … want 60px at y ${top}` | `!near(g.header.h, 52) … want 52px at y ${top}` |
| 554 context | `!F.context \|\| !F.context.text.endsWith(want) \|\| F.context.cut` → fails `context reads …: want it to end "Round n of N"` (or "FINAL ROUND") | `if (F.context)` fails (the live header draws no context line), and `c.round >= c.rounds !== F.finalTag` fails: the gold FINAL ROUND tag (`[data-final-round-tag]` in the header) is drawn in the final round and only there |
| 561 arena slot | `near(g.slot.y, top + 60)` "directly under the 60px header" | `near(g.slot.y, top + 52)` "… 52px header" |
| 564 goal line | `near(F.goal.y, g.header.y + 60)` | `near(F.goal.y, g.header.y + 52)` |
| support | `headerGeometry` has no `finalTag`; the shot clip is `+ 60`; the doc comment and the PASS text say 60px / "Round n of N" | `finalTag: Boolean(header?.querySelector("[data-final-round-tag]"))`; clip `+ 52`; comment and PASS text say 52px and the final round's tag |

Everything else the check judges (timer centred, name whole, 8 px between the parts, right items on screen, no RoundLabel, the 1024 px panel's context and name) passes unchanged. Proposal run: PASS, 6 cases × 6 sizes plus the 17 screens.

## 2. `scripts/score-bug-check.tsx` (lane A's own check, PR 2; 9 lines)

The header build changes the faces (design record): no text under a live score, Practice's best a cyan tick (arcade) or "Best n" (puzzle), the room place only for a puzzle, nothing for the Daily, Overcharge's sub-line, the track under the line, and the stripe replaced by the label's line.

| Line (main) | Before | After |
|---|---|---|
| context rules | a room with no place falls back to "Total 412"; the Daily's context is its place, else "Daily 233"; a room arcade round shows the place | a room with no place shows nothing; the Daily shows nothing; a room arcade round shows nothing (its strip carries the place); `contextLine` takes `arcade`; `overchargeLine(ms)` counts whole seconds |
| 5 markup lines | Practice arcade "shows its score, not the best"; a HUD-score game in a room shows "2nd of 6" in quiet text; a Daily puzzle shows its place or total; an arcade-screen game that publishes nothing shows the place | Practice arcade shows its score and a cyan tick at 66 % (screen readers "Best 132"); those three show nothing (`data-score-empty`); no tick before a first best or in a room |
| no-plate / line size | `.game-frame-score-line` 58 × 2 on `--jz-line`; the stripe aside | the track is 58 px and the line 2 px on `--jz-line`; the tick is `--jz-cyan`; Overcharge's glow and gold sub-line; the bug reads `useOvercharge` read-only and draws no pill |
| the category stripe | `[data-round-layout] .game-frame-titles::before` 3 × 26 px `--category-accent`, `left: -6px` | no such stripe in the score bug's css; the category colour is `.game-frame-cat-line` in `header-line.css`: 2 × 14 px `--category-accent`, 4 px before the motif (`margin-right: -2px` on the 6 px gap), and no `.game-frame-left::before` |

Proposal run: PASS, 115 assertions.

## 3. `scripts/race-strip-check.tsx` (lane A's own check, PR 4; the strip's rules and mount)

| Line (main) | Before | After |
|---|---|---|
| 33–34 rules | `hasRaceStrip("racing")` only Apex; `RACE_STRIP_GAMES` all active games | `hasRaceStrip(arcade, room)`: every arcade game in a room, no puzzle, practice or Daily round |
| slot lines | `RaceStripSlot { type }`: nothing by default; a game without a strip draws nothing; Apex's slot draws and reserves | `RaceStripSlot { arcade, room, final }`: the same four statements for an arcade room round and for a puzzle, practice or the Daily |
| height | the strip is 22 px tall | 22 px in the Cabinet panel's own row, and 18 px in the header's round line (no row of its own) |
| mount | `GameLayout mounts the slot once` (import line) | one `<RaceStripSlot` (the panel) plus `<HeaderLine`; no `<RaceStripSlot type=` row after the header |
| new lines (own new code) | | the final round shows your own dot only and one racer is enough; the feed store (`raceStripFeed`) |

Proposal run: PASS, 42 assertions.

The new `scripts/header-line-check.tsx` (24 assertions, ~1 s) is new code's own check and is on this PR.
