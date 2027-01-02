# Curling (`curling`, `curlRev` 1 to 10; shown as Curl Champ)

The Sports group (30 Oct 2026). Eight stones in 120 s, a broadcast view from behind the thrower down the whole sheet
(real proportions, perspective) to the far house; a top-down inset of the house (top right) shows exactly where every
stone sits. Sim `src/lib/arcade/curling.ts` (1/4096 cm units), art `curling.renderer.ts`, stage `src/puzzles/curling.tsx`,
plumbing `src/lib/duel/curling.ts` on the Sports kit.


## Time to aim, and what each stone is for (curlRev 10, 2 Jan 2027)

Joe, from playing: "Curl Champ gives too little time to aim and to understand what is needed." And a beginner scored 1 to 35 above
Easy while a master stopped at 134 to 180. Rooms deal curlRev 10 at every level; curlRev 9 and older rounds replay, score and look as
before (`arcade-difficulty-check curling`); checks written for curlRev 9 pin `arcadePreDifficulty`. The sheets, the reds and the deal
are curlRev 9's. The figures are the `CURL10_*` constants in `src/lib/arcade/curling.ts`.

- **100 seconds to aim** (was 70), at every level, and they wait **three seconds** after each stone stops (was one), so there is time to
  read first. They still stand still while any stone runs. A round that uses all of it is under two and a half minutes.
- **What this stone is for, in one line, before each throw** (`curlingGuide.ts` `brief`): "Stop this one on the button", "Stop this one
  beside the button" or "Knock the lit red away", with "Stone 2 of 4 · your clock waits" above it and "Drag your gold stone to the green
  ring" below. The **green ring** on the ice, marked Here, is the best free place near the button (`curlSpot`); once the gold stone is on
  it the line says "Now push up to the white mark".
- **Every stone has to be aimed.** The gold stone waits out to one side and a little short (1.3 m and 0.6 m; 1.1 and 0.5 on Easy; the
  side is seeded, `curlGhostStart`), where it waited on the button itself. The ranked review's player who never aims, only pushes to the
  mark and sweeps, scored 145 on curlRev 9 and 143 to 166 on the first curlRev 10; it now scores 43, and 43 to 45 at every level
  (`arcade-difficulty-check curling` holds it). The way is drawn from the waiting stone (it began about 50 px beside it).
- **The frost builds.** Each of the four stones has its own number of bands: Easy 1, 1, 1, 2; Normal 1, 2, 2, 3; Hard 2, 2, 3, 3; Expert
  2, 3, 3, 4 (it was the same for every stone), slowing an unswept stone 20, 28, 34 and 40 % harder (was 25, 30, 35, 45).
- **The 200.** Stones 140: up to 35 for each of the four, on a straight line to 12 at a metre from the button and on down to nothing
  6.4 m from it, so a stone that misses the rings is still worth how near it came. Final house 60: 20 for each of up to three stones nearer
  the button than every red (was four).

Medians of 20 deals, and where the numbers come from: docs/arcade-difficulty-jan2027.md. Pictures of the line and the ring beside
curlRev 9's: `docs/arcade-difficulty-jan2027/curling-before-after-375.jpg` and `-390.jpg`.

## Aim, push, sweep (curlRev 9, 30 Dec 2026)

Joe, after playing it on his phone: jumpy, sometimes laggy, and not enough time to aim or to understand what the shot needs. Rooms deal
curlRev 9 at every level; curlRev 8 and older rounds replay and score as before (`sports-feel-legacy-check`). The sheet, the reds, the
four stones, the 200 and every point are curlRev 8's. The figures are the `CURL9_*` constants in `src/lib/arcade/curling.ts` and
`PUSH9` in `src/lib/arcade/curlingGuide.ts`.

**What was wrong, measured on curlRev 8.** The camera was cut 5.4 to 7 m in one frame each time a stone stopped or left play, and flew up
to 1.7 m a frame (out and straight back on a push given up). Every centimetre of aim ran about 30 whole throws (2.5 ms, up to 19 ms, on
the build machine). The clock ran while the stone did, about 7 s of each stone.

- **Aim.** A drag anywhere on the ice moves a gold ghost stone the way the finger goes (three quarters as far, never jumping to it),
  with the stone's curving way behind it. The broom and weight that stop there are worked out for the player (`curlCall`). A button
  changes the curl; a sideways drag of the waiting stone changes the start.
- **Push.** By how far the finger goes up, never how fast. The called weight is always the same 150 px, holds 7 px either side and ticks
  as it is reached; a ring shows where the stone would stop. Under 26 px nothing is thrown, and the camera has not moved.
- **Sweep.** Each stone crosses bands of frost, seeded, drawn on the ice and the same for everyone (`curlFrost`): 1 on Easy, 2 on Normal, 3
  on Hard and Expert, slowing an unswept stone 25, 30, 35 and 45 % harder. A held finger sweeps, at once. In frost it wipes the frost away
  exactly; on clean ice it carries the stone as curlRev 5's full meter does. A ring shows, live, where the stone stops with the broom up.
  A draw left alone stops about 46, 113, 206 and 265 cm short.
- **The line at the top** says what to do now, and the red to beat is ringed. It asks for a takeout only when a red sits on the button
  itself: simulated hands do worse for knocking one that is further out.
- **Time.** The 70 s run only while the player aims, from a second after the last stone stopped. A round that uses all of it lasts about
  105 s (`pauseMs`).
- **Camera.** Every change is an ease worked out from the state alone (`curlPose9`), so replays match; `sports-feel-check` holds it to 0.8 m
  a tick. Stone on stone knocks the picture 5 cm for a quarter of a second. The red's ribbon shows only in its own turn.
- Aids: Easy and Normal show the whole way, Hard a third, Expert none, nor its rail's house band nor the running ring.
- Proved deal: `src/lib/duel/curlingDealV9.server.ts` (`bun scripts/sports-gameplay-deal.ts curling --set=feel`) on curlRev 8's plans, since a
  throw with its frost swept leaves exactly the sheet it leaves on curlRev 8. Checks written for curlRev 8 pin `sportsPreFeel`.
- Curl Champ in Live mode plays curlRev 8's sim (`CURLING_REV`), unchanged.

Simulated hands (20 dealt sheets a level; the aim out by 16 cm for the weakest down to 1.5, the broom 40 ticks late down to 6, some stones
left unswept; the push itself is taken as on its mark). Median, with the third lowest and third highest of the 20. A guide to the spread, not
real players:

