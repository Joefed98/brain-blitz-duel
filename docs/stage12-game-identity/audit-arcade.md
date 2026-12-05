# Stage 12 step 1: the arcade finishes audit (F4 Retro, F5 Action and Strategy, F6 Cards & Board and Sports)

> **Status (4 Dec 2026).** Step 1 only: an audit, no app code changed. Played on main 42eba4ca.
> **Next:** Joe's word on the recommendations below. Then F4, F5 and F6 build from this page, not from games.md's
> finish column, which is out of date for 14 of the 32 games (see "What changed since games.md").

## How it was played

All 32 active arcade games, each played twice in practice on its fixed intro example, at 390×844 in the dark theme, in
headless Chromium on a dev server, with the reveal's opening beat allowed (so the reveal plays as a player sees it):

- **bot**: the game's skill-band bot at the Near-perfect level (`scripts/audit/botLog.ts` through the dev-only audit
  hook, `src/lib/arcade/auditInput.ts`), played to its end;
- **weak**: the same bot at the Weak level: the run that crashes, runs out of lives or falls short.

Every run's page score matched the bot's own sim score (64 of 64), so these are real runs, graded by the server as any
other. Each run was recorded as a video. The contact sheets show, for each game, the frame 1.8 s and 0.9 s before the
reveal and the reveal 5 s in, for both runs. The sounds were logged by slot name from `playSound` (a page route on the
dev server only). Where a frame at −0.9 s already shows the reveal fading in, the run's end gave the player nothing to
look at: that's a finding, not a capture fault.

