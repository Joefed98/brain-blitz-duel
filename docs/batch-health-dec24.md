# Batch health, 24 December 2026

Checks that already failed on `claude/gameplay-batch-dec22` (at `9524cbd68`; its newer commit `8bfc4c21d`, with the looks builds merged by then, is merged in here) before any looks work, found from draft PRs 860 to 881, and the five answers given on 24 December. The exact lines of every changed check are in this branch's diff.

## Done

1. **The 35 check files** carry their approved lines. `score-bug-check` L57 (Gemstone) is left to PR 881. In `sound-review-fixes-check` each waiting slot still fails once its url is set.
2. **Follow and replays.** Touchdown, Downhill, Slipstream, Gold Rush, Charge & Bank, Circuit Duel, The Divide and Landing Lights have a replay source, a drawer, their own moments and one stored run each, all at 200. The 408 stored runs before them are unchanged. Landing Lights is on the live-score list. The looks branches that redraw these games (868, 876, 878) still export everything the drawers import.
3. **Practice challenges.** 68 new ones for the 23 games that had none, listed below. Ball Tracker, Three Cups, Top Bins and Turntable are back in the pool. `scripts/challenge-kits.ts` plays all 27 games through the server's grade, and 65 real runs joined the recorded ones (309 to 374; the first 309 are unchanged). Every live goal of the 23 games is met by at least one of those runs.
4. **Flash is retired**: `RETIRED_TYPES`, the generated catalogue, the pinned counts, and a new migration for the database's list and star total (327 to 324). It is out of rooms, the Daily, Ranked, tournaments, offline packs, Practice and direct links. Stored rounds still replay and grade.
5. **Meteor's bottom-edge pass** (`arcade-device-bottom`, parts 6 to 8) waits for PR 868's final picture.

## Beyond the five answers: made, before and after

| Where | Before | After | Why |
| --- | --- | --- | --- |
| Turntable's challenge name | Quick hands | Smooth operation | Bastion already has a "Quick hands", and names must be unique. The id is kept |
| `accounts-check`, `moderation-check`, `rated-matchmaking-check`, `games-moods-check` | play Flash as their sample game | play Ascend | a retired game can't be dealt |
| `retirement-check`, "a friend challenge…" | a Flash challenge stays open | an Ascend one does | the same |
| `retirement-check`, database seed | reads the two December migrations | reads the new one, which sets both the list and the total | the list and total now come from one file |
| `practice-challenges-check`, speed goals | the fairness kits only | Crowns, Ball Tracker, Turntable and Chroma Lines finish through `challenge-kits.ts` | three had no kit; Chroma Lines' kit never finishes today's deal, which failed on the clean batch too |
| `src/lib/duel/catalogue.ts` `DEALT_CLOCK_MS` | Flightpath shown as 45 s, Ball Tracker as 63 s; two retired games listed | both 60 s, as dealt; the two removed | `clock-display-check` failed on the clean batch |
| `src/lib/duel/revealBreakdown.ts` (display only) | Tenfall's reveal added a false row, "Adjustment: +180 points" | Speed 30 of 30, Efficiency 14 of 20, no false row | its stored lines use two short forms the reader didn't know. Stored scores are unchanged, and it is the only one of 583 recorded runs whose rows changed. `results-addup-check` failed on the clean batch |
| Flash's leftovers | a motif, an identity entry, a finish-moment name and a score row | the motif's drawing is archived, the rest removed | as for every retired game |
| `practice-progress-check` L162 | 327 stars | 324 | Flash |
| `puzzle-finish-check` L51 | 61 puzzle games | 60 | Flash |
| `puzzle-surface-check` L19 and L137 | 56 games, 448 passes | 55 and 440 | Flash |
| `scripts/screens/brain-fixture.ts` | the picture's sample player has Flash and Eagle Eye scores | Snap and Labyrinth, the same scores | both retired; `brain-profile-check` failed on the clean batch over Eagle Eye |
| `docs/badges/catalogue.md` | All-Rounder: 81 games | 108 games | `badges-check` failed on the clean batch |

## Deal identity: do old rounds still score the same?

**Yes.** For Colour Flood, Heave, Strikeout and Exact, no stored round dealt before any of the changes below replays or scores differently today. On Normal, no existing stamp's deal ever changed. The single deals in the recording are correct as they are and need no re-record.

**Why the check failed.** `deal-identity-check` compares today's deals with a recording from 9 November, holding every newer change off. 29 newer switches were missing from its list (PR 813 counted 27), so new deals were compared with old ones. With the 29 added (`POST_RECORDING_PINS`, add only), every single deal matches the recording, on all 131 games and 34 old eras. Box Six and Hanoi failed for the same reason as the four.

