# Mahjong Solitaire on the arcade scoring standard (mahjongRev 8, 2 Jan 2027; mahjongRev 7, 26 Dec 2026; mahjongRev 6, 22 Dec 2026; mahjongRev 1, 30 Oct 2026; mahjongRev 2, 31 Oct 2026)

## Rev 8 (a clock for each level, 2 Jan 2027: what rooms deal)

The difficulty pass (`docs/arcade-difficulty-jan2027.md`). On mahjongRev 7 every level gave 75 s, so a beginner scored 60 and a good player about
120 whichever they chose. **`mahjongRev 8`** (`MAHJONG_REV_CLOCKS`, `MAHJONG_CLOCKS`) is rev 7's stacks, bridges, deals and points (Pairs 144,
Speed 56 for a clear) on a clock for each level:

| | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| The run | 110 s | 90 s | 75 s | 65 s |
| Full Speed by | 50 s | 48 s | 48 s | 46 s |

- **The deals are rev 7's**, 200 a level; each one's own clearing order, a tap every 0.9 s, clears it in 43.3 s and scores exactly 200 through
  the server's grade (`arcade-difficulty-check mahjong --full`).
- "Tile rush" stays a Hard clear within 75 s, which is Hard's whole clock.
- `arcadePreDifficulty` deals mahjongRev 7. Rounds on the stamps before replay and grade as before.

## mahjongRev 7 (two bridges, 26 Dec 2026, "Game changes, Arcade B")

The outside review: the best decision, which bridge to lift first, was buried under a two-minute tidy-up. So: 24 pairs, two
bridges, 75 seconds, at every level. Matching, bridges, Undo, Reset, hold to preview and no Shuffle are as on mahjongRev 6.

| Part | Max | How |
| --- | --- | --- |
| Pairs (core) | 144 | 6 for each of the 24 pairs |
| Speed | 56 | a clear only: full by 45 / 48 / 50 / 50 s, 0 at the 75 s buzzer |

- **The stacks** (`MAHJONG_TWO_STACKS`): three layouts of 48 tiles built round the two bridges (one above the other, side by
  side, on a stair), the seed's pick. 24 or 30 of the 48 tiles can only be reached by lifting a bridge. The state keeps
  `stack`, so a layout is never looked up by the board's length (an older stamp has a 48-tile board).
- **The choice:** both gold-capped pairs always lie outside both bridges, so either bridge can go first. A deal is kept only
  if both orders can clear it, one is clearly quicker, and the quicker one shows: more of the tiles seen under it have a
  match in the open. That is what the help teaches: lift the bridge whose tiles you can match.
- **On screen:** five columns, so a tile is 69.6 wide in place of 57.5. A tap on a tile under a bridge lights its bar, rings
  its two gold-capped tiles and outlines what lies on them (`mahjongPath`, 1.8 s). The gold cap shows on a covered tile too.
  Holding a partner still shows what the pair frees.
- **Levels** (**Trial**, all in `MAHJONG_TWO_RULES`, `src/lib/arcade/mahjong.ts`): what differs is how deep the gold-capped
  tiles lie and how many faces are dealt four times (2 / 4 / 7 / 9). Easy: all four free from the start, and free hints.
  Normal: one of each pair has a tile in its way. Hard: all four do. Expert: one of each pair two tiles down or more.
