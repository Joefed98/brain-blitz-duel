# The goal before the clock (2 January 2027)

Joe: the first time a player plays a game, show its goal before the countdown. From row 4.1 of the mockup audit
(`docs/mockup-audit-jan2/README.md` on `claude/mockup-audit-jan2`).

Sheets, photographed from the app's own practice screen in Chromium: `first-play-375x667.png` and `first-play-390x844.png`. Across then down:
Nucleus, Chroma Lines, Don't Break the Chain, Curl Champ, Hit Me, Flail. `see-it-again-375x667.png` is the way back to it. The pictures are the
still scenes; where a game has a saved demo, a phone plays it in the same box.

## What a player sees

It is the intro that was already signed (`RoundIntro`): the game's name, one line of goal, one line of controls, "Up to 200 points" with the
parts that score, in the game's colours.

| Where | First time | After that |
| --- | --- | --- |
| Practice, Home's tiles and a game's page | The intro, waiting for Ready with no clock and no auto-start, then 3-2-1, then the round | Straight to 3-2-1 |
| A room, Ranked | As it was: everybody has the same intro for the same time on the server's clock, then the same 3-2-1 | The same |
| The Daily, friend challenges | As it was: the intro waits for Ready | The same |

Rooms, Ranked and the Daily already said the goal before every round, so only Practice's quick start was missing it, and no room or Ranked
timing changed. In a room the intro can't step aside for one player without the others waiting on them, so there it always shows.

**Seeing it again:** the game's page, How to play, "Play from the intro".

## How it knows

`src/lib/games/met.ts` keeps the ids of the games this player has started on this device (`duelz-games-met:v1`, a record of the person's, so
it is put away at sign-out and brought back with them). A game counts as met once its 3-2-1 has begun after the intro was up, anywhere, or
once its round begins in Practice. Going Back from the intro doesn't count. Games with a practice finish or best already saved count as met,
so today's players aren't shown every game again.

Automated browsers skip it unless the page sets `__DUELZ_FIRST_PLAY__` (`checkOverride.ts`), so the browser checks that start a round with Play
still do. `first-play-goal-check` sets it.

## For the step by step guides (`claude/intro-guides-jan2`)

The guide goes in the demo box: the `IntroStage` in `RoundIntro.tsx`, marked in a comment. On a first play nothing is timed, so a guide can run as
long as the player likes; `waiting` in `src/components/practice/introClock.ts` is that state. In a room it has the room's intro and no more.

## Check

`bun scripts/first-play-goal-check.ts`; the pictures: `--shots=<dir> --games=<ids>`.
