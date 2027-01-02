# Blockzone

## blockfallRev 7 (its own levels, 2 Jan 2027: what rooms deal)

The difficulty pass (`docs/arcade-difficulty-jan2027.md`). On blockfallRev 6 a good player scored about 82 and a master 148 at every level:
the levels were no harder than each other and 200 was out of reach. Rooms, practice, rated play and the Daily deal
**`blockfallRev 7`** (`BLOCKFALL_REV_LADDER`, `BLOCKFALL7_LEVELS`). The play, the controls and what a row earns are blockfallRev 6's.

- **Every run starts calm and ends fast.** Ticks a row, a step every 15 s: Easy 72 to 36, Normal 56 to 22, Hard 40 to 6, Expert 34 to 4.
- **The score fills at the level's own points** (`full`): Easy 108, Normal 112, Hard 125, Expert 140 (200 at every level before). The
  run ends when it is full, as before.
- **Easy has no stepped shapes**: in every bag they come as a square and a bar. Hard starts with columns up to 2 high (4 before),
  Expert up to 5 with three covered gaps (7 before).
- **The deal** is blockfallRev 6's 120 seeds a level, each proved again to exactly 200 through the server's grade
  (`arcade-difficulty-check --full`). `arcadePreDifficulty` deals blockfallRev 6, which replays and grades as before.
- The welcome page's board and the live duel stay on blockfallRev 6.


## blockfallRev 6 (cascades and Hold, 22 Dec 2026)

Rooms, practice, rated play and the Daily deal **`blockfallRev 6`** (`BLOCKFALL_REV_CASCADE`), the rules agreed in
`docs/gameplay/games/blockfall.md`, at every level. Gated on the stamp in the same sim (`src/lib/arcade/blockfall.ts`);
blockfallRev 1 to 5 replay exactly as before (blockfall-check, moon-blockzone-check, blockfall-ladder-check). The era pin
`blockfallPreCascade` deals blockfallRev 5.

- **The run:** 90 s, a 10 by 20 well, shuffled bags of seven, three previews, Hold once a placement (the piece comes back
  in its first turn). It ends at the buzzer, at a blocked entry (a new piece with no room, or one that locks wholly above
  the well) or once a finished cascade has made 200; `endTick` is then the placement's own tick. A piece still in the air
  at the buzzer places nothing; a placement made before it resolves in full.
- **Cascades** (`bf6Resolve`): full rows go together. What is left is grouped by shared edges, whichever pieces the
  squares came from; corners don't join. A group that reaches the floor stays; the loose ones fall together, a row at a
  time, each rigid, until a part of each rests. New full rows go the same way, until none is left. Nothing falls without a
  clear. The groups are formed at the clear and don't join sideways on the way down.
- **Shown before the next piece:** the rows for 10 ticks (`BF6_CLEAR_TICKS`), then the fall at 2 ticks a row
  (`BF6_FALL_TICKS`). The clock runs; the next piece waits.
- **Controls:** drag to move, tap to turn, drag down to soft-drop, flick down to drop, the reserve (top left) for Hold and
  a small button (top right) to turn back. Computer: arrows, Space, Z to turn back, Shift or C for Hold.
- **Levels** (`BLOCKFALL6_LEVELS` in `retroLevels.ts`): Easy falls at two thirds of Normal's speed with a 45 tick lock wait;
  Hard falls 1.7 times as fast (24 ticks) over columns of up to 4 blocks; Expert nearly 3 times as fast (18 ticks) over up
  to 7 with three covered gaps. Easy and Normal start empty. No starting row holds more than 5 squares, so no first piece
  can clear one. The bags are the seed's at every level.
- **No Overcharge.** No parts for pieces placed or a low stack.

| Part | Max | How it pays |
| --- | ---: | --- |
| Rows (core) | 200 | a placement's own rows together pay 3, 7, 12 or 18 for one, two, three or four; a row a cascade clears pays 3 and 1 more, the extras up to 15 a run |

Any played run scores at least 1; no input 0. The points a row and the cap are Trial, named at the top of the sim.

