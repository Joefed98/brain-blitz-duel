# Game header gallery · December 2026

**[Signed direction · Hybrid A with red countdown](final/README.md)** · [Proposed check replacements](final/CHECKS.md)

Earlier recommendations below are historical. The animated comparison’s red Option B supersedes the white and gold stills. Settings and check changes remain open.

**[Round 3 · Hybrid A countdown, rollout plan and check review](round-3/README.md)**

**[Round 2 · Full and compact motif timers](round-2/README.md)**

## Round 1

**I recommend Rail.** It keeps the score and menu on the right and puts a thicker timer just above the board. At 375 px, the last tenth of the puzzle timer still shows 34 px of red. The room keeps all six dots and the flag on a separate line under the full game name.

![At 375 px, compare Today, Rail, Dial and Crown. Each group shows Box Six, Apex and Rainbow Bridge from top to bottom.](headers.png)

| Look | What changes | Trade-off |
| --- | --- | --- |
| Today | A muted 13 px name above the race slot and a 4 px charge bar along the bottom | The empty slot leaves the name high in solo rounds. |
| **01 · Rail** | A 6 px bottom bar, a larger motif and a 20 px solo name. In rooms the name steps down to 17 px above the strip. | The motif takes a little width from the strip. |
| 02 · Dial | A 38 px timer wraps the motif. The score and menu have separate backgrounds. | The last tenth shrinks to a short arc around the icon. |
| 03 · Crown | An 8 px timer spans the top. The score moves left so the name and racers can sit in the middle. | The timer sits further from play and returning players have to relearn the score position. |

## Full screens

Open any picture at native size. Each row uses the same board, timer fraction and score across all four columns.

### Puzzle · Box Six

Practice with a personal best of 120. The red bar or arc shows 9 seconds left out of 90.

#### 390 × 844

| Today | 01 · Rail | 02 · Dial | 03 · Crown |
| --- | --- | --- | --- |
| [![Puzzle · Box Six, today, 390 × 844](puzzle-390-today.png)](puzzle-390-today.png) | [![Puzzle · Box Six, rail, 390 × 844](puzzle-390-rail.png)](puzzle-390-rail.png) | [![Puzzle · Box Six, dial, 390 × 844](puzzle-390-dial.png)](puzzle-390-dial.png) | [![Puzzle · Box Six, crown, 390 × 844](puzzle-390-crown.png)](puzzle-390-crown.png) |

#### 375 × 667

| Today | 01 · Rail | 02 · Dial | 03 · Crown |
| --- | --- | --- | --- |
| [![Puzzle · Box Six, today, 375 × 667](puzzle-375-today.png)](puzzle-375-today.png) | [![Puzzle · Box Six, rail, 375 × 667](puzzle-375-rail.png)](puzzle-375-rail.png) | [![Puzzle · Box Six, dial, 375 × 667](puzzle-375-dial.png)](puzzle-375-dial.png) | [![Puzzle · Box Six, crown, 375 × 667](puzzle-375-crown.png)](puzzle-375-crown.png) |

### Arcade · Apex

The start lights are on. The timer is 97% full and the cyan tick marks the personal best.

#### 390 × 844

| Today | 01 · Rail | 02 · Dial | 03 · Crown |
| --- | --- | --- | --- |
| [![Arcade · Apex, today, 390 × 844](arcade-390-today.png)](arcade-390-today.png) | [![Arcade · Apex, rail, 390 × 844](arcade-390-rail.png)](arcade-390-rail.png) | [![Arcade · Apex, dial, 390 × 844](arcade-390-dial.png)](arcade-390-dial.png) | [![Arcade · Apex, crown, 390 × 844](arcade-390-crown.png)](arcade-390-crown.png) |

#### 375 × 667

| Today | 01 · Rail | 02 · Dial | 03 · Crown |
| --- | --- | --- | --- |
| [![Arcade · Apex, today, 375 × 667](arcade-375-today.png)](arcade-375-today.png) | [![Arcade · Apex, rail, 375 × 667](arcade-375-rail.png)](arcade-375-rail.png) | [![Arcade · Apex, dial, 375 × 667](arcade-375-dial.png)](arcade-375-dial.png) | [![Arcade · Apex, crown, 375 × 667](arcade-375-crown.png)](arcade-375-crown.png) |

### Room · Rainbow Bridge

Six racers with 45% of the clock left. The larger gold-ringed dot is yours, in third place.

#### 390 × 844

| Today | 01 · Rail | 02 · Dial | 03 · Crown |
| --- | --- | --- | --- |
| [![Room · Rainbow Bridge, today, 390 × 844](room-390-today.png)](room-390-today.png) | [![Room · Rainbow Bridge, rail, 390 × 844](room-390-rail.png)](room-390-rail.png) | [![Room · Rainbow Bridge, dial, 390 × 844](room-390-dial.png)](room-390-dial.png) | [![Room · Rainbow Bridge, crown, 390 × 844](room-390-crown.png)](room-390-crown.png) |

#### 375 × 667

| Today | 01 · Rail | 02 · Dial | 03 · Crown |
| --- | --- | --- | --- |
| [![Room · Rainbow Bridge, today, 375 × 667](room-375-today.png)](room-375-today.png) | [![Room · Rainbow Bridge, rail, 375 × 667](room-375-rail.png)](room-375-rail.png) | [![Room · Rainbow Bridge, dial, 375 × 667](room-375-dial.png)](room-375-dial.png) | [![Room · Rainbow Bridge, crown, 375 × 667](room-375-crown.png)](room-375-crown.png) |

## Capture notes

- Dark theme, no simulated safe-area inset. Today uses the live layout from `546142874` in the [room and practice harness](../../../scripts/safe-area-server.ts). Timer fills are staged and the room uses the [RaceStrip](../../../src/components/frame/RaceStrip.tsx) with sample positions. These are stills, so the last ten seconds show steady red.
- All three proposals use Archivo, the [design rules](../../../DESIGN.md) and the [current token values](../../../src/design/tokens.css). The timer follows the five `--jz-timer-1` through `--jz-timer-5` steps without digits. The score uses gold, the name uses primary text and the icon keeps its family colour. Game art below the header is unchanged.
- Checked all 24 screens for a 52 px header, full labels without ellipses and identical pixels from row 52 down within each comparison. The proposed menu occupies 44 × 44 px. The fit check covers the names and scores shown here.
