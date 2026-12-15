# Hybrid A · Signed countdown

**Joe selected Option B in the animated comparison.** The final ten seconds use red digits with a gentle brightness pulse once a second. With reduced motion the digits stay red and steady. This supersedes both the white recommendation and the gold B in the earlier still comparison.

[Exact proposed check changes](CHECKS.md) · [Original checks and purposes](../round-3/CHECKS.md) · [Shared files and branch dependencies](../round-3/PLAN.md#shared-file-map) · [Gallery history](../README.md)

![Seven pairs of headers at 390 and 375 pixels showing red 10, 9, 5, 3, 2, 1 and 0, gold scores, tied racers and a private final](headers.png)

## The last ten seconds

![A 90 second round from 11 seconds with an orange arc and motif through every red number from 10 to zero](seconds.png)

- Above 10,000 ms, retain the 28 px motif and existing four colour steps. At 10,000 ms replace the motif with **10**. Use the ceiling of nonnegative seconds, so 9,001 ms still reads 10 and 1 ms reads 1. Show a steady **0** at expiry while mounted. Never delay a result just to show zero.
- The 46 px ring always represents remaining time divided by the original duration. On this 90 s example, 10 s leaves 11.11% of a circle, 5 s leaves 5.56% and 0 leaves only the dim red track. Keep the current arcade and puzzle update rates. No refill or second clock at the colour change.
- Keep the numeral centred in a fixed box. Pulse the digit alone. No flash, scale, bounce, glow animation or pulsing arc. Stop on pause, completion or zero. Honour both system and app reduced motion, including changes mid-round. Step the reduced-motion arc without interpolation.

![Five samples across a second with the same red 5. Standard dims gently at the midpoint and returns. Reduced motion stays steady.](pulse.png)

**Proposed tuning for review.** These PNGs isolate brightness by holding 5 and its arc still. Sample opacity at quarter seconds is 100%, 97.5%, 95%, 97.5%, 100% on a one-second ease-in-out cycle. Reduced motion stays at 100%. Use Archivo 900, 24 px tabular digits, timer step 5 red (`--jz-timer-5`) against `--jz-bg`. Confirm the minimum contrast and perceived pulse on devices before fixing the amplitude. The images document the selected motion with static samples.

## Full screens

| Round | 390 × 844 | 375 × 667 |
| --- | --- | --- |
| Box Six · puzzle practice · 10 | [Open](puzzle-390.png) | [Open](puzzle-375.png) |
| Coral Pop · arcade practice · 9 | [Open](arcade-390.png) | [Open](arcade-375.png) |
| Don’t Break the Chain · puzzle room · 5 | [Open](chain-390.png) | [Open](chain-375.png) |
| Rainbow Bridge · six racers · 3 | [Open](room-390.png) | [Open](room-375.png) |
| Mahjong Solitaire · two tied pairs · 2 | [Open](pack-390.png) | [Open](pack-375.png) |
| Mahjong Solitaire · private final · 1 | [Open](final-390.png) | [Open](final-375.png) |
| Rainbow Bridge · Overcharge ×2 · 3 | [Open](bonus-390.png) | [Open](bonus-375.png) |
| Box Six · expiry · 0 | [Open](zero-390.png) | [Open](zero-375.png) |

**Preserved from Round 3.** The 52 px dark header keeps Rail typography, gold score, 44 × 44 px menu and the horizontal race beneath the name and score. The row is 22 px high, 270 or 255 px wide respectively, with 12 px rivals, a 16 px gold-ringed player and a finish flag. Exact ties carry an equals sign. Spread the dots visually while keeping actual progress, rank and shared places intact. Apply privacy before collision layout and accessible text. In a private final only the player remains, with no rival counts, offsets, ties, names or rank hints. The FINAL tag uses 50 px of the row.

**Verified in these mockups.** All 16 full screens differ from the Round 3 white versions only within the digit pixels. The playable area is identical. The room and Overcharge headers match pixel for pixel at each size. Chromium layout measurements checked header height, text fit, the 10 px floor, absence of ellipses and nine hit points per menu. These are static compositions using the redesign artwork. They do not establish live animation timing, keyboard behaviour or collision safety across every game.

## Decisions still open before implementation

1. **Settings scope.** I recommend fixing Hybrid A for every shared live header and renaming Appearance → Game timer to **Panel timer** wherever a panel is available. Bar remains the panel default. Existing Bar, Ring and Chip choices still apply there. Explain the change to players who rely on the long bar or quieter Chip. Keep `duelz-game-timer:v1`, the invalid-value fallback, storage and same-tab listeners, development override and server default intact for panels. Neither stored values nor overrides should change the header. A default-only change would leave saved choices active. Full retirement would also require a panel design decision, control and override removal, revised preference tests and a rollback plan. Leave stored values untouched either way. No new pulse setting is proposed.
2. **Clock ownership.** Keep one timer and the exact accessible “N seconds remaining” label used by the arcade sampler and SurgePulse. Hide the decorative digit and motif from assistive technology. Preserve warning sounds, early-end rules, rejoin and submission timing. Confirm the Attention branch’s Bomb Defusal case retains its sole visible clock while it owns time. Verify the header fallback when there is no clock, large text, screen readers and live motion preference changes.
3. **Score and race.** Confirm removal of the thin score share line and personal-best tick in the header, preserving the accessible best and the panel track. Keep existing score sources and empty states. Decide whether the Cabinet also drops the Overcharge hold. Test dense 16-player packs, endpoints and finish pings before choosing the fallback for crowded ties. No ranking or scoring changes.
4. **Event delivery.** Identify a safe game event strip host across the catalogue before moving the announcement there. The header stays independent throughout. Announce Overcharge ×2 once. Only show a short decorative ×2 in a game-approved empty region. Suppress it if occupied or unknown. Neither cue takes taps or changes world bounds.
5. **Integration and approval.** Reconfirm #729 and the six puzzle heads in the [branch plan](../round-3/PLAN.md). Resolve Attention and Word overlaps first. Baseline the shared phone and arena layouts, then integrate the single clock, rooms and event host, followed by settings once scope is agreed. Test all 83 entries at the audited revision, including 36 arcade-clock paths. Review the [proposed check replacements](CHECKS.md) separately before any code work. The desktop probe correction is independent and optional.

Only the visual direction is signed off. This draft contains documentation and PNGs only.