**The deal** (`src/lib/duel/blockfallDealV6.server.ts`, built by `scripts/blockzone6-deal.ts`): 120 seeds a level, each taken
to exactly 200 through the server replay by `scripts/blockzone6-oracle.ts` within Joe's human limits (0.25 s to react, 0.15 s
a gesture). `blockzone6-check` re-proves all 480 and checks the cascade against a second simulation. An intro demo recorded
on an older stamp does not play.

# blockfallRev 2 (3 Nov 2026)

## blockfallRev 4 (Overcharge, stage 12 O1, 3 Dec 2026)

Rooms, practice, rated play and the Daily deal **`blockfallRev 4`** (`BLOCKFALL_REV_OVERCHARGE`), Joe's rule for Overcharge (a new stamp per
game, older rounds replay exactly, no score-band tuning). It is blockfallRev 2 at Normal and blockfallRev 3 at the levels's game exactly at every level (the same proved deals, gravity, previews and full lines),
on exactly the seed blockfallRev 2 at Normal and blockfallRev 3 at the levels dealt, with one **Overcharge** window a run:

- **The window:** 8 seconds (480 ticks), its start drawn once from the room seed's own Overcharge stream (`ocWindow` in
  `src/lib/arcade/overcharge.ts`), inside 25 %–65 % of the run; the same for every player and every level of the seed,
  never from how a run is going.
