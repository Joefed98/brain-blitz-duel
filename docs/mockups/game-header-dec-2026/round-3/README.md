# Hybrid A · The last ten seconds

**[Signed direction · Hybrid A with red countdown](../final/README.md)** · [Proposed check replacements](../final/CHECKS.md)

Earlier recommendations below are historical. The animated comparison’s red Option B supersedes the white and gold stills. Settings and check changes remain open.

**Choose A, white digits.** White separates the seconds on the left from the gold score on the right. It also has higher contrast on the dark header, 18.1∶1 versus 11.6∶1 for gold. Both options keep the same 46 px ring, 28 px game motif, Rail typography, gold score, menu and 52 px footprint. A and B here refer only to digit colour.

[Full screens](#full-screens) · [Implementation plan](PLAN.md) · [Existing checks and exact lines](CHECKS.md) · [Round 2](../round-2/README.md)

![Seven live headers comparing white and gold digits in the 375 px layout](headers.png)

## From motif to seconds

![Box Six at 11, 10, 9, 5, 3, 2, 1 and 0 seconds in white and gold, including both reduced-motion versions](seconds.png)

- **Above 10 seconds** the motif remains. The example shows 11 seconds in a 90-second round. The existing four pre-red stages and whole-round arc apply.
- **At 10 seconds** the number replaces the motif. The remaining arc turns red and continues to drain against the whole round. In the 90-second example, ten seconds occupy 40 degrees. The ring never refills at the switch.
- **At zero** the bright arc is empty. A steady red track frames the zero. Show it only if the live frame is still mounted. Never hold gameplay or delay the reveal.
- **Reduced motion** keeps the same glyphs and steady colours. The arc steps with the number. Standard motion may interpolate the arc between readings, with a restrained opacity pulse on the arc alone. These stills show the same whole-second instants. No bounce, zoom or animation on the digits.

The figures use 24 px Archivo at weight 900 with tabular numerals. The two-digit 10 fits inside the ring. The comparison uses the current dark tokens for text, gold, background and timer step 5. Gold is shown for review and would need a colour-role exception for time.

## Six racers and a private final

![Six markers with two pairs joined by equals signs](pack-375-white.png)

The finish flag is on the right. Read the six markers from left to right as **125, 125, 127, 128, 128, 129** points on a 200-point scale in the Rainbow Bridge example below. Mahjong Solitaire illustrates the same spacing at 172, 172, 174, 175, 175 and 176 points. Your larger blue marker with the gold rim shares second place with pink. The equals signs link tied players. Purple and blue are close but have no connector.

The strip spreads crowded dots around their true group position, keeping rank order and leaving each colour visible. Only drawing positions move. The score, leaderboard and spoken place use the original readings. The final removes all rivals, tie connectors and rank information before layout. The gold-ringed marker and flag remain.

## Overcharge

| Normal room | Overcharge active |
| --- | --- |
| ![Rainbow Bridge with six racers](room-390-white.png) | ![Same header with the event strip above the controls and a temporary multiplier in empty sky](bonus-390-white.png) |

The header is pixel-identical across this pair. The event strip carries **Overcharge ×2** above the controls. The brief ×2 in the sky sits clear of the coin, birds, pot and drawing target. This is a placement example for this scene. Suppress the in-world cue whenever a clear region cannot be guaranteed. The announcement must remain available without it.

## Full screens

Open any PNG at native size. These are staged states, including scores, clock readings and ties. The December redesign boards come from the [same four source builds as Round 2](../round-2/README.md#verification-and-sources).

### 10 s · Box Six · practice best

| White · 390 × 844 | Gold · 390 × 844 | White · 375 × 667 | Gold · 375 × 667 |
| --- | --- | --- | --- |
| [![10 s · Box Six · practice best, white, 390 px](puzzle-390-white.png)](puzzle-390-white.png) | [![10 s · Box Six · practice best, gold, 390 px](puzzle-390-gold.png)](puzzle-390-gold.png) | [![10 s · Box Six · practice best, white, 375 px](puzzle-375-white.png)](puzzle-375-white.png) | [![10 s · Box Six · practice best, gold, 375 px](puzzle-375-gold.png)](puzzle-375-gold.png) |

### 9 s · Coral Pop · arcade practice

| White · 390 × 844 | Gold · 390 × 844 | White · 375 × 667 | Gold · 375 × 667 |
| --- | --- | --- | --- |
| [![9 s · Coral Pop · arcade practice, white, 390 px](arcade-390-white.png)](arcade-390-white.png) | [![9 s · Coral Pop · arcade practice, gold, 390 px](arcade-390-gold.png)](arcade-390-gold.png) | [![9 s · Coral Pop · arcade practice, white, 375 px](arcade-375-white.png)](arcade-375-white.png) | [![9 s · Coral Pop · arcade practice, gold, 375 px](arcade-375-gold.png)](arcade-375-gold.png) |

### 5 s · Don’t Break the Chain · puzzle room

| White · 390 × 844 | Gold · 390 × 844 | White · 375 × 667 | Gold · 375 × 667 |
| --- | --- | --- | --- |
| [![5 s · Don’t Break the Chain · puzzle room, white, 390 px](chain-390-white.png)](chain-390-white.png) | [![5 s · Don’t Break the Chain · puzzle room, gold, 390 px](chain-390-gold.png)](chain-390-gold.png) | [![5 s · Don’t Break the Chain · puzzle room, white, 375 px](chain-375-white.png)](chain-375-white.png) | [![5 s · Don’t Break the Chain · puzzle room, gold, 375 px](chain-375-gold.png)](chain-375-gold.png) |

### 3 s · Rainbow Bridge · six players

| White · 390 × 844 | Gold · 390 × 844 | White · 375 × 667 | Gold · 375 × 667 |
| --- | --- | --- | --- |
| [![3 s · Rainbow Bridge · six players, white, 390 px](room-390-white.png)](room-390-white.png) | [![3 s · Rainbow Bridge · six players, gold, 390 px](room-390-gold.png)](room-390-gold.png) | [![3 s · Rainbow Bridge · six players, white, 375 px](room-375-white.png)](room-375-white.png) | [![3 s · Rainbow Bridge · six players, gold, 375 px](room-375-gold.png)](room-375-gold.png) |

### 3 s · Rainbow Bridge · Overcharge

| White · 390 × 844 | Gold · 390 × 844 | White · 375 × 667 | Gold · 375 × 667 |
| --- | --- | --- | --- |
| [![3 s · Rainbow Bridge · Overcharge, white, 390 px](bonus-390-white.png)](bonus-390-white.png) | [![3 s · Rainbow Bridge · Overcharge, gold, 390 px](bonus-390-gold.png)](bonus-390-gold.png) | [![3 s · Rainbow Bridge · Overcharge, white, 375 px](bonus-375-white.png)](bonus-375-white.png) | [![3 s · Rainbow Bridge · Overcharge, gold, 375 px](bonus-375-gold.png)](bonus-375-gold.png) |

### 2 s · Mahjong Solitaire · tied pack

| White · 390 × 844 | Gold · 390 × 844 | White · 375 × 667 | Gold · 375 × 667 |
| --- | --- | --- | --- |
| [![2 s · Mahjong Solitaire · tied pack, white, 390 px](pack-390-white.png)](pack-390-white.png) | [![2 s · Mahjong Solitaire · tied pack, gold, 390 px](pack-390-gold.png)](pack-390-gold.png) | [![2 s · Mahjong Solitaire · tied pack, white, 375 px](pack-375-white.png)](pack-375-white.png) | [![2 s · Mahjong Solitaire · tied pack, gold, 375 px](pack-375-gold.png)](pack-375-gold.png) |

### 1 s · Mahjong Solitaire · private final

| White · 390 × 844 | Gold · 390 × 844 | White · 375 × 667 | Gold · 375 × 667 |
| --- | --- | --- | --- |
| [![1 s · Mahjong Solitaire · private final, white, 390 px](final-390-white.png)](final-390-white.png) | [![1 s · Mahjong Solitaire · private final, gold, 390 px](final-390-gold.png)](final-390-gold.png) | [![1 s · Mahjong Solitaire · private final, white, 375 px](final-375-white.png)](final-375-white.png) | [![1 s · Mahjong Solitaire · private final, gold, 375 px](final-375-gold.png)](final-375-gold.png) |

### 0 s · Box Six · expiry

| White · 390 × 844 | Gold · 390 × 844 | White · 375 × 667 | Gold · 375 × 667 |
| --- | --- | --- | --- |
| [![0 s · Box Six · expiry, white, 390 px](zero-390-white.png)](zero-390-white.png) | [![0 s · Box Six · expiry, gold, 390 px](zero-390-gold.png)](zero-390-gold.png) | [![0 s · Box Six · expiry, white, 375 px](zero-375-white.png)](zero-375-white.png) | [![0 s · Box Six · expiry, gold, 375 px](zero-375-gold.png)](zero-375-gold.png) |

## What was verified

The 32 renders measure 52 px high at the header, with a 44 × 44 px menu target tested at nine points. The live room strip measures 270 px at 390 and 255 px at 375. The Final tag leaves 220 and 205 px respectively. The 12 px racers, 16 px local marker and gold outline fit in the strip. No label was cut and no header text fell below 13 px.

The white and gold pairs differ only inside the ring. Starting at y = 52, the boards match their source PNGs outside the two explicit bonus callouts. Static screenshots cannot prove animation comfort, screen reader behaviour, dynamic collision avoidance or fit on every device. Those remain implementation tests.
