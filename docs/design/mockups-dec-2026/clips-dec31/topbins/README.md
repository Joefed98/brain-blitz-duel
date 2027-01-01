# Top Bins as a football game in small: playable page and clips

For the Top Bins section of [races-final-dec31.md](../../../../build-dec-2026/races-final-dec31.md). No app code is built and no check is changed.
**Nothing here is tested on a phone.** It has been driven by made-up players and by touches in a desktop browser.

- **[Play it](https://claude.ai/artifact/BiJRSQBvSvvtmPV8V7S1eA)** (1 January 2027, private to Joe). Built into [play/](play/) from [playable/](playable/).
- **[Watch the clips](https://claude.ai/artifact/BT7NoFr4hb2KhXnvCxrHng)** (31 December 2026, private to Joe). They show the first version, with the old defenders.

# The playable page (1 January 2027)

Six plays, at most 75 seconds, Camera A, the dip for a lift. Easy, Normal and Hard; a full round or one kind of play. The round's number is on the last screen, so a round can be named.

## The defenders

- **Shape.** The back line moves up when the ball is pressed or played back, drops when it is not, and slides across with the ball.
- **Jobs, chosen again ten times a second.** One man goes to the ball, goal side and a step toward the pass he fears most. The others mark or run with the most dangerous men, and one always stays to cover. The midfielder stands in the likeliest passing lane.
- **Beaten.** A man passed on the run sprints goal side before he turns. A man who goes for a ball he cannot reach ends on the ground for three quarters of a second.
- **The keeper** stands on the line that splits the angle, comes out when a man is through, and starts late if he is moving the wrong way.
- **Fair.** They act on what the pitch looked like a moment ago (0.5 s on Easy, 0.4 on Normal, 0.27 on Hard) and see a struck ball only after that. `fair.ts` plays 358 moments on with no line and with 5 to 8 different ones: nobody in red moved differently before the boot, or inside that time after it. Cases where two men bumped are left out of that count.

The first pass of 120 moments on each level, by a steady hand:

| Pass | Easy | Normal |
| --- | --- | --- |
| Marked man, straight to his feet, slowly | 65% arrive | 60% |
| Marked man, straight to his feet | 60% | 66% |
| Marked man, ahead of his run | 80% | 69% |
| Free man, straight to his feet | 92% | 78% |
| The right line to a marked man exists (place, weight or bend) | 99% | 100% |

So one lazy pass to a marked man fails about 4 times in 10, and a play needs two or three to come off.

## The gaps from the clips

- **A goal in every play.** 720 deals were played by a hand that slips 4 px; the 648 it scored at least twice in four tries or fewer are the only ones the page deals (`prove.ts`, `proved.json`).
- **Possible for a beginner.** Open play went from 2 of 60 to 36 of 120 on Normal. See below.
- **The picture holds still.** It does not move while a finger is down: 0 ticks in every round measured. If a thumb goes down early, the picture stops where it is, even part way to its place.

## Measured

Made-up players, 24 rounds each, the same 24 rounds on Normal. They slip by about 15, 10 and 5 px.

| Player | Average score | Range | Through ball | One-two | Cross | Free kick | All |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Beginner, Normal | 57 | 0 to 137 | 11 of 40 (28%) | 11 of 49 (22%) | 11 of 31 (35%) | 14 of 24 (58%) | 33% |
| Regular, Normal | 123 | 66 to 200 | 20 of 40 (50%) | 27 of 49 (55%) | 21 of 31 (68%) | 23 of 24 (96%) | 63% |
| Master, Normal | 168 | 99 to 200 | 34 of 40 (85%) | 35 of 49 (71%) | 30 of 31 (97%) | 24 of 24 (100%) | 85% |
| Beginner, Easy | 71 | 0 to 175 | 18 of 40 (45%) | 19 of 49 (39%) | 7 of 31 (23%) | 17 of 24 (71%) | 42% |
| Master, Hard | 164 | 96 to 200 | 30 of 40 (75%) | 39 of 49 (80%) | 26 of 31 (84%) | 23 of 24 (96%) | 82% |

The beginner is cheap to run, so 200 rounds as well: **48 on Normal** (27%, 25%, 24%, 37%) and **81 on Easy** (50%, 47%, 40%, 56%). Trust those over his 24. Every score is in [measured.txt](playable/measured.txt).

## Not solved

- **Hard is not harder for the master** (164 against 168). He sees everything; a person may not.
- **The clock never bites.** Rounds use 22 to 32 of the 75 seconds.
- **The master scores nearly every goal in a top corner**, so that bonus does not separate good from very good.
- **Free kicks are too easy** for anyone steady.
- **A cross need not be a cross.** If a through ball is open in that deal it can be played.
- **The men are still drawn up to 1.8 times life size** from high up, as in the clips.
- **Speed on a phone is unknown.** The page softens the picture if frames come slowly; it never slows the game.

```bash
cd playable
bun fair.ts 20                          # nobody in red knows the line
bun lazy.ts normal 20                   # lazy passes against good ones
bun prove.ts normal cross 1 16          # one line a deal; bank.py gathers them
bun measure.ts master normal 1 7        # rounds; `measure.ts sum <files>` adds up
bun build.ts                            # writes ../play
node drive-live.mjs <folder>            # the page, by real touches
```

# The clips (31 December 2026)

The phone clips are 390 x 844, saved at twice that size, in the signed stadium: the same ground, men, keeper, ball and header as today's game.

## The clips

| What you asked for | Clip |
| --- | --- |
| A through ball | [play-through.mp4](play-through.mp4) |
| A cross to a header | [play-cross.mp4](play-cross.mp4) |
| A one-two round a defender | [play-onetwo.mp4](play-onetwo.mp4) |
| A free kick, and one worked to a header | [play-freekick.mp4](play-freekick.mp4), [play-freekick-worked.mp4](play-freekick-worked.mp4) |
| A pass too soft, right and too hard | [weight.mp4](weight.mp4) (alone: [soft](weight-soft.mp4), [right](weight-right.mp4), [hard](weight-hard.mp4)) |
| A pass curled round a defender, beside a straight one | [curl.mp4](curl.mp4) (alone: [straight](curl-straight.mp4), [bent](curl-round.mp4)) |
| A first-time finish beside a slow one | [first-time.mp4](first-time.mp4) (alone: [first time](first-time-alone.mp4), [slow](first-slow.mp4)) |
| A play breaking down | [breakdown.mp4](breakdown.mp4) |
| The camera, two versions | [camera-through.mp4](camera-through.mp4), [camera-cross.mp4](camera-cross.mp4), and from above [camera-seats.jpg](camera-seats.jpg) |
| The controls on a phone, at half speed | [controls.mp4](controls.mp4), [controls-sheet.jpg](controls-sheet.jpg) |
| A master's 25 seconds beside a beginner's | [rounds.mp4](rounds.mp4) (alone: [master](round-master.mp4), [beginner](round-beginner.mp4)) |
| How a runner is read | [reading.jpg](reading.jpg) |
| How the plays vary | [variety.mp4](variety.mp4), [variety-sheet.jpg](variety-sheet.jpg) |

## How it plays

- **A pass.** Draw to the grass he is running to. The end of the line is a point the ball goes through, its shape is the bend, and how fast it is drawn is the weight. Dashes past the end show how far the ball will run on.
- **A shot.** Today's drawn shot (freekickRev 11): white is on target, gold is a top corner, red will miss.
- **The ball.** Once hit it is on its own: it slows on the grass, bends by its spin, drops, bounces. Nothing steers it.
- **The men.** Ours make the runs they were dealt. Theirs close the ball, step into lanes and hold an offside line.
- **Time for each touch.** In the four clips the master strikes again 0.7 to 1.9 seconds after the last touch, and his line takes 0.15 to 0.6 seconds to draw. With the celebration and the cut, a play takes him 5 to 7 seconds and a beginner 3 to 10.
- **What makes one player better.** Drawing before the ball arrives, passing ahead of a man and not to his feet, the right weight, bending round a man, and picking the open runner. The first matters most: each touch he takes to settle the ball lets the defenders close.
- **Between plays.** A lost play turns its lamp dark, with no words. The next is on in one to two seconds.

## What would not work, and what I drew instead

1. **Every touch drawn from the ball.** The ball is often still travelling when you must draw. You draw from a gold ring where it will be met. Early makes a first-time touch, late costs him a touch.
2. **Three to five touches in every play.** A free kick is one touch. I kept it as the breather in a round. Lifting it to a teammate works only if he stands beside the wall: from the shooting camera every other runner is out of the picture, so no finger could draw to him.
3. **Shape and speed alone.** They leave no way to lift a cross. A small dip under the ball before drawing lifts it: slow floats it, fast whips it. This is the one new gesture and the biggest thing to try on a phone.
4. **Defenders closing from the first pass.** A beginner lost nearly every first pass. Defenders now react 0.3 seconds later to that one pass.
5. **Passing to a man already running.** By then it is too late to draw. He shows his run with arrows on the grass about half a second before he goes.
6. **Real-size men.** From high up they are specks. They are drawn up to 1.8 times life size in the wide view. The build would have to square that with the arcade bounds rule (drawn art within 2 px of what collides); the prototype does not.
7. **Six plays in 75 seconds.** At the master's pace six plays take about 40 seconds, so the clock would not press him. I would end the round when the sixth play ends and keep the 75 seconds as the limit for everyone else. The clips do not show this.

## The camera

- **A, high to pass, low to shoot.** Up in the stand behind the ball with a long lens, so the runs, the gaps and the offside line all show. On the wing it swings round so the cross still goes up the screen. It drops behind the ball for the shot.
- **B, over the shoulder.** About eleven metres behind the man on the ball all the way.

**I would build A.** B is more exciting but hides the men who matter. For a pass, both leave when the ball is struck and settle near the next man before it reaches him. Dropping down for a shot is the hard part. My first try left as the ball was struck, and the ball went out of the picture just as it bent round the defender. Now the camera watches the pass get past him, then drops. That has a price: the picture is still moving as the shot is drawn, by 25 to 140 px in A and 20 to 130 px in B. Passes are steadier: 4 to 20 px in A, up to 90 on a hurried one, and 10 to 65 px in B. After a cross the camera has to swing right round, so the ball is still out of the picture for up to a second on its way in, and the gold ring is what you time it by. In B the second pass of the cross clip runs off the side of the screen, which no finger could draw; that is the main reason I would not build it. The build should hold the picture still once a finger is down.

## Can it be learned by heart?

Each deal changes the side, the starting spots, the runs and when they start, how deep the back line sits, and whether it steps up or drops off. I took 14 plays that scored and drew the same lines again on 23 other deals of the same kind: 69 of 322 scored, about 1 in 5. Reading each deal, the made-up master scored 48 of 60.

## What the prototype showed

Made-up players on Normal, so a guide and no more:

| Player | Through ball | One-two | Cross | Free kick |
| --- | --- | --- | --- | --- |
| Master | 20 of 20 | 16 of 20 | 12 of 20 | 20 of 20 |
| Beginner | 0 of 20 | 2 of 20 | 0 of 20 | 8 of 20 |

**That first version was too hard for a beginner in open play**, and Easy did not help the made-up one (3 of 60). The build needs kinder deals on Easy: fewer defenders, slower closing, shorter passes. The beginner's goal in the rounds clip is a real result, but a lucky one.

**Not every deal was fair.** Even the master lost 8 of 20 crosses and 4 of 20 one-twos to a defender, so some deals may have no goal in them. The build has to prove every deal can be scored.

## Suggested scoring, to 200

Goals 150 (25 each), top corners 20 (5 each for the first four), first-time finishes 15 (5 each for the first three), fewer touches 15 (3 each for the first five). I have not proved that every deal reaches 200; the build must.

## How they were made

The source is in [prototype/](prototype/). It borrows the app's own stadium and footballers without changing them, and nothing in the app imports it. The sides of each comparison are the same deal; the lines differ, and in the rounds clip so do the players.

```bash
bun bundle.ts b.js                               # the picture
bun clips.ts films                               # play every film
BUNDLE=b.js ./one.sh films/play-cross.json m     # draw one
bun sheets.ts stills films html && node shots.mjs html sheets
./compose.sh m sheets ..                         # side by sides and stills
```
