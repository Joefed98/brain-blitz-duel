# The next live games, drawn: Puck Rush, Cue Ball and Curl Champ

1 January 2027. **Pictures only. Nothing here is built.** Every screen is drawn at two sizes:

| Game | Phone 390 × 844 | Small phone 375 × 667 | States |
|---|---|---|---|
| Puck Rush | [puck-rush-390.webp](puck-rush-390.webp) | [puck-rush-375.webp](puck-rush-375.webp) | 20 |
| Cue Ball | [cue-ball-390.webp](cue-ball-390.webp) | [cue-ball-375.webp](cue-ball-375.webp) | 26 |
| Curl Champ | [curl-champ-390.webp](curl-champ-390.webp) | [curl-champ-375.webp](curl-champ-375.webp) | 24 |

They follow the second-pass December pictures and what building Rally taught. The tables, balls, stones and scores come from
whole matches played by scripted players under the live rules, drawn with the app's own game art. The connection states (waiting,
quiet, back, your line dropping) are laid over ordinary moments of those matches.

## Decisions for you

| | Question | My pick |
|---|---|---|
| 1 | Do the three sets pass as a first test, like Rally's? | Yes, then build **Puck Rush first**: it is the closest to Rally, so the least is new |
| 2 | Should live Curl Champ use the new Curl Champ ([PR 1046](https://github.com/Joefed98/brain-blitz-duel/pull/1046))? | **Yes, and before anybody is dealt a live one.** The sheets draw it. It waits for that pull request to be merged |
| 3 | Frost bands in a live match: the same for both players? | **Yes.** Your first stone and theirs cross the same bands, and so on. Otherwise one player gets slower ice |
| 4 | In Curl Champ, do you see where your rival is aiming (a red ring)? | **Yes.** It gives you something to watch, as their cue does in Cue Ball. They see yours too |
| 5 | Puck Rush on a small phone: full width, or as Practice has it with a black strip down each side? | **Full width**, for live only. Everything on the table is bigger under your thumb |
| 6 | A level match that isn't the last round | **It stays a draw.** Only a last round with the room level on points goes to extra time, as in Rally |
| 7 | Cue Ball and Curl Champ take two to three and a half minutes. Is that fine in a friendly room? | **Yes, until you have played them.** Cue Ball stays at four balls, then the black, as you said on 25 December |

## Puck Rush

**How it feels.** Both of you move at once, on one table.

- **Instant on your phone:** your stick, and the puck whenever it is in your half. Your rival cannot touch it there, so nothing has to wait for them.
- **Slightly late:** their stick, and the puck in their half. In Rally's tests the same kind of delay came to about a fifth of a second
  on a good line (0.21 s) and a little over a quarter on a slow one (0.28 s). It has not been timed for Puck Rush.
- **What hides it:** the puck slides between "now" and "a moment ago" as it crosses the table, instead of jumping. In ten scripted
  matches on good to slow lines, drawing it plainly gave 717 jumps. The way it is done gives 2.
- **What you may still notice:** about one hard strike in twenty is drawn roughly a tenth of a second late, and if a line freezes for
  a while a strike can be taken back.

**States**

| | |
|---|---|
| Before | 1 waiting, 2 waiting with their seconds, 3 the 3-2-1, 20 they never came |
| Play | 4 puck in their half, 5 your strike, 6 you score, 7 they score, 11 held too long |
| The end | 8 match point to you, 9 match point to them, 10 level at 4–4, 15 extra time |
| Connection | 12 rival quiet, 13 rival back, 14 your line drops |
| After | 16 won, 17 lost, 18 draw, 19 replay |

**Scoring.** First to five, or ahead after a minute. 40 a goal, 200 for five. The winner always gets the higher score; a draw gives both the same.

**To build:** the live screen, its sounds and buzzes, your stick under your thumb at both sizes, the result and the replay, and
the room's switch and deal for this game.

## Cue Ball

**How it feels.** You take turns, so the work is in making their turn worth watching.

- **Instant on your phone:** your cue, your pull, and your shot the moment you let go.
- **While they play you see** the table from above, their cue moving as they aim, how far they pull back, and the white in their hand
  after a foul. Their shot is drawn slightly late, so it starts from the cue and never from halfway down the table. Nobody is racing the
  ball, so there should be nothing to feel. The delay is made the same way as Rally's; it hasn't been timed for this game.
- **The start:** you both play up and back at the same time, and the nearer one breaks. Nobody sits out the opening.
- **12 seconds a shot**, running round the shooter's face. In the last seconds the screen's edge turns red.

**States**

| | |
|---|---|
| Before | 1 waiting, 2 waiting with their seconds, 3 the 3-2-1, 4 who breaks, 5 you break, 26 they never came |
| Your go | 6 aiming, 7 pulling back, 8 running, 9 in and you go again, 14 shot clock nearly out |
| Their go | 10 aiming, 11 running, 12 they pot one, 13 they place the white after your foul |
| The end | 15 you are on the black, 16 they are, 20 nearly time, 21 extra time |
| Connection | 17 rival quiet, 18 rival back, 19 your line drops |
| After | 22 won, 23 lost, 24 draw, 25 replay |

**Scoring.** Any four of yours, then the black, in three minutes. 140 for the four balls, 30 for the black, up to 30 for leaving yourself a good next
shot, and 10 off for a foul. The most is 200. The winner always gets the higher score, even if they had fewer points when the black went in. At
time, more points wins and level is a draw.

**To build:** the live screen, their cue seen from above in the app's own art, the start, sounds, the result and the replay, and the room's
switch and deal.

## Curl Champ

**How it feels.** Turns again, but slower and more tense, because the last stone can change everything.

- **Instant on your phone:** aiming, pushing, letting go and sweeping.
- **While they play you see** a red ring where they are aiming, then their stone coming down the ice, with the camera behind it. It is
  drawn slightly late, as in Cue Ball.
- **The start:** you both throw one stone at the same moment, hidden until both stop. The nearer one chooses who throws first.
- **10 seconds to throw.** A missed clock loses that stone.

**Should it move to the new Curl Champ?** Yes. You found the old one jumpy and short of time. The new one lets you drag anywhere to aim, shows the
curving way in gold, pushes up to a fixed mark, lays frost bands you sweep through, and moves the camera gently. The live game still plays the
old stone and the old aiming. Players would have to learn two ways to throw, and no live match has ever been stored, so changing now breaks nothing. What the
bench matches used is the new stone with the frost paired between the two players. The longest match and how often a match is drawn need measuring
again after the move.

**States**

| | |
|---|---|
| Before | 1 waiting, 2 waiting with their seconds, 3 the 3-2-1, 4 first stones, 5 you choose, 24 they never came |
| Your go | 6 aiming, 7 pushing, 8 running and sweeping, 11 shot clock nearly out |
| Their go | 9 aiming, 10 running |
| The end | 12 you score, 13 they score, 14 your last stone, 15 their last stone, 19 extra stones |
| Connection | 16 rival quiet, 17 rival back, 18 your line drops |
| After | 20 won, 21 lost, 22 draw, 23 replay |

**Scoring.** Two ends of three stones each. 40 for each stone that counts, 200 at most. Level goes to one extra stone each, twice if needed, and only then is
it a draw. The winner always gets the higher score.

**To build:** the move to the new stone and frost, the live screen, their ring and stone, the choice of order, sounds, the result and the replay,
and the room's switch and deal.

## The same in all three

- The game sits where its Practice screen does, under the 52-pixel header, apart from decision 5.
- One 3-2-1, on the table, once both phones are there. They have 15 seconds to arrive; if they don't, nobody scores.
- A rival who goes quiet has 10 seconds to come back. Play goes on, and in the turn games their shot clock keeps running.
- If your own line drops you see the seconds you have left and a Try again button.
- The result says "Round 1 of 3" and "Points this round", with a countdown to the room's results in place of a Continue button.
- The server decides every goal, ball, stone and score.

## What differs from the December pictures

| Where | December | Now, and why |
|---|---|---|
| The foot of Puck Rush | On the bottom edge | 16 pixels above it, where the app ends its arcade games |
| Menu, buttons, Try again | Drawn for the pictures | The app's own, as in Rally |
| Waiting | "If they don't make it, you win the game" | "Nobody scores this round": friendly rooms only. "You're in" on your half |
| Match point | Not drawn for most | Drawn for both players in all three |
| Cue Ball's start | "Lag for the break" | "Who breaks? Up and back: nearest the foot". Plainer |
| Cue Ball, on the black | "Your turn", "Your shot" | "For the match" |
| Curl Champ, aiming | A faint white line | The new Curl Champ's gold way, push bar and curl button |
| Curl Champ, the words | A pill in the middle | The new Curl Champ's card beside the plan, one line of advice and one of detail |
| Curl Champ, their turn | A red line only | A red ring where they are aiming as well |
| Results, replays, 375 × 667 | Not drawn for Puck Rush and Curl Champ | All drawn |

Two small-phone changes: the line explaining the chart on the result is left out, and Puck Rush's replay is drawn a little smaller so your own
goal isn't hidden behind the buttons.

## What these pictures don't prove

- Nothing has been played on a phone, and these screens can't be played at all. Feel, sound and smoothness aren't shown.
- The delays for these three games haven't been timed as Rally's were. That comes with the build, in a check like Rally's.
- The scripted players are not people. How long a real match takes, and how often it is drawn, is for your two phones.
- The TV's view of these games isn't here.

`source/page/` makes these same pictures into one page for a phone (`build.py`).

What was drawn by is in `source/`: it goes on top of the December pictures' own source on `claude/live-screens-mockups-dec26`.
