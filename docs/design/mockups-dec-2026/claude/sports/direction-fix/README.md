# Sports mockups, part B: direction changes from the second design review

Pictures only, at 390×844 and 375×667. The single frames are in `<game>/frames/` at 2×.

**Play area on every sheet:** 390×792 px and 375×615 px: the whole screen under the app's own 52 px header.

| Game       | Sheet                                    | Shows                                                                      |
| ---------- | ---------------------------------------- | -------------------------------------------------------------------------- |
| Crazy Golf | [sheet](minigolf/minigolf-sheet.jpg)     | the opening sweep on holes 1 and 3, four frames each                       |
| Apex       | [sheet](racing/racing-sheet.jpg)         | all three circuits, beside [round 2](../round-2/README.md)                 |
| Slipstream | [sheet](slipstream/slipstream-sheet.jpg) | mid-play, beside the [review fix](../review-fix/README.md)                 |
| Downhill   | [sheet](downhill/downhill-sheet.jpg)     | both turns, the split and the tuck, beside [round 2](../round-2/README.md) |

## Crazy Golf: the opening sweep

| Time  | What the player sees                                                                                                 |
| ----- | -------------------------------------------------------------------------------------------------------------------- |
| 0.0 s | The whole hole from above and to one side: ball, spring turf, hazards, cup and flag. Ball and cup hold a soft light. |
| 1.0 s | The same view, after a slow drift round towards the tee.                                                             |
| 1.3 s | The camera drops towards the ball. The lights fade.                                                                  |
| 1.6 s | Settled behind the ball, with the club, power ring and signs, ready to play.                                         |

- Nothing covers the scene during the sweep. The controls and the map button appear when it settles.
- It replaces round 2's two-second overhead view at the start of a hole. The map button still opens that view.
- The low camera, clubs, ball and signs are the review fix's, unchanged.

## Apex, Slipstream and Downhill: the camera

- Each camera is tipped down and raised a little. Tipping alone would lift the car or rider into the middle of the screen and hide the track it is meant to show.
- **Apex:** the horizon sits a quarter of the way down the screen, and the bend and the alternate road fill the space above the car. On Ridge Loop the camera also turns slightly left, so the braking board is whole. The sun and moon are now above the picture.
- **Slipstream:** the crowd and roof end about a quarter of the way down. The camera turns slightly left, so the whole bell stand is in view.
- **Downhill:** the village and finish move up, and the next gate moves to the middle. The timing arch is 1.2 m lower, so the split stays on screen. The skier is slightly smaller.
- Joe chose Apex's lower camera over a raised one in round 2. This one is higher than the one Joe chose.

The start, win and loss frames keep their earlier cameras.

## Drawing them again

```bash
MODELS=<models> bun source/shoot.ts racing park,harbour,ridge --size=390x844,375x667 --dpr=2 --out=<renders>
```

```bash
SHEET_SCALE=2 ARCHIVO=<archivo.ttf> python source/sheet4.py <renders> <headers> direction-fix
```