| Level  | Weak         | Average       | Good          | Great         | Elite         |
| ------ | ------------ | ------------- | ------------- | ------------- | ------------- |
| Easy   | 136 (80–180) | 179 (115–194) | 194 (139–196) | 189 (152–195) | 192 (148–194) |
| Normal | 49 (4–88)    | 89 (37–171)   | 152 (86–182)  | 161 (95–195)  | 176 (110–195) |
| Hard   | 36 (1–94)    | 107 (49–142)  | 145 (102–191) | 143 (94–194)  | 151 (103–188) |
| Expert | 46 (1–97)    | 101 (63–140)  | 130 (74–157)  | 134 (86–165)  | 136 (95–171)  |

## Four stones (curlRev 8, 26 Dec 2026)

Joe, after the outside review of every game: keep the game as it is and shorten it to four stones and about 80 seconds. Rooms deal
curlRev 8 at every level; curlRev 7 and older rounds replay and score as before (`arcade-b-legacy-check`). The ice, the delivery,
the brushing, the reds' places, the levels' aids and the final house are curlRev 7's: the same four throws leave the same sheet on
the same tick (`arcade-b-check` plays 48 rounds on both). The figures are the `CURL8_*` constants in `src/lib/arcade/curling.ts`.

- **Four stones.** Two reds stand in the house at the start and the red team throws once, after your 2nd stone (curlRev 6's rhythm:
  after each pair but the last). Its path shows while you play that pair.
- **70 s of the player's own time**, still through the red's turn and the slides out, so a round that uses all of it lasts about 80 s
  (`pauseMs`, `timeLimitMs` 73 s with the usual 3 s of slack). curlRev 7 had 120 s, and up to about 140 s in all.
