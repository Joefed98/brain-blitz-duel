# Intro guides (2 Jan 2027): mockups, no app code

Today an intro is a film of somebody playing. These mockups turn it into a lesson: the goal, the controls, the first skill, where the points are, and last the master's skill. Two treatments, each on Breaker, Hover, Curl Champ, Shikaku, Swapword and Common Ground.

| | Private page (only Joe can open it) | Sheets |
|---|---|---|
| **A, one thing at a time** (my pick) | https://claude.ai/artifact/FLapc4SpNQTULtzLPZuRHH | `sheets/a-375x667.webp`, `sheets/a-390x844.webp` |
| **B, the whole lesson** | https://claude.ai/artifact/Dv8oRGhomtHweFFuKNZTdn | `sheets/b-375x667.webp`, `sheets/b-390x844.webp` |

On a phone the page fills the screen. On a computer it shows a phone with a 375 × 667 / 390 × 844 switch. At the top, choose who is watching: **First time**, **In a room** or **Played before** (`sheets/room-and-returning.webp`).

The pictures are the game itself, not drawings of it: each step runs the app's real play screen with recorded touches, and can hold it still at the moment that matters. So nothing in a guide can differ from the game it was recorded on.

## The steps

Each step is a title, at most two lines of words, and one moving picture. Longest line of words: 88 characters.

| Game | The goal | The controls | First skill | Master's skill | Runs |
|---|---|---|---|---|---|
| Breaker | Break the whole wall: full, half gone, last brick | Drag, then tap | Stand still for gold. It stops on the paddle already waiting, then shows the ball going through five bricks | Aim the gold ball. It stops as the ball lands left of centre and draws the way it will go | 23.6 s |
| Hover | Reach the finish line | One thumb each side: both down climbs, both off falls | Skip off the lit ledges. It stops as the ship lands flat | Roll in clear air. It stops on the one thumb still down | 21.5 s |
| Curl Champ | Stop nearest the middle | Drag to aim the gold ghost | Push to the white mark. It stops at the mark: let go | Sweep the frost. It stops at "hold", and at "let go" when the rings meet | 23.0 s |
| Shikaku | Cut it into rectangles | Drag corner to corner: 3 by 4 is 12 squares | Start with the sure ones: this 5 fits one way | Ask who can reach it: one empty corner, and only the 4 gets there | 24.6 s |
| Swapword | Make every word read | Drag to swap two tiles | Read the colours: one gold, one mint and one cream tile, in turn | One swap, two golds | 24.5 s |
| Common Ground | Find the shared picture, with a tap (goal and controls are one thing here, so four steps) | | Look for the shape: the same lemon, turned | Hunt the new card: you have read the other one already | 20.8 s |

**The score step** comes fourth, just before the master's skill. It splits the 200 into the game's own parts and tags the parts the next step wins, so the last step has a reason. It is the one step with no game picture.

Why these master's skills: each is what the last points are paid for. In Breaker, gold hits are 60 of the 200, more than clearing the wall and speed together. In Hover the 50 for speed come from skips and rolls. In Curl Champ a stone that is never swept stops short of where you aimed. In Shikaku and Common Ground it is how you get fast without guessing, and in Swapword how you reach the fewest swaps. "Up to 120" on sweeping is the most those points can be, not what sweeping alone adds.

Shikaku's two claims (the 5 that fits one way, the corner only the 4 can reach) are worked out by a small solver in `plays/shikaku.ts`, not picked by eye.

## How a player moves through it

**A plays itself**, one step after another, then stays on the master's skill. Tap the picture to go on, tap its left side to go back, hold it to stop it; the arrows do the same. Ready skips the rest at any time.

**B waits for the player.** All the steps are listed from the start and one is open. Its picture repeats, and after one showing the next step is marked Next. Any step opens with a tap. Ready is always there.

**In a room** both run on one shared clock, so every phone is on the same step. The foot says how many are ready and when it starts. Everyone Ready starts the 3-2-1 early. The longest guide is 24.6 s, so all six fit the 30 s + 3-2-1 a room has today, and no timing has to change. Somebody who joins late lands on the step everybody is on. To start with I would show the full guide every time, as the film is now; once a room can tell who is new, show it only when somebody is, and otherwise the short screen below.

**Coming back.** Where an intro still opens for somebody who has played before, they get a short screen: the goal in a line, the master's skill playing, Ready, and **Show me how**, which opens the whole guide. The same guide should open from How to play in the ⋮ menu during play and on the game's page (those two are not in the mockup).

With reduced motion on, the words and camera stop sliding but the game's own clip still plays, because the clip is the lesson.

## Which I prefer: A