**Where each Normal deal changed on `main`.** All in one merge, `a099c3577` ([PR 750](https://github.com/Joefed98/brain-blitz-duel/pull/750), 17 December), and each with a new stamp:

| Game | Commit | Stamp before | Stamp after | Main switch that holds it off |
| --- | --- | --- | --- | --- |
| Colour Flood | `85daf43ee` | `floodRev` 3 | adds `floodWideRev` 1, `floodDeadlineRev` 1 | `floodPreWide`, `preLogicDeadline` |
| Heave | `672918873` | `pushRev` 3 | `pushRev` 4, `patternTimingRev` 1 | `prePatternDec14` |
| Strikeout | `09bb67a8` | `strikeoutRev` 7 | `strikeoutRev` 8 | `preWordRedesign` |
| Exact | `b4a21c7f` | `depthRev` 4 | adds `exactParRev` 1, `numberClockRev` 1 | `preNumberRedesign` |

The gameplay batch's own later changes (22 December) have new stamps too.

**Easy, Hard and Expert did change under the same stamps.** The recording covers Normal only, so the check never saw this. These merges rebuilt the levels' boards and speed lines without a new stamp:

| Merge | Same stamps, different deals |
| --- | --- |
| `2a1a29082` ([PR 468](https://github.com/Joefed98/brain-blitz-duel/pull/468), 23 Nov) | Exact: Easy |
| `f7bcc35fd` ([PR 472](https://github.com/Joefed98/brain-blitz-duel/pull/472), 27 Nov) | Heave: Easy, Hard, Expert. Colour Flood: Hard, Expert. Box Six: all three. Hanoi: Hard, Expert |
| `944b54ee0` ([PR 463](https://github.com/Joefed98/brain-blitz-duel/pull/463), 27 Nov) | Strikeout: Easy, Hard, Expert |

It breaks the stamping rule on paper and hurts no stored round: a round keeps its own board, clock and speed line, and is graded from those. The fix that rule asks for would be a level stamp and the old boards kept behind the old one. Nothing deals those old boards any more and every old round already grades the same, so the recommendation is to leave it.

**Proof 1, old code against today's code.** Rounds were dealt by the code of six commits: the recording, the one just before each change above, and `main` on 22 December. Each was played by the fairness bots at three skills, complete and half finished, at four points on the clock, and graded by that same old code. Today's code then graded the same stored rounds.

| Dealt and first graded by | Why this commit | Plays | Scores that differ | Stored details that differ |
| --- | --- | --- | --- | --- |
| `318fd424`, 9 Nov | the recording | 2,880 | 0 | 0 |
| `65a7d75cd`, 22 Nov | before PR 468 | 2,880 | 0 | 0 |
| `d90a3d387` | before PR 472 | 2,832 | 0 | 0 |
| `c3938b65d` | before PR 463 | 2,832 | 0 | 0 |
| `f1569f11d` | before PR 750 | 2,832 | 0 | 0 |
| `73e2e2bc2`, 22 Dec | `main` today | 2,832 | 0 | 0 |

That is 17,088 plays of the four games, Box Six and Hanoi, on all four levels. All 17,088 were graded once more after the last merge of the batch (`8bfc4c21d`), with no difference. As a control, taking 10 s off the clock changed 945 of 2,832 scores, so the test does see a difference. The commits were found by dealing at every 12th merge on `main` since the recording and narrowing down wherever two samples differed. A change that was made and undone between two samples would not show.

**Proof 2, the recorded runs.** Every check that regrades recorded rounds of these games was run once:

| Check | Result | Recorded rounds |
| --- | --- | --- |
| standard-legacy, number-redesign, number-gameplay, word-redesign, word-play-legacy, logic-agreed-b-legacy, pattern-overhaul-push, pattern-redesign-push, partial-credit, depth4, depth-strikeout, strikeout, move-limits | pass | all as recorded |
| puzzle-score-rev | pass, 10 of 10 | all as recorded |
| flood-wide | fail | 64 deals and 5,856 answers as recorded. The failure is a line about today's Easy deal |
| depth-d6 | fail | 2,074 rounds as recorded. The failure is its own re-dealing helper |
| scoring-rev3 | fail | 3,563 of 3,563 as recorded. The failures are help text |
| pattern-logic-oct14 | fail | 1,448 and 872 answers as recorded. The failure is Bomb Defusal's version number |
| number-depth | fail | all as recorded. The failure is Exact's help wording |

**What is stale: the 16 whole rooms.** They were recorded on 13 November. Games have joined and retired since, so the same seed now draws a different list of games and part 4 of the check (4 of 12 as run here) still fails on that one line. Stored rooms keep their own rounds. The re-record touches these 16 values and nothing else:

```bash
bun scripts/deal-identity-record.ts --rooms
```

| Room seed | Recorded | Would become |
| --- | --- | --- |
| 11 | 4dfdf6ddf2d2ac73788adc13 | 1b7b2b49e3e9b07cf6ba6aff |
| 12 | 12adf130c40cc6a25b4952d6 | f517753797532d828095bf44 |
| 13 | 4d42542fa68e4006b522306e | e629816fcf89a8a482ae5078 |
| 14 | 2eecb33c386be49d2c5f37db | b3e0c0a09ec68d3979601815 |
| 15 | 50444469369053eecbf15d3f | 4d534133d50a693a65c916a5 |
| 16 | 04da61ff78e85eac959b4d15 | 39a882882ad5db5baacf77c5 |
| 17 | 7516b7894c76cf0394689fd1 | a62d589d6ccd245bf02cb5e5 |
| 18 | b083344f2afcdc541d6ac192 | c33d6f5a3a58cdef88f156c9 |
| 19 | 8433150a136c24b539cbf34f | 3d45b2d6bc9c06e15f86eb66 |
| 20 | 867b9b8a85ddf1dddabfd4e1 | 2928edae4244fd78703edb52 |
| 21 | e46bf8f9a7b81bc6f1f5f768 | 8447ba514ea2a3a2cc86d4f4 |
| 22 | 1f75504587fa6b15a1de0e04 | aec1b57d46c9af0804409336 |
| 23 | 3f8c9d01dadf203156f0f574 | 26d14dd5a9043071c79e19c7 |
| 24 | f5f018adf572d4447a2950b9 | 6f0f17c928547b2994052715 |
| 25 | 1813c7b7209ea6e4a5294e09 | cba898da4c28149b3ff3254d |
| 26 | eb136257f906b9b956a5731a | c79050f7b8657635e23c920f |

These values are for this branch as it stands and repeat exactly. Any game joining, retiring or changing its deal moves them again, so it is best done once, when the batch is final.

## Approved and made, 24 December (second yes)

The proposed lines are in, except `practice-challenges-check`'s: a later answer the same day keeps that check as it is. The exact lines are in this branch's diff.

| Check | What changed |
| --- | --- |
| classic-clock | Box Six's and Exact's speed goals are judged on the server's own clock, as Practice stores it |
| challenge, daily | the Practice side is graded with the receipt time, as Practice grades it |
| room-practice-grade | the same for Three Cups; and it reads the active-players count where the server now writes it out |
| ink-v13, ink-v14, expansion-e3 | name the stamps dealt (Rainbow Bridge 19, Breaker 16) |
| number-batch | Brimful is retired |
| pattern-overhaul-gravity | allows Topsy-Turvy's `patternTimingRev` |
| practice-receipt | another session has since rewritten the same lines on the batch, more strictly; the batch's version is kept |
| puzzle-score-rev, scoring-bands, d3-speed-ladder | pin the deals their proofs were written for |
| removed-games | its made-up room has a proper id |
| replay-flow | deals its boards from fixed seeds |
| security-rooms | Hover plays its own proof run (`hoverRace-oracle.ts`), Gold Rush and Touchdown play `challenge-kits.ts`. The proposal named `challenge-kits.ts` for all three, but it has no Hover |
| standard-live | Lamplighter's corner lamps are sent as the game sends them |

## Third answers, 24 December

**Five checks approved** on the standing rule. None changes a limit or drops an assertion.

| Check | What changed |
| --- | --- |
| follow, beat-hold | Another session had already fixed both on the batch (`dd40e1064`, `bc0c9b50f`), and its lines are kept: they also read the files inside the new folders of `src/puzzles`. The lines proposed here would have skipped those folders |
| flood-wide | Another session had already fixed it on the batch (`8da6ade66`), and its line is kept: it still proves today's Easy deal, field by field, with the new stamp named |
| depth-d6 | The line proposed here. Its rebuild of the recorded boards holds off every change made since the recording |
| reveal-views | The lines proposed here. The painted Double Take gets its own case (one row, its scenes), and the deal before it keeps its two-row proof |

**The 16 whole rooms** are re-recorded only when the captain says the batch is final. The values are in the section above.

### For Joe, after playing on his phone: Box Six and Exact

`practice-challenges-check` stays failing on these two lines, and neither goal has been changed.

- `sudoku.speed` (Box Six, "Solve it within 45 s"). The check wants the speed points to have dropped 2 s after the goal's time. Today's deal gives full speed points until 70 s.
- `target.countdown` (Exact, "Make it within 30 s"). The goal is written as 35 speed points, and today's deal gives 30 at most.

In Practice both goals read the server's clock, so a player really does have to finish within 45 s or 30 s. Exact accepts today's 30 points, so it can be won.

What the pace bots reached, on the same 200 Normal deals of each game at each skill:

| Game | Bot | Finished | Middle time | Fastest | Speed points, middle | Met the goal |
| --- | --- | --- | --- | --- | --- | --- |
| Box Six (45 s) | Average | 0 of 200 | none | none | none | 0 |
| | Good | 17 of 200 | 117 s | 112 s | 2 of 30 | 0 |
| | Great | 200 of 200 | 92 s | 76 s | 17 of 30 | 0 |
| | Near-perfect | 200 of 200 | 61 s | 54 s | 30 of 30 | 0 |
| Exact (30 s) | Average | 133 of 200 | 60 s | 37 s | 10 of 30 | 0 |
| | Good | 199 of 200 | 37 s | 22 s | 25 of 30 | 31 |
| | Great | 200 of 200 | 25 s | 14 s | 30 of 30 | 158 |
| | Near-perfect | 200 of 200 | 17 s | 9 s | 30 of 30 | 200 |

These are models, not people. Each bot already knows the answer and is given a thinking time per step. Box Six's model does not know about cages (`docs/gameplay/games/sudoku.md`, "Outstanding difficulty review"), so its times are the weaker guide. On that model nobody reaches 45 s, and Exact's 30 s suits a great player.

If Joe wants the goals to follow today's speed points, the lines tried earlier were: Box Six "Solve it within 70 s." with `speed(40, 70)`, and Exact `speed(30, 30)`, with two lines each in `classic-clock-check` and `practice-goals-check`. With Exact's, a player whose best is 30 to 34 would get it ticked off on their next finished run.

### For the desktop sessions: `desktop-fairness-check`

Left failing on Cue Ball, whose part is unchanged. On the batch at `c7c07e7ad` it had seven failures, from two causes. The Free Cell one is now fixed, below; the six for Cue Ball remain.

**Cue Ball, six failures: what does a desktop player see?**

- `src/config/threeConfig.ts` has listed `pool` since `1239a2a11` (Joe, 24 December: 3D on for everyone in seven games).
- `src/components/duel/PhoneShell.tsx:623` keeps the table upright whenever the 3D view is wanted, so a computer shows it in the `tall` layout.
- `src/lib/duel/desktopModes.ts:178` still says `rotate`: the table turned on its side, from Joe's decision of 31 October. The check reads that.
- A computer on reduced motion or battery saver, or without WebGL, still gets the turned table. So two desktop players can see Cue Ball in two layouts.
- The check's scripted shot is aimed at the flat table. In 3D it plays no shot at 1440 x 900 and a different one at 1920 x 1080. That says the script does not fit the 3D view. It does not show that the game is unfair, and nothing here has tested that.
- With Cue Ball's 3D switched off, every Cue Ball proof passed (tried on the batch at `de1baace9`, then put back).
- `docs/gameplay/games/pool.md` still says the view behind the white is off for players until Joe's phone test. The 24 December switch overtook that line.

**Free Cell, fixed (approved 24 December).** Since `c6199461b` the signed table is drawn at each screen's own shape, so its rows sit at different heights, and the check's fixed points landed on different cards on the 414 x 896 app. Its gestures now name cards, and each screen presses the middle of that card's visible face.

| | Before | After |
| --- | --- | --- |
| What it presses | seven strokes (four taps, three drags) at fixed points of the table | seven strokes (four taps, three drags, 23 points as before) at named cards: taps on 3:4, 2:2, 6:4 and 7:3 (pile:card), drags of 4:4 to column 3, 2:1 to column 5 and 0:4 to the first free cell |
| Moves queued | 5 on a computer, 4 on the 414 x 896 app, 6 on 375 x 667 | the same 7 on all four screens |

What it asserts, all kept:

| Assertion | Before | After |
| --- | --- | --- |
| The stage receives the script's points, in order, none invented | yes | yes, against that screen's own points |
| The same moves are queued on every screen | yes | yes, the same line |
| The same points reach every screen | compared as numbers | compared by which point of the script each one is, since the numbers now differ by design |
| At least four points, some move queued, the layout mode, the same end state, score and checksum | yes | yes, the same lines |
| Every screen sends the very cards that were pressed | not checked | new, and it covers the 375 x 667 phone, which the comparison between screens leaves out |

To prove it can still fail, Free Cell's touch mapping was broken on purpose in a throwaway copy: the check failed on both phone sizes. Cue Ball and Apex press exactly what they pressed before.

## Causes with no line proposed

- `number-depth-check`, `pattern-logic-oct14-check` and `scoring-rev3-check` each replay every recorded round exactly. Their last lines look for older wording or stamps: Exact's "Elegance bonus" (now "Par bonus"), Bomb Defusal's version 3, and Heave's and Box Six's help.
- `offline-check`: the app keeps 64.5 MB offline and the limit is 64 MB. It is the same on the batch without this branch, and the looks art will add to it. Trim what is kept offline, or set a new limit.
- `sports-demos-check`: Curl Champ's recorded demo is on curlRev 6 and rooms deal 7, so its intro shows a still. It needs a new demo recorded on curlRev 7, which replaces an existing game's fixture.
- `score-row-other-check` L91 wants at least 11 games with more than four score parts; the agreed gameplay leaves 3. That is a limit.
- `attention-overhaul-check` names Double Take spotRev 4 and Matchmaker pairRev 4 (5 are dealt), and wants the challenges of Tally, which is retired. A pin alone doesn't settle it.
- `scoring-bands-check` has one failure left. It compares Heave's help with the older deal's wording ("pushes"), and the app says "moves" for every deal. The text players see is right.
- `round-engine-parity-check`: three seeds differ, all Tempo. Rooms now move it to a proved seed, and the check's frozen copy of the old code does not. The engine deals the same thing every time.
- `app-shell-check` can't finish here: Gridlock's Practice page reads the live database, and this container's network refuses it. Run it on a laptop.

Box Six's Hard challenge "Box clever" says "within 44 s", and today's Hard board gives full speed until 80 s. It isn't live yet (Hard challenges are switched off), so its text can wait for the levels work.

## New challenges

Coins follow the existing scale: 100 on some Normal and Hard ones, 250 on some Expert ones. Hard and Expert stay switched off like the rest.

| Game | Challenge | Goal | Level | Coins |
| --- | --- | --- | --- | --- |
| Crowns | Heir apparent | Place every crown without a clash. | Normal | – |
| Crowns | Swift coronation | Place every crown within 40 s. | Normal | – |
| Crowns | Crowning glory | Place every crown on Hard without a clash. | Hard | 100 |
| Hundred Metres | Clean pair of heels | Clear all ten hurdles. | Normal | – |
| Hundred Metres | On your toes | Cross the line without a stumble. | Normal | – |
| Hundred Metres | Photo finish | Cross the line within 11 s. | Normal | 100 |
| Snap | Eyes peeled | Catch every match. | Normal | – |
| Snap | Look before you leap | Finish without a wrong tap. | Normal | – |
| Snap | Hair trigger | Catch every match and average under 450 ms. | Normal | 100 |
| Common Ground | Spitting image | Clear all 22 pairs without a wrong tap. | Normal | – |
| Common Ground | Snap judgement | Clear all 22 pairs within 36 s. | Normal | – |
| Trio | No odd one out | Find ten trios without a wrong claim. | Normal | – |
| Trio | Treble time | Find ten trios within 40 s. | Normal | – |
| Trio | Extra, extra | Find 16 trios. | Normal | – |
| True Colours | Colour perfect | Get all 20 cards right. | Normal | – |
| True Colours | Quick on the uptake | Finish, averaging under 700 ms a card. | Normal | – |
| True Colours | True to type | Get all 20 cards right on Hard. | Hard | 100 |
| Landing Lights | Cleared to land | Land 20 planes. | Normal | – |
| Landing Lights | Eyes on the radar | Keep every plane apart to the end, with no close calls. | Normal | – |
| Landing Lights | Running on fumes | Land every low-fuel plane. | Normal | – |
| Word Thief | Daylight robbery | Reach the goal within 55 s. | Normal | – |
| Word Thief | Clean getaway | Reach the goal without a refused word. | Normal | – |
| Word Thief | Inside job | Grow words four times. | Normal | – |
| Round Trip | No place like home | Join every town and get back to Start. | Normal | – |
| Round Trip | Travelling salesman | Close the shortest loop there is. | Normal | – |
| Round Trip | Express tour | Close the loop within 30 s. | Normal | – |
| The Storm | Weathered | Reach the end of the storm. | Normal | – |
| The Storm | Silver lining | Collect all 20 gold cells. | Normal | – |
| The Storm | Dry as a bone | Outlast the storm without a single hit. | Normal | 100 |
| Charge & Bank | Living dangerously | Bank after the third warning light three times. | Normal | – |
| Charge & Bank | Safe deposit | Bank the whole target without losing a charge to a surge. | Normal | – |
| Charge & Bank | Money in the bank | Bank the whole target on Hard. | Hard | – |
| Night Shift | In and out | Escape all three floors with the gold. | Normal | – |
| Night Shift | Clocking off | Escape all three floors within the target time. | Normal | – |
| Night Shift | Not a soul | Escape all three floors without being spotted. | Normal | 100 |
| Vertigo | Head for heights | Reach the gate without a fall. | Normal | – |
| Vertigo | Rolling start | Reach the gate by the target time. | Normal | – |
| Vertigo | Tightrope | Reach the gate on Expert without a fall. | Expert | 250 |
| The Divide | Land grab | Reach the land target without a cut trail. | Normal | – |
| The Divide | Beacon hill | Enclose all three gold beacons. | Normal | – |
| The Divide | Divide and conquer | Reach the land target on Expert. | Expert | – |
| The Reactor | Cool running | Reach the buzzer without a meltdown. | Normal | – |
| The Reactor | All quiet | Clear every alarm first try. | Normal | – |
| The Reactor | Steady state | Hold all four systems in range for 48 s each. | Normal | – |
| Circuit Duel | Fully wired | Light 120 fresh tiles. | Normal | – |
| Circuit Duel | No shorts | Reach the buzzer without a burn-out. | Normal | – |
| Circuit Duel | Current affairs | Light 60 fresh tiles in a row. | Normal | – |
| Gold Rush | One and done | Bank 200 in one trip. | Normal | – |
| Gold Rush | Finders keepers | Bank 100 without losing a gem. | Normal | – |
| Gold Rush | Deep pockets | Dig 50 rows down. | Normal | – |
| Touchdown | Small steps | Land on all five pads. | Normal | – |
| Touchdown | Feather touch | Make three perfect landings. | Normal | – |
| Touchdown | The right stuff | Make five perfect landings on Hard. | Hard | 100 |
| Downhill | Between the poles | Reach the finish without missing a gate. | Normal | – |
| Downhill | Racing line | Finish at par time or faster. | Normal | – |
| Downhill | Black run | Reach the finish on Expert. | Expert | 250 |
| Slipstream | Off the front | Finish ahead of all five rivals. | Normal | – |
| Slipstream | Catapult | Make three slingshots. | Normal | – |
| Slipstream | Gold medal | Finish ahead of every rival on Hard. | Hard | – |
| Puck Rush | Double hat-trick | Score six goals. | Normal | – |
| Puck Rush | Clinical | Reach the target and score with every shot. | Normal | – |
| Puck Rush | Power play | Reach the target within 30 s. | Normal | – |
| Rummy Rush | Down and out | Go out with all seven cards combined. | Normal | – |
| Rummy Rush | Beat the deal | Go out within the deal’s par in turns. | Normal | – |
| Rummy Rush | Melding mind | Go out within par on Hard. | Hard | – |
| Outpost | Not on my watch | Hold the outpost through every wave. | Normal | – |
| Outpost | Bring it on | Defend four waves called early. | Normal | – |
| Outpost | All heart | Hold every wave with all four hearts left. | Normal | – |

Renamed or reworded: Codebreaker's "By the book" is **Elementary**; Roofbound's "Gold rush" is **Solid gold**; Double Take's goal is "Find seven differences."; Nucleus's is "Reach the target and score 150 or more."

Totals: 341 challenges over 120 games; 283 Classic, 256 of them live; 41 Hard; 17 Expert. Coins: 18 Classic and 20 Hard at 100, 11 Expert at 250, 292 with none.

## For the looks sessions

Written before the looks builds started joining the batch. Notes for a PR that is now in may already be settled.

| PR | File and line | Cause and fix |
| --- | --- | --- |
| 860 (Number) | `src/puzzles/balanceShared.tsx:180` | `first-paint`: Counterweight's play area hugs its scales. Each scale's height is taken from the play area less 26 px, but the scale adds only 20 (`h-5`), so two scales shrink 12 px a pass until they reach 118 px. 860 replaces this layout. Its head (`62be1d338`) still fails, by 4 px: the board goes from (1.1, 565.8) 404.7×247.2 to (1.1, 561.8) 404.7×251.2. |
| 865 (Retro b) | `src/lib/arcade/wavefrontRetro.renderer.ts` (`drawWavefrontArt`) | `hud-channel` L143: the wavRev 18 and 19 picture never notes its HUD figures (`noteHud`), so the desktop side panel gets nothing. 865's `wavefrontSigned.renderer.ts` has the same gap. |
| 865 (Retro b) | `src/lib/arcade/rallyCourt.renderer.ts:459` and `:466` | Not a failure: the live POINTS chip repeats the score in the header. |
| 868 (Retro a) | `src/lib/arcade/blockfall.renderer.ts:608-612` | `hud-bands` L124: the new layout returns before the speed is noted, so the side panel has no Speed. |
| 868 (Retro a) | `src/lib/gameFrame/hudBands.ts:46` | `hud-bands`: Breaker's band is stamped `brkRev` 14 and 16 is dealt. 868 already removes this band. |
| 868 (Retro a) | `src/lib/arcade/snake.renderer.ts` (`draw`) | `arcade-device-bottom` parts 6 to 8: snakeRev 18 is drawn by `drawOrbit`, full screen with no border. The pass judges the old border, its pulse and a scripted rock and shower. It needs new lines once 868's picture is final. |
| 881 (Strategy) | `src/lib/gameFrame/hudBands.ts:53` | `hud-bands`: Tilt's band is stamped `tiltRev` 13 and 15 is dealt. 881 already rewrites this line. |
| 872 (Pattern b) and 877 (Logic b) | `src/puzzles/pipes.tsx:23`, `src/puzzles/safeCracker.tsx:6` | `orbit-crash`: importing `Button` from `@/design/components` pulls in the whole set, and `vaul` writes a style tag as it loads, which crashes the check's bare page. 877's Safe Cracker no longer imports it, Pipeline still does. The proposed harness lines get round it either way. |
| 874 (Word a) | `src/polish-word/slider.css:110` and `:112` | `word-overhaul`: two `drop-shadow` glows on Slider, against the no-glows rule. Still in 874's head. |
| 881 (Strategy) | `src/lib/arcade/matchup.renderer.ts:1332` | `score-bug` L57: Gemstone's score is drawn a new way. If 881 moves it to the header, 881 should settle that line instead of the one proposed here. |
| The owner of each game | `puzzle-frame-check` | With the retired game swapped the check runs to its end and reports 40 problems: win and loss effects, and board centring, on Sudoku, Tents and Trees, Kakuro, Integer Pyramid, Exact, Lookout, Strikeout, Slider, Labyrinth, Chroma Lines, Mosaic, Gridlock and Ascend. Run it again after the looks merge. |
- **`desktop-buttons-check`** (new here): `src/lib/gameFrame/desktopButtons.ts` needs a line for Blueprint, Hundred Metres, Untangle and Vertigo, whose buttons `thumbRow.ts` lists. PR 875 already adds Codebreaker's. PRs 863 (Blueprint), 866 (Hundred Metres), 867 (Vertigo) and 872 (Untangle) should each add theirs once their buttons are final.
- **`arcade-review-fixes-check`** (new here): Hover's HUD shows GOLD STARS and the count, but no longer the total. `hoverGoldHudText` in `src/lib/arcade/hover.renderer.ts` is written and unused. PR 868 owns it: put "4/10" back, or propose a new line.
- **`arena-world-check`** (new here): on a phone, Meteor, Breaker (PR 868), Wavefront, Fission and Spacewalk (PR 865) draw a picture that isn't their world's shape. Minefield (PR 877) draws a taller world on a phone than on a computer. Bonk (PR 869) and Tenfall (PR 866) report no world to the check at all.
- **`game-page-poster-check`** (new here): Swerve, Swish, Ringer and Flightpath show their tile because they have no poster picture yet. PRs 862 and 873 own them.

## Every check, before and after

"10 of 10" is `repeat-check` on this branch. `landscape` and `desktop-geometry` ran with the runner's time limit doubled (`JOULZ_TIMEOUT_SCALE=2`): one run takes 260 to 350 s on this small container and the limit is 300 s. "fail" on the clean batch means the check failed at `9524cbd68`.

### Now passing

| Check | Clean batch | Now | Cause |
| --- | --- | --- | --- |
| flip-overhaul, flip-deal, flip-ladder, flip-rev11, flip-x200 | fail | 10 of 10 | Roofbound deals flipRev 16; the checks pinned or named 13 |
| arcade-phone-notes | fail | 10 of 10 | named Roofbound 13 and Tilt 13 |
| skyline-rev12, skyline-levels, skyline-ladder, skyline-overhaul | fail | 10 of 10 | High Rise deals 15, and one pin alone lands on 14 |
| ricochet-mid | fail | 10 of 10 | Moon Climb deals 9 |
| swing-dark, swing-rev8, swing-rework, swing-slide, swing-ladder | fail | 10 of 10 | Grappler deals 21 |
| blockfall, blockfall-ladder, moon-blockzone | fail | 10 of 10 | Blockzone deals 6 |
| breaker-ladder, retro-overhaul | fail | 10 of 10 | Breaker deals 16, Wavefront 19 |
| play-control-clearance | fail | 10 of 10 | orbitRev 20 follows the same rule as 12 to 19 |
| orbit-crash | fail | 10 of 10 | Pipeline's import crashed its bare page; it also needed orbitRev 17's deal |
| wordsearch-levels, wordsmith-levels, standard-word | fail | 10 of 10 | the Word redesign's pin was missing |
| sound-review-fixes | fail | 10 of 10 | four retired games, and eight slots waiting for recordings |
| goal-line | fail | 10 of 10 | two of its games hide the goal line on purpose |
| landscape | fail | 10 of 10 | a PhoneShell line gained `&& !upright` |
| desktop-geometry | fail | 10 of 10 | opened Cryptogrid, which is retired |
| live-feed | fail | 10 of 10 | Landing Lights was missing from the live-score list |
| follow | fail | 10 of 10 | eight games had no replay source or stored run; then the looks' folders crashed it, fixed on the batch |
| practice-goals | fail (crash) | 10 of 10 | 23 games without challenges, old totals |
| clock-display | fail | 10 of 10 | Flightpath's and Ball Tracker's shown clocks |
| badges | fail | 10 of 10 | the badge page said 81 games |
| brain-profile | fail | 10 of 10 | its sample player used a retired game |
| results-addup | fail | 10 of 10 | Tenfall's false +180 row |
| classic-clock | fail | 10 of 10 | the same clock |
| challenge | fail | 10 of 10 | Three Cups' receipt time |
| daily | fail | 10 of 10 | Three Cups' receipt time |
| room-practice-grade | fail | 10 of 10 | Three Cups' receipt time, and one count written out |
| d3-speed-ladder | fail | 10 of 10 | pin |
| ink-v13 | fail | 10 of 10 | Rainbow Bridge deals 19 |
| ink-v14 | fail | 10 of 10 | Rainbow Bridge deals 19 |
| number-batch | fail | 10 of 10 | Brimful is retired |
| pattern-overhaul-gravity | fail | 10 of 10 | a new stamp |
| practice-receipt | fail | 10 of 10 | a third sealed deal |
| puzzle-score-rev | fail | 10 of 10 | pin |
| removed-games | fail | 10 of 10 | its room id |
| expansion-e3 | fail | 10 of 10 | Breaker deals 16 |
| security-rooms | fail, by luck of the draw | 10 of 10 | its bot couldn't play today's Hover, Gold Rush or Touchdown |
| replay-flow | 9 of 10 | 10 of 10 | Heave's looped walk on a random board |
| game-catalogue | fail | 10 of 10 | skips `.d.ts` files |
| vertigo-tilt, vertigo-drag | pass | 10 of 10, 10 of 10 | the same move |
| deal-identity | fail in every part | 11 of 12 parts 10 of 10; part 4 fails 10 of 10 on the whole rooms | 29 missing pins added; the ten runs were before the last merge, which added three more pins of its own |
| beat-hold | pass | 10 of 10 | the looks' folders crashed it for a while, fixed on the batch |
| flood-wide | fail | 10 of 10 | today's Easy stamp, fixed on the batch |
| depth-d6 | fail | 10 of 10 | its rebuild dealt today's stamps |
| reveal-views | fail | 10 of 10 | the painted Double Take shows one row |

### Changed or re-run because of this work

| Check | Clean batch | Now | Why it ran |
| --- | --- | --- | --- |
| category-pool, retirement | pass | 10 of 10 | Flash's counts |
| practice-progress | pass | 10 of 10 | Flash: 324 stars |
| puzzle-finish, puzzle-surface | pass | 10 of 10 | Flash's counts |
| accounts, moderation, games-moods, rated-matchmaking | pass | 10 of 10 | Ascend is their sample game |
| game-motifs, game-identity | pass | 10 of 10 | Flash's motif and identity entry |
| tile-frame | pass | 10 of 10 | Flash's live tile entry |
| score-row | pass | 10 of 10 | Flash's score row |
| replay | pass | 10 of 10 | the eight new runs |
| practice-challenge-fit | pass | 10 of 10 | the new goals |
| retro-summary, ghosts | pass | 10 of 10 | the new replay sources |

### Still failing, each for a known reason

Last merge of the batch: `8bfc4c21d`. After it, every check changed in the second round passed once more, and `deal-identity` failed only on the whole rooms. Rows below that name a looks PR were last run before most of those PRs joined the batch, so some may be settled now.

| Check | Clean batch | Now | Cause |
| --- | --- | --- | --- |
| desktop-fairness | fail (Vertigo) | fail, 6 lines, all Cue Ball | Vertigo and Free Cell are fixed (Free Cell clean in 10 of 10). Cue Ball is for the desktop sessions, above |
| number-depth, scoring-rev3, pattern-logic-oct14 | fail | fail | old wording or stamps, above |
| score-bug | fail | pass, once | PR 881 is in, and settled Gemstone's line |
| practice-challenges | fail (4) | fail, 2 lines | Box Six's and Exact's speed goals wait for Joe, above |
| arena-world | fail | fail | the same 12 problems in eight games, above. Mahjong Solitaire is clean |
| desktop-layout | not run | pass (3 parts, once) | reads the Mahjong band fix |
| offline | fail | fail | offline storage is 64.5 MB, limit 64 MB, with and without this branch |
| sports-demos | fail | fail | Curl Champ's demo is on the stamp before the one dealt |
| arcade-review-fixes | fail | fail | Hover's HUD no longer shows the star total: PR 868 |
| e4-expansion | fail | pass | fixed on the batch in `096165ac2`, merged here |
| scoring-bands, score-row-other, attention-overhaul, round-engine-parity | fail | fail | above |
| moments-intro | fail | fail | intro layout on Puck Rush, Swerve, Vertigo and Wavefront: the looks sessions |
| standard-live | fail | pass, once (575 s, time limit doubled) | Lamplighter sends its corner lamps as the game does |
| word-overhaul | fail | fail | Slider's two glows: PR 874 |
| hud-bands | fail | fail | Breaker and Blockzone: PR 868; Tilt and Gemstone: PR 881 |
| hud-channel | fail | fail | Wavefront: PR 865 |
| first-paint | fail | fail | Counterweight: PR 860 |
| puzzle-frame | fail | fail | 40 looks problems: each game's owner |
| arcade-device-bottom, parts 6, 7 and 8 | fail | fail | Meteor: waits for PR 868 |
| answer-board-size | fail | fail | 30 answer boards of the wrong size (Mosaic, Matchmaker, Lookout, Swapword, Checkout and Landing Lights among them): the looks sessions |
| game-page-poster | fail | fail | Swerve, Swish, Ringer and Flightpath have no poster picture yet: PRs 862 and 873 |
| desktop-buttons | fail | fail | Blueprint, Codebreaker, Hundred Metres, Untangle and Vertigo have on-screen buttons but no key-hint line for a computer. PR 875 adds Codebreaker's |
| app-shell | fail | fail | this container can't reach the live database |

### Passed once

action-gameplay-legacy, apex-overhaul, app-moments, app-update, arcade-help-bands, brag, burst18, careless-play, clock-round, codebreaker, cosmetic-redraws, cosmetics-art, cosmetics-motion, cups-server, curling, d6-normal-stamps, d6-sports-levels, depth-flash, difficulty, economy, expansion-e5, flip-cave, freekick-layered, game-controls, game-guide, hills, home-run-top-bins-demos, instant-replay, intro-score-text, leaderboards, level-clocks, live-reactions, migrations, move-limits, orbit-levels, orbit-overhaul, overcharge-o2, pass, pinball-standard, player-looks, pool-v9, practice-bests, practice-switch, race-lanes, race-strip, rated-stakes, rated-week-change, rated-win-count, ratings, replay-board, results-meter, reveal-beat, reveal-fold, reveal-palette, reveal-reduced-fit, reveal-score, room-formats, room-late-run, room-rounds, round-max, round-time, score-chips-fit, scoring-batch2, seasons, security-fixes, server-input, share, six-game-scoring, skins-replay, snap, sound-manifest, sound-moments, sound-on-demand, speed-levels, speed-oct14, speed-overhaul, speed-pipes-nov7, speed-redesign, speed-redesign-ladder, standard-attention, standard-scoring, standings-reveal, strip-fit, success-effects, swish10, tap-log, tie-break, topsy-line, trio, wordthief, you-page.
