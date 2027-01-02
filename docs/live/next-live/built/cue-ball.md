# Live Cue Ball: the built screens beside the mockups

`cue-ball-390.webp` and `cue-ball-375.webp`: every drawn state, the mockup on the left of each pair and the built screen on the right, at
390 x 844 and 375 x 667. The pictures are from a real match on the live server running in the page (`scripts/live-cueball-screen-check.ts
--shots=<dir>`), so the balls lie where that match left them and not where the mockup put them. Nothing here has been on a phone.

## Differences

1. **The clock starts at 2:55, not 3:00** (2:25 when the round has extra time). It counts to the last moment a shot can be struck; the
   last five seconds of the three minutes are only for the balls to stop. In extra time it reads +1, +2 and so on, as Rally's does.
2. **Drawing the cue back:** the rail says "Push to shoot" and "Let go to think again". The mockup said "Let go to shoot" and "Push back up
   to take it back". Practice's cue, which this is, strikes on the push and not on letting go.
3. **The target is always said as "Any four, then the black"**, and after a pot "Three more, then the black". The black in the header's row
   lights once it is open.
4. **Who breaks:** your own white is struck with Practice's stick, and the line says "Pull back, push through: up and back" until you have
   played. After it, one short line says who breaks and why ("Yours is nearer the foot", "Yours missed the far end").
5. **Their cue is Practice's cue seen from above**, with Practice's own aiming lines: the mockup's cue was plainer.
6. **The rail is 60 px with 8 px clear under it** at both sizes, and the corner map sits where Practice has it.
7. **Your foul and their foul** use one line in the rail for three seconds; the white is carried with a ring of the player's colour.
8. **The chart of shots** puts a cross for a foul, which the mockup's key did not name. Its key gives way on a short screen (667 px).
9. **The replay** steps from shot to shot and has "From above" in place of Rally's "Turn the table": a pool table has no ends to swap.
10. **The result's line says how it was won**, "You potted the black", and not whether both were on it. A player who never struck a ball has
    0 points where one who did has at least 1, so a draw nobody scored in can read 0 and 1 (Cue Ball's own scoring).
11. **With the white in hand in extra time** the rail says "Ball in hand, next lead wins". It was not drawn.
12. **The corner map** shows every ball and the line of aim; it goes while the balls run, as Practice's does.
13. **TV** (drawn for no game's sheet): the table on its side, framed in the shooter's colour, their shot clock along its foot, both players'
    bars. It does not show a cue: the cue is told to the other player's phone only. The result has every shot on one line.

## How late the rival is drawn

Measured by `live-cueball-feel-check` on simulated lines (each way, then the server), two matches a line:

| Line, each way | Their shot is drawn after it is struck: middle, most | Their cue is this old: middle |
| --- | --- | --- |
| 20 ms | 410 ms, 543 ms | 135 ms |
| 40 ms | 423 ms, 476 ms | 158 ms |
| 80 ms | 442 ms, 478 ms | 194 ms |
| 150 ms | 474 ms, 494 ms | 261 ms |
| 60 ms with stalls | 444 ms, 609 ms | 195 ms |

- **Your own shot is answered on the next frame**, whatever the line.
- **Most of that delay is meant.** Their shot is held until it can be played through without a stop, then runs at its true speed, so no ball
  ever jumps. Turns make it free: nothing of yours waits on it, and the server allows half a second more than the shot clock shows, which
  covers it.
- **What hides it:** their cue moves all the while, glides between the places it is told (every 100 ms), draws back with their pull, and
  strikes as the balls are let go, with the crack of the tip at that moment.
