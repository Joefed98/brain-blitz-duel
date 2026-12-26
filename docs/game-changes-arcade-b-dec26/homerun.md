# Home Run in three innings (`homerunRev` 10)

## What was wrong

Three quick outs ended the innings, so a weaker player could be finished at 40 seconds and watch the room for over a minute, while a strong one batted on. Between a play and the next pitch there were 3.3 seconds of nothing, so the good decision (is this one worth a swing?) came round too seldom.

## What changed, and why

- **Three innings of exactly 25 seconds**, an 80 second run. At each bell the bases, the count and the outs start again for everyone.
- **Nine pitches an innings on fixed ticks, the same for the whole room.** They come from the dealt pitches alone, spread so the last is decided just before the bell. No ball is ever in the air when a bell goes, so no hit can be lost. The time from the plate to the next release is 1.8 to 2.2 seconds, down from 3.3 after the result. The obvious other way, a gap that follows each result, leaves dead time at the end of an innings and puts players out of step.
- **Nobody sits out.** The third out clears the bases, and so does every out after it, but the batting goes on to the bell.
- **Each out still in hand at a bell pays 5**, only in an innings with a swing in it.
- **A ball outside the box hit fair now pops up for an out.** This goes past "the swing stays exactly as it is", so it is Joe's to accept or refuse. Without it the change did not work: measured on Normal, a batter who swung at everything averaged 175 and one who left the balls alone 136, so laying off was simply wrong. With it they average 111 and 142. The swing's reading, its windows, the pitches, the fielders and the lit gaps are untouched, and missing or fouling a ball is as before.

The moment to protect, two outs and the last pitch before the bell: swinging at a strike is worth 1 to 13 points with nobody on, 6 to 23 with a runner on second, 12 to 43 with the bases loaded (weak to elite batters, before the caps). Swinging at a ball loses 3 to 5. Both answers can be right, and it is reading the pitch that decides.

## The stamp and its 200

`homerunRev` 10.

| Part           | Max | How it pays                                   |
| -------------- | --: | --------------------------------------------- |
| Runs           | 110 | 10 each, full at 11                           |
| Hits and walks |  45 | 3 each, full at 15                            |
| Outs left      |  45 | 5 for each out still in hand at the three bells |

The starting point was 105, 50 and 45. More pitches filled those too early, so runs and hits pay a little less each and need more of them.

No input scores 0. One swing and then nothing scores 5 as a rule, 13 at the most measured.

## Round length

- Before: up to 117 seconds, and anywhere from about 40 to 116 for the room (it ended at three outs or full marks).
- After: 80.0 seconds for everyone, always. The proved runs all finish at 80.0. The round's own limit is 83 seconds.

## Numbers to tune

All in `src/lib/arcade/homerunInnings.ts`: `HR10_RUN_EACH` 10, `HR10_RUNS_FULL` 11, `HR10_ON_BASE_EACH` 3, `HR10_ON_BASE_FULL` 15, `HR10_OUT_EACH` 5, `HR10_PITCHES` 9, `HR10_LEAD` 30, `HR10_BREAK` 75, `HR10_HOLD` 120 (ticks, 60 a second). The deal has to be built again after any change to the last four.

Measured batters, median score and the share of runs at 200:

| Level  | Weak | Average | Good     | Great     | Near-perfect | Elite     |
| ------ | ---: | ------: | -------: | --------: | -----------: | --------: |
| Easy   |   92 |     144 | 185, 3%  | 195, 27%  | 200, 62%     | 200, 70%  |
| Normal |   61 |     106 | 173, 1%  | 195, 23%  | 200, 58%     | 200, 71%  |
| Hard   |   37 |      84 | 156      | 190, 13%  | 195, 40%     | 200, 67%  |
| Expert |   32 |      68 | 148      | 189, 8%   | 195, 42%     | 200, 61%  |

On `homerunRev` 9, Normal was 106, 160, 197 and 200 for the first four. These are bots, not people.