- **Scoring:** every line cleared inside the window counts twice towards Lines (`ocExtra`; the part's straight line takes lines + those, still capped at 95, and the total at 200). Pieces, multi-line clears and the low stack are blockfallRev 2's (3's at a level). The reveal's line reads "23 lines (4 in Overcharge)"; the help's spec is `BF_ZONE_STD_SPEC_OC` (its Lines line says lines count twice in Overcharge).
- **Built** by the shared wrapper `withOvercharge(game, units)` (overcharge.ts): the game before it, plus the window on the
  state and the units won inside it counted once more.
- **On screen:** the shared game-feel layer (presentation only; since O1 for every game whose state has a window): the gold
  edge building in the last 1.5 s before it, the steady edge, the "2× OVERCHARGE" pill and `shared.overchargeStart` during
  it, three slow end pulses (three gentle steps under reduced motion), then the power-down haptic and
  `shared.overchargeEnd`. The "?" help has a help-only Overcharge line.
- **States** add `oc` and `ocExtra`, folded into the checkpoint checksum last, so every older stamp's checksums are
  unchanged. The pin `blockfallPreOvercharge` deals blockfallRev 2 (Normal) and 3 (the levels) as before.
- **Intro demo:** a demo recorded on blockfallRev 2 or 4 plays; re-recording comes in the final pass.
- No score simulations or tuning: Joe tunes the numbers later. overcharge-o1-check proves it.

Blockfall is shown as **Blockzone** since 3 Nov 2026 (`gameNames.ts`; the id stays `blockfall`). Rooms and practice
deal `blockfallRev` 2; a blockfallRev 1 round (below) replays and scores exactly as before (moon-blockzone-check replays
12 runs recorded on main; blockfall-check keeps proving rev 1's rules and deal).

## What changed (Joe's brief)

- **90 s** (`BF_ZONE_RUN_TICKS`; the definition's clock 93 s, `BLOCKFALL_TIME_MS`, Gemstone's precedent: older 60 s
  rounds still end at 60 s). Gravity a step faster every 15 s over six steps, a row every 48, 42, 36, 31, 27, then 24
  ticks (`BF_ZONE_GRAVITY`: gentler than rev 1's 48 → 16, so slower players don't top out half way).
- **No hold** and **no pads**: the hold input is outside the stamp's input ranges (the server flags and drops it) and
  does nothing in the sim; the HOLD, TURN and DROP pads are gone.
- **Gestures only on a phone:** drag sideways to move (a column per 34 world px), tap to turn, drag down for the soft
  drop (input k6, a 1 while the finger drags down, 0 when it lifts or turns back: the piece falls a row every 2 ticks),
  flick down to hard-drop. **Computer:** ← → move, ↑ turns (Z the other way), ↓ soft-drops while held, Space drops.
- **Lock delay:** a piece that touches down locks after 30 ticks (0.5 s); a move or turn that succeeds while it rests
  starts the wait again, at most 10 times a piece (`BF_ZONE_LOCK_RESETS`; rev 1 counted resets in the air too, up to 15).
  A hard drop still locks at once.
- **A bigger board:** the freed space under the well goes to the well: 34 px squares (340 × 680, was 29 px), the next
  three and the speed in a column on its right, the HUD chips LINES, PIECES and MULTI across the top (`bfLayout`).
- **The look (both revisions, display only):** bevelled blocks (a lit top-left edge, a shaded bottom-right edge, a
  neon rim and an inner highlight), a softly glowing well edge over a faint grid, a clearer ghost (a faint tint inside
  the piece's solid rim, hidden once the piece is on it) and a short white-cyan line-clear flash (12 ticks). Our own
  colours in Retro's cyan family; no borrowed name, word or music.

## Parts (200 in all)

| Part | Max | How it pays |
| --- | ---: | --- |
| Lines (core) | 95 | `stdLine(95, lines, 51)`: a straight line, full at **51** lines |
| Pieces placed | 65 | 1 for every piece placed, up to 65 |
| Multi-line clears | 24 | 4 for two lines at once, 8 for three, 12 for four, up to 24 |
| Low stack | 16 | at the buzzer: 16 with the highest block in the bottom 4 rows, 0 at row 10 or above, a straight line between; 0 after a top-out |

Any played run scores at least 1; no input 0. **Why a pieces part:** on 90 s the lines alone spread the levels far
wider than the targets (weak 6 lines, average 14, elite 50: a straight line on lines can't give weak 30–60 and elite
185–195 at once), and slower players top out; pieces placed (a fixed 1 each, capped) is what a steady player earns
whether or not rows clear, so the bottom of the scale lifts without touching the top. The core's full mark (51 lines)
sits just above the elite median (50) so elite stays under 200 and flawless alone reaches it.

## The deal and the proof of 200

`bun scripts/blockfall-deal.ts --rev=2` builds `src/lib/duel/blockfallDealV2.server.ts`: 300 seeds from the same seed
list, each one the oracle (`scripts/blockfall-oracle.ts`, `rev` 2: no hold, a look one piece ahead, a well for fours
until the multi part is full, then flat play and the last 20 s kept low) takes to exactly 200 through the server
replay (18 dropped). Rooms deal `BLOCKFALL_DEAL_V2[room seed % 300]`. moon-blockzone-check re-proves 24 seeds (all 300
and the file byte for byte with `CHECKS_FULL=1`); arcade-standard-check's entry plays four.

## Medians, weak → flawless, before → after (fresh seeds 10000–10059, the server replay)

| Level | blockfallRev 1 (60 s) | blockfallRev 2 (Blockzone, 90 s) | Target | Lines | Lines part | Pieces | Multi | Low |
| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| Weak | 24 | **58** (42–73) | 30–60 | 6 | 11 | 43 | 0 | 0 |
| Average | 48 | **91** (68–108) | ~90 | 14 | 26 | 58 | 4 | 0 |
| Good | 92 | **123** (102–143) | 120–140 | 24 | 44 | 65 | 12 | 2 |
| Great | 137 | **148** (125–170) | ~160 | 30 | 55 | 65 | 24 | 5 |
| Near-perfect | 174 | **175** (154–188) | ~175 | 42 | 78 | 65 | 24 | 8 |
| Elite | 195 | **195** (172–200) | 185–195 | 50 | 93 | 65 | 24 | 13 |
| Flawless | 200 | **200** | 200 | 83 | 95 | 65 | 24 | 16 |

Room seeds 0–59: 59 / 88 / 117 / 147 / 171 / 190 / 200. Great sits a little under "about 160" (148): the parts that
would lift it (the multi part) are already full at great, and raising the core's line would push near-perfect and
elite past their targets; left for Joe's call with beta data.

The bots are the skill-band bots (`scripts/arcade-skill-bands/bots/blockfall.ts`), unchanged but for no hold on
blockfallRev 2; flawless is the oracle. `bun scripts/new-arcade-bands.ts blockfall --from=10000` measures it.

## Sounds

Slots `blockfall.move` (new), `.turn`, `.lock`, `.clear`, `.bigClear`, `.topOut` and `music_blockfall`; `blockfall.hold`
removed. Each plays a library sound until Joe's file is set (`docs/sound-cues/moon-climb-blockzone.md`).

## Checks

moon-blockzone-check (~25 s: the legacy runs, the rules, the deal, the bands, names and help), blockfall-check (rev 1),
arcade-standard-check's entry (`scripts/arcade-standard/blockfall.ts`, rev 2), arcade-self-replay-check's entry
`blockfall/zone` (appended), the replay fixture (one blockfallRev 2 run appended to `scripts/fixtures/replay-runs.json`).

---

# Blockfall on the arcade scoring standard (blockfallRev 1, 1 Nov 2026)

A new Arcade game in the **Retro** group (`src/lib/duel/arcadeGroups.ts`), born on the standard: `blockfall` (working
name; Joe may rename it in `gameNames.ts`), a 60 s run (63 s round clock). Sim `src/lib/arcade/blockfall.ts`, art
`blockfall.renderer.ts`, stage `src/puzzles/blockfall.tsx`, replay `replayBlockfallRun` (`src/lib/duel/blockfall.ts`),
deal `src/lib/duel/blockfallDeal.server.ts`.

## Rules

- A 10 × 20 well, two hidden rows above it where pieces appear. Pieces of four squares in the seven shapes.
- **The order is seeded:** shuffled bags of seven, drawn with the engine's PRNG from the stored seed, so every player
  in a room gets the identical sequence. The next three pieces show on the right; one piece can be held (once per
  piece); a dashed ghost shows where the falling piece lands.
- **Controls (phone):** drag sideways to move (one column per 29 world px), tap to turn clockwise, flick down to drop
  (at least 40 px and 0.7 px/ms), a slow drag down steps a row at a time. Under the well, within thumb reach, three
  pads send the same inputs: HOLD, TURN, DROP (the held piece's box also holds). **Computer:** ← → move, ↑ (or X) turns,
  Z turns the other way, ↓ steps down, Space drops, C holds (`DESKTOP_KEYS`).
- **Speed rises every 15 s:** gravity is a row every 48, 34, 24, then 16 ticks (`BF_GRAVITY`). A piece that can no
  longer fall locks after 30 ticks; a move or turn that succeeds restarts that wait, at most 15 times a piece.
- A turn that's blocked tries small kicks (one or two columns either way, one row up).
- Full rows clear at once (the band flashes white-cyan).
- **Topping out** (a new piece overlapping the stack, or a piece locking wholly in the hidden rows) ends the run
  early; its score is kept (the low-stack part is 0).
- Inputs (k1 move by `a` columns, k2 turn, k3 drop, k4 hold, k5 one row down), one per tick, are the phone's log; the
  server replays it on the stored seed and keeps its own score.

## The look

Our own block style in Retro's neon cyan family: each square a glass tile, a dark tinted core inside a bright neon rim
with a small corner glint and a faint inner glow line; the ghost is the rim alone, dashed. The shapes' colours are our
own set (pale lilac, cyan, sky, mint, violet-blue, aqua, cobalt), not the classic one. The cabinet is deep navy fading
to black, a faint cyan grid in the well, a dashed gold line at the top of the bottom four rows (the low-stack mark).
No borrowed name, word or music: the game is called Blockfall in every string, and its bed is Fission's Retro track.

## The deal and the proof of 200

`bun scripts/blockfall-deal.ts` keeps 300 seeds (from the skill-band tool's room-seed hash of 0, 1, 2, …) that the
oracle (`scripts/blockfall-oracle.ts`) plays to exactly 200 through the server replay (8 dropped). The oracle sees only
what the screen shows (the piece, the next three, the hold), plays a piece about every 0.5 s through the shared
planner (`scripts/blockfall/planner.ts`): a well down the right edge for fours until the multi-line part is full, then
flat play, and over the last 12 s play that keeps the stack low (a piece that would leave it above four rows in the
last 200 ticks is left in the air). Rooms deal `BLOCKFALL_DEAL[room seed % 300]`. blockfall-check re-proves 24 deal
seeds at quick depth and all 300 (and the file byte for byte) with `CHECKS_FULL=1`.

## Parts (200 in all)

| Part | Max | How it pays |
| --- | ---: | --- |
| Lines (core) | 140 | `stdLine(140, lines, 33)`: a straight line, full at 33 lines |
| Multi-line clears | 40 | 4 for two lines at once, 8 for three, 12 for four, up to 40 |
| Low stack | 20 | at the buzzer: 20 with the highest block in the bottom 4 rows, 0 at row 10 or above, a straight line between (`stdLine(20, 10 − height, 6)`); 0 after a top-out |

Any played run scores at least 1; no input 0.

## The core's target

The brief asked for the core to be full at the "near-flawless" median. Measured first at the near-perfect median (27
lines), near-perfect, elite and flawless all had a median of 200 (no gap at the top). Read as the **elite** level (the
band just below Flawless), the core is full at the elite median, **33 lines**, which keeps clear gaps at the top.

## Medians, weak → flawless (`bun scripts/new-arcade-bands.ts blockfall`, deal seeds for room seeds 0–59, server replay)

| Level | Score, median (p10–p90) | Lines | Lines part | Multi | Low |
| --- | --- | ---: | ---: | ---: | ---: |
| Weak | 21 (8–50) | 5 | 21 | 0 | 0 |
| Average | 40 (25–70) | 8 | 33 | 4 | 0 |
| Good | 91 (71–104) | 16 | 67 | 4 | 20 |
| Great | 137 (106–145) | 22 | 93 | 24 | 20 |
| Near-perfect | 174 (134–183) | 27 | 114 | 40 | 20 |
| Elite | 200 (191–200) | **33** | 140 | 40 | 20 |
| Flawless | 200 | 53 | 140 | 40 | 20 |

Fresh room seeds (10000–10059): 24 / 48 / 92 / 137 / 174 / 195 / 200.

The bots (`scripts/arcade-skill-bands/bots/blockfall.ts`) think a base 1.1 s a piece (the level's think scale), then
make the phone's gestures, each with its own hand time (taps about 200 ms, the drag 230 ms, the flick 180 ms; only
part of it shrinks with skill), pick among the planner's best few landings blurred by the level's judgement, and slip
a column now and then. Weak and average players play flat and never hold; good players hold; great and better keep a
well for fours and play the last 10 s low.

## Checks

blockfall-check (~3 s): the bags, the rules (moves, kicks, drop, hold once, gravity steps, lock wait, clears,
top-out, the buzzer), replay determinism and tampering, the deal's proof, the bands rising and the help.
arcade-standard-check's entry (`scripts/arcade-standard/blockfall.ts`), arcade-self-replay-check's entry, the replay
fixture (`scripts/fixtures/replay-runs.json`, one run appended). The intro demo is on the later list (the intro shows
its still).

## Levels (D5, 23 Nov 2026)

The polish plan's D5 (`docs/polish-plan-final/difficulty-spec.md` "Blockzone"). The lever is **how fast the pieces
fall**. Normal is unchanged: blockfallRev 2, its own proved deal, no refit (Joe, 23 Nov 2026). Easy, Hard and Expert
deal a new stamp, **blockfallRev 3** (`BLOCKFALL_REV_LEVELS`): Blockzone's play exactly, on the levels' own table
(`BLOCKFALL_LEVELS_V3` in `src/lib/arcade/retroLevels.ts`); blockfallRev 2's level rounds replay on theirs
(`BLOCKFALL_LEVELS`, `blockfallGameFor(rev, level)` picks the table by stamp). Checks written for blockfallRev 2's
levels pin `blockfallPreLevels` (`pinBlockfallPreLevels`).

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Stamp | blockfallRev 3 | blockfallRev 2 | blockfallRev 3 | blockfallRev 3 |
| Fall (ticks a row, the six 15 s steps) | 72, 63, 54, 47, 41, 36 (150 %) | 48, 42, 36, 31, 27, 24 | 12, 11, 9, 8, 7, 6 (25 %) | 7, 6, 5, 5, 4, 4 (15 %) |
| The first piece falls the well in | 24 s | 16 s | 4 s | 2.3 s |
| Lock delay (ticks) | 45 | 30 | 15 | 12 |
| Previews | 5 | 3 | 2 | 1 |
| Lines full at | 15 | 51 | 51 | 51 |
| Low stack full in / nothing from (rows) | 10 / 16 | 4 / 10 | 4 / 10 | 5 / 11 |
| Average player (mean) | 153.9 | 87.0 | 54.4 | 27.4 |
| Realistic elite (mean) | 196.8 | 182.8 | 172.7 | 154.7 |
| Elite runs at 200 | 80 % | 33 % | 26 % | 22 % |
| 200 proved on | 300 seeds | Normal's deal (300) | 300 seeds | 300 seeds |

Measured on the recorded ladder (`scripts/fixtures/d5-ladder-blockfall.json.gz`, `bun scripts/d5-ladder-record.ts
blockfall --deals=288`: 288 deals a level, the average and elite skill-band players under the human limits, graded by
the server). Joe's ladder test holds: the average steps down 66.9, 32.6 and 27.0 points; every level's average is above
15; the elite reaches 200 less often each level up (80, 33, 26, 22 %), on Expert on more than a fifth of runs. The
margins between Normal, Hard and Expert are narrow: the realistic elite hard-drops every piece at its own pace, so a
faster fall costs it only top-outs (10 %, 24 % and 50 % of its runs on Normal, Hard and Expert), and its 200 is mostly
decided by the low stack at the buzzer at every level. Easy's low stack (full in the bottom 10 rows, the realistic
elite's three-in-four there) and Expert's (the bottom 5) are the levels' own lines; Hard keeps Normal's.

Before (blockfallRev 2's levels, 96 deals a level, the same players): average 94.6 / 87.2 / 84.4 / 79.3, elite 187.0 /
181.8 / 174.3 / 165.9 and at 200 on 36 / 35 / 2 / 0 % of runs.

**The proof.** Each level deals from its own list (`src/lib/duel/blockfallLevelDeals.server.ts`, 300 seeds a level,
built by `bun scripts/blockfall-level-deal.ts [--check]`, ~25 min): a seed is kept only if the oracle held to Joe's
human limits (`scripts/blockfall-limited-oracle.ts`) scores exactly 200 through the server replay with its log within
the limits. The oracle plays as the frame-exact one does (a well for fours until the multi-line part is full, flat play,
the last stretch low, one piece looked ahead) but every gesture is a human's: the first 0.25 s after a piece appears,
then one every 0.15 s, across pieces too; because the piece falls while the gestures land, each landing is planned in
time through the level's own sim. Candidates are Normal's deal's own hash of 0, 1, 2, …; 0 were dropped on Easy, 76 on
Hard and 28 on Expert. The same oracle takes 57 of the first 60 of Normal's own deal (proved by the frame-exact oracle)
to 200 (the other three miss the low stack by one or two rows); Normal's deal is unchanged.

**The bot.** The elite already keeps the limits (it thinks about 0.35 s before a piece's first gesture and takes about
0.15 s a gesture), so it was not changed; it never reads the previews, so Easy's five and Expert's one are felt only
through the fall.

**Display.** The stage plays the stored stamp (`blockfallArtGame(view, rev, level)`); the SPEED label sits under the
last preview when a level shows more than three; the reveal replays at the run's level.

Checks: `scripts/blockfall-ladder-check.ts` (the legacy fixture `scripts/fixtures/blockfall-ladder-legacy.json.gz`,
recorded by `scripts/blockfall-ladder-legacy-record.ts` before the change; the deal and pin; the levels as dealt; the
proof on a sample of every level's seeds, all with `CHECKS_FULL=1` and the deal file rebuilt; the ladder; random play
agreeing with the server; the lever picture).