- **Every stone counts**, up to 30 each on the same line (full on the button, nothing from the 8-foot's edge). There is no spare: best
  six of eight let two bad stones go.
- Proved deal: `src/lib/duel/curlingDealV8.server.ts` (`bun scripts/sports-gameplay-deal.ts curling --set=arcade-b`), from the plans in
  `scripts/fixtures/curling-witness-v8.json` (`bun scripts/sports-gameplay-curling-plans.ts --rev=8`). Checks written for curlRev 7 pin
  `arcadePreB`.

| Part        | Max | How it pays                                             |
| ----------- | --: | ------------------------------------------------------- |
| Stones      | 120 | each of the four, 30 on the button                      |
| Final house |  80 | 20 for each stone holding, up to four                   |

## Natural controls (curlRev 7, 23 Dec 2026)

From `docs/gameplay/games/curling.md`. Rooms dealt curlRev 7 at every level until curlRev 8; curlRev 6 and older rounds replay and score as before
(`sports-2-controls-legacy-check`). curlRev 6's sheets, seeds, red team, levels, player's clock and scoring, thrown in one delivery.

- **Log:** kind 4, the push-off: `a` how far the hero has slid out so far (cm, 0 when the finger lifts without a throw), `b` the
  start. It moves the hero, the stone and the camera and changes no result. Kind 1, curlRev 6's throw entry exactly, on the tick
  the finger lifts. Kind 3, one a brush stroke, exactly curlRev 6's sweep tap.
- **The slide out** (`CURL_SLIDE`, 60 ticks, off the player's clock) runs from wherever the push took him to the near hog line,
  arriving at the throw's own release speed. There the stone starts as it did on curlRev 6, so the same throws and strokes leave
  the same sheet, score and clock (`sports-controls-check` plays 48 rounds on both).
- **The finger** (`src/lib/arcade/curlingHand.ts`, input only): above row 440 it holds the target, below it the stone; sideways
  first is the start slide, up first the push. The power is the push's speed over its last 80 ms (`curlPushWeight`), the same
  figure the bar shows as it lifts.
- **Deal:** curlRev 6's (`curlingDealV6.server.ts`), 56, 55, 50 and 55 seeds from Easy to Expert, its perfect plans played with push-offs.

## The agreed gameplay (curlRev 6, 22 Dec 2026)

From `docs/gameplay/games/curling.md`. Rooms deal curlRev 6 at every level; curlRev 5 and older rounds replay and score as
before (`sports-gameplay-legacy-check`, `curling-v5-check`). The same ice, throw and sweep (`src/lib/arcade/curling.ts`,
`rev` 6; the Trial figures are the `CURL6_*` constants).

- Eight stones. Two reds stand on the sheet at the start, and the red team throws after your second, fourth and sixth stone
  at every level. Before each pair the next red's path is shown as a dashed line.
- **120 s of the player's own time**: the clock stops while a red is thrown, so a round can last up to 23 s longer
  (`puzzlePauseMs`; the round's clock and limit stay 120 s). No ice wear.
- **Delivery**: each stone's distance from the button where it first stops, up to 20; the best six count.
- **Final house**: 20 for each of your stones in the house closer to the button than the nearest red, up to four. With no red
  in the house every stone of yours in it counts; a red exactly as near as yours stops it counting. When time runs out, stones
  still moving settle first.
- Proved deal: `src/lib/duel/curlingDealV6.server.ts` (`bun scripts/sports-gameplay-deal.ts curling`), from the plans in
  `scripts/fixtures/curling-witness-v6.json` (`bun scripts/sports-gameplay-curling-plans.ts`).
- Not built: the shared-ice duel (Live).

| Part        | Max | How it pays                                             |
| ----------- | --: | ------------------------------------------------------- |
| Delivery    | 120 | the best six of eight, 20 at the button                 |
| Final house |  80 | 20 for each stone holding, up to four                   |

## Play (curlRev 1, 30 Oct 2026)

- Drag the gold broom target in the house (or the inset); tap In or Out for the turn; swipe up the lane for weight
  (swipe speed = weight, 1–1000 → 13–22 cm a tick; a draw is about 306). No predicted curl line.
- A draw takes 6.0 s (362 ticks) from the near hog line to the far tee. Curl grows as the stone slows (about 1 m on a
  draw). Sweeping (rub ahead of the stone) fills a meter (3 × strength a stroke, capped at 600, draining 4 a tick); at
  full effect the stone slows 30 % less and curls half as much.
- A stone short of the far hog line is removed; one touching a side board or fully past the back line is out of play.
- The opponent's 2 or 3 red-handled stones are placed by the seed 25–85 cm from the button. Rooms deal sheets from
  the bank (`src/lib/duel/curlingBank.server.ts`, 60 of 90 candidates, `bun scripts/curling-bank.ts`): on each the
  throw search (`scripts/curling-oracle.ts`) took every opponent stone out with all eight stones coming to rest on
  the button, so the takeouts never force a lost core point.

**Decisions for Joe:**

- *"On the button" means the stone touches the button* (centre within 15 + 14.5 = 29.5 cm), as curlers judge the
  rings; the 4-foot and the house likewise. With "centre within 15 cm", eight stones on the button is impossible: a
  stone that hits one already on the button stops two radii short of it.
- *Restitution 0.6 (a "hit and roll")*: the thrower keeps 20 % of its speed through a full hit. At granite's 0.9 only 3
  of 100 sheets could be proved to reach 200; at 0.6 a takeout near the button can leave the thrower on it.

## Parts (together 200)

| Part | Max | How |
| --- | --- | --- |
| Stones (core) | 120 | up to 15 a stone by closeness to the button where it comes to rest when thrown: 15 touching the button, a straight line to 0 where it leaves the house |
| Takeouts | 30 | the opponent's stones out of the house at the end, shared evenly |
| Red ring | 30 | 3.75 a stone in the 4-foot when it comes to rest |
| Holding shot | 20 | your stone nearest the button at the end |

No speed part, so no full-by time. Any throw scores at least 1; no input 0.

## Measured (curlRev 1, 30 bank sheets)

| Level | Median | Mean | Stones on the button | Run |
| --- | --- | --- | --- | --- |
| Weak | 89.5 | 87.6 | 0.5 | 72.1 s |
| Average | 96.5 | 95.8 | 0.9 | 65.2 s |
| Good | 127.5 | 125.2 | 1.4 | 58.8 s |
| Great | 131.5 | 127.1 | 2.2 | 55.9 s |
| Near-perfect | 140.5 | 139.3 | 3.2 | 51.8 s |
| Elite | 173 | 170.9 | 4.4 | 49.6 s |
| Flawless | 200 | 200 | 8.0 | 35.9 s |
| Random | 37.5 | 37.0 | 0.1 | 58.9 s |

## Proofs

curling-check (every bank witness scores 200 through the server replay: eight on the button, every opponent out,
holding shot), arcade-standard-check's entry, arcade-self-replay's `curling` entry.

## curlRev 2 (31 Oct 2026, Joe's notes; dealt since then)

Simpler controls, in this order, and a screen the sheet fills. curlRev 1 rounds replay and score exactly as before
(curling-check replays 24 runs recorded on the tree before the change, sweeping included, plus every curlRev 1 witness).

**Controls** (`src/puzzles/curling.tsx`):

1. *Slide the stone* along the start line (the near hog line) to choose where it starts: a drag below the far house that
   moves sideways first slides it (arrows either side of the stone show it can move), ± 100 cm of the centre line.
2. *Drag the gold target* (in the house or the inset) to aim; a dashed gold line runs from the stone to the target (where
   it is released towards; the curl is still never drawn).
3. *Tap In or Out* for the turn.
4. *Swipe up to release*: a drag that moves upwards first; its speed sets the weight, as on curlRev 1.
5. *Brush* while it travels: rubbing anywhere on the screen to the stone's left bends it left, to its right bends it right;
   either side also carries it a little further. Desktop: A / D slide the start, ←/→ brush while a stone travels.

**Input encoding** (the throw is still input kind 1, a stroke kind 2; curlRev 2's ranges `CURLING_INPUT_RANGES_V2`):

| Kind | a | b | c | d |
| --- | --- | --- | --- | --- |
| 1 throw | broom x cm (±200) | broom y cm (±183) | weight × 2 + turn | **start x cm on the near hog line (±100)** |
| 2 stroke | strength 1–100 | **side: −1 left, +1 right** (0 carries only; ±1 clamped) | 0 | 0 |

On curlRev 1, d and b are clamped to 0 by its own ranges and ignored by the sim (every stone from the centre line).

**Brushing physics** (`src/lib/arcade/curling.ts`, integer only): a stroke adds 3 × strength to the carry meter (capped at
`CARRY_MAX` 300, draining 4 a tick) and ± 3 × strength to the bend meter (capped at ± `BEND_MAX` 260, draining 5 a tick
towards 0). Each tick, for the thrown stone only: the stone is pushed across the sheet towards the brushed side by
`BEND_A` 20 units a tick² × min(|bend|, 200) ÷ 200 (a 4096th of a cm), and the slowing falls by `BRUSH_CARRY_PCT` 8 % ×
min(carry, 240) ÷ 240. The curl is no longer halved. Both meters fade within about a second of the last stroke. On an
empty sheet a half-second of brushing on one side moves a draw about 40 cm that way and about 75 cm further; brushing
both sides in turn carries it with little bend. With no stroke a curlRev 2 throw from the centre line slides exactly as
curlRev 1's. The checkpoint checksum adds the bend meter on curlRev 2 only.

**The screen** (display only, `curling.renderer.ts` `CURL_VIEW_V2`): the world is 390 × 540 (curlRev 1: 390 × 720), the
same camera with the arena's top and the ice nearest the camera cropped (horizon 90 px higher). On a 375 × 667 phone the
arena box is wider than 390 : 540, so the world fills the width (no side bars) and the scene paints the same static layer
on below it; on a 414 × 896 home-screen app the world fills the width and the ice continues below to the controls. The
neighbouring sheets are dimmed less (0.3). The STONE chip is larger for every revision: 16 px Archivo 800, white on near
black with a gold edge, 30 px tall. The success layer has a curlRev 2 spec (`CURLING_FX`, 390 × 540; `CURLING_FX_V1`).

**Bank and proof**: `src/lib/duel/curlingBankV2.server.ts`, built by `bun scripts/curling-bank.ts --rev=2 --jobs=4
[--cache=<file>]` (the curlRev 1 bank and witness are unchanged). The oracle (`scripts/curling-oracle.ts`
`perfectPlan(seed, 3, 30, 2)`) searches from the centre line and, where that leaves fewer than three distinct button
throws, also from 50 cm either side (`STARTS_V2`); each kept witness (`scripts/fixtures/curling-witness-v2.json`,
[start x, broom x, broom y, weight, turn] a throw) scores exactly 200 through `replayCurlingRun(seed, raw, 2)`.
The build proved 86 of 120 candidates (34 dropped: no eight-on-the-button plan within the search's budget) and keeps the
first 80; 6 of the 80 plans start a stone off the centre line. `--check` replays both banks' witnesses and confirms each bank file is exactly the text its witnesses build.

**Parts**: unchanged (Stones 120, Takeouts 30, Red ring 30, Holding shot 20 = 200; `CURLING_STD_SPEC.rev` is 2,
`curlingStdParts` accepts 1 and 2). No speed part, so no full-by time to reset.

### Measured (curlRev 2, the first 30 sheets of its bank; `bun scripts/arcade-skill-bands.ts curling --levels=all`)

The bots slide the start with the ideal throw (the centre line, with the finger's error) and, from great up, give one
stroke on the side the stone must bend towards when it looks more than 10 cm wide of the plan (as hard as it is wide),
or alternate sides to carry a stone that looks short.

| Level | Median (p10–p90) | Mean | Stones on the button | Run (median) |
| --- | --- | --- | --- | --- |
| Weak | 84 (60–118) | 87.7 | 0.5 | 71.9 s |
| Average | 100 (61–134) | 97.6 | 0.8 | 64.6 s |
| Good | 136 (86–157) | 129.5 | 1.4 | 60.6 s |
| Great | 155 (117–175) | 151.0 | 2.9 | 55.7 s |
| Near-perfect | 164 (147–183) | 165.6 | 4.1 | 51.5 s |
| Elite | 182 (166–194) | 178.4 | 4.8 | 49.1 s |
| Flawless | 200 | 200 | 8.0 | 35.9 s |
| Random | 28 (1–72) | 34.6 | 0.2 | 58.7 s |

Every run replayed unflagged. Side brushing lifts great to elite (curlRev 1: 131.5, 140.5, 173) while weak to good,
who do not brush, stay where they were.


## curlRev 3 (1 Nov 2026, "prepare the shot"; dealt since then)

Joe scored 20–50 on curlRev 2: the weight was a swipe's speed with nothing to aim it at, and the house's depth was a
window of about ± 14 % of a draw's swipe speed. curlRev 3 makes each throw something you prepare, then take. curlRev 1
and 2 rounds replay and score exactly as before (curling-check replays 24 curlRev 2 runs recorded on main ae1efbe before
the change, `scripts/fixtures/curling-v2-legacy.json` from `scripts/curling-v2-legacy-record.ts`, both brush sides and
off-centre starts included, plus every curlRev 1 and 2 witness).

**The shot, in order** (`src/puzzles/curling.tsx`, art `curling.renderer.ts`):

1. *Slide the stone* along the near hog line (as curlRev 2).
2. *Drag the gold target* (the house or the inset).
3. *Tap In or Out.* A **faint aim line** shows the first third (by distance) of the path the stone would slide for that
   start, target and turn at the draw zone's mark weight (below), unswept. It is the sim's own motion
   (`curlAimPath` in `src/lib/arcade/curling.ts`: a copy of the sheet's stones plus the new stone, stepped through
   `curlMotionTick`, so it bends round a stone it would touch); display only, it never writes to a state. It replaces
   curlRev 2's straight dashed line. The curl grows as the stone slows, so the line shows the start of it, not where it ends.
4. *Swipe up to release* into the **weight meter** (right edge, `weightMeter`, 14 × 252 world px): a bar from light
   (bottom) to heavy (top) with a gold **HOUSE** zone and a bright mark in it. The zone is `curlDrawZone`: the weights
   for which an unswept stone from this start, target and turn comes to rest inside the house's depth (front edge to
   back edge, touching counting) on an empty sheet, found by bisection through the same motion; the mark is the weight
   that stops it nearest the tee line. It changes as the start, target and turn change (recomputed only when they or
   the sheet change). The swipe fills the meter live (gold while inside the zone) and a white tick stays where the last
   throw was released. A release inside the zone with the line right lands in the house. Above the zone is takeout weight.
5. *Brush* while it travels, left or right (as curlRev 2).

**The gentler weight line** (the only physics change; integer, in the sim): curlRev 3 releases weight 0…1000 at
`CURL_VMIN_V3` 14 … `CURL_VMAX_V3` 19.5 cm a tick (curlRev 1 and 2: 13 … 22). The heaviest takeout any curlRev 2 witness
needed was 18.9 cm a tick, so every shot is still there; the house's depth is now about 200 weights wide (curlRev 2:
about 120), ± 23 % of a draw's swipe speed instead of ± 14 %. The swipe → weight line on the phone is unchanged
(`curlWeightFromSwipeV3`: 0.25 … 2.5 world px a ms; a draw to the tee is about 0.96). A curlRev 3 weight that releases at
exactly a curlRev 2 weight's velocity slides exactly as it did (curling-check). Everything else (start, brushing, curl,
collisions, the hog rule) is curlRev 2's.

**Desktop:** ← → ↑ ↓ move the target, A / D slide the stone, I / O the turn, − / + set the weight on the meter (from the
zone's mark, 10 a press, Shift 50), Enter throws it; while a stone travels ← → brush its left / right, S carries it. The
mouse plays it as a finger (drag the target, drag the stone sideways, drag up to throw, rub to brush).

**Input encoding:** unchanged from curlRev 2 (`CURLING_INPUT_RANGES_V2`; kind 1 throw a, b, c = weight × 2 + turn,
d = start; kind 2 stroke a = strength, b = side). The meter and the aim line are presentation; nothing new is sent.

**Parts** (the same parts and maximums; `CURLING_STD_SPEC.rev` 3, curlRev 1 and 2 keep `CURLING_STD_SPEC_V2`):

| Part | Max | How |
| --- | --- | --- |
| Stones (core) | 120 | up to 15 a stone by closeness where it comes to rest when thrown: 15 touching the button (centre within 29.5 cm), a straight line to 0 at **320 cm** from the button (`CORE_EDGE_V3`; curlRev 1 and 2: 0 at the house's edge, 197.5 cm) |
| Takeouts | 30 | the opponent's stones out of the house at the end, shared evenly |
| Red ring | 30 | 3.75 a stone in the 4-foot when it comes to rest |
| Holding shot | 20 | your stone nearest the button at the end |

The core's "full at" is unchanged (eight stones on the button); only its outer edge moved, so a near miss past the house
scores a little. 200 stays provable on every banked sheet (each witness puts all eight on the button).

**Bank and proof:** `src/lib/duel/curlingBankV3.server.ts`, built by `bun scripts/curling-bank.ts --rev=3 --jobs=3
[--cache=<file>]` with the same oracle on curlRev 3's weight line (`weightsFor(3)`: the band and steps scaled 9 ÷ 5.5 so
the speeds searched match curlRev 2's); each witness (`scripts/fixtures/curling-witness-v3.json`) scores exactly 200
through `replayCurlingRun(seed, raw, 3)`. The build proved 66 of 85 candidates (19 dropped: no eight-on-the-button
plan within the search's budget) and keeps all 66 (`--candidates=85 --want=80`; a smaller bank than curlRev 2's 80,
still above the 60 the checks ask for: the search costs ~15 s a seed here). `--check` replays all three banks.

### The bot's error model (curlRev 3)

The curlRev 1 and 2 bots aimed the weight with the level's power error × 1.5 on the weight itself (good: 6.75 % of the
weight, about 5 % of the swipe's speed), which a swipe does not give a person: that is why they claimed good 136 / great
155 while Joe scored 20–50. The curlRev 3 bot (`scripts/arcade-skill-bands/bots/curling.ts`, gated on the revision so
the older measurements stand) aims at the meter's mark (the ideal weight; for a draw it is the zone's tee mark) and
errs on the **swipe's speed**: `SWIPE_SD_SCALE` 2.5 × the level's power sd (weak 25 %, average 17.5 %, good 11 %, great
7.5 %, near-perfect 3.75 %, elite 2.75 %), turned into a weight by the phone's own line. Reading the line costs the
level's judgement × 25 cm of target error on top of the drag's pixel error (weak 12.5 cm … elite 0.6 cm); the aim line
halves the wrong-turn slips. Good players carry a stone that looks short (both sides in turn), never bend it; great and
better brush as on curlRev 2.

### Measured (curlRev 3; `bun scripts/arcade-skill-bands.ts curling --rev=now --levels=all`)

The first 30 sheets of the curlRev 3 bank, paired seeds. *Before* is curlRev 2 as dealt today with its own bot (the table
above; the same command reproduces weak to great exactly on main).

| Level | curlRev 2 (before) | curlRev 3 median (p10–p90) | Mean | Run (median) |
| --- | --- | --- | --- | --- |
| Weak | 84 | 97 (69–131) | 98.8 | 71.6 s |
| Average | 100 | 110.5 (80–129) | 108.3 | 64.3 s |
| Good | 136 | 136 (106–161) | 134.6 | 59.5 s |
| Great | 155 | 160 (139–180) | 159.1 | 55.9 s |
| Near-perfect | 164 | 177 (151–191) | 172.0 | 52.0 s |
| Elite | 182 | 182.5 (163–197) | 182.1 | 50.3 s |
| Flawless | 200 | 200 | 200 | 36.2 s |
| Random | 28 | 58.5 (13–99) | 58.7 | 61.9 s |

Every run replayed unflagged. The medians look like curlRev 2's at good and elite, but they are not the same players:
curlRev 2's bot erred on the weight itself (about 5 % of a good player's swipe), curlRev 3's errs on the swipe as a
person does (11 % for good), so the same figures now stand for a person using the meter and the line. The fit, on the
same runs re-scored (`CORE_EDGE_V3`): with the house's edge as the outer edge good was 122 and great 153; 320 cm puts good
at 136 and great at 160 and lifts near-perfect most (a near miss past the house is the near-perfect player's usual
mistake). Elite sits at 182.5, just under the 185 aimed for: what an elite run loses is mostly a takeout or holding shot
on the last stones, which the core's line does not reach. Random play rises to 58.5 (its stones now score past the
house), still well under weak.


## curlRev 4 (3 Nov 2026, Joe's sports batch; dealt since then)

Set the power, then throw; three reds in every end; and curling's own count. curlRev 1, 2 and 3 rounds replay and score
exactly as before (curling-check replays 24 curlRev 3 runs recorded on main 6326101 before the change,
`scripts/fixtures/curling-v3-legacy.json` from `scripts/curling-v3-legacy-record.ts`, both brush sides and off-centre
starts included, plus every curlRev 1, 2 and 3 witness).

**The shot, in order** (`src/puzzles/curling.tsx`, art `curling.renderer.ts`):

1. *Slide the stone* along the near hog line (as curlRev 2).
2. *Drag the gold target* (the house or the inset).
3. *Tap In or Out*; the faint aim line shows the first third of the path (as curlRev 3).
4. *Set the power*: tap or drag on the power bar on the right (`CURL_METER_V4`, 22 × 300 world px, its touch strip
   `CURL_METER_HIT_V4` 64 world px wide from 30 px left of the bar to the world's edge and 16 px past either end). A white
   marker stays where it was set, from stone to stone; the gold HOUSE zone and its tee mark still show where an unswept
   stone stops in the house for this start, target and turn. Until the first set the bar reads TAP ME.
5. *Tap Throw*. Throw is gold once a weight is set (grey before). It sends the same kind-1 throw as before (the weight
   from the bar); a white tick on the bar keeps the last throw's weight.
6. *Brush* while it travels, left or right (as curlRev 2).

There is no swipe on curlRev 4: a drag below the far house that moves sideways slides the stone, any other drag there
does nothing. In, Out and Throw are drawn over the sheet's bottom (below the near hog line), inside the arena so the
world reaches the screen's bottom, lifted by the home bar: the row ends at least 12 px above
`env(safe-area-inset-bottom)` (bottom-clearance-check: no notes). Desktop: − / + set the bar's weight (from the zone's
mark the first time, 10 a press, Shift 50), Enter throws; the rest as curlRev 3.

**Three reds** (`curlingOpponentsV4`, from the seed in the sim, the same for everyone): exactly three red stones, their
centres 35–110 cm from the button (`OPP_V4_MIN` … `OPP_V4_MAX`), one within 70 cm and one beyond it, at least 40 cm
apart. curlRev 1–3 keep their 2 or 3 stones (`curlingOpponents`).

**Curling's count in the core** (`curlCounts`): a stone, judged where it comes to rest when thrown (as before), scores
its closeness points only when it is nearer the button than every red stone in the house at that moment (touching the
house counts as in; a tie does not count). A red knocked out of the house or out of play no longer blocks, so the
player chooses between taking reds out (the takeouts feature) and drawing in closer than them.

**Input encoding:** unchanged (`CURLING_INPUT_RANGES_V2`). The bar and the button are presentation.

**Parts** (`CURLING_STD_SPEC`, stamp 4; curlRev 3 keeps `CURLING_STD_SPEC_V3`):

| Part | Max | How |
| --- | --- | --- |
| Stones (core) | 150 | each stone's closeness points (15 touching the button, a straight line to 0 at **1.2 m** from it, `CORE_EDGE_V4`), only for a stone that counts; the part is a straight line on their sum, **full at 95** (`CURL_V4_CORE_FULL`) |
| Takeouts | 20 | the red stones out of the house at the end, shared evenly (6.67 each) |
| Red ring | 20 | 2.5 a stone in the 4-foot when it comes to rest |
| Holding shot | 10 | your stone nearest the button at the end |

A perfect run (all eight on the button and counting, every red out, all eight in the 4-foot, shot stone) scores 200;
earning a feature never costs core (a takeout only removes a red that could block). No speed part. Any throw scores at
least 1; no input 0.

**Bank and proof:** `src/lib/duel/curlingBankV4.server.ts`, built by `bun scripts/curling-bank.ts --rev=4 --jobs=4
[--cache=<file>]` (default 140 candidates). The oracle (`perfectPlan(seed, 3, 14, 4)`: curlRev 3's search with a
smaller budget of 14 throw searches, and a plan's button throws must count) proved 66 of 140 candidates (74 dropped:
no eight-on-the-button plan within the budget; three reds are much harder to clear with every stone staying on the
button than curlRev 3's two or three) and keeps all 66. Each witness (`scripts/fixtures/curling-witness-v4.json`)
scores exactly 200 through `replayCurlingRun(seed, raw, 4)`; `--check` replays all four banks.

### The bot's error model (curlRev 4)

`scripts/arcade-skill-bands/bots/curling.ts`, gated on the revision (curlRev 1–3 keep theirs). The ideal throw knows the
count: the throw search's cost adds a stone's worth for a stone that ends behind a red in the house. The weight is a tap
on the bar: the level's pointing error × `BAR_W_PER_PX` 3.1 weights a phone px (1000 weights over the bar's 300 world
px), plus reading the weight the shot needs, the level's judgement × `WEIGHT_READ` 280 weights (a draw, whose mark the
zone shows, a third of that): weak about 140 / 47, average 98 / 33, good 56 / 19, great 28 / 9, near-perfect 11 / 4,
elite 7 / 2.3 weights sd for a takeout / a draw, on top of 40 / 28 / 19 / 12 / 8 / 6 for the tap. Line reading, slips and
brushing as curlRev 3.

### Measured (curlRev 4; `bun scripts/arcade-skill-bands.ts curling --rev=now --levels=all --seeds=30 --from=10000`)

Fresh seeds (the bank's 31st sheet on), paired. *Before* is curlRev 3 as dealt on main with its own bot on its own
bank's fresh seeds (the same command on main).

| Level | Target | curlRev 3 (before) | **curlRev 4 median (p10–p90)** |
| --- | --- | --- | --- |
| Weak | 30–60 | 84 (50–124) | **53 (22–90)** |
| Average | about 90 | 108 (84–139) | **89 (54–124)** |
| Good | 120–140 | 136.5 (98–164) | **125 (78–146)** |
| Great | about 160 | 154 (123–184) | **147 (106–175)** |
| Near-perfect | about 175 | 177.5 (150–192) | **181 (160–200)** |
| Elite | 185–195 | 183 (162–197) | **190 (162–200)** |
| Flawless | 200 | 200 | **200 (200–200)** |
| Random | | not measured on fresh seeds (58.5 on the tuning seeds) | **23 (1–79)** |

Every run replayed unflagged and agreed with the server replay (the tool prints a warning otherwise; none).

Fitting (the same 180 runs re-scored, `CORE_EDGE_V4` and the core's full figure; parts 150 / 20 / 20 / 10): the first
cut, the old parts (120 / 30 / 30 / 20, full at eight stones, 0 at 3.2 m), measured weak 66, average 109, good 129,
great 150, near-perfect 185, elite 193: the features gave a weak player 28 of 50 (the reds get knocked about and the
house is often left to him), so the levels sat too close. With the core 150 and features 50: edge 260 cm and full at
105 gave weak 66, average 109; edge 120 cm brought weak and average down most (a weak stone's points were mostly from
far out) and full at 95 put the upper levels back (weak 53, average 88.5, good 125, great 147, near 180.5, elite 190).

### Decisions and assumptions for Joe (curlRev 4)

- **Who counts**: a stone counts when it comes to rest nearer than every red *in the house* (curling's rule counts only
  stones in the house); a red outside it never blocks. Judged at rest when thrown, as every revision does, not at the end
  of the end (a stone knocked away later keeps its points, as before).
- **Three reds 35–110 cm from the button** ("in or around the house"): further out (to 150 cm) proved too few sheets
  (about one in four) for a bank of 60.
- **The parts moved** (Stones 150, Takeouts 20, Red ring 20, Holding shot 10; was 120 / 30 / 30 / 20): the fit needed the
  core to carry more of the spread; the features keep their meaning.
- **Great sits a little low** (about 147–150 against about 160) and near-perfect a little high (about 180 against about
  175): the jump between the two is the bot's (great still misjudges takeout weight by ~28 weights); every other level is
  in its band.
- **Throw stays enabled while a stone travels** (it does nothing then), so it never flickers between stones.
- **The intro demo needs recording** on curlRev 4 (the intro shows its still, captioned for the bar and Throw).

### Screenshots

`screenshots/sports-batch-nov-2026/curling-{414x896,375x667,1440x900}-*.png` (practice, played with the mouse by
`bun scripts/shots/curling-power-shots.ts --url=<origin>`): 1 the three reds in the house at the end's start, 2 a drag
on the power bar mid-way, 3 the weight set and Throw lit, 4 the stone sliding after Throw, 5 the reveal. The script
throws all eight stones at one weight and aim, so its score is not good play.

## Levels (stage 3 of the Sports overhaul, 16 Nov 2026)

On the difficulty framework (`docs/design/difficulty/README.md`; `GAME_LEVELS.curling` in `src/lib/levels/gameLevels.ts`),
curlRev 4 and its 120 s run at every level (the brief's "all 90 s" is a question for Joe below). Normal is today's game
byte for byte: no `level` on the puzzle or the state, the same bank and deal (curling-levels-check hashes 60 room deals
and their starting states against a digest recorded before the levels, `scripts/curling-levels-digest.ts`). Rated play,
the Daily and challenges stay Normal. A level rides on the stored puzzle (`level`) and in the sim's state (`lvl`, outside
the checksum, set only off Normal); curlRev 1–3 ignore it.

| Level | Red stones | HOUSE zone | Aim line | Stones part full at |
| --- | --- | --- | --- | --- |
| Easy | 2, 60–130 cm from the button | shown | the stone's whole path | 60 closeness points |
| Normal | 3, 35–110 cm (today) | shown | the first third (today) | 95 (today) |
| Hard | 4, 30–90 cm | shown | the first third | 95 |
| Expert | 5, 20–70 cm | hidden | none | 95 |

The reds come from `curlingOpponentsAt(seed, level)` (`CURL_LEVEL_REDS`: the first red at most half way out, the second
beyond it, the rest anywhere in the range, 40 cm apart; Normal is `curlingOpponentsV4` unchanged), the aids from
`curlAidsFor(level)` (`CURL_LEVEL_AIDS`, display only: Expert's stage draws neither the zone nor the line, and its
keyboard weight defaults to the tee's 316 so the zone can't leak), Easy's gentler core from `curlCoreFullFor(level)`.
The parts and their 200 are unchanged at every level.

**Banks.** Each level deals from its own proved bank (`src/lib/duel/curlingLevelBanks.server.ts`, witnesses
`scripts/fixtures/curling-witness-levels.json`; `bun scripts/curling-bank.ts --level=easy|hard|expert`): the
oracle plays all eight stones onto the button with every red out of the house, and a seed is kept only when that
witness scores exactly 200 through the server's replay at its level. Easy: 61 of 170 candidates proved, the first 30
kept; Hard: 41 of 80, 30 kept; Expert: 56 of 90, 30 kept (Easy's reds far out are the hardest to clear while every stone
still finishes on the button). curling-levels-check replays all 90 witnesses at 200.

**Bots** (`scripts/arcade-skill-bands/bots/curling.ts`, perception only, Normal's error and random draws untouched): the
bot plays the level's sheet through the game it is given (`gameForPuzzle` in `scripts/arcade-skill-bands/games.ts`).
With the whole path shown (Easy) every weight reads as a draw's (a third) and the line at 0.6 × `LINE_CM`; with no zone
(Expert) every weight reads at 1.35 × a takeout's read, combined with a 30-weight floor for any player (`NO_ZONE_W`: a
weight with no gauge); with no aim line the line reads at 1.6 × `LINE_CM` with a 10 cm floor (`NO_LINE_CM`) and the turn
slips at the full rate.

**Measured** (`bun scripts/curling-levels-bands.ts --reps=2`: every sheet of each level's bank, Normal the first 30 of
curlRev 4's, each played twice, graded by the server's replay at its level; none flagged):

| Level | Average mean / median / 175+ | Near-perfect | Elite |
| --- | --- | --- | --- |
| Easy | 132.2 / 129 / 22 % | 194.8 / 195 / 100 % | 195.7 / 197 / 100 % |
| Normal | 80.3 / 79 / 0 % | 175.8 / 180 / 57 % | 188.1 / 193 / 88 % |
| Hard | 75.8 / 82 / 0 % | 168.1 / 169 / 43 % | 183.3 / 192 / 77 % |
| Expert | 69.9 / 70 / 0 % | 140.8 / 143 / 18 % | 146.0 / 149 / 13 % |

Expert is humanly possible to score well on: the elite bot reached 196–200 on several sheets (seeds 2123852630,
156865439) and 191–197 on others (1726034549, 280906664, 1797073985, 476333723). Before Easy's core figure moved to 60
the average player scored 106 on Easy with no stars; the aids alone don't help an average player much (their error is
the tap on the bar, not reading the shot).

**Decisions for Joe.** The clock stays curlRev 4's 120 s at every level (the brief said "all 90 s"; today's Normal is
120 s and Normal stays byte for byte, so the levels match it; a 90 s level would need its own banks re-proved inside
90 s). Easy's Stones part is full at 60 closeness points instead of 95 (a scoring change on Easy only; the aids alone
left an average player at about 106 with no stars). Hard and Expert are harder by design (more reds, closer in; Expert
also loses both aids) and were not tuned further (Joe, 16 Nov 2026); Hard's step below Normal is small for the bots
(elite 183 against 188), and moving its reds closer (25–75 cm) is the obvious lever if Joe wants a bigger one. The cm
ranges are Joe's, unchanged.

