# The first five minutes: what is still true

24 December 2026. Every finding in the first-five-minutes audit (`docs/audit-dec24/first-five-minutes.md` on `codex/first-five-minutes-dec24`, draft PR 907), checked against today's batch (`claude/gameplay-batch-dec22` at `c7c07e7ad`). The audit read an earlier commit, `de1baace9`.

I played a fresh solo visit and two-player rooms in the running app on a local database, in emulated phones at 375 × 667 and 390 × 844. That is not a phone test. Pictures marked "after" show this branch.

**Result:** of 30 findings, 4 are fixed here, 2 are part fixed here, 1 was already fixed, 4 have changed, and 19 are still true and left for a decision or another branch. Two faults the audit didn't have are fixed too. The audit doesn't number its findings, so the numbers below follow its table from top to bottom.

## Fixed on this branch

Most serious first. One commit each, except the Daily, which took two.

| Fault | What a new player met | Now |
|---|---|---|
| New: game name crushed in a room | Once both answers were in, "Challenge a friend" left the game's name about 35 px, so "The Storm" ran a letter or two a line. | On a phone the button says "Challenge", as practice does. With three or more players it is the icon beside "Who's ahead". Screen readers hear it all. |
| 3. Orbit's instruction | "Circle to charge up, then tap to launch" reads as a gesture. | "Tap as the rocket faces the next planet." The help adds "Circle longer to charge up and fly further." |
| New: Gridlock's goal line | The line read out on a phone, and drawn beside the board on a computer, said "Slide the gold car out". Normal needs every marked car home at once. | "Every marked car to its gate at once". Easy keeps the gold car's words. |
| 8. Clock stuck on 1 | Gridlock and Tessellate stopped on 1 beside "60 s of 60". | The clock reads 0. |
| 5. Orbit's round won on equal planets | Two players on "0 / 40 planets" scored 2 and 0 with nothing to say why. | The one ahead reads "Part way to planet 1 of 40 at the buzzer". |
| 16. "0 of 2 ready" | An unlabelled ring and a count: whose tap matters? | "0 of 2 ready, or it starts by itself" |
| 18. "Slings" and "Missed" | Two words nobody had explained. | "Moons" and "Misses". The map's key says "Missed the planet" and "Moon boost". |
| 30. When the Daily's go is spent | "One go each" | "One go each: a round starts when you tap Ready." |

