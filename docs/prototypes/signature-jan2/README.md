# Joulz · January signature trials

[Open all twelve games](https://joulz-signature-jan2.brinyaria33.chatgpt.site/). First touch starts the clock. Retry repeats the deal. New deal advances it. The number after # in a game URL sets the deal, so you can play the same board as a fictional player. Each page is a separate trial on one owner-only site. This repository and its source files are public.

**Play Summit first.** Split a 6 and an 8, then join them with a 7. You can see both the ordinary move and the clever one before you touch a card. **Breaker** comes next. The first hole makes a promise about the next shot and a whole strip disappears when you deliver. **Minefield** is my pick from the extra five. You can finally show how you knew a square was safe with one stroke.

**Most uncertain** are Common Ground, where steering could delay a spot you already made, and Pinball, where the pass might become compulsory busywork. Try taking a straight shot when the obvious move is to pass. If you never want to, I’d remove the flat double and pay for a pass that changes which ramp is reachable.

## Play and compare

Scores are means out of 200 over the same 24 seeds per game. Each notes link opens the current-game observation, move, mastery example, score rules and player behaviour. Each CSV has one row per deal.

| Private page                                                                          | Move                                                | Learning |  Good | Master | Evidence                                                              |
| ------------------------------------------------------------------------------------- | --------------------------------------------------- | -------: | ----: | -----: | --------------------------------------------------------------------- |
| [Breaker](https://joulz-signature-jan2.brinyaria33.chatgpt.site/breaker/)             | Catch a return and rip a row between two hits.      |     99.8 | 146.5 |  187.8 | [Notes](breaker/README.md) · [Scores](breaker/scores.csv)             |
| [Wavefront](https://joulz-signature-jan2.brinyaria33.chatgpt.site/wavefront/)         | Steal a bolt and carry it across the fleet.         |    114.8 | 149.6 |  187.0 | [Notes](wavefront/README.md) · [Scores](wavefront/scores.csv)         |
| [Pinball](https://joulz-signature-jan2.brinyaria33.chatgpt.site/pinball/)             | Walk the ball across the drain and shoot green.     |     40.0 | 159.2 |  181.7 | [Notes](pinball/README.md) · [Scores](pinball/scores.csv)             |
| [Gemstone](https://joulz-signature-jan2.brinyaria33.chatgpt.site/gemstone/)           | Save a matched jewel and set it a second time.      |     58.3 | 135.4 |  188.1 | [Notes](gemstone/README.md) · [Scores](gemstone/scores.csv)           |
| [Coral Pop](https://joulz-signature-jan2.brinyaria33.chatgpt.site/coral-pop/)         | Bank the shot to change where a chest lands.        |    110.2 | 135.6 |  191.3 | [Notes](coral-pop/README.md) · [Scores](coral-pop/scores.csv)         |
| [Summit](https://joulz-signature-jan2.brinyaria33.chatgpt.site/summit/)               | Split the climb and join both trails with one card. |    143.2 | 163.0 |  184.9 | [Notes](summit/README.md) · [Scores](summit/scores.csv)               |
| [Free Cell](https://joulz-signature-jan2.brinyaria33.chatgpt.site/free-cell/)         | Trade a stored card for one beneath a stack.        |     86.6 | 148.5 |  177.4 | [Notes](free-cell/README.md) · [Scores](free-cell/scores.csv)         |
| [Matchmaker](https://joulz-signature-jan2.brinyaria33.chatgpt.site/matchmaker/)       | Turn a mismatch into a four-card double.            |    118.1 | 177.8 |  194.0 | [Notes](matchmaker/README.md) · [Scores](matchmaker/scores.csv)       |
| [Common Ground](https://joulz-signature-jan2.brinyaria33.chatgpt.site/common-ground/) | Roll the shared pictures together.                  |    134.4 | 172.7 |  197.5 | [Notes](common-ground/README.md) · [Scores](common-ground/scores.csv) |
| [Shikaku](https://joulz-signature-jan2.brinyaria33.chatgpt.site/shikaku/)             | Divide several rectangles with one clean cut.       |    128.3 | 145.8 |  184.6 | [Notes](shikaku/README.md) · [Scores](shikaku/scores.csv)             |
| [Mosaic](https://joulz-signature-jan2.brinyaria33.chatgpt.site/mosaic/)               | Slide complete runs into place.                     |    123.1 | 186.2 |  198.5 | [Notes](mosaic/README.md) · [Scores](mosaic/scores.csv)               |
| [Minefield](https://joulz-signature-jan2.brinyaria33.chatgpt.site/minefield/)         | Drag between clues to expose the difference.        |    103.1 | 132.8 |  177.8 | [Notes](minefield/README.md) · [Scores](minefield/scores.csv)         |

Run `node scores.cjs breaker wavefront pinball gemstone coral-pop summit free-cell matchmaker common-ground shikaku mosaic minefield` from this directory to regenerate all 864 results. The players are scripts. They use the prototype’s game state and scoring, with their own seeded timing, search and error policies. Some call the move functions directly. Their advantages include precise aiming, perfect reads of exposed cards and, in Mosaic and Shikaku, search. No claim of human skill calibration. The short clocks isolate each move. They aren’t recommendations for Ranked.

The useful read is where decisions survive a change in deal. On Summit deal 1 the learner beats both stronger players. On Free Cell deal 2 the learner scores 50 while both others reach 200. The strongest Mosaic and Common Ground players frequently saturate. I’d keep those scores provisional. No trial proves 200 on every seed or uses a server grader.

## Scope and source

I branched from [17106d82](https://github.com/Joefed98/brain-blitz-duel/commit/17106d8246d9254af8c4ecfcde0527bc8313c95d), then the latest claude/batch-dec30. The deleted roster branch’s [PR #1078 head](https://github.com/Joefed98/brain-blitz-duel/blob/1beb61d0beec0c1a9fc6d05e5eaae8db39e6d581/src/lib/duel/rankedRoster.ts) matches that checkout’s roster byte for byte. Of 49 entries, eight are reserved for other sessions. Hover, Vertigo, Downhill, Swerve, Meteor, The Divide, Circuit Duel and Grappler are out of scope. Word Thief is a reserved place outside the 49.

I played the batch examples using the existing staged practice scripts in desktop Chromium against a local build and throwaway database. I ran the interactions through a temporary driver with fixture writes disabled. These were scripted examples, some with painting suppressed, and a separate Breaker sim run. They weren’t full human rounds. The five additions each had a familiar genre gesture with no second decision in the hand. Their notes describe the gap.

I used the [game records](../../gameplay/games/), [December cards](../../build-dec-2026/mechanics-cards-dec30.md), [Joe’s direction](../../build-dec-2026/joe-direction-dec30.md), [feel notes](../../build-dec-2026/arcade-feel-notes.md), [arcade finals](../../build-dec-2026/arcade-finals.md), [puzzle finals](../../build-dec-2026/puzzle-finals.md), [Summit stock study](../../summit-stock-study.md) and [January pictures](../../standing-jan1/). These are standalone rules experiments with simplified boards, effects and physics. Shared chrome uses Archivo and Joulz colours. Picture games use platform symbols as placeholders. No app imports or changes, no checks changed. Joe’s first thumb test is still ahead.

## Why I left 29 alone

I kept a game when I could name a specific decision I’d miss if we replaced it with a generic version. This is a design review from the rules and controls, separate from the twelve play sessions.

| Games                                | Decision worth keeping                                                                                                                              |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Roundabout, Strikeout, Swapword      | Pick the crossing that unlocks the wheel, spend one consonant across five words, or repair several crossings in a swap cycle.                       |
| Exact, Counterweight, Ballpark       | Find a shorter expression for the elegance award, share scarce weights across beams, or name a mark that becomes a reference for the next estimate. |
| Ascend, Bonk                         | Track the next numbers through a timed reshuffle, or prepare for the next hat while the current one still counts.                                   |
| Labyrinth                            | Choose a key detour that catches the next timed opening.                                                                                            |
| Pipeline, Tessellate, Trio, Gridlock | Race the valve frontier, marry studs around pegs, infer a third tile across four features, or leave one vehicle parked while routing the others.    |
| Crowns, One Match, Colour Flood      | Reserve space for a second non-touching crown on Expert, exploit a gap left by an earlier explosion, or choose which flood front spends the colour. |
| Safe Cracker, Box Six, Regions       | Choose an informative clue, fit nonrepeating cage totals through small boxes, or propagate an equality link before committing a region size.        |
| Rally, Blockzone                     | Set up the gold finish while keeping blue alive, or deliberately detach a connected shape for a second clear.                                       |
| Cue Ball, Curl Champ, Puck Rush      | Leave a scored next pot with cue spin, hook and brush a stone past a guard, or cushion the puck before beating the reactive keeper off-centre.      |
| Slipstream, Apex                     | Save energy in the pack for the break, or keep push-to-pass for a clean exit onto its straight.                                                     |
| Moon Climb, Orbit, The Storm         | Wait on a wall for a lantern, spend an extra orbit to charge a transfer, or change the escape line as the storm changes phase.                      |

Trio and Box Six are the closest calls. Their core deductions already dictate a distinctive sequence of choices. If their hands still feel interchangeable after these trials, I’d review those two next.