## curlRev 5 (18 Dec 2026, the signed Sports redesign, gallery #715 round 3; dealt from this branch)

Joe's signed redesign: the red team throws between your stones, sweeping is taps on the ice, and the points-only extras
are cut. curlRev 1–4 rounds replay and score exactly as before: `scripts/curling-v4-legacy-record.ts` recorded 36 curlRev
4 runs on main bf811eed before the sim changed (`scripts/fixtures/curling-v4-legacy.json`: witnesses, both brush sides,
off-centre starts, takeouts, every level), and curling-v5-check replays each to its stored score, checksum trail and
final state. The 3D view and HUD are display only (see "The look" below).

**The shot, in order** (`src/puzzles/curling.tsx`; art `curling.renderer.ts` 2D, `src/lib/three/games/curling3d.ts` 3D):

1. *Slide the stone* along the near hog line (as curlRev 2–4).
2. *Set the target*: tap or drag in the house inset, now top left (`CURL_INSET_V5`, 96 × 96 world px). The far-house drag
   of curlRev 4 is off: on the throw camera the far house is too small to aim at.
3. *Tap In or Out*; the short dotted aim line shows the first third (Easy the whole path, Expert none).
4. *Set the power* on the bar down the right (`CURL_METER_V5`, 22 × 512 world px, label POWER, its gold HOUSE zone and
   mark as curlRev 4).
