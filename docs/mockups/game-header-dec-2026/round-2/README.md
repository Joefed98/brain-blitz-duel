# Round 2 · A ring around the game

**Choose A.** The 46 px ring makes room for a 28 px game motif, up from Dial’s 16 px. The game name and score sit above the race strip, so the strip gains 51 px over today on both phones. The ring stays in the same place from practice to a six-player room.

[Full screens](#full-screens) · [Countdown](#countdown) · [Implementation assessment](#implementation-assessment) · [Round 1](../README.md)

![A and B at 375 px showing practice, a six-player room, a tight race and the private final round](hybrids.png)

**B** trades some icon detail for another 48 px of race strip. Its 36 px ring and 22 px motif shrink to 30 and 20 px in an arcade room. That lets the strip run underneath the timer as well as the name and score. The gain is easiest to see in Mahjong Solitaire’s close pack.

Both hybrids use Archivo on `--jz-bg`, with Rail’s bold heading, wide tabular gold score, quiet menu and a single circular countdown. The coloured dots grow from 10 to 12 px and your marker from 14 to 16 px inside its gold ring. The finish flag sits clear of the menu.

### Race strip width including the flag

| Viewport | Today | A | B | A with Final | B with Final |
| --- | ---: | ---: | ---: | ---: | ---: |
| 390 × 844 | 219 px | 270 px | 318 px | 220 px | 268 px |
| 375 × 667 | 204 px | 255 px | 303 px | 205 px | 253 px |

## Five designs on the same board

Open each image at full size. The first three columns use the Round 1 headers. All five share the redesigned Rainbow Bridge board, a zero score and 45% of the clock remaining.

### 390 × 844

[![Today, Rail, Dial, A and B at 390 × 844](compare-390.png)](compare-390.png)

### 375 × 667

[![Today, Rail, Dial, A and B at 375 × 667](compare-375.png)](compare-375.png)

## Countdown

![Six stages from 100% to 2% for both rings, with standard and reduced-motion treatments](countdown.png)

This 90-second example uses the [existing clock rule](../../../../src/lib/gameFrame/timerColour.ts). The first 80 seconds divide into four equal colour stages. Red begins at **ten seconds left**, independent of the round length. The percentages label the study only.

In the last ten seconds, a thin red track lights up around the entire motif. The thicker arc keeps shrinking and a bright endpoint shows where it ends, even at 2%. The proposed pulse varies only the track opacity once per second. Reduced motion holds the track steady. These stills show the pulse at its peak and the steady equivalent. The track stays inside the ring so the header needs no outer glow.

## Full screens

The board captures use the December redesign builds below. Scores, remaining time and racer positions are illustrative. Each pair uses the same game frame. Open an image for the native PNG.

### Puzzle practice · Box Six

A best of 120 and nine seconds left. The game figure below the header follows the puzzle frame’s available space.

| A · 390 × 844 | B · 390 × 844 | A · 375 × 667 | B · 375 × 667 |
| --- | --- | --- | --- |
| [![Puzzle practice · Box Six, A, 390 px](puzzle-390-a.png)](puzzle-390-a.png) | [![Puzzle practice · Box Six, B, 390 px](puzzle-390-b.png)](puzzle-390-b.png) | [![Puzzle practice · Box Six, A, 375 px](puzzle-375-a.png)](puzzle-375-a.png) | [![Puzzle practice · Box Six, B, 375 px](puzzle-375-b.png)](puzzle-375-b.png) |

### Arcade practice · Coral Pop

A three-digit run score and a three-quarter ring. The game’s own counters stay in the world.

| A · 390 × 844 | B · 390 × 844 | A · 375 × 667 | B · 375 × 667 |
| --- | --- | --- | --- |
| [![Arcade practice · Coral Pop, A, 390 px](arcade-390-a.png)](arcade-390-a.png) | [![Arcade practice · Coral Pop, B, 390 px](arcade-390-b.png)](arcade-390-b.png) | [![Arcade practice · Coral Pop, A, 375 px](arcade-375-a.png)](arcade-375-a.png) | [![Arcade practice · Coral Pop, B, 375 px](arcade-375-b.png)](arcade-375-b.png) |

### Puzzle room · Don’t Break the Chain

The longest display name keeps its full wording beside the room place. Puzzle rooms have no race strip.

| A · 390 × 844 | B · 390 × 844 | A · 375 × 667 | B · 375 × 667 |
| --- | --- | --- | --- |
| [![Puzzle room · Don’t Break the Chain, A, 390 px](chain-390-a.png)](chain-390-a.png) | [![Puzzle room · Don’t Break the Chain, B, 390 px](chain-390-b.png)](chain-390-b.png) | [![Puzzle room · Don’t Break the Chain, A, 375 px](chain-375-a.png)](chain-375-a.png) | [![Puzzle room · Don’t Break the Chain, B, 375 px](chain-375-b.png)](chain-375-b.png) |

### Arcade room · Rainbow Bridge

Six racers, with your marker third. Compare this with the Overcharge frame below.

| A · 390 × 844 | B · 390 × 844 | A · 375 × 667 | B · 375 × 667 |
| --- | --- | --- | --- |
| [![Arcade room · Rainbow Bridge, A, 390 px](room-390-a.png)](room-390-a.png) | [![Arcade room · Rainbow Bridge, B, 390 px](room-390-b.png)](room-390-b.png) | [![Arcade room · Rainbow Bridge, A, 375 px](room-375-a.png)](room-375-a.png) | [![Arcade room · Rainbow Bridge, B, 375 px](room-375-b.png)](room-375-b.png) |

### Close race · Mahjong Solitaire

The longest arcade name shares the top line with 175. All six markers remain separate in this pack.

| A · 390 × 844 | B · 390 × 844 | A · 375 × 667 | B · 375 × 667 |
| --- | --- | --- | --- |
| [![Close race · Mahjong Solitaire, A, 390 px](pack-390-a.png)](pack-390-a.png) | [![Close race · Mahjong Solitaire, B, 390 px](pack-390-b.png)](pack-390-b.png) | [![Close race · Mahjong Solitaire, A, 375 px](pack-375-a.png)](pack-375-a.png) | [![Close race · Mahjong Solitaire, B, 375 px](pack-375-b.png)](pack-375-b.png) |

### Final round · Mahjong Solitaire

The Final label takes 50 px including spacing. Only your marker remains visible, preserving the current final-round privacy rule. The timer is at 2%.

| A · 390 × 844 | B · 390 × 844 | A · 375 × 667 | B · 375 × 667 |
| --- | --- | --- | --- |
| [![Final round · Mahjong Solitaire, A, 390 px](final-390-a.png)](final-390-a.png) | [![Final round · Mahjong Solitaire, B, 390 px](final-390-b.png)](final-390-b.png) | [![Final round · Mahjong Solitaire, A, 375 px](final-375-a.png)](final-375-a.png) | [![Final round · Mahjong Solitaire, B, 375 px](final-375-b.png)](final-375-b.png) |

### Overcharge · Rainbow Bridge

The six racers stay visible. The proposed event strip shows Overcharge ×2 above the controls on the left. A temporary ×2 appears in clear sky, away from the coin, birds and pot. Both messages use existing space. No header slot is set aside for the bonus.

| A · 390 × 844 | B · 390 × 844 | A · 375 × 667 | B · 375 × 667 |
| --- | --- | --- | --- |
| [![Overcharge · Rainbow Bridge, A, 390 px](bonus-390-a.png)](bonus-390-a.png) | [![Overcharge · Rainbow Bridge, B, 390 px](bonus-390-b.png)](bonus-390-b.png) | [![Overcharge · Rainbow Bridge, A, 375 px](bonus-375-a.png)](bonus-375-a.png) | [![Overcharge · Rainbow Bridge, B, 375 px](bonus-375-b.png)](bonus-375-b.png) |

## Verification and sources

- Measured 28 hybrid renders in Chromium at 1× with no simulated safe-area inset. Every header is 52 px. All names fit on one line with no ellipsis. Header text measures 13–24 px, above the 10 px floor. At 375 px, Don’t Break the Chain fits at 18 px in A and 19 px in B. The other names use 20 px.
- Each hybrid menu has a 44 × 44 px target. Nine hit tests per target covered the centre, edges and corners. Today retains its original 36 × 44 px target for comparison. These are static design checks. Keyboard and screen reader behaviour still need testing in a build.
- Compared the pixels starting at y = 52 with the source captures for all 28 renders and ten comparison panels. They match outside the two Overcharge callouts. The regular and bonus headers match pixel for pixel. The bonus placement illustrates this frame only. A live version needs a clear area for each world and should suppress the temporary cue if that area is occupied.
- Captured with the repo’s practice and room harness using [Logic](https://github.com/Joefed98/brain-blitz-duel/commit/59f00ecec), [Speed](https://github.com/Joefed98/brain-blitz-duel/commit/86f2923d3), [Strategy](https://github.com/Joefed98/brain-blitz-duel/commit/ce1e2ccc8) and [Cards & Board](https://github.com/Joefed98/brain-blitz-duel/commit/2bb972a1c). Names come from [the display catalogue](../../../../src/lib/duel/gameNames.ts). Game artwork keeps its own type. The header uses the shared [tokens](../../../../src/design/tokens.css) and game motifs.

## Implementation assessment

**Shared header.** The integration point is `GameLayout` in `PhoneShell.tsx`. Group `TimerBar` and `GameMotif` beside `FrameLabel`, retain `FitText`, the spoken timer label and the `FrameScore` / `ScoreBug` data, and keep the menu action. A would need a 28 px motif size. Scope the layout to the portrait live header. The existing Bar, Ring and Chip preference needs a product decision before making the ring universal.

**Redesign branches.** Reconcile the shared shell with the puzzle-frame branch first. Keep `PuzzleFrameHost`, `useFrameFigure`, board centring and finishes below the same 52 px boundary. Arcade builds can use the same header above the unchanged arena slot. Keep the room feed and final-round filtering in `HeaderLine` and `RaceStripSlot`. Bypass the header’s Overcharge hold and move its announcement to the event strip. Use the existing Overcharge signal for the temporary world cue, with no changes to simulation, scoring or input.

**Checks to revisit if implemented.** `header-line-check` pins the label, strip, timer and menu sizes. `header-overcharge-check` and `strip-fit-check` expect bonus text in the header and the former expects a hidden strip. `arcade-play-check` expects a centred timer. `game-controls-check` pins Bar as the default. Review `frame-timer-check` for the pulse treatment. Retain the colour boundaries, final-round privacy and unchanged world bounds. Rerun `race-strip-check`, `score-bug-check`, `no-wrap-check`, `presentation-geometry-check`, `bottom-clearance-check` and the redesign branch’s `puzzle-frame-check`. No production or check files changed in this study.
