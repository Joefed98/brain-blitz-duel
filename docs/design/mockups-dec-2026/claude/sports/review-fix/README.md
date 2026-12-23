# Sports mockups, part B: three fixes from the design review

Pictures only. Each sheet shows the current mid-play screen beside the new one at 390×844 and 375×667. The single frames are in `<game>/frames/` at 2×.

**Play area on every sheet:** 390×792 px and 375×615 px: the whole screen under the app's own 52 px header.

| Game       | Sheet                                    | Beside                                                |
| ---------- | ---------------------------------------- | ----------------------------------------------------- |
| Crazy Golf | [sheet](minigolf/minigolf-sheet.jpg)     | [round 2](../round-2/minigolf/minigolf-sheet.jpg)     |
| Slipstream | [sheet](slipstream/slipstream-sheet.jpg) | [round 2](../round-2/slipstream/slipstream-sheet.jpg) |
| Home Run   | [sheet](homerun/homerun-sheet.jpg)       | [round 1, as signed](../homerun/homerun-sheet.jpg)    |

## What changed

**Crazy Golf**

- The ball is clean white, with only a little warmth where the sunset catches it.
- The putter and the wedge have brushed steel heads with polished edges, a much thinner steel shaft, and a black rubber grip with a spiral seam and a brass ring. The strokes left to par are still lamps on the head.
- Putt and Chip are a pair of arched fairground signs, 80×54 px, framed in brass and edged with bulbs. The chosen one is lit: warm face, every bulb on. The other is dark navy with its bulbs off.

**Slipstream**

- The bell judge is finished to the riders' standard: a face and hair, a white shirt with a navy collar, cuffs and a gold bolt, a belt, pressed trousers and shoes. One arm is up for the last lap. The bell and everything else are unchanged.

**Home Run**

- Contact and Power are gone. Nothing lies over the field.
- One swipe is the swing. The swing frame shows it as the stroke the finger has just drawn: longer and brighter for a faster swipe, which hits further.
- The batter and the plate are larger and use the freed space. Both shoes are clear of everything at both sizes.
- On 375×667 the scoreboard hangs a little lower, so it stays clear of the header.
- Belt fragments that showed under the shirt in the swing frame are gone.

## Still to follow

- Other Crazy Golf frames (the rolling ball, the win and the loss) still show the old ball or club.
- Round 1's Home Run start frame still shows the two buttons. The scene code no longer draws them.
- `docs/gameplay/games/homerun.md` still describes Contact and Power. It was not edited here.

## Drawing them again

```bash
MODELS=<models> bun source/shoot.ts minigolf putt,chip --size=390x844,375x667 --dpr=2 --out=<renders>
```

```bash
SHEET_SCALE=2 ARCHIVO=<archivo.ttf> python source/sheet3.py <renders> <headers> review-fix
```