5. *Tap Throw.*
6. *Tap fast on the ice* while the stone travels: each tap is input kind 3 (`CURL_INPUT_TAP`, no payload; one a tick at
   most) and fills a carry meter (`sweep`): +`TAP_ADD` 100 a tap, capped at `TAP_MAX` 240, draining `sweep >> 4` + 1 a
   tick, so about seven taps a second hold it at `TAP_FULL` 200 and it empties within half a second of the last tap. At
   the full meter the stone slows `TAP_CARRY_PCT` 12 % less and curls `TAP_STRAIGHT_PCT` 40 % less, in proportion below
   it. Taps count anywhere on the ice (the ripple is drawn where the finger lands). A brush stroke (kind 2) on curlRev 5
   is dropped and the run flagged; a tap while aiming does nothing.

The world is 390 × 720 (`CURLING_H_V5`, display only); In / Out / Throw sit along the bottom of the arena, below the
world, and show only while aiming.

**The red team (the signature mechanic).** `CURL_REDS_V5`, from the seed in the sim (`curlingRedsV5`, its own salt per
level), the same for everyone in a room:

| Level | Reds in the house at the start | Red team throws, after your stone | Band from the button |
| --- | --- | --- | --- |
| Easy | 1 | 2, 4 | 60–130 cm |
| Normal | 1 | 1, 3, 5 | 35–110 cm |
| Hard | 2 | 1, 3, 5 | 30–90 cm |
| Expert | 2 | 1, 3, 5, 6 | 20–70 cm |

