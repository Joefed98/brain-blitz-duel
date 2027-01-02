# Charge & Bank (`chargebank`, `bankRev` 4), a Joulz game

## bankRev 4 (the beat and the catch, 1 Jan 2027)

Rooms deal **`bankRev 4`** (`BANK_REV_CATCH`). The agreed design is the Charge & Bank section of `docs/build-dec-2026/races-final-dec31.md`; Joe
played and passed the prototype (`docs/prototypes/chargebank-dec31/`), and this is its default beat built as a real game. Sim:
`src/lib/arcade/chargebank4.ts`, figures `CB4_TUNE` and `CB4_LEVELS` in `chargebankLevels.ts`.

**The rules.**
- **Charge on the beat.** A tap in the beat's window pays 50 (perfect) or 42 (good) times the multiplier. Two good beats raise it a step, up
  to ×6, and the beat quickens with it, gliding so no beat is much shorter than the one before.
- **A missed beat costs one step** (two notches) and nothing off the dial. Nothing leaks.
- **Bank** keeps the whole dial and sends the multiplier back to ×1. The next Charge starts the beat again. There is no part banking.
- **A warning** is three lights. Chevrons pointing out: a false alarm. Chevrons pointing in: a real surge. At the third light the beat stops
  and two bolts run round the dial. Bank before they meet and the dial is safe, with 5 % extra; do nothing and it is all lost.
- **The catch.** Charge as the bolts meet and the dial doubles (it fills to 6,000 by charging and to 12,000 by a catch). Too early or too late
  and the lot is lost. A stray tap just after the beat stops counts for nothing either way.
- **The thumb is learned.** The first taps show how late or early this thumb runs; the windows move part of the way with it, from the log
  alone, so the server learns the same.
- **The warnings are dealt from the seed**: how many, which are real, how far apart the lights fall and how long the bolts run.

| | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Beat at ×1 and ×6, ms | 860, 520 | 800, 460 | 740, 415 | 690, 375 |
| Window either side, % of the beat, at ×1 and ×6 | 31, 25 | 28, 23 | 25, 20.5 | 22.5, 18.5 |
| Perfect, ms either side | 42 | 38 | 34 | 32 |
| The catch, ms either side | 70 | 55 | 48 | 42 |
| Target, % of the deal's best line | 60 | 54 | 52 | 50 |

**The score.** One part, **Energy secured**, 200: a straight line to the deal's own target, rounded down; nothing without a deposit. The target
is a share of the best line found for that deal (`cb4Best`), worked out from the seed on both sides.

**No lag.** A tick is 16.7 ms, too coarse for a beat, so the run keeps time in sixteenths of a tick: an input carries how long before its
tick's end the finger landed (0 to 47, whole numbers; anything else is refused). On the phone `chargebank4Hand.ts` places the press by the
pointer event's own time and runs the same rules ahead on a copy, so the picture and the sound answer with the tap, before the tick that
records it. The replayed log comes to the same answer (`chargebank4-check`). The beat's sound (`src/lib/fx/chargebankBeat.ts`) is booked ahead
on the audio clock to land as the picture's pulse does, and the round's music goes quiet under it.

**Tuned with three players** (`scripts/chargebank4-lib.ts`: a timing spread, a share of beats missed and a habit of when to bank; each plays
every style and the table is their usual mix), 150 deals a level. Middle score, then the mean and the lowest and highest tenths:

| | Beginner | Good player | Master | Catches landed (good, master) |
| --- | --- | --- | --- | --- |
| Easy | 84 (87; 43 to 131) | 151 (149; 101 to 200) | 200 (197; 199 to 200) | 56 %, 95 % |
| Normal | 77 (78; 41 to 114) | 144 (141; 77 to 200) | 200 (191; 165 to 200) | 46 %, 86 % |
| Hard | 59 (62; 35 to 90) | 134 (133; 86 to 183) | 200 (187; 152 to 200) | 43 %, 83 % |
| Expert | 50 (53; 31 to 78) | 114 (115; 66 to 169) | 196 (172; 122 to 200) | 37 %, 73 % |

The catch pays against banking late from about six in ten (Easy 57 to 61 %, Normal 58 to 61 %, Hard 56 to 58 %, Expert 56 to 62 %). Hammering
Charge scores 1 to 14 on Normal and tapping by a clock 21 to 32. `bun scripts/chargebank4-lib.ts [catch|lazy] [--deals=N] [--level=…]` prints
the tables.

