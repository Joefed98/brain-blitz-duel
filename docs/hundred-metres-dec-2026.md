# Hundred Metres, the first half (Dec 2026)

Joe's idea, our own name, rules and look: a 100 m hurdles dash on two thumbs. This first half is in new files only.
Nothing is registered: no room, practice list, catalogue or level picker shows the game yet.

## The game

- "On your marks", "Set", GO at 3 s. Tap the left and right pads in turn; each step speeds the runner towards a pace set
  by the gap since the last step. A steady 130–180 ms beat is fastest; mashing (under 80 ms) or the same thumb twice
  slows you; a step out of rhythm (off the last gap by more than the level's tolerance) is a stumble: speed cut to 45 %
  and 350 ms of finding your feet.
- Ten hurdles (five on Easy), the first at 13 m then every 8.5 m (jittered by level). Swipe up from a pad inside the gold
  take-off strip before each one to clear it; too early or late knocks it (speed cut), no swipe at all crashes it.
- The dip at the line (Joe, 14 Dec 2026, still `sprintRev` 1): swipe down from either pad (`D` in the log) inside
  the last 3 m and the runner dips, taking up to 0.5 s off the race time (0.05 s until Joe's change of 14 Dec 2026 03:00): all
  of it within 1 m of the line, falling evenly to 0 at 3 m (`sprintDipSaving`). One dip a race: the first counts. A dip earlier than 3 m, or any dip after
  the first, earns nothing and costs speed as a stumble does (45 %, the rhythm reset, 350 ms to find your feet); it is
  counted as a bad dip, not a stumble. A dip in the air or while finding your feet does nothing. Keys: S or the down
  arrow.
- A race lasts about twelve seconds; the round's clock is 25 s.
- The phone sends the raw log only (`run1:L1234,R1390,J2001`, ms on the round clock); the server replays it against the
  stored deal (`replaySprint`) and works out the time, distance, stumbles and hurdles, like Flash's tap logs.

## Scoring (puzzle scoring standard, `sprintRev` 1)

- A finish: 150 + speed up to 30 (the race time, full at the level's `speedFullMs`, 0 at `speedZeroMs`) + bonus up to 20
  (clean hurdles 10, a share a hurdle; no slips 10, less 3 a stumble or mistimed jump). At most 200. The dip counts
  only through the race time (the speed part); it has no part of its own, and a bad dip costs only the speed it loses.
- Short of the line: up to 130 for the distance covered **in rhythm** (`replaySprint`'s `rhythmMm`,
  `sprintUnfinishedCredit`; Joe's decision of 13 Dec 2026, still `sprintRev` 1 as nothing has been dealt). A stretch of
  running (from GO, a landing or the last step) is held pending and counts once a step lands in rhythm: alternate thumbs,
  its gap judged against the step before and inside the level's tolerance. A stumble drops what was pending; coasting
  with no step for 400 ms counts nothing. One pad mashed never lands a step in rhythm, so it counts nothing.

## Levels (`src/lib/duel/sprintLevels.ts`, in GAME_LEVELS since the second half)

| Level | Hurdles | Jitter | Take-off strip | Rhythm tolerance | Speed full / 0 |
|---|---|---|---|---|---|
| Easy | 5 | 0 | 3.0 m to 0.4 m | 50 % | 12.0 s / 22 s |
| Normal | 10 | ±0.3 m | 2.4 m to 0.6 m | 40 % | 11.0 s / 20 s |
| Hard | 10 | ±0.6 m | 2.0 m to 0.7 m | 30 % | 10.8 s / 18 s |
| Expert | 10 | ±1.5 m | 1.7 m to 0.8 m | 25 % | 10.7 s / 16 s |

The speed "full" times moved 0.5 s faster with the 0.5 s dip (Joe, 14 Dec 2026 03:00; were 12.5 / 11.5 / 11.3 / 11.2 s);
the 0 times are unchanged.

## Kit players (60 fresh seeds from 10000; figures only, not tuned toward targets)

Medians, with the share that finished and the mean time of the finishers; after it, the share of races with a good dip
(mean saving) and the share with a bad dip; then the share at full speed points, and how many would be without the
dip's saving. The kits dip from a random stream of their own: near and perfect aim at 0.5–0.6 m, good and great 0.8–1 m
with a wider error, weak and average 1.2–1.4 m with a wide error, and dip too early (3.5–6 m out) on 35 % / 20 % of
races (good 8 %, great 3 %). Random tapping and mashing never dip.

| Kit | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| nothing | 0 | 0 | 0 | 0 |
| random | 22 (0 %) | 17 (0 %) | 14 (0 %) | 11 (0 %) |
| spam (mash) | 0 | 0 | 0 | 0 |
| weak | 162 (62 %, 19.71 s; dip 37 %, bad 20 %) | 100 (27 %, 20.43 s; 18 %, 15 %) | 71 (0 %) | 53 (0 %) |
| average | 178 (100 %, 15.81 s; 68 %, 20 %) | 165 (97 %, 17.54 s; 63 %, 18 %) | 156 (68 %, 20.06 s; 33 %, 15 %) | 89 (20 %, 20.21 s; 10 %, 7 %) |
| good | 194 (12.21 s; 95 %, 2 %; full 53 %, 38 % without) | 182 (13.25 s; 90 %, 2 %) | 169 (15.32 s; 78 %, 2 %) | 157 (98 %, 17.13 s; 83 %, 2 %) |
| great | 200 (10.60 s; 100 %; full 98 %, 95 % without) | 196 (11.11 s; 97 %; full 53 %, 30 % without) | 186 (12.33 s; 97 %) | 168 (13.98 s; 92 %) |
| near | 200 (10.23 s; full 100 %, 100 % without) | 200 (10.27 s; full 100 %, 90 % without) | 200 (10.51 s; full 77 %, 60 % without) | 188 (11.32 s; full 12 %, 7 % without) |
| perfect | 200 (10.10 s) | 200 (10.11 s) | 200 (10.11 s) | 200 (10.11 s) |

Mean saving on a good dip: weak 275–349 ms, average 364–385, good 419–425, great 463–467, near 498, perfect 500.
Where no "full" share is given, no finisher reached full speed points. The perfect runner's race without the dip takes
10.61 s, under every level's full time (10.7 s at the quickest), so the perfect runner still takes full speed points
without dipping; the near runner needs the dip on 10 % of Normal races, 17 % of Hard and 5 % of Expert.

Runs short of the line, distance in rhythm against distance run (mean, same seeds): random 16 of 49 m (Easy), 14 of
47 (Normal), 11 of 44 (Hard), 9 of 43 (Expert); mash 0 of 21 m everywhere; weak 77 of 93 m (83 %), 65 of 89 (73 %),
53 of 80 (66 %), 42 of 72 (58 %); average 83 of 100 (Normal), 66 of 94 (70 %, Hard), 64 of 90 (71 %, Expert).
Before this change (raw distance) random scored 56–63 and a one-pad mash 27.

## The second half (18 Dec 2026)

Registered in Speed on the puzzle scoring standard (`sprintRev` 1, unchanged: no new stamp; the kit figures above are
the same). Every dealt race at every level is proved to reach 200 through the rooms' path (generatePuzzle, then
gradeAnswer) in sprint-check section 4c: Easy deals one race (proved whole); Normal, Hard and Expert are proved over 3,000
room seeds each plus the corners of the wobble box (each hurdle at its least and most, alternating, bunched and spread),
because a hurdle's wobble can't make a race unrunnable (the take-off window is wider than the wobble at every level).

- **Grading.** `gradeSprintLog` (`src/lib/duel/standard/sprintGrade.ts`) is shared by the rooms' grade (`grade.ts` case
  "sprint") and the standard registry (`SPRINT_STANDARD_GAMES`). The stored extra adds what the reveal draws: the trail
  (in rhythm / off the beat, by distance), each slip's distance and each 10 m's run (`legs`: rhythm, off, stumble, dip),
  all observed from the same replay; the score never reads them.
- **The look.** The signed gallery's floodlit stadium on a canvas (`src/puzzles/sprintStadium.ts`, a port of the
  gallery's scene.js): the world fills the play space from just under the header to the pads, full width; Captain Joulz on lane 5; slim HUD chips;
  the starter; the dip and photo finish on the video board; RUN BANKED; the buzzer loss with the rhythm trail and the
  rest of the track dimmed. The reveal draws the race strip and the 10 m bars coloured by how each was run.
- **Header figure.** The race clock in white in the header's right, as the gallery has it, from the gun to the finish
  (`src/lib/gameFrame/headerClock.ts`, drawn by the header's ScoreBug on the live round only): never a score (rule 7:
  only the stored score is shown).
- **No goal line (Joe, 18 Dec 2026).** The live round has no instruction line under the header (`NO_GOAL_LINE_GAMES` in
  `GameFrame.tsx`; the intro says it). The stadium starts just under the header and runs to the pads, edge to edge at
  375×667 and 390×844: the stage bleeds 12 px past the column, and the game region lets it show for this game only.
- **Sounds.** Library files until Joe's (`docs/sound-cues/speed-redesign.md`); silent until recorded: `sprint.gun`,
  `sprint.photo`, `sprint.signature`, `music_speed_sprint`.
- **Shots.** `bun scripts/shots/sprint-compare.ts` plays the practice round on the keyboard from a kit runner's log and
  writes the frames beside the gallery's (`screenshots/hundredmetres-build/`).

## Later (not built)

Ghosts of the other runners in a room and the 16-lane TV view are for later: nothing here draws, sends or stores them.

## Files

`src/lib/duel/sprint.ts` (rules, log, replay), `sprint.server.ts` (deal), `sprintLevels.ts`,
`standard/sprintRules.ts`, `standard/sprint.server.ts` (grading); `src/puzzles/sprint.tsx` + `sprint.css` (stage,
reveal, intro example, `sprintPuzzleParts`); scripts `sprint-kits.ts`, `sprint-bands.ts`, `sprint-check.ts`,
`new-games-dom.ts`, `shots/sprint-shots.ts` (+ page, `shots/new-games-page.ts`). Pictures in
`screenshots/new-games-dec-2026/sprint-*.png` (375×667 and 390×844). Nothing has been tried on a phone.