- **It teaches one thing at a time.** There is one title, one picture and nothing else to read.
- **The picture is big enough to learn from.** At 375 × 667, A's picture is the phone's full width and about 440 px tall. B's is 260 to 330 px tall, so Shikaku's numbers, Common Ground's pictures and the game's own small hints (Curl Champ's "Curls right") get hard to read.
- **It suits a room.** People watch together without having to do anything, and it ends on its own.

B's strength is that the master's skill is in sight from the first second, and it is the better page to come back to when you want one step again. A borrows some of that: the last segment of its bar is in the game's colour from the start. If you like B for reading later, it could be the How to play page while A is the intro. Both use the same lessons.

## Doing it for every game

There are 108 games with a staged demo today, and 143 entries in the generated game guide (retired games included).

**What can be generated**

| Step | From what exists | Still needs a person |
|---|---|---|
| Goal | The guide's goal line (128 of 143 are 60 characters or fewer) and the demo's ending | A title of three or four words |
| Controls | The guide's first how-to line and the demo's opening clip with its thumb | Checking it shows only the control |
| First skill | Often the second how-to line, sometimes a demo clip | Choosing the one skill, and the moment to stop |
| Score | The game's own scoring parts, for games on today's two scoring standards | Saying which part the last step wins |
| Master's skill | "Score well" in `docs/build-dec-2026/intro-guide/` names it for many games | Nearly always a new clip, its stop and its words |

My estimate is that **about half of a guide can be generated**: the goal, the controls and the score, plus all the playing, timing, room and returning-player parts, which are built once. The first skill and the master's skill are the teaching, and they need authoring game by game. Of the 24 clips here none was reused as it stood. I recorded all of them fresh, with the same recorder the demos use, because a clip made to show play rarely shows one thing cleanly.

**What it would take**

1. Build the player once: the guide screen, the stop-and-point layer, and a lesson file per game beside its demo. One session.
2. Generate a first draft for every game from the table above.
3. Author the two skill steps, by category, about 8 to 10 games a session. Roughly 11 to 14 sessions for 108 games, and you approve each batch's words and sheets.
4. Add one check: every dealt game has a guide on its current stamp, at most 27 s long, nothing cut, every press landing on something.

**Keeping it true.** A guide is recorded on a stamp, as the demos are. A rules change needs that game's clips recorded again; a change of look does not, because the real screen draws them.

**One thing to solve first.** The mockups slow and stop the game by running the page's whole clock. In the app that has to be a clock for the guide's picture alone, or the room's own countdown would stop too. That is the main technical risk, and it belongs in step 1.

## With the goal screen (`claude/first-play-goal-jan2`)

Read from that branch's code and README at `e69ab6402`. It adds no new screen. The first time a player plays a game in Practice, Play opens the intro you already signed and waits for Ready with no clock, then counts 3-2-1. After that Practice goes straight to 3-2-1. How to play gets a "Play from the intro" button. Rooms, Ranked and the Daily are as they were.

**That work decides when a player sees an intro. This decides what the intro is.** Its first play has no clock, so a guide can run there at any length, and its 3-2-1 follows Ready just as in these mockups.

Four things to settle when they join:

1. **Where the guide goes.** That branch marks the demo's picture box inside the intro as the guide's place. I would not put it there: the box is small, and the intro's goal, controls and score would then say what the steps say. The guide should take the place of everything between the game's name and Ready. Its step 1 is that intro's goal line, so the goal still comes first.
2. **Who has played before.** Keep one memory, `src/lib/games/met.ts`. It counts a game as met once it has been started, and that is good enough for the guide too. But it lives on the player's device, so a room cannot tell that somebody in it is new. Either each phone tells the room, or rooms show the full guide every time, as the film is shown every time now. I would start with the second and change nothing on the server.
3. **The short screen.** In Practice a returning player now goes straight to 3-2-1, so my short screen is not needed there. Use it only where an intro still opens for everybody: the Daily and friend challenges, and rooms once they know who is new.
4. **One name for the way back.** "Play from the intro" and "Show me how" open the same thing. I would use "Show me how".

Games without a guide keep the film, so they can move over in batches. Merge the goal screen first; nothing here blocks it.

## What was checked

Run on the built pages in Chromium on a computer, not on a phone, and not inside claude.ai itself:

- `tools/shots.ts`: every step of six games, both treatments, at 375 × 667 and 390 × 844. It reports any error, missing file, cut words, "…", words under 13 px, a third line of words, or anything off the screen. Clean.
- `tools/tries.ts`: 20 tries with real taps in every mode. All pass.
- `tools/framed.ts`: each game inside a locked frame that may load only its own files, as a private page is shown. All pass.

None of the app's own checks were run, because no app code or check changed.

Known limits: it needs a few seconds to load the first time (about 9 MB for the page; the app itself would not carry this). The room's other four players are pretend.

## The folder

- `page/`: the mockup. `games.ts` holds the six lessons (words, stops, labels, camera), `Film.tsx` plays them on the real screen, `Board.tsx` is A, `Ladder.tsx` is B.
- `plays/` and `tools/record.ts`: how each clip was played and recorded. `clips/`: the recordings.
- `tools/`: `build.sh`, the three tools above, `times.ts` (step lengths) and `sheets.py`.

```bash
sh docs/design/intro-guides-jan2/tools/build.sh --out=/tmp/guides
```