Each thrown red is aimed at its own seeded spot in the band with a seeded turn; `curlRedThrow` finds the throw (start on
the centre line, broom x within ±200 cm, weight) that brings an unswept stone to rest there on an empty sheet, by
bisection through the sim's own motion (integer only). After your stone settles the sim enters `CURL_OPP_SHOW` for 60
ticks (1 s): the red's whole path is drawn, the sim's own motion on the sheet as it stands, so you see exactly where it
will go and what it will hit. Then `CURL_OPP_TRAVEL`: the red is released from the near hog line and slides at
`CURL_OPP_SPEED` 3 motion ticks a sim tick (where it stops is exactly where one a tick would leave it), unswept, through
the same physics and collisions; throws sent meanwhile are ignored. Then your next stone. The house changes throw by
throw and you answer each red. A red not yet thrown waits out of play and is never counted as out.

**Parts** (`CURLING_STD_SPEC_V5`, stamp 5; `curlingStdParts`; every part a count the server makes from the replayed log):

| Part | Max | How |
| --- | --- | --- |
| Stones (core) | 150 | each stone's closeness points where it comes to rest (15 touching the button, a straight line to 0 at 1.2 m), only for a stone nearer the button than every red in the house at that moment (curlRev 4's count); a straight line on their sum, full at 95 (`curlCoreFullFor`: Easy 60) |
| Takeouts | 50 | every red of the end (placed and thrown) out of the house at the end, shared evenly (`curlTakeouts`) |