![The room reveal's name](first-five-minutes-status/fix-reveal-name.jpg)
![Orbit's intro and result, before and after](first-five-minutes-status/fix-orbit.jpg)
![Time up, before and after](first-five-minutes-status/fix-timeup.jpg)
![The ready count and the Daily, before and after](first-five-minutes-status/fix-ready-daily.jpg)

## Every finding

"Home branch" is `claude/home-tabs-build-dec24` (#894). "Rooms branch" is the rooms and lobby work, a mockup so far (#845).

| # | Finding | Status | Where it goes |
|---|---|---|---|
| 1 | Home → Gridlock: no goal before the clock | **Still true.** Home's first game changes by day, so it isn't only Gridlock. | Decision 1 |
| 2 | Help while the clock runs | **Still true.** The help says so itself: "The clock keeps running while this is open." | Decision 2 |
| 3 | Orbit's instruction | **Still true, fixed here** | |
| 4 | Orbit after a miss: no tip | **Still true** | Decision 3 |
| 5 | Orbit: nobody reached the sun | **Still true, part fixed here.** The help already says the furthest player wins; the result doesn't. | Decision 3 |
| 6 | Round points became room points unexplained | **Already fixed** by the new standings (#891): "1st +1" under Gain, the total beside it, and "You lead Sam by 1". | |
| 7 | "9 for progress · 7 % of the way" | **Still true** | Decision 4 |
| 8 | Clock on 1, "60 s of 60", "Continue" | **Still true. The clock is fixed here**; the button's word is not. | Decision 5 |
| 9 | Invitation after the start | **Still true** | Rooms list |
| 10 | Home → Join: Create first, no cursor | **Still true** | Rooms list |
| 11 | Terms before the room is checked | **Still true** | Rooms list |
| 12 | Terms from Rooms: no "Not now" | **Still true** | Rooms list, with the patch |
| 13 | Room name has no label | **Still true** | Rooms list |
| 14 | Invitation doesn't name the host | **Still true** | Rooms list |
| 15 | Room lookup shows empty placeholders | **Still true** | Rooms list |
| 16 | "0 of 3 ready" | **Still true, fixed here** | |
| 17 | "Course 150, Speed 50" | **Still true.** The part names come from the shared arcade standard and the intro is signed. The help explains both. | Decision 6 |
| 18 | "Slings" and "Missed" | **Still true, fixed here** | |
| 19 | Results → next round countdown | **Changed.** Standings now has a "Next · Round 2 Roofbound" card. The button still says "Continue (5s)". | Decision 5 |
| 20 | "Par" and two arrow buttons | **Still true.** Both buttons are named for screen readers only. | Decision 6 |
| 21 | Solution first, "Play again" is a new puzzle | **Still true** | Decision 6 |
| 22 | "First go", no star target | **Changed.** The reveal now shows "Best 0" after a zero. No star target. | #909 fixes "First go"; the target is decision 6 |
| 23 | Launch: starting or waiting? | **Still true** on a slow start. The launch mark is signed without words. | #919 owns it |
| 24 | "Making a puzzle", no way out | **Still true on the batch** | #909 adds Back and Try again after 4 s |
| 25 | Today cards don't say one try | **Still true** | Home list |
| 26 | "0 / 324", empty stars, "8 moods" | **Still true** | Home list |
| 27 | Compete leads with things not open | **Changed.** "Play today's Daily" is now the one gold button at the top. The Rating board is still the first one shown. | Home list |
| 28 | "Player", Guest, save your progress | **Changed.** It is now one card with true words: "Saved on this phone. Create an account to keep it everywhere." It still shows before any game. | Home list |
| 29 | Interrupted request blames the signal | **Still true** | Practice list |
| 30 | Daily: when is the go spent? | **Changed, fixed here.** The page already said "One go each". | |

### Pictures

![Solo: Home, countdown, board, help, time up, reveal, breakdown at 375](first-five-minutes-status/solo-375.jpg)
![The same at 390](first-five-minutes-status/solo-390.jpg)
![Joining: Rooms, code, terms, invitation, after the start, lobby at 375](first-five-minutes-status/join-375.jpg)
![The same at 390](first-five-minutes-status/join-390.jpg)
![Orbit in a room: intro, play, time up, reveal, results, standings at 375 (after)](first-five-minutes-status/orbit-room-375.jpg)
![The same at 390](first-five-minutes-status/orbit-room-390.jpg)
![Launch, loading, failed request at both sizes](first-five-minutes-status/loading.jpg)
![Games, Compete, You and the Daily's terms at 375](first-five-minutes-status/tabs-375.jpg)
![The same at 390](first-five-minutes-status/tabs-390.jpg)

## Decisions for Joe

Rough pictures only. Nothing here is built.

![Rough pictures for decision 1](first-five-minutes-status/rough-first-goal.jpg)
![Rough pictures for decisions 3, 5 and 6](first-five-minutes-status/rough-others.jpg)

**1. Tell a new player the goal before the clock starts.** This is the most serious one left. The countdown and "no instructions on a play screen" are your signed rulings, so I haven't touched either.
- A. Home's card says the goal in place of "A quick first game". Smallest change, on the Home branch.
- B. The goal sits above the dial during the 3-2-1, the first time a game is played. Three seconds to read it.
- C. The first time a game is played, it opens on its full intro with the demo and Ready. One more tap, and nobody is timed while reading.
- **I'd pick C for the first go only.** The screen exists already; it's a first-run order change in `practice.tsx`.

**2. Read the help without losing time.** Pausing practice changes what a score means, so it needs a rule from you.
- A. Leave it. C above removes most of the need.
- B. Pause practice while help is open, and don't count that run as a best.
- **I'd pick A.**

**3. Orbit: a tip after a miss, and who won when nobody reached the sun.**
- A. One short line after the first miss: "Missed. Tap as you face the next planet." This breaks the ruling on play-screen words.
- B. Keep the play screen clear and let the new intro demo show a miss, as the December intro plan already has.
- For the result, a line under "Round won" such as "Nobody reached the sun. Furthest wins."
- **I'd pick B, and the result line.**

**4. Gridlock's unfinished score.** "9 for progress · 7 % of the way" is true but the two numbers look unrelated. The stored result has only the percentage, so "15 moves down to 14" can't be shown without storing more.
- A. "9 points · 7 % solved"
- B. Store the moves left and say "14 moves from home, was 15".
- **I'd pick A.** The words are shared by several puzzles, and small-text-check pins them (below).

**5. The button at time up.** Every performance box says "Continue", and the box is signed.
- A. "See solution" where a solution comes next, "See result" elsewhere.
- B. Leave "Continue".
- **I'd pick A.** The same choice covers "Continue (5s)" on standings, which could be "Next round (5s)".

**6. Small words on signed screens.** "Fewest" in place of "Par", "Undo" and "Reset" beside the arrows, "New puzzle" in place of "Play again", a first-star target on the reveal, and "Distance" in place of "Course". Each one touches many games or a signed strip. **I'd do "New puzzle" and "Undo / Reset" only.**

## For the Home and tabs branch (#894)

Checked in that branch's code today, not run.
- `PlayerBanner.tsx` still says "A quick first game". It's the place for decision 1A.
- Today's Daily cards say "6 rounds". Add "one go".
- Games: "0 / 324" and "8 moods" mean nothing on a first visit. Hide the total until the first star, and drop the moods count.
- Compete opens on the Rating board, which can't have rows until rated play opens. Open on "Daily 100" until then.
- You: hold "Save your progress" until there is a result to save.
- `src/routes/index.tsx` also shows the beta terms with no way back. See the patch below.

## For the rooms and lobby branch

- **Terms with no way out.** `TermsScreen` already takes `onDecline`, which draws "Not now". In `src/lib/home/useRoomStart.ts` return `decline: () => setPending(null)`, and in both `rooms.tsx` and `index.tsx` pass `onDecline={room.decline}`. The code and name typed stay in the form.
- **Home → Join** should put the cursor in Room code and make Join the first action. Nothing is focused today.
- **Check the room before asking for terms**, as the link invitation already does, so a wrong code is caught first.
- **Name the host** on the invitation: "Sam's room" over the code.
- **Label the name box**: "Your name in this room".
- **Room lookup**: show the code while it loads. Today it is grey placeholders.
- **After the start**: "Join the next one when the host plays again" leaves only Home. Say to ask for the next link, and offer a game meanwhile.

## For the practice branch (#909)

- `practice.tsx` says "Check your signal, then try again" when a request fails for any reason, with both "Try again" and "Play Normal". "Couldn't load Gridlock" and one button would be truer.

## For the intro build

`docs/build-dec-2026/intro-guide/orbit.md` still has "Circle to charge up, then tap to launch." as Orbit's intro line. Use the new line when the demos are built, or it will come back.

## Check lines

No check line was changed, and none is needed for what is fixed here. Decision 4A would need this one in `scripts/small-text-check.ts`:

```
before: expectedText: "13 for progress · 10 % of the way",
after:  expectedText: "13 points · 10 % solved",
```

and this one in `scripts/partial-credit-check.ts`:

```
before: ok(partialProgressNote(tower, g.extra) === `${g.extra!.progress} % of the way`, …
after:  ok(partialProgressNote(tower, g.extra) === `${g.extra!.progress} % solved`, …
```