Tools (design tools, not checks): `bun scripts/audit/finish-audit.ts [games…]` plays and records;
`python3 -I scripts/audit/finish-sheets.py <audit dir> <out dir> [--clips=game:mode,…]` cuts the sheets and clips.
The per-run log (scores, play time, the sounds in the last 4 s, the reveal's text) is `audit-arcade/report.json`.

| Family | Contact sheet |
|---|---|
| Retro | [`audit-arcade/sheet-retro.webp`](audit-arcade/sheet-retro.webp) |
| Action | [`audit-arcade/sheet-action.webp`](audit-arcade/sheet-action.webp) |
| Strategy | [`audit-arcade/sheet-strategy.webp`](audit-arcade/sheet-strategy.webp) |
| Cards & Board | [`audit-arcade/sheet-cards.webp`](audit-arcade/sheet-cards.webp) |
| Sports | [`audit-arcade/sheet-sports.webp`](audit-arcade/sheet-sports.webp) |

Clips (8 s each: 4.5 s before the reveal, 3.5 s into it; no sound, the recorder has none):

| The five best finishes | The five weakest |
|---|---|
| [Iron Wall, 190](audit-arcade/clips/bastion-bot.mp4): the waves tally row by row, WALL HELD | [Moon Climb, 200](audit-arcade/clips/ricochet-bot.mp4): a perfect climb just stops |
| [Home Run, 188](audit-arcade/clips/homerun-bot.mp4): HOME RUN! then "18 RUNS" on the field | [High Rise, 200](audit-arcade/clips/skyline-bot.mp4): a 200 run ends on red "LAST LIFE LOST" |
| [Curl Champ, 182](audit-arcade/clips/curling-bot.mp4): the house card counts each stone | [Mahjong, 200](audit-arcade/clips/mahjong-bot.mp4): the clear's shower is hidden by the reveal |
| [Wavefront, 200](audit-arcade/clips/wavefront-bot.mp4): BOSS DOWN!, SECTOR CLEAR, ships count up | [Coral Pop, 161](audit-arcade/clips/bubble-bot.mp4): 97 % of the reef, and nothing |
| [Orbit, 196](audit-arcade/clips/orbit-bot.mp4): the sun blooms, ALL 40 PLANETS! counts up | [Breaker, 42](audit-arcade/clips/breaker-weak.mp4): the buzzer lands on "RELAUNCH 3" |

## Ratings

Joe's bar: bold, exciting, desirable, never flat, never "Game over". Each game has two ratings, the strong run's
finish and the poor run's:

- **A**: a designed finish, bold and on the game's own terms;
- **B**: a real finish, but small, plain or the same for every run;
- **C**: the play just stops, then the reveal (flat);
- **D**: ends on a failure word or notice, or the finish exists but the reveal hides it.

## What every arcade game shares (fix once, for all 32)

1. **"Time's up" is spoken at the end of every arcade run.** `TimerBar` plays `time_up` and `voice.timesUp` when its
   seconds reach 0, and an arcade run that ends itself (a crash, the last life, a cleared board, a finished course)
   jumps the timer to 0. So Hover's completed course, Orbit's sun, every card clear and every crash says "Time's
   up" (logged in all 64 runs). This is the one cross-family "never Time's up" breach; the fix belongs in the shared
   frame (play the voice only when the clock itself ran out, and never over a game's own finish), not in each game.
2. **Most payoffs only exist for a perfect or complete run.** WALL CLEARED!, FULL COMBO!, ALL EATEN!, FLAWLESS!,
   SECTOR CLEAR, REEF CLEARED!, ALL 36 HOME!, the black-drop CLEARED!: an ordinary strong run (160–196) gets nothing.
   The plan's family templates need **an every-run finish** (Retro's "Run banked" marquee, Action's plaque, and so on),
   with today's perfect banner layered on top when it is earned.
3. **Card games have no end hold.** Mahjong, Summit, Thirteen and Free Cell hand to the reveal 0.2–0.4 s after the
   last move, so the tile shower, the peaks lighting, the King's flourish and the cards' cascade are cut off or never
   seen. They need `endHoldMs` (≤ 1.6 s, the answer already sent), as Orbit, Roofbound and Iron Wall have.
4. **Sounds with nothing to see.** `cross.tally` (Spacewalk) and `blockfall.linesCount` (Blockzone) play a tally at the
   end with nothing drawn. `burst.gameOver` and `pinball.gameOver` are slot names for a falling "game over" phrase
   (`newGameSounds.data.ts`); the words never show, but the sound says it.
5. **The reveal is strong everywhere.** Every game has a real run picture (a course map, a final board, a
   spray chart, a goal frame, a tower, the wave table), the tier word (Charged → Lightning), a voice at +2.4 s on 190+
   and the Captain's run at 200. The finish's job is the 1–2 s *before* it. Two reveal faults: Summit's and
   Thirteen's table panel is **empty on a clear** (nothing left to draw); Tilt's reveal says **"1 maze left to
   finish"** and draws an empty "Maze 4" disc on a 200 run whose HUD said Maze 3/3; Coral Pop's weak reveal reads
   "88 bubbles left to clear" beside "8 of 86 bubbles".
6. **Overcharge on main**: Breaker, Gemstone and High Rise only (the reveal's "Overcharge · n counted twice" line; High
   Rise's "Double points · 7s" in the header). The 19 others are O1–O4's drafts (#569, #573, #586, #594), not merged.
7. **The reveal fades in from black over about a second** after every run, so a finish that ends on the buzzer is
   followed by an empty second; a finish drawn in that second would cost no time.

## Retro (F4)

| Game | Strong run (bot) | Poor run (weak) | Named moments, sound | Rating | Recommendation |
|---|---|---|---|---|---|
| Hover | 190: FULL CLEAR! and COURSE COMPLETE with BARRIERS counting up over the fly-off, 1.6 s | 14, crashed at 11 s: a red-tinted 0.8 s freeze, no words | DEAD CENTRE!, TIGHT GATE!, STAR CHAIN!; `hover.flyOff` | A / C | **Upgrade**: the crash freeze carries the same marquee, "RUN BANKED · 5 BARRIERS", held 1.6 s |
| Breaker | 168 (75/81, no clear): the buzzer cuts mid-rally | 42: the buzzer lands on "RELAUNCH 3" | FIREBALL!, ROW CLEAR!; WALL CLEARED! and TIME BONUS only on a clear; Overcharge on main; feel pilot | C / D | **Upgrade**: a marquee on every run ("75 / 81 BRICKS" counting up), the relaunch countdown hidden at the end; the clear's banner kept |
| Rally | 193: buzzer cut | 124: buzzer cut | GOLD!, TARGET!; no end sound | C / C | **Build new**: the court dims, GOLD n and PADS n count up, "RUN BANKED"; a 1.6 s hold |
| Wavefront | 200: BOSS DOWN!, then SECTOR CLEAR with SHIPS counting up, a gold ring | 142, last life at 79 s: cut at once | SAUCER!, DIVER DOWN!; `wavefront.bossDown` | A / C | **Upgrade**: the same marquee when the lives run out ("WAVE 5 · 148 SHIPS"), not only on the boss |
| Fission | 200: FLAWLESS! over a gold flash | 15, lives gone at 18 s: cut, `burst.gameOver` sting | FREEZE!, WAVE n CLEARED mid-run | A / D | **Upgrade**: "RUN BANKED · ATOMS 4" in place of the game-over sting; FLAWLESS! on top when earned |
| Tempo | 196 (1 miss): buzzer cut mid-chart | 78: buzzer cut | COMBO 30, PERFECT rays, fever; FULL COMBO! only with no miss | C / C | **Upgrade**: after the last note, PERFECT and BEST STREAK count up over the lanes; FULL COMBO! on top |
| Meteor | 194, crashed at 56 s: no words | 99 at the buzzer: cut | SAVED!, DODGED!, SHOWER DODGED!; ALL EATEN! only on a clear | C / C | **Upgrade**: the comet coils, STARS and LENGTH count up on every run |
| Spacewalk | 190 at the buzzer: cut | 97, third hit at 56 s: red tint, `wrong` | CLOSE CALL!, DOCKED!; `cross.tally` plays with nothing drawn | C / D | **Build new**: draw the tally the sound already plays: "7 CROSSINGS" over the deck |
| Pinball | 200: TABLE TOTAL rolls on the backbox, 1.6 s | 25, all balls lost: TABLE TOTAL and RUN BANKED | J-O-U-L-Z, JACKPOT; `pinball.gameOver` phrase | B / B | **Keep**, with two touches: the backbox panel larger (it is a small box mid-table today) and the falling "game over" phrase replaced |
| Blockzone | 180 at the buzzer: the well freezes, cut | 65: cut | `blockfall.linesCount` plays with nothing drawn | C / C | **Build new**: the stack locks in a sweep and LINES counts up in a marquee (the sound exists) |

## Action (F5)

| Game | Strong run (bot) | Poor run (weak) | Named moments, sound | Rating | Recommendation |
|---|---|---|---|---|---|
| Roofbound | 188: SURVIVED! with BEST FLOW 51 counting up in a framed chip, 1.6 s | 77: the same card, BEST FLOW 14 | molten PERFECT, DOUBLE FLIP!; `flip.survivedFinish` | B / B | **Keep**, one touch: a second number (perfect landings) so a 188 and a 77 don't read alike |
| Grappler | 192 at the buzzer: a grey glass plaque headed **TIME**, "45 / 51 stretches" ticking up | 79: the same plaque | OVER THE LAVA!, streak; COURSE CLEARED! only on 51/51 | D / D | **Upgrade**: the plaque in Iron Wall's gold frame, headed with the achievement ("88 % OF THE COURSE"), never "TIME" |
| Moon Climb | 200 at the buzzer: the climb just stops | 67: the same | FLOW ×n, LANTERN RIDE!, SCROLL!; FULL HEIGHT! is mid-run, not at the end | C / C | **Build new**: the plaque, "261 m CLIMBED" over the moon, rides and scrolls under it |
| Iron Wall | 190: the five waves tally row by row, then WALL HELD in a gold frame, about 2 s | 116 (base 2/4): the same, misses in red | `bastion.tally`, `bastion.wallHeld` | A / A | **Keep**: the family's model |
| High Rise | 200, last life lost: the camera pulls back over the tower, "61 FLOORS" counts up, under a **red "LAST LIFE LOST"** | 51: the same | PERFECT IN THE WIND!; Overcharge on main; feel pilot | D / D | **Upgrade**: keep the pull-back and floors; headline the height ("62 FLOORS · SKYLINE"), lives lost small or gone |
| Orbit | 196 at the sun: the sun blooms, ALL 40 PLANETS! counting 28 → 40 | 73 at the buzzer: under an "OUT OF FUEL · BACK IN 2" plaque | slingshots; N2's named slips | A / D | **Upgrade**: at the buzzer the slip notice gives way to the plaque, "18 PLANETS" |

## Strategy (F5)

| Game | Strong run (bot) | Poor run (weak) | Named moments, sound | Rating | Recommendation |
|---|---|---|---|---|---|
| Tilt | 200, three mazes at 46 s: the maze just stops, a flash | 108 at the buzzer: cut | rim dial, maze spin-away; `tilt.mazeDone` | C / C | **Build new**: the finished discs stack in with their times (the reveal's picture, on the table); fix the reveal's "1 maze left" |
| Gemstone | 182 at the buzzer: the goal chips under the board tick for 1 s | 76: the same | PAR SMASHED, cascades; Overcharge on main; feel pilot | B / B | **Upgrade**: the goals' tally lifted onto the board (each goal gem bursts in turn, the count in the middle) |
| Coral Pop | 161, 97 % of the reef: buzzer cut | 13: cut | JOKER!; REEF CLEARED! only on a clear | C / C | **Upgrade**: "97 % OF THE REEF" with the reef's last bubbles ringed; REEF CLEARED! on top |
| Rainbow Bridge | 181, all ten: ALL 10 LEVELS!, the Captain cheering by the pot, the score counting up, 1.8 s | 105 at the buzzer: cut just after "LEVEL 7!" | TRICK SHOT!, CLOVER!, par flourish | A / C | **Upgrade (poor run only)**: "8 LEVELS" with the coins earned in a row |
| Ball Tracker | 200 (35 / 36): the last marble drops, nothing | 54: cut | combo by the cups; ALL 36 HOME! only on 36 / 36 | C / C | **Upgrade**: HOME counts up in the cups' row on every run; ALL 36 HOME! on top |

## Cards & Board (F6)

| Game | Strong run (bot) | Poor run (weak) | Named moments, sound | Rating | Recommendation |
|---|---|---|---|---|---|
| Mahjong Solitaire | 200, cleared at 62 s: the shower plays as the reveal fades in, nothing seen | 103 at the buzzer: cut | `mahjong.shower` | D / C | **Upgrade**: the end hold, so today's shower and CLEARED! show; at the buzzer, PAIRS 22 / 36 |
| Free Cell | 154, cleared at 48 s: ALL HOME! and the cards flying home for 0.4 s | 45 at the buzzer: cut | home chime up a scale | D / C | **Upgrade**: the end hold, so the cascade plays; at the buzzer, HOME 16 / 40 |
| Summit | 197, cleared at 29 s: CLEARED! and PEAK! for 0.2 s | 98 at the buzzer: cut | run pitch; feel pilot | D / C | **Upgrade**: the end hold (peaks light, the run counts up); fix the reveal's empty table on a clear |
| Five Hands | 200: the column pick "COLUMN 5 · PAIR +15", "200 POINTS!" counting into the reveal | 142, buzzer before the pick: "Column: not picked" | hand names; `fivehands.countUp` | B / C | **Upgrade**: hold the count-up on the table until it lands; at the buzzer, the five hands' plaques light in turn |
| Thirteen | 199, cleared at 23 s: CLEARED! and the last King's flight for 0.2 s | 63: stuck on "NO MOVES · UNDO OR RESET" until the buzzer | 13!, KING! | D / D | **Upgrade**: the end hold; at the buzzer the dead-end notice gives way to "11 / 28 REMOVED"; fix the reveal's empty table |

## Sports (F6)

| Game | Strong run (bot) | Poor run (weak) | Named moments, sound | Rating | Recommendation |
|---|---|---|---|---|---|
| Home Run | 188: HOME RUN!, then "18 RUNS · 18 hits · 13 home runs · best 7 perfect" in gold over the field | 5, three outs at 59 s: "1 RUN · 3 hits · 0 home runs · best 0 perfect" | PERFECT, crowd roar, ump's out | A / B | **Keep**; on a poor run leave out the zeros ("1 RUN · 3 HITS") |
| Top Bins | 174: the tenth kick's SAVED, then cut | 22: OVER, OFF THE WOODWORK, then cut | the crowd; skill-shot names | C / D | **Build new**: the scoreboard after the last kick, "8 / 10 GOALS", the ten kicks lit on the goal |
| Apex | 200: the chequered flag, LAP 1 / LAP 2 / AVG KM/H panel, FINISH | 106, didn't finish two laps: cut mid-corner | lights out, `racing.chequer` | B / C | **Upgrade**: the flag panel larger; at the buzzer a board with the distance and average speed |
| Crazy Golf | 200, all five holed at 38 s: BIRDIE! and ALL FIVE HOLED! in plain white text; `minigolf.confetti` | 96, buzzer on hole 5: cut | BIRDIE!; confetti (against the stage's rules) | B / C | **Upgrade**: the scorecard drawn on the course, strokes against par; the confetti dropped |
| Cue Ball | 145, the black potted too soon at 49 s: cut | 84 at the buzzer: cut | YOU'RE STRIPES; the black-drop CLEARED! only on a clearance | C / C | **Build new**: the rack's tally on the rail, "5 OF 7 POTTED" (and the black's call) |
| Curl Champ | 182: the house zooms to a card, "Counting 3 of 8" lights each counting stone with SHOT STONE!, applause | 104: the same, fewer stones | SHOT STONE! | A / A | **Keep**: the Sports model |

## The tally

| | Keep | Upgrade | Build new |
|---|---|---|---|
| Retro | Pinball | Hover, Breaker, Wavefront, Fission, Tempo, Meteor | Rally, Spacewalk, Blockzone |
| Action | Roofbound, Iron Wall | Grappler, High Rise, Orbit | Moon Climb |
| Strategy | | Gemstone, Coral Pop, Rainbow Bridge, Ball Tracker | Tilt |
| Cards & Board | | Mahjong, Free Cell, Summit, Five Hands, Thirteen | |
| Sports | Home Run, Curl Champ | Apex, Crazy Golf | Top Bins, Cue Ball |
| **All 32** | **5** | **20** | **7** |

On Joe's bar today, strong runs: **8 A** (Hover, Wavefront, Fission, Iron Wall, Orbit, Rainbow Bridge, Home Run, Curl
Champ), 6 B, **12 C** (flat) and **6 D**. Poor runs: **2 A** (Iron Wall, Curl Champ), 4 B, **18 C** and **8 D**. So a
player who has an ordinary or a bad run, most runs, sees a designed finish in 6 of 32 games.

## What changed since games.md (written 3 Dec 2026)

- **Pinball**: its lost-every-ball line is now RUN BANKED (stage 12 PR 1); games.md says "counter roll" only.
- **Orbit**: N2 (#564, merged) names each slip, so a poor run can now end under "OUT OF FUEL · BACK IN n"; the fuel is
  a bar in the panel (#567).
- **Home Run** (homerunRev 5): the finish is the innings scoreboard ("18 RUNS"), not "landing spots, distance counts
  up" (those are the reveal).
- **Moon Climb**: there is no SURVIVED!; its success layer's final is FULL HEIGHT! mid-run, and nothing shows at the end.
- **High Rise**: the end card's headline is "LAST LIFE LOST" in red, which games.md doesn't mention.
- **Grappler**: the poor-run plaque is headed TIME; COURSE CLEARED! only on 51 / 51.
- **Tilt** ("four discs with ticks"), **Crazy Golf** ("the scorecard fills"), **Top Bins** ("the ten kicks on the goal
  frame") and **Gemstone** ("goals tick off", in fact under the board): these are reveal pictures or HUD rows, not
  finishes in the play area.
- **Mahjong** (tile shower), **Free Cell** (bouncing cascade), **Summit** (peaks light, count up) and **Thirteen**
  (outline lights): they exist in the renderers, but the reveal hides them (no end hold).
- **Five Hands**: the count-up runs into the reveal; a run that hits the buzzer before the column pick has none.
- **Spacewalk**, **Blockzone**: a tally sound now plays at the end with nothing drawn.
- **Crazy Golf**: a `minigolf.confetti` cue at the end, against the stage's "no confetti" rule.
- Overcharge on main is still Breaker, Gemstone and High Rise; O1–O4 are drafts.

## Notes for F4–F6

- Every recommendation is display and sound only, inside a hold the stage already has or adds (`endHoldMs`, at most
  1.6 s, the answer sent first), no stamps. The card games' holds are the one new mechanism; the same
  `ArcadeCanvasStage` prop the Action games use.
- Every-run finishes should name what was achieved with the run's own number, and layer today's perfect banner on top
  when earned, so nothing that exists is rebuilt.
- The "Time's up" voice fix (shared item 1) should land before or with F4, since it touches every arcade game.
- Four reveal faults to hand to their owners (shared item 5): Summit's and Thirteen's empty table on a clear, Tilt's
  "1 maze left" and "Maze 4" on a three-maze stamp, Coral Pop's "88 left" copy.

## The shared fixes (4 Dec 2026, Joe approved the audit; display and sound only, no stamps)

One PR for the items every game shares, before F4–F6:

- **"Time's up" only when the clock runs out.** `arcadeEndedEarly(runMs)` (`src/lib/arcade/clock.ts`: the run reported
  its end with more than 250 ms of its clock left) is passed to `TimerBar` as `endedEarly` by practice, rooms and async
  runs; such an end shows 0 but plays neither `time_up` nor `voice.timesUp`, and stops the last-ten cue.
- **The card clears are held.** Mahjong, Summit, Thirteen and Free Cell hold the fixed answer `CARDS_CLEAR_HOLD_MS`
  (1.6 s, `cardsFx.renderer.ts`) after a clear (`endHoldMs`); any other end is sent at once.
- **No failure word on a good run.** High Rise: no "LAST LIFE LOST" over the end (the floor count is the finish).
  Grappler: at the buzzer the plaque is "n / N · STRETCHES SWUNG", never "TIME". Orbit: a buzzer that lands in a grace
  hold draws "n PLANETS · OF 40 REACHED" in place of "OUT OF FUEL · BACK IN n". Thirteen: at the buzzer the dead-end
  note gives way to "n / 28 · REMOVED" (a run that ends stuck keeps "NO MOVES · LEFT").
- **Crazy Golf's confetti sound removed**: a birdie lifts the flag (`minigolf.flag`); the slot and its file stay.
- **The reveal faults.** Summit and Thirteen draw the table as dealt, dimmed, under a gold "ALL 28 CLEARED" /
  "PYRAMID CLEARED" plaque after a clear. Tilt counts tiltRev 13's three mazes (the near-miss line, the reveal's discs,
  and the play area's "ALL 3 MAZES!" final banner, which never fired on a three-maze Normal run). Coral Pop's near-miss
  counts the reef as the Bubbles cleared row does ("78 bubbles left to clear" beside "8 of 86 bubbles").

Found while watching the clips back, and fixed in the same PR: Orbit's and Thirteen's buzzer notes were drawn but never
seen (the run handed over at once), so a buzzer that lands in Orbit's grace hold holds 1.4 s (`ORBIT_HOLD_END_MS`) and
Thirteen's buzzer 1.2 s (`CARDS_BUZZER_HOLD_MS`); Tilt's reveal rows (`revealStdParts.ts`) and discs (`reveal.ts`, whose
replay result carries no stamp) now count the run's own mazes. Review: `finish-fixes/` (a sheet for each of 375×667 and
390×844, dark and light, from `scripts/audit/finish-fix-sheets.py`; 8 s clips in `finish-fixes/clips/`). The game
screens and reveals draw the same in both themes (only app pages take the light theme).

**5 Dec 2026, the captain's run (Joe's call):** #608's results fixes changed the stored extra of runs on existing stamps
(d6-legacy-check, 29 of 900 cases, scores unchanged), so the new lines are gated on a stamp and every older run's stored
extra is byte for byte as before, with no fixture re-recorded. Tilt counts its own mazes from tiltRev 13 (its states
carry `three` on Normal, `lv13` on a level). Coral Pop's "% of the reef" counts as the Bubbles cleared row does from
bubbleRev 13, stage 12 O3's Overcharge stamp (its states carry `oc`); until O3 lands, live Coral Pop runs keep the old
figure. The near-miss line and the in-game banners are worked out at display time and stay fixed on every stamp.
