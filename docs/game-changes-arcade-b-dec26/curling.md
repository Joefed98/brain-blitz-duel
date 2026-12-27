# Curl Champ in four stones (`curlRev` 8)

## What was wrong

Eight stones in 120 seconds of your own time, up to about 140 seconds with the red throws and the slides. Only your best six
stones paid, so two of the eight could be wasted for nothing, and the final house (80 points) came at the end of a long round.

## What changed, and why

Joe fixed the direction: keep the game as it is, four stones, about 80 seconds.

- **Four stones, and every one of them pays**, up to 30 each. No stone is a spare.
- **70 seconds of your own.** The clock stands still for the red throw and for the slides, so a full round is about 80 seconds.
- **Two reds in the house at the start, and one red thrown after your 2nd stone.** That is `curlRev` 6's rhythm (a red after each
  pair but the last). A red after the 3rd as well was tried: it halved the sheets that can be played perfectly, so it was dropped.
- **The final house is untouched**: 20 for each stone nearer than every red, up to four. With four stones, a full house now means
  every stone has to stay.
- The delivery, the ice, the curl, the brushing, the levels, the look and the cameras are `curlRev` 7's. The same four throws
  leave the same sheet on the same tick, which the proof checks.

**A different route from the critic's row in one place.** It asked for fixed starts. The start slide is one of the choices the
signed game has and Joe asked for the game to stay as it is, so it stays.

## The stamp and its 200

`curlRev` 8.

| Part        | Max | How it pays                                             |
| ----------- | --: | ------------------------------------------------------- |
| Stones      | 120 | up to 30 for each of the four, by how near the centre   |
| Final house |  80 | 20 for each stone nearer than every red, up to four     |

## Round length

- Before: 120 seconds of your own, up to about 140 in all.
- After: 70 seconds of your own, about 80 in all. A quick perfect round takes about 40.

## Numbers to tune

All in `src/lib/arcade/curling.ts`: `CURL8_STONES` 4, `CURL8_STONE_PTS` 30, `CURL8_RED_AFTER` [2], `CURL8_CLOCK_S` 70.
