# Hundred Metres gallery (mockups only, Dec 2026)

A gallery round before Hundred Metres' second half, to the art standard of the signed-off Sports gallery (draft PR
#715, `docs/mockups/sports-gallery/`, signed off by Joe on 14 Dec 2026): a broadcast look with lit scenery out to the
screen's edges, the player big enough to read, the world filling the screen down to the controls, no big banners over
play, and an in-world WIN and LOSS each ending on a small RUN BANKED pill. **Mockups only**: nothing under `src/` or
`supabase/` changes; rules, deal and scoring are unchanged (`sprintRev` 1, still unregistered, draft PR #700).

Open `index.html` in a browser (add `?size=375x667` or `?size=390x844`). `sheet.html` is the contact sheet.

- The stadium is drawn on a canvas (`source/scene.js`); Captain Joulz is the real renderer
  (`src/lib/arcade/hero.renderer.ts`: `heroRunPose`, `heroVictoryPose`, `drawHero`), bundled into the page by
  `source/captain.ts`. Text over the world (HUD chips, pads, juice words, the video board) is HTML, so the checks read
  it. The font is Archivo from `public/fonts/` (OFL). Nothing loads from the network.
- Today's frames (`assets/today/`) are the first half's own pictures (`screenshots/new-games-dec-2026/`, drawn by
  `bun scripts/shots/sprint-shots.ts`).
- Build: `python3 docs/mockups/hundredmetres-gallery/source/build.py`. Pictures and checks:
  `bun scripts/shots/new-games-gallery.mjs --gallery=hundredmetres` loads the page in headless Chromium at both sizes,
  fails on any error, network request, text under 10 px, "…", text cut or clipped by its box or outside its phone, and
  writes `screenshots/hundredmetres-gallery/sprint-<nn>-<frame>-<size>.png` and `sheet.png`.

## Round 2 (Joe, 14 Dec 2026)

Rummy Rush is signed off. Hundred Metres: the hurdles are redrawn, everything else kept.

- Each hurdle spans its lane: two silver uprights standing on the lane's near and far sides (a little in from the lane
  lines, as a real hurdle is narrower than its lane), joined by a striped top board, with L-shaped feet pointing back to
  the start and a rail along the ground between them. It is 106 cm against the Captain (0.56 of his height).
- The top board is lit by the floodlights: a bright top edge and a dark underside, a soft bloom on the runner's own
  lane, gold once cleared; a knocked hurdle lies over forward, its board red.
- Each hurdle casts a shadow forward onto the tartan, with soft pools under its feet.
- The camera has a stronger three-quarter slant (`SLANT` in `source/scene.js`), so each top board reads as a board
  across its lane instead of the hurdles lining up into one fence; the distance lines, the finish line, the take-off
  window, the rhythm trail and the dimmed track ahead follow the same slant, and the camera keeps the runner's feet on
  his lane's distance.
- The jump frame now shows him above the bar, mid-leap, with the cleared gold board behind his trailing leg.

Pictures in `screenshots/hundredmetres-gallery/` (redrawn); the sheet is `sheet.png`.

## The pictures

| Picture | What it shows |
|---|---|
| `01-today-race` | Today mid-race: a stick figure on one brown lane in a dark navy box, four large pills, two plain buttons. |
| `02-new-set` | The floodlit night stadium on the broadcast camera, side on: two light towers with bloom and beams, a crowd drawn seat by seat in three tiers, LED boards, eight lanes of tartan with hurdles in every lane, the runner's lane lit. Captain Joulz in lane 6 at about 10 % of the screen's width, on his marks; "SET" a small pill on the track. The two pads (shoe, LEFT / RIGHT) on the near apron, the one to tap first glowing gold, with one small hint line. |
| `03-new-race` | Racing in rhythm: the crowd streaks past, speed lines behind him, the next hurdle's take-off window a gold glow on his lane, the slim HUD (metres, hurdles, an eight-step beat meter all green), the next pad lit and the pressed one sunk. The race clock is the header's big figure. |
| `04-new-hurdle` | Over a hurdle: the swipe up's trail on the pad, him in the air, the hurdle's bar gold, "CLEAR" small. |
| `05-new-stumble` | A stumble: he pitches forward in a puff of tartan, the beat meter's last step red, "STUMBLE" small and red, the pads dim while he finds his feet. |
| `06-win-1-dip` | **Win**: the dip at the line through the tape, which breaks; flashes go off in the stand; "DIP!" small. |
| `07-win-2-photo-finish` | The photo finish on the stadium's video board (a slit-camera picture of his dip on the red line, the time, "10 CLEAN HURDLES"), him celebrating in his lane below. |
| `08-win-3-run-banked` | A small RUN BANKED pill above the pads; the header turns from the time to the score. |
| `09-loss-1-buzzer` | **Loss** (the buzzer at 82 m): he pulls up, the track ahead dims, his lane shows the green trail of the metres run in rhythm (what the credit counts) and grey where he was off the beat; "TIME · 18 M SHORT" small and red; the video board shows 82 m and 64 m in rhythm. |
| `10-loss-2-run-banked` | Then RUN BANKED, the header showing the score. |
| `11-today-reveal` | Today's reveal: four numbers and the 10 m split bars. |
| `12-reveal-win` | The reveal as a picture of the run: the score, one line, then "YOUR RACE": the 100 m a lane long, the rhythm trail, each hurdle white (cleared) or red (knocked), stumbles as red ticks, Captain Joulz at the line; then each 10 m as bars in the key's colours and the numbers. |
| `13-reveal-loss` | The same after the buzzer: grey stretches off the beat, two red hurdles, three stumbles, the track past 82 m dimmed, the splits stopping at 80 m. |

## Notes for the second half

- Display only; no stamp. The reveal's picture needs where each stumble and off-beat stretch fell: the server's replay
  can store them in the breakdown (nothing trusted from the phone).
- Later, not drawn (as agreed for the first half): ghosts of the other runners in a room's lanes and the 16-lane TV
  view. The eight lanes are drawn empty for them.

## Round 3: the dip at the line (Joe, 14 Dec 2026 02:43)

A rule added inside `sprintRev` 1 (never dealt, so no new stamp): a swipe down from either pad in the last 3 m takes up
to 0.5 s off the race time, all of it inside the last metre. Redrawn here: **Win · the dip** (the last 3 m of his lane
glow gold, the right pad shows the swipe-down trail, he dips 0.6 m out with the tape still whole, "DIP −0.5 s" as a
small juice word), the photo finish and RUN BANKED boards ("DIP −0.5 S" under the time, which already has it off), and
**Reveal · finish** (the line and the numbers list the dip; the picture lights the last 3 m and marks the dip with a gold
notch under the lane). Everything else is as signed off.

## Round 4: a 0.5 s dip, and one colour each in the reveal (Joe, 14 Dec 2026 03:00)

The dip now saves up to 0.5 s (the rule in `src/`, still `sprintRev` 1; every level's speed "full" time moved 0.5 s
faster), so the juice word, the photo-finish board and the reveal read −0.5 s. The reveal uses one colour each for
in rhythm (green), off the beat (grey), a stumble or knocked hurdle (red) and the dip (gold), in its key, the YOUR RACE
strip and the 10 m bars: each bar takes the colour of how that stretch was run, and the dip is marked on the last bar,
the one holding the dip (no longer a gold "quickest" bar at 80 m). Cleared hurdles stand white. The loss frame's
in-world rhythm trail takes the same green.