A perfect run scores 200; any throw scores at least 1; no input 0. No speed part.

**Keep / cut / change** (every curlRev 4 extra; an extra stays only if it gives the player something to do):

| curlRev 4 extra | curlRev 5 | Why |
| --- | --- | --- |
| Stones by closeness, only counting stones (core) | Keep (150) | the game: draw in closer than every red |
| Takeouts (20) | Change: 50, and the thrown reds count | answering each red is the signature mechanic |
| Red ring (20, 2.5 a stone in the 4-foot) | Cut | points-only: a stone in the 4-foot already scores most closeness |
| Holding shot (10) | Cut | points-only: with the reds out and your stones counting you hold shot anyway |
| Side brushing (curlRev 2–4, bend left or right) | Cut | replaced by taps; the mockup has no side brushing |
| Sweeping carry | Change: taps on the ice (carry and straighten) | the signed `curl-sweep-taps` |
| Power bar, HOUSE zone and mark | Keep | signed |
| Start slide, In / Out, aim line | Keep (aim line now dotted and short) | signed |
| House inset | Change: top left, tap to aim | signed |
| Reds placed at the start | Change: 1–2 placed, the rest thrown during the end | the signature mechanic |
| Levels (reds, aids, Easy's core at 60) | Keep, with the red team per level | Joe's levels |

**Bank and proof:** Normal `src/lib/duel/curlingBankV5.server.ts` (60 of 70 candidates proved), Easy / Hard / Expert
`src/lib/duel/curlingLevelBanksV5.server.ts` (30 of 34 each), built by `bun scripts/curling-bank.ts --rev=5
[--level=…]`; witnesses `scripts/fixtures/curling-witness-v5.json` and `curling-witness-levels-v5.json`. The oracle
(`perfectPlanV5` in `scripts/curling-oracle.ts`) plays curlRev 4's search one stone at a time with each red thrown by the
sim between, answering each red as it comes; a seed is kept only when its witness scores exactly 200 through
`replayCurlingRun(seed, raw, 5)` at its level. Rooms and practice deal curlRev 5 only from these banks
(`generateCurling`, `sports.server.ts`), so every dealt deal at every level reaches 200 through the server's replay;
`bun scripts/curling-bank.ts --rev=5 --check` and curling-v5-check replay all 150 witnesses (and arcade-standard-check
the 60 Normal ones).

**Checks:** curling-v5-check (legacy identity, the banks at 200 at every level, the parts, the taps, the red team:
determinism, counts, timing, aim within 3 cm, or 35 cm where the broom hits the ±200 cm limit; random tapped runs
replay), three-curling-check (the 3D bounds through the cameras at 375×667 and 390×844, observe-only), arcade-standard
entry `scripts/arcade-standard/curling.ts`, self-replay entry `curling/v5`, one replay-runs fixture run (great bot,
curlRev 5).

**Bots:** `scripts/arcade-skill-bands/bots/curling.ts` plays curlRev 5 as curlRev 4 between the red team's throws, sweeping
with taps (a burst every fourth tick while the stone runs short; no side bend). Not measured into bands yet: a quick
probe on four sheets gave weak 25–78, average 71–98, good 89–182, great 117–165, elite 142–184, perfect 200.

### The cameras (display only; 23 Dec 2026)

The signed drawings in sports `review-fix/curling` replace curlRev 5 and 6's cameras in both views; no stamp, no sim change,
no input change. One set, `src/lib/arcade/curlingView.ts`, drives the 2D renderer (`curlStateView`) and the 3D view
(`curl3dPose`), chosen from the sim's state alone:

- **Aiming**: raised 5.85 m, looking down the sheet; the house is 56.5% of the screen wide. The waiting stone is off the bottom,
  so a blue rail across the ice shows the start's whole range and a white ring where the stone starts. The dotted aim line
  keeps each level's share (Easy all, Normal and Hard a third, Expert none), now of the stretch this camera shows
  (`curlAimShown`): the first third of the whole path would be out of the picture.
- **Delivery**: behind the thrower. He slides out with the stone and lets go at 0.9 s.
- **Sweeping**: eases in low behind the running stone and follows it, slowing to a stand short of the house, so stones hit
  there never jerk the picture. The cut to the overhead view at the far hog line is gone.
- **Overhead**: the red team's turn, a stone out of play and the end, as before in 3D and now in 2D too.

The throw view moves every tick, so the 2D ice is painted each frame (the arena behind it is one cached picture), and the
play screen's strip below the world is painted with it (`curlingBeyond`). `three-curling-check` part 4 proves the house's
width, that the two views agree, that the running stone is always on the picture and that the camera never jumps.
The text below on the cameras is curlRev 5's as first built.

### The look (display only)

The signed round-3 frames (`/home/user/gallery715` mockups `curlScene.js`, `curlPage.js`): a 3D throw camera low behind
the stone, arena stands lit beyond the house with a crowd drawn seat by seat from a seed per stand, a cut to the overhead
house camera as the stone arrives (about 4.2 s), counting stones ringed gold; Captain Joulz (black lacquer suit, gold
piping, gold cape on a cloth sim pinned at the shoulders, gold gloves and boots, cyan visor) slides out with the stone
and lets go. Built in `src/lib/three/games/curling3d.ts` (a procedural port of the mockup, no model files) on the shared
3D engine, its layout three-free in `curling3dLayout.ts`; registered in `THREE_VIEWS` (`src/lib/three/gate.ts`) and off
by default like every 3D view (`?3d=curling`). The 2D renderer is the fallback and draws the same HUD
(`drawCurlingHudV5`): STONE n/8 chip, house inset top left, the POWER bar with its HOUSE zone, the dotted aim line, the
red's path and a "RED THROWS · n LEFT" chip on the red's turn, tap ripples and a CARRY chip while sweeping. Finishes
(`drawCurlingFinishV5`, both views): win, the house lit gold under your counting stones, a gold pool under each, "SHOT!"
and an "END n COUNTING" chip; loss, red rings glowing round the reds holding shot, your stones dimmed, "END RED HOLDS
SHOT"; both end on the small RUN BANKED pill (no score in it) after 1.5 s of the 2.8 s hold.