- **The deals** (`src/lib/duel/mahjongTwoDeals.server.ts`, 200 seeds a level, `scripts/mahjong-two-deals.ts`, whose `TWO_AIM`
  holds each level's window): built backwards, so the build order clears each; cut by person-like lines
  (`scripts/cards/mahjongTwoLines.ts`).
- **200 on every deal:** all 800 replay their clearing order at a tap every 0.9 s (43.3 s) to exactly 200 through
  `gradeSubmission` (`scripts/mahjong-two-check.ts`).
- **The ladder, measured** (person-like lines on all 800 deals): lines that never run out of pairs 100 / 98 / 68 / 43 %; the
  better bridge first saves 1.3 / 5.0 / 6.4 / 7.8 s; tiles lying on the four gold-capped tiles 0 / 2 / 4.3 / 7.3.
- **Bots** (60 runs a level; weak / average / good / great / near-perfect): Easy 60 / 90 / 126 / 162 / 194, Normal
  60 / 84 / 120 / 157 / 191, Hard 60 / 84 / 114 / 151 / 195, Expert 60 / 78 / 102 / 151 / 185. The good bot takes 17 to 21 of
  the 24 pairs and seldom clears in 75 s; the great one clears 95 / 80 / 55 / 52 %. Bots, not people.
- **Pin:** `arcadePreB` deals mahjongRev 6 with its own help. Challenge "Tile rush" (a Hard clear within 75 s) is met by any
  Hard clear on this stamp.

## mahjongRev 6 (keystones and bridges, 22 Dec 2026, `docs/gameplay/games/mahjong.md`)

Clear a stack in matching pairs of free tiles. Some tiles lie under a bridge, which only its own marked pair lifts. No
Shuffle, no Overcharge, no points for a keystone; Undo and Reset are free and unlimited while the clock runs.

| Part | Max | How |
| --- | --- | --- |
| Pairs (core) | 160 | a straight line on the deal's pairs (28 / 36 / 40 / 44) |
| Speed | 40 | a clear only: full by 70 / 65 / 75 / 80 s, 0 at the buzzer |

- **The bridge:** a plank across two or three tiles side by side on one layer. It holds them down until its keystone pair is
  taken; each pair lifts one bridge. Keystones are two tiles whose face appears nowhere else, so they match only
  each other. Which bridges are up is read from the tiles left (`mahjongBridgeDown`), never stored, so Undo of a keystone
  pair puts its bridges back too. Once a bridge lifts, the tiles under it are ordinary tiles.
- **Score:** pairs off the board, so a pair undone and taken again counts once.
- **Preview:** with a tile picked, press and hold its partner (`MAHJONG_HOLD_MS`, 300 ms) to see the tiles the pair would free
  and the bridges it would lift; letting go takes nothing. A shorter press takes the pair. Both are on the phone only: the
  run records the tap alone.
- **Levels** (**Trial**, `MAHJONG_BRIDGE_RULES` in `src/lib/arcade/mahjong.ts`): 56 / 72 / 80 / 88 tiles; 120 s, Expert 110 s.
  Easy one short bridge with its keystones open from the start, and free hints (Easy alone; keystones first). Normal one
  bridge whose keystones are dug for. Hard three, the last one's keystones one under each of the others. Expert four, each
  hiding a keystone of the next.
- **The deals** (`src/lib/duel/mahjongBridgeDeals.server.ts`, 200 seeds a level, built by `scripts/mahjong-bridge-deals.ts`):
  each is built backwards, so its build order clears it. The levels are cut by how often a line that takes what frees
  most, with some noise and no Undo, still clears a deal (`mahjongBridgeForgiveness`): mean 100 %, 99 %, 70 %, 51 %.
- **200 on every deal:** all 800 replay their build order to exactly 200 through `gradeSubmission`
  (`scripts/mahjong-bridges-check.ts`, with Undo through interconnected releases, and the older stamps' runs unchanged).
- **Bots** (60 deals a level; weak / average / good / great / near-perfect): Easy 99 / 133 / 169 / 190 / 196, Normal
  71 / 101 / 141 / 169 / 188, Hard 56 / 84 / 118 / 155 / 163, Expert 45 / 67 / 97 / 115 / 148. Bots, not people.
- **States** add `bridges` and `keys` on this stamp alone. The pin `mahjongPreBridges` deals mahjongRev 5 as before. An intro
  demo of the older rules still plays under the pin but is not the intro's; a new one is to be recorded.

## mahjongRev 4 (Overcharge, stage 12 O4, 4 Dec 2026)

Rooms, practice, rated play and the Daily dealt **`mahjongRev 4`** (`MAHJONG_REV_OC`) at every level, Joe's rule for
Overcharge (a new stamp per game, older rounds replay exactly, no score-band tuning). It is mahjongRev 2's game exactly at
Normal and mahjongRev 3's at Easy, Hard and Expert (the same boards, built and proved on that play revision; the state keeps
it in `rev`), with one **Overcharge** window a run:

- **The window:** 8 seconds (480 ticks), its start drawn once from the puzzle's seed's own Overcharge stream (`ocWindow` in
  `src/lib/arcade/overcharge.ts`), inside 25 %–65 % of the run; the same for every player and every level of the seed,
  never from how a run is going.
- **Scoring:** every pair taken inside the window counts twice towards Pairs (`ocExtra`; the core's straight line takes
  the pairs + those, still full at the board's pairs and capped at 150, the total at 200). No shuffles, speed and the
  costs are as before. The reveal's line reads "30 of 36 pairs (4 more in Overcharge)".
- **Undo and Reset** take pairs away, so the window counts the most pairs the run has held (`ocHigh`, the shared
  `withOverchargeHigh` in overcharge.ts): a pair undone and taken again inside the window counts once, and one undone
  after it keeps its extra.
- **On screen:** the shared game-feel layer (presentation only; since O1 for every game whose state has a window): the gold
  edge building in the last 1.5 s before it, the steady edge, the "2× OVERCHARGE" pill and `shared.overchargeStart` during
  it, three slow end pulses (three gentle steps under reduced motion), then the power-down haptic and
  `shared.overchargeEnd`; the game header's "Double points · Ns". The "?" help has a help-only Overcharge line.
- **States** add `oc`, `ocExtra` and `ocHigh`, folded into the checkpoint checksum last, so every older stamp's checksums
  are unchanged. The pin `mahjongPreOvercharge` deals mahjongRev 2 (Normal) and 3 (levels) as before.
- **Intro demo:** a demo recorded on mahjongRev 2 or 4 plays (`CARDS_DEMO_OVERCHARGE` in cardsDemoRules.ts).
- No score simulations or tuning: Joe tunes the numbers later. overcharge-o4-check proves it.

Arcade, **Cards & Board** group (`src/lib/duel/arcadeGroups.ts`; its tiles take the group's
`--group-cards` border). Dealt in rooms from the start. A 120 s run on a 123 s clock.

## The game

- 72 tiles in a four-layer stack (`MAHJONG_SLOTS`): 6 × 7, 4 × 5, 2 × 4 (offset half a tile) and 1 × 2 on top, laid
  out for a portrait phone. A tile is **free** when nothing lies on it and its left or right side is open; about 30 are
  free at the start.
- Faces (`src/lib/arcade/mahjong.renderer.ts` draws them in code, no font): dots, bamboo and characters 1–9, the four
  winds and the three dragons (34 faces). Each deal uses 30 of them: 6 dealt four times and 24 twice (seeded). A face
  matches only itself.
- **Built backwards** (`mahjongBuild`): from the full layout, two places free at that moment get the next pair's face
  and are taken away, until none are left. Played forwards that order clears the board, so every deal is fully
  clearable. Everyone in a room gets the identical stack; nothing random happens after the deal but a Shuffle.
- Input: kind 1 tap (`a` the tile; the phone picks the topmost tile under the finger as drawn), kind 10 Shuffle. Tap
  two free tiles with the same face to take them away; a tap on a blocked tile is refused (a red edge); a non-matching
  second tile takes the selection; tapping the selected tile again deselects it. The selected tile glows gold.
- **Shuffle** (bottom right corner, −5, loses No shuffles): the faces left are re-dealt onto the places left by the same
  backwards build, with the state's own PRNG (advanced only by a Shuffle), so the board is clearable again and the
  result is the same for the same seed and log. If the places left can't be cleared in any order (a lone stack), the
  tiles are first packed onto the lowest places of the layout, where they can (cards-board-check met 7 such dead ends
  in 39). The MOVES chip shows the free pairs on the board; at 0 it turns gold.

## mahjongRev 2: Undo and Reset (31 Oct 2026)

Joe's notes. Rooms deal `mahjongRev 2` (`MAHJONG_REV_DEALT`); the deal, the parts and the scoring are rev 1's, and rev 1
runs replay exactly as before (on rev 1 every kind-10 press is a Shuffle, its `a` clamped to 0).

- Two small buttons beside Shuffle, both in the move log as kind 10 presses: `a` 1 **Undo**, `a` 2 **Reset** (Shuffle is
  `a` 0; `MAHJONG_V2_INPUT_RANGES`). Desktop: Z undo, R reset.
- **Undo** is free and unlimited: it puts back the board as it was before the last pair taken or the last Shuffle (the
  state's `history`, rev 2 only). An undone Shuffle still counts (cost and No shuffles). Nothing to undo: nothing happens.
- **Reset** puts back the original deal (`start`); the undo history is emptied, the Shuffles already used still count,
  and the clock keeps running.
- The pairs part reads the pairs on the board, so pairs undone or reset are no longer paid.
- cards-board-check proves the rev-2 oracle at 200 on every tuning and fresh seed through the server's replay, also with
  four pairs, two Undos, a pair again and a Reset before the build order; the rules above; and that rev 1 states carry
  no undo fields. arcade-self-replay-check's appended `mahjong/undo` entry plays random taps, Shuffles, Undos and Resets.

## Parts (200 in all)

| Part | Max | How it pays |
| --- | ---: | --- |
| Pairs (core) | 150 | `stdLine(150, pairs, 36)`: a straight line, full at all 36 |
| No shuffles | 20 | the same share of 20, only while no Shuffle has been used |
| Speed | 30 | cleared only: `stdSpeed(30, clear tick, 65 s, 120 s)`, full by 65 s, 0 at the buzzer |

A Shuffle costs 5 (`MAHJONG_SHUFFLE_COST`). Score = `stdFinal(core + clean + speed − 5 × shuffles, acted)`. The help
lists every part and ends "Together 200 points.".

### Assumptions (decisions for Joe)

- **No shuffles pays on the core's line** (20 × pairs ÷ 36), not a flat 20, so one tap can't take it.
- **About 72 tiles in four layers** is exactly 72; the layout is narrower than the classic turtle so it fits a portrait
  phone (tiles 56 × 74 world px).
- **Full by 65 s**, not "about 70 s": the near-perfect median clear time on the tuning seeds is 65.0 s (fresh 62.8 s).
- **Faces drawn in code**: the characters (一…九, 萬, 東 南 西 北, 中, 發) are stroke glyphs, so no font file or licence.

## Proof that every dealt seed reaches 200

The build order is the proof (`mahjongOracle`: two taps a pair). `generateMahjong` checks it through the sim before it
deals a seed (`mahjongBuildClears`). cards-board-check replays it through the server (`replayMahjongRun`) to exactly
200 on the 60 tuning and 200 fresh seeds and checks the build on 1,500 more; it also proves 439 Shuffles (39 from dead
ends, 7 of them packed) keep the faces left and leave a board their own build order clears.

## Skill bands (`bun scripts/cards-board-bands.ts`, the bots in `scripts/arcade-skill-bands/bots/mahjong.ts`)

The bots scan the free tiles: finding a pair takes less time the more pairs are on view; better players weigh what a
pair frees; a slip taps a wrong tile first; with no pair on view they Shuffle. Every run goes through the server's
replay.

Tuning seeds 0–59:

| Level | Score | Cleared | Clear time | Core / clean / speed / cost |
| --- | --- | ---: | --- | --- |
| Weak | 103 (94–113) | 0/60 | — | 91 / 12 / 0 / 0 |
| Average | 136 (117–146) | 0/60 | — | 120 / 16 / 0 / 0 |
| Good | 174 (140–179) | 43/60 | 110.0 s | 150 / 20 / 4 / 0 |
| Great | 189.5 (161–193) | 60/60 | 83.5 s | 150 / 20 / 19.5 / 0 |
| Near-perfect | 199 (173–200) | 60/60 | **65.0 s** | 150 / 20 / 29.5 / 0 |
| Elite | 200 (175–200) | 60/60 | 53.5 s | 150 / 20 / 30 / 0 |
| Flawless | 200 (200–200) | 60/60 | 29.2 s | 150 / 20 / 30 / 0 |

Fresh seeds 10000–10099: weak 103, average 136, good 172, great 190, near-perfect 200 (clear 62.8 s), elite 200,
flawless 200. The p10s of 173–175 at the top are runs that took a quad's wrong pair, met a dead end and shuffled.

## Look

Thick ivory tiles with ivory-on-jade layers along their bottom and right edges, slightly engraved glossy faces, each
layer lifted up and left and casting a shadow on the one below, on a jade-green mat with gold stitching over a dark
wooden table (the wood continues to the screen's edges, `mahjongFill`). Blocked tiles are slightly shaded; the
selected tile glows gold; a pair taken lifts and fades in gold; a Shuffle washes the mat gold. HUD chips across the top
(PAIRS n/36, MOVES, SHUF). The board is painted into a device layer keyed on the faces. Tile icon:
`public/tiles/mahjong.webp`.

## Checks

cards-board-check, arcade-standard-check (entry `scripts/arcade-standard/mahjong.ts`), arcade-room-identity-check
(`scripts/room-identity/mahjong.ts`), arcade-self-replay-check (entry `mahjong`), replay-check, arcade-fx-check,
tile-scenes-check, round-max-check, category-pool-check. The intro shows a still (no demo recorded).

## Levels (the Cards & Board overhaul, stage 3, 15 Nov 2026)

Normal is mahjongRev 2 exactly. A level deal carries `level` and mahjongRev 2; its game is `mahjongLevelGame(level)`
(`MAHJONG_LEVEL_RULES`), built backwards as Normal's on its own layout, so every deal clears (`mahjongBuildClears`). A
board's layout is told by its length (56, 72 or 88 places), on the same 6 × 7 footprint and world.

| Level | Tiles | Layers | Faces dealt four times | Shuffle | Hints | Speed full by |
|---|---|---|---|---|---|---|
| Easy | 56 | 3 | 2 | −2 | free; the glow shows by itself after 8 s idle | 70 s |
| Normal | 72 (today) | 4 | 6 | −5 | none | 65 s |
| Hard | 72 | 4 | 10 | −8 | −5 each | 25 s |
| Expert | 88 | 5 | 12 | −10 | one | 30 s |

## D6 levels (27 Nov 2026)

Measured with the ladder tool (`scripts/d6-ladder.ts`: the average player, and the realistic elite held to HUMAN_LIMITS,
on 96 room deals a level). The figures are a report, not a target: a person playtests the levels and Joe tunes them in
a later scoring session (Joe, 27 Nov 2026). What the checks prove is that every deal at every level can be completed.

- **Normal stamp:** none (Normal unchanged).
- **The lever:** tiles and layers: 48 in 2 / Normal / 104 in 4 / 136 in 4.
- **Average player, Easy / Normal / Hard / Expert:** 170 / 136 / 85 / 74.
- **The elite at 200:** 97 / 85 / 34 / 22 %.

Every older stamp, and every level round dealt before D6 (the era pin `d6PreLevels`), replays and scores exactly as
before. The level settings live in the sim and are mirrored in `src/lib/levels/gameLevels.ts`; D6's checks
(`d6-normal-stamps-check`, `d6-cards-levels-check`, `d6-sports-levels-check`, `d6-strategy-levels-check`) prove the
deals, the proofs and the mirror.
