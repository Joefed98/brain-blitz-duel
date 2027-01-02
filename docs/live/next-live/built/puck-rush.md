# Live Puck Rush: what was built beside what was drawn

Pictures: `puck-rush-390.webp` and `puck-rush-375.webp`, all 20 states, drawn on the left and built on the right. The built ones are
the app's own room screens in Chromium, with the live server running in the page and two scripted players. Not seen on a phone.

The pictures come from real scripted matches, so scores, clocks, player pictures and where the pieces lie are not the drawing's. Those are not
listed.

## The same

The table at 390 and, full width, at 375; the hall, the sticks and the puck; the hood's ten lamps, five a player; the gold line and
the light on the glass at your own goal; the words and where they stand; the count on a puck kept too long; the grey rival who has gone
quiet; the lost-connection box; the three results; the replay's bar and buttons; the rival who never came.

## Different

| State | Drawn | Built | Why |
|---|---|---|---|
| All of play | The clock as 0:26 over "First to 5", scores 36 px | Five lights under each name, the seconds in a ring, scores 30 px, a 3 px line under the header half gold, half red | Rally's header, which you passed and which every live game now shares |
| 1, 2 Waiting | The seconds' ring is orange | The ring is white and red; the count starts from 12 | The shared live kit |
| 1 Waiting | | "Connecting you" for the moment before this phone is in | The shared live kit; not drawn |
| All of play | A wide white glow on the glass at your goal | The same glow, a little warmer and dimmer | |
| 5, 8, 10, 15 | A long white trail behind the puck | Practice's own trail, only behind a fast puck | |
| 4 to 15 | No trail on the thumb's stick, no spark | A spark where a stick strikes, the rails light where the puck hits them, and the knob leans with the hand | Practice's Puck Rush already does these |
| 6, 7 A goal | One picture | The flash on the glass fades over 0.9 s, and so does the newest lamp | |
| 7 They score | The moment the puck is in | Up to a quarter of a second after it crosses your line | A goal is only shown once the server can no longer take it back |
| 15 Extra time | "Next goal wins" | The same as extra time starts, then the warning if a puck is kept too long | |
| 11 Kept too long | Only your own warning | The same warning when it is Marlowe's puck: "Marlowe must shoot, or the puck comes to you" | It was not drawn; without it the puck would change hands for no reason you could see |
| 14 Lost | The button is a gold gradient | Flat gold | The app's own button |
| 16 to 18 Result | "Each number is that player's goals so far" under the goals (390 only) | Left out at both sizes, and the box is a little taller | The shared live kit |
| 17, 18 Result | Both avatars bright | The loser's avatar is dimmed | The shared live kit |
| 19 Replay | The 3D hall, cut off above your goal | The flat table, smaller, with your goal line in view and the far player's name on a plate | The replay has one flat canvas, and a goal you conceded has to be seen |
| The TV | Not drawn | Built like Rally's TV: the whole table, both scores, the clock and one line of words, then the result | |

On a phone with no 3D (a saver, reduced motion, an old phone) the flat table is drawn instead, as Practice does.

## How late the rival is drawn

Measured by `live-puck-rush-feel-check` on three whole matches a line, at 60 frames a second, both phones.

| Line, there and back | Rival's stick, in the middle | At most | The puck at your own strike | Puck jumps |
|---|---|---|---|---|
| 20 ms | 209 ms | 219 ms | 0 ms | 1 in 10,525 frames |
| 40 ms | 220 ms | 232 ms | 0 ms | 5 in 14,719 |
| 80 ms | 239 ms | 251 ms | 0 ms | 4 in 17,773 |
| 150 ms | 277 ms | 286 ms | 0 ms | 4 in 9,758 |
| 60 ms that stalls for a quarter of a second | 247 ms | 399 ms | 0 ms | 31 in 16,022 |

- Your own stick is where your thumb has it, on that frame, always. Your strike sounds, sparks and is felt on the frame your phone
  plays it.
- "0 ms" is the middle strike. When the puck has only just come over, it can still be catching up as you strike it: up to 166 ms on
  the best line and 278 ms on the slowest steady one.
- What hides the delay: nobody else can reach a puck in your half, so there it is drawn at this very moment. Past halfway it eases back
  to the rival's time, so their stick and the puck always meet.
- A line that stalls can still make the puck skip. On a steady line it all but never does.
