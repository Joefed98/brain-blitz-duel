# Charge & Bank (`chargebank`, `bankRev` 1) — first half

A 60-second push-your-luck arcade game, from Joe's Dec 2026 prototype (`prototypes/joulz-dec-2026/3-charge-and-bank.html` on
`claude/joulz-prototypes-dec-2026`), rebuilt on the deterministic arcade engine and born on the arcade scoring standard.
**First half only: every file is new and nothing registers it.** The second half wires it in (list at the end).

## The game

Hammer **CHARGE** to fill the charge meter; it leaks whenever you stop. Charge you hold earns a multiplier that climbs
the longer you keep it, ×1 to ×6, with the square of the time held (×2.25 at 5 s, ×6 at 10 s), so holding gets more
valuable the longer you dare. **BANK** moves the value (charge × multiplier ÷ 1,000) into the safe meter and seals the
pad for half a second. **Surges** come in cycles: three red warning lights one at a time (the edges glow and arcs crackle
as they light), then the surge wipes whatever you hold. Some warnings **fizzle** after one or two lights (from 16 s at
Normal). Banking after the third light, before the surge hits, is a **clutch bank** (+25 %). Charge unbanked at the
buzzer is lost. Two big meters, a CHARGE pad and a BANK button at the bottom.

- **Run:** 3,600 ticks (60 s); the round's clock 63 s (`CHARGEBANK_TIME_MS`).
- **Inputs:** kind 1 = CHARGE tap, kind 2 = BANK, no payload (`CB_INPUT_RANGES`). A press acts on the way down. Keys:
  Space or J charge, B or Enter bank (held keys don't repeat).
- **Fair mashing:** a tap counts only 6 ticks (100 ms) after the last counted tap (`CB_TAP_GAP`): at most 10 counted taps
  a second, about what a fast thumb does, so a bot sending a tap every tick gets nothing extra (checked: one counted in
  six). A tap adds 500 charge at an empty meter, falling on a straight line to 100 at a full one (`CB_TAP_HI/LO`), so the
  top of the meter takes steady hammering against the leak.
- **Integer units:** charge 0–10,000, the multiplier in hundredths, values in whole points, the leak in charge a tick.
- **The surge schedule is dealt at init from the seed** (`cbSchedule(seed, level)`): every warning's calm, light
  interval (×0.9–1.1 of the level's figure at that moment, fixed for the warning), whether it fizzles and after how many
  lights, and the third light's hold before the surge. It is the same for every player and never depends on play
  (chargebank-check plays an oracle, a weak bot and an idle run on one seed and finds the same lights and surges at the
  same ticks). The schedule's stream is its own hash of the seed; play draws nothing random.
- **Phases at a tick:** a calm, a warning with 1–3 lights lit, a surge (33 ticks: the pad is dead and BANK does nothing).
  A bank on the surge's own tick is too late; on the tick before it, still a clutch.
- No feint "tell" was added (the README's idea): a fizzle and a true warning look the same until it fizzles.

## Scoring (the arcade standard, 200)

| Part | Max | How |
| --- | --- | --- |
| Banked (core) | 130 | a straight line of the total banked, full at the level's `bankFull` (Normal 27,000) |
| Clutch banks | 40 | shared evenly over the run's surges (the dealt warnings whose third light comes by the buzzer; `chances`, about 9 a Normal run) |
| Biggest deposit | 15 | a straight line of the largest single deposit, full at `depositFull` (3,700) |
| Clean run | 15 | Banked's straight line to 15, less 5 for every wipe (never below 0) |

No input scores 0; any input (even a dead tap) scores at least 1. I changed the brief's suggested "Clutch a fixed amount
each up to a cap" to an even share of the run's surges: the count of surges is seeded and countable, so a share needs no
seed dropped for having too few, and a perfect run always gets all 40. Clean run rides on Banked so a run that taps once
and banks nothing can't pick up a free 15.

## Levels (plain data, `CB_LEVELS` in `src/lib/arcade/chargebank.ts`)

Figures that change over the run go from the start to the buzzer on a straight line (ticks; 60 a second).

| Level | Leak a tick | Light interval | Clutch window | Fizzles | Banked full | Deposit full |
| --- | --- | --- | --- | --- | --- | --- |
| Easy | 8 → 11 | 60 → 36 | 26 → 18 | from 24 s, 15 → 25 % | 28,000 | 3,700 |
| Normal | 12 → 16 | 51 → 27 | 20 → 14 | from 16 s, 20 → 40 % | 27,000 | 3,700 |
| Hard | 14 → 19 | 44 → 24 | 17 → 12 | from 12 s, 30 → 45 % | 25,000 | 3,700 |
| Expert | 16 → 22 | 38 → 21 | 14 → 10 | from 8 s, 35 → 50 % | 24,000 | 3,700 |

The calms (after a surge, after a fizzle, the first) shorten from start to buzzer at every level and a little more each
level up. Normal follows the prototype's timings. The puzzle stores `level` only off Normal; the state carries the level's
rules (`lv`) from `cbInit(seed, level)` / `chargebankGameFor(level)`.

## The oracle and the deal

`scripts/chargebank-oracle.ts` sees the whole schedule and plays legal phone inputs only, one a tick: a CHARGE tap every 6
ticks whenever the pad is live, a BANK on the last tick before each surge (a clutch with the multiplier as high as it
gets) and on the buzzer's tick. It is never wiped.

`src/lib/duel/chargebankDeal.server.ts` holds 300 seeds a level, each proved by the oracle to score exactly 200 through the
server replay (encoded as the phone encodes it, replayed by `replayChargebankRun`). `bun scripts/chargebank-deal.ts
[--check]` rebuilds it byte for byte (~5 s). Candidates come from a fixed hash of 0, 1, 2, …; dropped (the oracle short of
200, almost always Biggest deposit: a run whose warnings never let one deposit reach 3,700): **Easy 10 of 310 (3.2 %),
Normal 16 of 316 (5.1 %), Hard 18 of 318 (5.7 %), Expert 16 of 316 (5.1 %).** Rooms would deal
`CHARGEBANK_DEALS[level][roomSeed % 300]` (`generateChargebank(roomSeed, level)`).

## Bots and figures

`scripts/chargebank-bots.ts` (on the skill-band tool's `Human`) sees only what a player sees: lights as they come on
(after its reaction time), the meters and the clock. It hammers at its own cadence (5 taps a second weak → 10 flawless,
with spread; a tap inside the 6-tick gap is wasted), decides on each warning whether to go for the clutch (25 % weak →
100 % flawless), and when going for it reads the interval between the first two lights and presses at the third light
plus part of the window it has learnt, with its timing error; otherwise it banks on seeing the second light. After
banking under a warning it stops tapping until the warning ends. It banks when the multiplier tops out and just before
the buzzer. Figures only; nothing was tuned toward them (`bun scripts/chargebank-bands.ts --seeds=100 [--deal]`).

Fresh seeds (10,000–10,099):

```
easy · 100 fresh seeds
level     min  p25  med  p75  max | banked  clutch  biggest  wipes
weak       63   81   91   99  123 |  13927     2.2     2936    0.0
average    81  107  121  133  172 |  17722     3.9     3579    0.0
good      105  136  149  161  191 |  21337     5.6     4024    0.0
great     135  162  171  179  200 |  24232     6.9     4499    0.0
near      148  175  185  194  200 |  25898     7.8     4612    0.0
elite     164  179  186  192  200 |  26138     8.1     4603    0.0
perfect   195  200  200  200  200 |  30265     8.7     4947    0.0
oracle    199  200  200  200  200 |  32101     8.7     5831    0.0
normal · 100 fresh seeds
level     min  p25  med  p75  max | banked  clutch  biggest  wipes
weak       48   70   80   86  122 |  11560     2.5     2478    0.2
average    76   98  110  120  146 |  15002     4.2     3066    0.0
good      104  126  135  146  175 |  18295     5.8     3643    0.0
great     124  148  157  166  195 |  21055     7.3     3989    0.0
near      141  158  169  176  198 |  22288     7.9     4128    0.0
elite     131  164  171  179  198 |  22539     8.3     4133    0.0
perfect   180  193  198  200  200 |  27135     8.9     4626    0.0
oracle    195  200  200  200  200 |  30447     9.0     6238    0.0
hard · 100 fresh seeds
level     min  p25  med  p75  max | banked  clutch  biggest  wipes
weak       49   67   79   91  122 |  10326     3.2     2246    0.3
average    73   95  106  115  145 |  13523     4.5     2821    0.0
good      100  122  129  141  172 |  16538     6.1     3191    0.0
great     114  143  150  161  188 |  18877     7.3     3551    0.0
near      123  156  166  172  200 |  20248     8.3     3691    0.0
elite     141  161  169  177  195 |  20541     8.9     3710    0.0
perfect   175  190  196  200  200 |  24943     9.3     4255    0.0
oracle    192  200  200  200  200 |  28979     9.4     6424    0.0
expert · 100 fresh seeds
level     min  p25  med  p75  max | banked  clutch  biggest  wipes
weak       46   62   71   81  116 |   8816     3.8     1871    0.6
average    58   87   97  108  140 |  11902     4.6     2433    0.2
good       90  116  125  135  168 |  14907     6.5     2847    0.0
great     106  134  146  155  180 |  17140     7.8     3121    0.0
near      128  149  155  165  187 |  18354     8.8     3301    0.0
elite     129  152  161  168  192 |  18560     9.3     3325    0.0
perfect   165  182  189  196  200 |  22859     9.7     3833    0.0
oracle    190  200  200  200  200 |  27298     9.8     6339    0.0
```

The levels' deal seeds (the first 100 of each):

```
easy · 100 deal seeds
level     min  p25  med  p75  max | banked  clutch  biggest  wipes
weak       57   82   92  100  137 |  13819     2.4     2817    0.0
average    86  110  119  132  165 |  17437     3.9     3461    0.0
good      109  136  149  156  181 |  20974     5.5     4000    0.0
great     132  159  167  175  200 |  23694     6.7     4283    0.0
near      139  173  180  188  200 |  25208     7.5     4415    0.0
elite     158  180  184  190  200 |  25766     8.1     4448    0.0
perfect   192  200  200  200  200 |  29762     8.5     4744    0.0
oracle    200  200  200  200  200 |  32045     8.5     6096    0.0
normal · 100 deal seeds
level     min  p25  med  p75  max | banked  clutch  biggest  wipes
weak       56   71   82   90  110 |  11560     2.6     2392    0.1
average    79   99  107  118  147 |  15039     4.1     3050    0.0
good       83  124  133  144  177 |  18118     5.6     3504    0.0
great     116  146  156  163  193 |  20718     6.8     3910    0.0
near      140  159  168  176  196 |  22172     7.8     4033    0.0
elite     140  164  171  179  191 |  22425     8.2     4050    0.0
perfect   180  192  197  200  200 |  26968     8.7     4606    0.0
oracle    200  200  200  200  200 |  30487     8.7     6481    0.0
hard · 100 deal seeds
level     min  p25  med  p75  max | banked  clutch  biggest  wipes
weak       50   68   77   87  119 |  10096     3.1     2208    0.3
average    65   95  103  112  138 |  13153     4.3     2732    0.1
good       92  120  129  141  158 |  16142     5.8     3166    0.0
great     110  144  153  160  178 |  18678     7.4     3487    0.0
near      116  155  165  172  194 |  19912     8.2     3663    0.0
elite     139  159  165  174  194 |  20061     8.7     3669    0.0
perfect   177  189  195  200  200 |  24518     9.2     4210    0.0
oracle    200  200  200  200  200 |  29045     9.3     6522    0.0
expert · 100 deal seeds
level     min  p25  med  p75  max | banked  clutch  biggest  wipes
weak       42   62   68   84  113 |   8788     3.5     1981    0.6
average    68   87   98  107  128 |  11812     4.3     2435    0.1
good       91  113  127  136  160 |  14887     6.2     2996    0.0
great     116  134  144  153  175 |  17028     7.4     3299    0.0
near      112  146  156  165  186 |  18265     8.5     3425    0.0
elite     130  152  161  170  192 |  18526     9.1     3470    0.0
perfect   172  180  190  198  200 |  22888     9.6     4026    0.0
oracle    200  200  200  200  200 |  27882     9.6     6376    0.0
```

The bots are almost never wiped: no bot ever holds past the third light (a third light always surges, so nothing
rewards it), and their timing error is small next to the clutch window. Real players misjudging the window, or greedy
ones holding through the lights, will be wiped more.

## Files

- `src/lib/arcade/chargebank.ts` — the sim, levels, schedule, `CHARGEBANK_STD_SPEC`, `chargebankStdParts`, checkpoints.
- `src/lib/arcade/chargebank.renderer.ts` — the art (`chargebankArtGame`), pad rectangles (`cbPadAt`), drawn from the
  state alone (cosmetic jitter from a hash of the tick). A page that sets `window.__cbState` gets the last drawn state
  (the screenshot tool's probe; display only).
- `src/lib/duel/chargebank.ts` — `ChargebankPuzzleData`, `chargebankDealOf`, `CHARGEBANK_TIME_MS`, encode / decode,
  `replayChargebankRun(seed, raw, level?)`.
- `src/lib/duel/chargebankDeal.server.ts` — the proved deals and `generateChargebank`.
- `src/puzzles/chargebank.tsx` — `ChargebankStage` (ArcadeCanvasStage, fitWorld, discrete inputs, keys),
  `ChargebankReveal`, `ChargebankIntroExample` (an ArtStill of seed 7 two lights into a warning), `chargebankPuzzleParts`.
- `scripts/chargebank-check.ts` (~1 s quick, ~10 s with `CHECKS_FULL=1`), `chargebank-oracle.ts`, `chargebank-deal.ts`,
  `chargebank-bots.ts`, `chargebank-bands.ts`, `chargebank-lib.ts`, `scripts/arcade-standard/joulz/chargebank.ts`.
- `scripts/shots/chargebank-shots.ts` + `chargebank-harness.tsx` (the real stage in Chromium, played for a few seconds);
  frames in `screenshots/joulz-games-dec-2026/chargebank-*.png` (375×667 and 390×844: live, a clutch bank, intro, reveal).

## What changed from the prototype, and why

- Integer fixed-step sim, the schedule dealt at init from the seed (the prototype drew each warning live from a running
  PRNG and its difficulty from wall time).
- The fair-mashing gap (6 ticks) and the per-tap charge falling from 500 to 100 (the prototype's 5 → 3.2 of 100), so the
  top of the meter needs steady hammering and a bot can't send a tap every tick.
- The multiplier climbs with the square of the time held, to ×6 at 10 s (the prototype: +0.32 a second, ×6 at 15.6 s). With
  a straight climb, banking as soon as the meter is full beats holding (two short holds each restart at ×1, so they earn
  more than one long one); the square makes daring pay.
- Score is the standard's parts (the prototype's score was the banked total).
- The big timer is the app's game header; the world keeps a thin time bar.
- Wipe, bank and lost messages sit across the meters' lower half so they never cover the numbers or the lights.

## Open questions for Joe

1. The multiplier curve (square, ×6 at 10 s) and whether holding through fizzles should pay more.
2. Clutch banks as an even share of the run's surges rather than so much each up to a cap.
3. Clean run's 5 a wipe: wipes are rare for steady players; a bigger cost, or drop it for another feature?
4. A subtle seeded tell on warnings that will fizzle (the README's idea)?
5. Two thumbs: the arcade stage follows one pointer at a time, so a BANK pressed while a CHARGE finger is still down is
   ignored until it lifts (taps are quick, so it rarely matters). Real buttons in the stage's overlay would allow both.
6. The difficulty figures above: Joe to tune.

## What the second half must change (shared files this work does not touch)

Registration and types
- `src/lib/duel/types.ts`: `"chargebank"` in `PuzzleType`, `ChargebankPuzzleData` in `PuzzleData` (move or re-export it
  from `src/lib/duel/chargebank.ts`); the stage can then drop `chargebankDealOf`.
- `src/lib/duel/registry.ts`: the entry built from `chargebankPuzzleParts` (key `chargebank`, category `arcade`,
  `generate: () => ({ type: "chargebank", seed: 1, bankRev: 1 })`); then `bun scripts/game-catalogue.ts` (catalogue.ts,
  catalogue.data.ts, gameModules.ts); `gameNames.ts` display name "Charge & Bank".
- `src/lib/duel/arcade.server.ts` (and `generate.server.ts`'s `generatePuzzle`): deal `generateChargebank(roomSeed, level)`
  from `chargebankDeal.server.ts`; `secrets.ts`: no private half.
- `src/lib/duel/grade.ts`: the `chargebank` case, `replayChargebankRun(puzzle.seed, answer, puzzleLevel(puzzle))`, storing
  its score, flags and `parts` (and the reveal's stored lines from `stdLines`).
- `src/lib/arcade/liveBands.ts`: `chargebank: { field: "bankRev", rev: 1, std: CHARGEBANK_STD_SPEC, born: true, … }` with a
  straight core curve (`bandCurve([0, 27000], [0, 130])`); `src/lib/arcade/standard/index.ts`: the game's spec and parts.
- `scripts/arcade-standard/joulz/chargebank.ts` → `scripts/arcade-standard/chargebank.ts` (its imports lose one `../`) and a
  line in `STANDARD_ROSTER` (arcade-standard-check).
- `src/lib/duel/arcadeGroups.ts` (or the new Joulz category): its group and `--group-*` / colour token; practice-switch-check
  fails on an active arcade game in no group.
- `GAME_LEVELS` (`gameLevels.ts`): Easy, Normal, Hard, Expert, mirroring `CB_LEVELS` (with a lever picture if wanted).
- `desktopModes.ts`: `tall`; `desktopKeys.ts`: Space / J charge, B / Enter bank.
- `instructions.ts` / `introScore.ts`: the instructions in `chargebankPuzzleParts` (the help's SCORE line must say "Total
  200" and pass intro-score-text-check's jargon rules).
- `roundMax.ts` (200), `practiceStamps.data.ts` (`bun scripts/practice-stamps.ts`), `roundSummaries.ts` /
  `progressFigures.ts` / `revealHeading.ts` as other arcade games, `gameFrame/thumbRow.ts` if wanted.
- The room's final-round slot and room settings pools (Mixed / Arcade only), `src/lib/games/moods.ts` (a mood).
Look and sound
- Sound slots in `src/lib/fx/manifest.ts` and an observer in `gameSounds.ts` (tap, bank, clutch, light 1–3, fizzle, surge,
  wipe, buzzer loss); the stage then passes `sounds`. Haptics through the listed sites only.
- Game identity (`gameIdentity/games.data.ts`, `words/moments.ts`), motif (`motifs.py`, `bun scripts/game-motifs-build.ts`),
  tile scene and poster (`bun scripts/shots/tile-scenes.ts`), `revealPalette.data.ts` (`bun scripts/reveal-palette.ts`),
  `fx/theme.ts` music bed, an intro demo when recorded.
Checks that count games change when these land: category-pool-check, room-settings-check's legacy digest,
practice-switch-check, round-max-check, tile-scenes-check, game-motifs-check, game-identity-check, sound-manifest-check,
intro-score-text-check, arcade-help-bands-check, arcade-play-check and the play-screen layout checks (arcade-play,
bottom-clearance, arcade-fill, arcade-device-bottom, arcade-room-practice), and CLAUDE.md's counts. `chargebank-check` would
go in a fast shard (`.github/ci/shards.ts`; it runs in the catch-all until then).