**The proof.** 120 seeds a level, built by `bun scripts/chargebank4-deal.ts` with their winning logs in
`scripts/fixtures/chargebank4-deal-witness.json.gz`; `chargebank4-check` replays every one through the server at exactly 200.
`chargebank4-legacy-check` replays 132 runs recorded on bankRev 1, 2 and 3 before this stamp (same log, score, flag, end state and reveal) and
deals 48 rooms as before. The pin `chargebankPreCatch` deals bankRev 3.

**The look** is the signed console with its win and loss finishes. New on it: the beat's ring closing on the dial, the gold band, the two
bolts with their gold gate, and the catch's burst.

## bankRev 3 (a beat the thumb can keep, 30 Dec 2026)

Rooms deal **`bankRev 3`** (`BANK_REV_BEAT`, `CB3_LEVELS`). Joe on a phone: "the timing of charging does not feel good." The warnings, the
multiplier, the leak and the score are bankRev 2's.

- **A steady beat** that quickens only after each real surge (bankRev 2's changed with every ring).
- **The window leans late,** as a thumb does. Ticks either side of the mark that count as on it, early and late: Easy 8 and 12, Normal
  6 and 9, Hard 5 and 7, Expert 4 and 6. On the mark earns 720, just late 440, just early 280.
- **A stray press no longer spends the ring:** it is still there to be met, for 280, so hammering does not pay.
- **Bank does not break the beat:** Charge stays shut only when banking under a real surge, until it has passed.
- The gold band on the pad is the window itself.

**The proof.** 120 seeds a level, built by `bun scripts/chargebank3-deal.ts` with their winning logs in `scripts/fixtures/chargebank3-deal-witness.json.gz`; every one is replayed through the server at exactly 200 by `action-feel-check`, and rounds on the stamps before replay to the same
run string, score and end state (`action-feel-legacy-check`). The pin `actionPreFeel` deals bankRev 2 as before.

## bankRev 2 (22 Dec 2026): timed charging, true and false warnings

The agreed gameplay changes (`docs/gameplay/games/chargebank.md`). Sim: `src/lib/arcade/chargebank2.ts` (its own step, on
bankRev 1's state and shared pieces); bankRev 1 stays whole in `chargebank.ts` for stored rounds.

| Part | Max | How |
|---|---|---|
| Energy secured (core, the only part) | 200 | a straight line of total banked value, clutch bonus included, full at the deal's own target; rounded down; 0 without a deposit |

- **CHARGE is timed.** A ring closes on a mark in the pad; a press on the mark earns 600, slightly early or late 300,
  anything else nothing. Only the first press of a pulse counts, so hammering can't mend a miss. The ring's pace quickens
  through the round. What a press earned shows at once on the pad.
- **Every warning runs all three lights**, real or false, with the same window bar after the third. Chevrons beside the
  lamps say which from the first light: pointing in, a real surge; pointing out, a false alarm. The direction is drawn, so
  it needs no sound, colour or motion; the lights' notes rise for a real one and fall for a false one. Easy also names them
  in words. Nothing else differs: chargebank2-check compares the two pictures call by call.
- **BANK gives nothing away**: it looks the same whenever something is held, and shows the ordinary value. A bank after the
  third light of a real surge is a clutch, 25 % extra; the deposit and the bonus then show as two figures. On the impact
  tick it is too late. A false alarm leaves the meter and the multiplier alone.
- **The last warning is always real and hits on the buzzer's tick.** A clutch on the tick before it still counts; anything
  held after that is lost at the buzzer, and nothing secured is ever lost.
- **One press a tick**: when BANK and CHARGE land on the same tick, a bank with something to bank wins and the charge is
  dropped (`cb2Press`, asked by the stage; the log holds the one event).
- **The TV** shows each player's banked points and, beside them, the points held at risk (the live packet's `rk`).
- No separate points for clutches, the biggest deposit or deposits under a light. The finish card and the reveal keep the
  counts as facts.

**Trial values, one place**: `CB2_TUNE` and `CB2_LEVELS` in `src/lib/arcade/chargebankLevels.ts` (pulse gaps, on and near
windows, gains, leak, light gaps, windows, warnings in each stretch, calms, the target's percentage).

| Level | Pulse gap (ticks) | On / near (± ticks) | Leak | Lights apart | Window | Warnings | Target |
|---|---|---|---|---|---|---|---|
| Easy | 40 → 33 | 7 / 13 | 1 | 66 → 54 | 48 → 42 | 10 | 80 % |
| Normal | 34 → 27 | 5 / 10 | 2 | 54 → 42 | 36 → 30 | 12 | 86 % |
| Hard | 31 → 24 | 4 / 9 | 3 | 48 → 36 | 30 → 25 | 14 | 88 % |
| Expert | 29 → 22 | 4 / 8 | 3 | 44 → 32 | 26 → 21 | 15 | 90 % |

**The target** is worked out in the sim from the deal alone (`cb2Target`): the level's percentage of what a reference run on
that schedule banks. It is the same for everyone and stands on the vault.

**200 on every deal**: 300 seeds a level (`src/lib/duel/chargebank2Deal.server.ts`, built by `scripts/chargebank2-deal.ts`),
each kept only when the steady player reaches 200 through the server replay. That player presses every pulse 50 ms late,
misses every twelfth, needs half a second to read a warning and banks two thirds of the way through the window; it never
looks ahead. The build dropped 0 / 1 / 5 / 30 seeds (easy to expert).

**What the figures say** (60 fresh seeds, human limits, median points): Normal weak 77, average 130, good 187, great 200;
Expert 60, 121, 172, 200. Losing the largest deposit still leaves 173 on Normal and 161 on Expert. Banking at every third
light, banking at once, hammering either pad and waiting for ×6 all bank less than reading the warnings on every seed
tried, on average under two thirds as much (chargebank2-check section 6).

Everything below was written for bankRev 1: its taps, fizzles, parts and full lines no longer apply to new rounds.

## bankRev 1, first half

A 60-second push-your-luck arcade game, from Joe's Dec 2026 prototype (`prototypes/joulz-dec-2026/3-charge-and-bank.html` on
`claude/joulz-prototypes-dec-2026`), rebuilt on the deterministic arcade engine and born on the arcade scoring standard.
**First half only: every file is new and nothing registers it.** The second half wires it in (list at the end).

## Round 2 (13 Dec 2026, after Joe saw the pictures)

- **Clean run is gone; Banked under pressure (15) takes its place:** deposits made while a warning light is lit (any lit
  light, a true surge's or a fizzle's; a clutch bank counts too), on a straight line full at a fixed count per level
  (`pressureFull`), the near-perfect bot's median on 200 fresh seeds: **Easy 9, Normal 9, Hard 10, Expert 10**. A wipe
  costs nothing beyond what it takes from the other parts (the charge it loses). The multiplier curve and clutch banks as
  an equal share are unchanged; still no tell for fizzles. Still `bankRev` 1 (never dealt).
- **Two thumbs:** the CHARGE pad, the meters above it (a bigger CHARGE zone) and the BANK button are real elements over
  the world (`src/components/puzzles/ChargebankPads.tsx`, ArcadeCanvasStage's `overlay` with `send`), each with its own
  pointerdown, placed in world percentages exactly over the drawn rectangles (`CB_TOUCH_ZONES`); the canvas itself takes
  no press. Keys unchanged. Proved twice: chargebank-check section 9 (happy-dom: a CHARGE pointer held down and a BANK
  press both record, and the other way round; a locked stage records none; the zones sit on the drawn rectangles), and
  the screenshot tool with real multi-touch (CDP `Input.dispatchTouchEvent` with two touch points: CHARGE held + BANK
  queues both payloads and the sim deposits; BANK held + CHARGE queues both and the sim counts the tap; PASS at 375×667
  and 390×844).
- **The reveal is a picture of the run** (`ChargebankRunView` / `ChargebankRunPicture` in `src/puzzles/chargebank.tsx`,
  `chargebankPuzzleParts.RunPicture`): four big numbers (Banked, Surges clutched n / chances, Biggest deposit, Under
  pressure), then the minute drawn on one canvas by the game's renderer (`paintChargebankRun`): the banked total as a
  gold line stepping up at each deposit, the value held as a faint glow under it, every dealt warning a faint band (red a
  true surge with its hit marked on the top edge, cyan a fizzle), clutch banks gold diamonds, other deposits under a
  light gold dots, calm deposits grey, wipes red crosses at their tick and height, the biggest deposit's figure, the
  level's full Banked figure dashed; a short key; the parts small under it, and what was lost. The data is the stored
  log replayed through the real sim on the phone (`src/lib/duel/chargebankTimeline.ts`); chargebank-check section 10
  proves it matches the replay's counts. The live HUD adds "n under pressure" under the clutches; "SURGE DODGED" no
  longer sits across a clutch's pop.
- **The oracle** adds deposits under other lit lights when a run deals fewer surges than `pressureFull`: a fizzle's last
  lit tick, else a surge's first light (then it charges again and still clutches), trying a few fixed orders and keeping
  the first plan that scores 200.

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
| Banked under pressure | 15 | a straight line of the deposits made while a warning light is lit, full at the level's `pressureFull` (Easy 9, Normal 9, Hard 10, Expert 10) |

No input scores 0; any input (even a dead tap) scores at least 1. I changed the brief's suggested "Clutch a fixed amount
each up to a cap" to an even share of the run's surges: the count of surges is seeded and countable, so a share needs no
seed dropped for having too few, and a perfect run always gets all 40. Banked under pressure counts deposits (a BANK with charge held), so a run
that banks nothing earns none of it; wipes cost nothing extra.

## Levels (plain data, `CB_LEVELS` in `src/lib/arcade/chargebank.ts`)

Figures that change over the run go from the start to the buzzer on a straight line (ticks; 60 a second).

| Level | Leak a tick | Light interval | Clutch window | Fizzles | Banked full | Deposit full | Under pressure full |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Easy | 8 → 11 | 60 → 36 | 26 → 18 | from 24 s, 15 → 25 % | 28,000 | 3,700 | 9 |
| Normal | 12 → 16 | 51 → 27 | 20 → 14 | from 16 s, 20 → 40 % | 27,000 | 3,700 | 9 |
| Hard | 14 → 19 | 44 → 24 | 17 → 12 | from 12 s, 30 → 45 % | 25,000 | 3,700 | 10 |
| Expert | 16 → 22 | 38 → 21 | 14 → 10 | from 8 s, 35 → 50 % | 24,000 | 3,700 | 10 |

The calms (after a surge, after a fizzle, the first) shorten from start to buzzer at every level and a little more each
level up. Normal follows the prototype's timings. The puzzle stores `level` only off Normal; the state carries the level's
rules (`lv`) from `cbInit(seed, level)` / `chargebankGameFor(level)`.

## The oracle and the deal

`scripts/chargebank-oracle.ts` sees the whole schedule and plays legal phone inputs only, one a tick: a CHARGE tap every 6
ticks whenever the pad is live, a BANK on the last tick before each surge (a clutch with the multiplier as high as it
gets) and on the buzzer's tick. It is never wiped. When a run deals fewer surges than the level's `pressureFull`, it adds
deposits under other lit lights (a fizzle's last lit tick, else a surge's first light), trying fixed orders and keeping the
first plan that scores 200.

`src/lib/duel/chargebankDeal.server.ts` holds 300 seeds a level, each proved by the oracle to score exactly 200 through the
server replay (encoded as the phone encodes it, replayed by `replayChargebankRun`). `bun scripts/chargebank-deal.ts
[--check]` rebuilds it byte for byte (~5 s). Candidates come from a fixed hash of 0, 1, 2, …; dropped (the oracle short of
200, almost always Biggest deposit: a run whose warnings never let one deposit reach 3,700; round 2's re-proof with
Banked under pressure): **Easy 7 of 307 (2.3 %), Normal 15 of 315 (4.8 %), Hard 15 of 315 (4.8 %), Expert 11 of 311
(3.5 %).** (Round 1, with Clean run: 3.2 / 5.1 / 5.7 / 5.1 %.) Rooms would deal
`CHARGEBANK_DEALS[level][roomSeed % 300]` (`generateChargebank(roomSeed, level)`).

## Bots and figures

`scripts/chargebank-bots.ts` (on the skill-band tool's `Human`) sees only what a player sees: lights as they come on
(after its reaction time), the meters and the clock. It hammers at its own cadence (5 taps a second weak → 10 flawless,
with spread; a tap inside the 6-tick gap is wasted), decides on each warning whether to go for the clutch (25 % weak →
100 % flawless), and when going for it reads the interval between the first two lights and presses at the third light
plus part of the window it has learnt, with its timing error; otherwise it banks on seeing the second light. After
banking under a warning it stops tapping until the warning ends. It banks when the multiplier tops out and just before
the buzzer. Figures only; nothing was tuned toward them (`bun scripts/chargebank-bands.ts --seeds=100 [--deal]`).

Round 2's figures (Banked under pressure in place of Clean run; `press` is the mean deposits under a lit light). Fresh
seeds (10,000–10,099):

```
easy · 100 fresh seeds
level     min  p25  med  p75  max | banked  clutch  biggest  press  wipes
weak       73   90   98  106  129 |  13927     2.2     2936    9.1    0.0
average    89  113  127  137  175 |  17722     3.9     3579    9.2    0.0
good      111  141  153  164  190 |  21337     5.6     4024    9.0    0.0
great     140  165  174  180  198 |  24232     6.9     4499    8.9    0.0
near      152  177  186  193  200 |  25898     7.8     4612    8.9    0.0
elite     165  181  187  192  200 |  26138     8.1     4603    8.9    0.0
perfect   193  198  200  200  200 |  30265     8.7     4947    8.9    0.0
oracle    199  200  200  200  200 |  31612     8.7     5691    9.3    0.0

normal · 100 fresh seeds
level     min  p25  med  p75  max | banked  clutch  biggest  press  wipes
weak       63   80   89   95  127 |  11560     2.5     2478    9.8    0.2
average    85  106  116  125  151 |  15002     4.2     3066    9.9    0.0
good      111  132  141  150  174 |  18295     5.8     3643    9.6    0.0
great     130  152  160  168  195 |  21055     7.3     3989    9.4    0.0
near      140  162  171  178  199 |  22288     7.9     4128    9.4    0.0
elite     136  167  173  181  199 |  22539     8.3     4133    9.3    0.0
perfect   182  194  197  200  200 |  27135     8.9     4626    9.3    0.0
oracle    196  200  200  200  200 |  30098     9.0     6202    9.5    0.0

hard · 100 fresh seeds
level     min  p25  med  p75  max | banked  clutch  biggest  press  wipes
weak       60   79   89   99  129 |  10326     3.2     2246   10.5    0.3
average    82  103  114  121  150 |  13523     4.5     2821   10.5    0.0
good      106  128  135  146  174 |  16538     6.1     3191   10.3    0.0
great     120  147  154  164  189 |  18877     7.3     3551   10.0    0.0
near      129  160  168  174  197 |  20248     8.3     3691    9.9    0.0
elite     146  164  171  179  196 |  20541     8.9     3710    9.7    0.0
perfect   172  190  196  198  200 |  24943     9.3     4255    9.7    0.0
oracle    196  200  200  200  200 |  28355     9.4     6359   10.4    0.0

expert · 100 fresh seeds
level     min  p25  med  p75  max | banked  clutch  biggest  press  wipes
weak       61   75   83   90  121 |   8816     3.8     1871   10.7    0.6
average    73   96  105  116  146 |  11902     4.6     2433   11.1    0.2
good       98  123  131  141  169 |  14907     6.5     2847   10.8    0.0
great     113  140  151  159  182 |  17140     7.8     3121   10.4    0.0
near      132  153  159  167  187 |  18354     8.8     3301   10.2    0.0
elite     132  157  163  171  191 |  18560     9.3     3325   10.1    0.0
perfect   166  183  189  196  200 |  22859     9.7     3833   10.0    0.0
oracle    196  200  200  200  200 |  26976     9.8     6267   10.7    0.0
```

The levels' deal seeds (the first 100 of each):

```
easy · 100 deal seeds
level     min  p25  med  p75  max | banked  clutch  biggest  press  wipes
weak       67   90  100  106  143 |  13824     2.4     2835    9.1    0.0
average    94  116  125  136  167 |  17448     3.9     3477    9.0    0.0
good      115  140  152  160  183 |  20987     5.5     4016    8.9    0.0
great     133  161  169  177  200 |  23670     6.6     4304    8.8    0.0
near      144  174  182  189  199 |  25209     7.5     4427    8.7    0.0
elite     160  181  186  190  200 |  25754     8.1     4461    8.7    0.0
perfect   188  198  200  200  200 |  29742     8.5     4754    8.7    0.0
oracle    200  200  200  200  200 |  31555     8.5     5925    9.2    0.0

normal · 100 deal seeds
level     min  p25  med  p75  max | banked  clutch  biggest  press  wipes
weak       66   81   91   99  118 |  11560     2.6     2392    9.9    0.1
average    88  107  115  124  152 |  15039     4.1     3050    9.7    0.0
good       91  129  138  148  175 |  18118     5.6     3504    9.4    0.0
great     122  150  160  166  192 |  20718     6.8     3910    9.2    0.0
near      143  162  170  177  193 |  22172     7.8     4033    9.1    0.0
elite     142  166  173  180  192 |  22425     8.2     4050    9.1    0.0
perfect   178  193  197  199  200 |  26968     8.7     4606    9.0    0.0
oracle    200  200  200  200  200 |  30234     8.7     6448    9.5    0.0

hard · 100 deal seeds
level     min  p25  med  p75  max | banked  clutch  biggest  press  wipes
weak       62   79   87   96  124 |  10105     3.1     2230   10.5    0.3
average    79  103  111  118  144 |  13159     4.3     2752   10.6    0.1
good      100  125  135  145  160 |  16159     5.8     3195   10.2    0.0
great     116  147  156  163  178 |  18678     7.3     3510   10.0    0.0
near      122  158  167  173  193 |  19898     8.2     3686    9.7    0.0
elite     142  161  168  175  192 |  20053     8.6     3691    9.5    0.0
perfect   176  189  193  198  200 |  24504     9.2     4231    9.4    0.0
oracle    200  200  200  200  200 |  28375     9.2     6426   10.3    0.0

expert · 100 deal seeds
level     min  p25  med  p75  max | banked  clutch  biggest  press  wipes
weak       54   74   81   94  121 |   8798     3.5     1977   10.7    0.6
average    79   96  106  114  134 |  11801     4.3     2427   11.3    0.1
good       99  120  133  141  164 |  14891     6.2     2989   10.7    0.0
great     122  139  149  158  178 |  17055     7.4     3292   10.3    0.0
near      116  150  159  168  185 |  18272     8.4     3416   10.0    0.0
elite     135  154  164  172  190 |  18527     9.1     3463    9.8    0.0
perfect   173  181  191  197  200 |  22891     9.6     4019    9.8    0.0
oracle    200  200  200  200  200 |  27495     9.6     6321   10.5    0.0
```

Banked under pressure is almost free for every bot: each one banks under every warning (at the second light, or the
clutch), so even the weak bot makes about as many deposits under a lit light as the near-perfect one (Normal 9.8 v 9.4);
the part separates players only by their rhythm, not by skill, as the bots play. Real players who bank in the calms will
score less of it.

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
- `src/lib/duel/chargebankTimeline.ts` — the reveal's timeline of a stored run (display only).
- `src/components/puzzles/ChargebankPads.tsx` — the two-thumb overlay pads.
- `src/puzzles/chargebank.tsx` — `ChargebankStage` (ArcadeCanvasStage, fitWorld, discrete inputs, keys),
  `ChargebankReveal` / `ChargebankRunPicture` (the run picture), `ChargebankIntroExample` (an ArtStill of seed 7 two lights
  into a warning), `chargebankPuzzleParts` (with `RunPicture`).
- `scripts/chargebank-check.ts` (~1 s quick, ~10 s with `CHECKS_FULL=1`), `chargebank-oracle.ts`, `chargebank-deal.ts`,
  `chargebank-bots.ts`, `chargebank-bands.ts`, `chargebank-lib.ts`, `scripts/arcade-standard/joulz/chargebank.ts`.
- `scripts/shots/chargebank-shots.ts` + `chargebank-harness.tsx` (the real stage in Chromium, played for a few seconds);
  frames in `screenshots/joulz-games-dec-2026/chargebank-*.png` (375×667 and 390×844: live, a clutch bank, intro, the
  reveal of the near-perfect bot's run and of a weak bot's run with a wipe); it also runs the two-thumb multi-touch proof.

## Look (second half, 18 Dec 2026)

The signed gallery (`docs/mockups/joulz-games-gallery/chargebank/`, signed 14 Dec 2026) ported into the app. Display only:
the sim, levels, scoring, inputs, timing and deals are unchanged, so every stored run replays and scores as before.

- **World.** Still a fixed 390×720 world (`CB_WORLD_W/H`), now laid out as the gallery: slim HUD (BANKED, the one big
  figure, with the CLUTCHED chip), the three-lamp surge rail (SURGE … CALM), the CHARGE meter (the fill, the live `+n`
  and the multiplier pill) and the BANK stack (to the goal), then the two thumb pads (CHARGE, TAP FAST / BANK, `+n`)
  at the bottom of the world (`CB_PAD_RECT`, `CB_BANK_RECT`). `ChargebankPads` reads `CB_TOUCH_ZONES` from the renderer,
  so the touch zones moved with the art (chargebank-check section 9 proves the placing). Statuses CALM / WARNING /
  BANK NOW / CLUTCH / SURGE! / SAFE / FIZZLED / TIME light the meter edge; a clutch sends the charge down a gold stream
  into the bank, a surge strikes the meter, a wipe cracks it red with sparks and a `WIPED` pop. Text shrinks to fit
  (10 px minimum on screen), never cut. The static board is cached (`deviceLayer`); `arcadeReducedEffects()` drops the
  blurs and sparks.
- **Scene.** `chargebankScene` paints the circuit board around the world (side strips at 375×667, a floor below it at
  390×844), tinted gold under a win and red under a loss (`chargebankSceneKey`: 0 play, 1 win, 2 loss).
- **Finishes.** A win is `ended && lostEnd === 0`, a loss is anything still held at the buzzer (`lostEnd > 0`). Both run on
  `finishPlaqueAge` (a presentation clock; the sim is never read for time) and are finished by about 1.95 s, because the
  arena loop parks to a frame a second 2 s after the run ends (`battery.ts` `PARK_AFTER_MS`). Win: lamps flash gold, the
  bank seals (380–1150 ms) with VAULT SEALED and a gold edge. Loss: the meter runs hot, drains (550–1250 ms) with red
  arcs and cracks, `LOST n` pops and the edge goes red (`#FF5A6E`). At `CB_CARD_MS` (1300 ms) the world dims and the
  RUN BANKED card counts up (Banked, Surges clutched n / chances, Biggest deposit, Under pressure or, on a loss, Lost at
  the buzzer in red, and the Score from `chargebankScore`), gold-framed on a win, red-framed on a loss. The stage holds
  the submit for `CB_HOLD_MS` (3000 ms, `endHoldMs`).
- **Reveal.** `ChargebankRunView`: BANKED and its figure, three tiles (Clutched, Biggest, Under a light), the run picture
  (`paintChargebankRun`: warning bands with their lamps, FULL line, held glow, the banked step line, wipe bolts, clutch
  marks, biggest and final labels; it fills the reveal's spare height down to `CB_RUN_MIN_H`), the key, the parts and
  the lost line. The gallery's POINTS figure is left out: ArcadeReveal shows the stored score (rule 7).
- **Shots (a tool, not a check).** `bun scripts/shots/chargebank-shots.ts [--out=dir] [--scale=1|2] [--only=a,b]
  [--no-thumbs]` drives `scripts/shots/chargebank-harness.tsx` with a paused fake clock and exact sim ticks (bot logs fed
  through the dev audit hook), and shoots start, charging, warning, clutch, the win clutch, wipe, win and loss moment /
  payoff / banked, both reveals and the intro at 375×667 and 390×844; it also proves two thumbs down at once reach both
  pads.
- **Open questions.** Whether a wipe on the last surge (nothing held at the buzzer) should read as a win; whether a tiny
  amount held at the buzzer should still get the full loss finish.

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
3. Banked under pressure: every bot earns it nearly in full (see the figures); a minimum deposit for it to count, or a
   count that grows with the run's warnings, would make it harder to pick up with small banks.
4. A subtle seeded tell on warnings that will fizzle (the README's idea)?
5. (Done in round 2: the pads are real overlay buttons, both thumbs work.)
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
- `src/lib/duel/registry.ts` (the definition): `RunPicture: ChargebankRunPicture` (already in `chargebankPuzzleParts`) so
  ArcadeReveal draws the run picture (`useHasRunPicture`).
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
