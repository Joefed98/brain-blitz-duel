# Frame rate of every arcade game (24 Dec 2026)

**This is a browser on a server, not a phone.** The numbers rank the games against each other; they don't promise what
any phone will show. The server has no graphics chip, so Chromium paints every canvas in software. That makes large
layers look dearer than they are on a phone and makes the 3D views look very slow. No phone was tested here.

Measured on the batch at `8a7ade251` (later merges that changed a game's drawing are listed below).

## What was found

1. **The slowest phones never stepped down.** The rule in `src/lib/fx/lowEnd.ts` throws out every frame whose work is over
   100 ms, as a stall. A phone where every frame takes that long therefore has no frames left to judge, and stays at full
   effects, in 3D. Fixed here. In 33 of the 42 step-down runs below nothing stepped down, and in every one of those the
   frames were over 100 ms. When frames took 20 to 100 ms the rule worked, usually 2 to 6 s after the slow-down.
2. **Apex, Downhill and Slipstream paint their whole world two or three times a frame.** Only a strip under the world
   shows round it on a phone, but the whole view was painted again for it, and then once more by the layer's own timer.
3. **Wavefront, Tempo, Rally, Spacewalk and Fission share one costly step**: two layers of light stretched over the whole
   canvas each frame, about half to nearly all of what they paint.
4. **The switch from 3D to 2D jumps in five of the 13 games**: Crazy Golf, Cue Ball, Downhill, Apex and Slipstream. In Roofbound
   and Vertigo the view holds, but the scenery and light change.
5. **Memory:** over ten rounds the page's own data grows by 1 to 4 MB in every one of the 48 games and 17 3D views; none runs away.
   Only Gold Rush keeps growing outside that: the whole browser went from 399 to 716 MB over 25 rounds. See the end.

## What was changed

The tables further down are the state before these changes. One commit a game; the shared light and the step-down are one each.

| Game | Painting ms a frame | 1x mean ms | 4x mean ms | 6x mean ms |
|---|---|---|---|---|
| Apex | 166 → 26 | 31 → 26 | 164 → 126 | 218 → 173 |
| Downhill | 398 → 19 | 20 → 17 | 99 → 63 | 154 → 99 |
| Slipstream | 158 → 15 | 20 → 17 | 78 → 61 | 132 → 87 |
| Puck Rush | 78 → 2 | 19 → 17 | 94 → 19 | 146 → 32 |
| Wavefront | 19 → 15 | 24 → 18 | 120 → 87 | 196 → 148 |
| Tempo | 13 → 8 | 18 → 17 | 80 → 50 | 135 → 92 |
| Rally | 11 → 7 | 17 → 17 | 68 → 53 | 104 → 76 |
| Spacewalk | 11 → 8 | 18 → 17 | 70 → 49 | 124 → 93 |
| Fission | n/a | 17 → 17 | 62 → 40 | n/a |
| Moon Climb | 22 → 16 | 18 → 17 | 102 → 87 | 180 → 155 |

- **Apex, Downhill, Slipstream**: only the strip that shows is painted, once a frame. In 3D, Downhill and Slipstream no longer
  paint a 2D scene that the 3D picture then covers: 3D mean at 4x, Downhill 277 → 237 ms, Slipstream 176 → 165.
- **Puck Rush** (the older look only, see below): the hall and the table are one kept picture until something in them changes.
- **Wavefront, Tempo, Rally, Spacewalk, Fission**: the two layers of light are joined small and stretched once. This is one
  shared step, so it is one commit.
- **Moon Climb**: the moon's two widest lights are one picture.
- **Curl Champ and Hover**: less painting (26 → 10 ms and 20 → 16 ms), but their frame times moved less than their own noise.
- **The step-down** (`lowEnd.ts`, every game): 3 seconds of mostly long frames, end to end, now counts as a slow phone. One stall,
  or stalls with quick frames between them, still doesn't.

Before and after were timed back to back in the same way, so the "before" here can differ a little from the ranking.

**Looks.** Each changed game was stepped through its recorded run on a fixed clock, before and after, and the screens compared
at two moments at full effects. Curl Champ, Downhill and Hover are the same to the pixel. The others differ by rounding: at most 8
of 255 levels on the five sharing the light, 4 or 5 on Apex, 2 on Moon Climb, 14 on a few edge pixels of Slipstream's strip, and
28 on 0.02 % of Puck Rush's pixels, along the edges of the table. One picture differs on purpose: in 3D, Slipstream's strip under the
world could show a flat tan block until the next frame, and now keeps the track. Nothing moved, so the art stays where it was against the collision bounds. No sim was touched.

**Tried and taken out.** High Rise (painting the moving sky straight on) and Vertigo (leaving hidden road pieces out of the strip,
and the clear middle out of the vignette) gained nothing that could be told from noise.

### Eight games were rebuilt while this ran

#867 joined the batch after the ranking was made. It gives Roofbound, Vertigo, Orbit and Iron Wall new looks and 3D views, so
they were measured again on the merged branch. **Roofbound and Vertigo are now the slowest two games in 2D.** The tables further
down still show their old looks.

| Game | Painting ms a frame | 1x mean ms | 4x mean ms | 6x mean ms | Worst at 6x | 4x after stepping down | 6x after stepping down |
|---|---|---|---|---|---|---|---|
| Roofbound 2D | 35 | 32 | 185 | 253 | 333 | 70 | 136 |
| Vertigo 2D | 35 | 34 | 137 | 196 | 283 | 84 | 91 |
| Orbit 2D | 14 | 18 | 90 | 132 | 183 | 24 | 38 |
| Iron Wall 2D | 5 | 17 | 23 | 34 | 83 | 17 | 26 |
| Roofbound 3D | – | 137 | 187 | 230 | 267 | 37 | 96 |
| Vertigo 3D | – | 122 | 167 | 205 | 267 | 53 | 134 |
| Orbit 3D | – | 61 | 114 | 149 | 200 | 29 | 41 |
| Iron Wall 3D | – | 30 | 52 | 63 | 83 | 18 | 20 |

All eight views now step down, the first step 1.6 to 6.2 s after the slow-down. All four also carry a guard of
their own (`slowFrames.ts`) that can leave 3D sooner; Orbit left it at once.

- **Roofbound** lays the cave as about 530 picture strips a frame: rock in bands, and rows of spikes over one another. Nothing is
  painted twice, so making it cheaper means fewer rows of spikes, which would show. That is a choice about the look.
- **Vertigo** fills about 250 leaning pieces of road, each with its own stone pattern, over a sky, valley and islands that all move.
- **The switch from 3D to 2D** is clean in Orbit and Iron Wall. Vertigo and Roofbound keep the same view, but the scenery and the
  light visibly change. The game ran on for 17 to 41 ticks between each pair of pictures.

![Roofbound, Vertigo, Orbit, Iron Wall](switch-3.jpg)

#862 followed with new looks and 3D views for Flightpath, Swish, Ringer and Puck Rush. In 2D all four are among the light games.
Painting them in 3D is heavy here, as it is for every 3D view on a server with no graphics chip.

| Game | Painting ms a frame | 1x mean ms | 4x mean ms | 6x mean ms | Worst at 6x | 4x after stepping down | 6x after stepping down |
|---|---|---|---|---|---|---|---|
| Flightpath 2D | 5 | 17 | 37 | 63 | 133 | 17 | 17 |
| Swish 2D | 6 | 17 | 29 | 51 | 150 | 17 | 17 |
| Ringer 2D | 11 | 17 | 50 | 88 | 150 | 18 | 19 |
| Puck Rush 2D | 3 | 17 | 21 | 40 | 67 | 17 | 17 |
| Flightpath 3D | – | 69 | 86 | 97 | 117 | 17 | 18 |
| Swish 3D | – | 111 | 135 | 151 | 217 | 17 | 17 |
| Ringer 3D | – | 197 | 220 | 245 | 300 | 17 | 18 |
| Puck Rush 3D | – | 174 | 196 | 215 | 250 | 17 | 17 |

The Puck Rush saving above was made on the look that #862 replaces, so it now helps only rounds drawn in the older look.
The switch from 3D to 2D is clean in all four: same view, small changes of light.

![Flightpath, Swish, Ringer, Puck Rush](switch-4.jpg)

#918 then polished five arcade pictures. Timed again, 4x and 6x mean ms: Tilt 2D 62 and 104 → 75 and 117, Rainbow Bridge 17 and 25 →
24 and 42, Coral Pop 19 and 35 → 23 and 45. Outpost, Gemstone and Tilt 3D moved less than their noise. All still hold 60 at full
speed, or close to it in Tilt.

### The step-down, before and after

When each step came after the CPU was slowed, and the mean frame 6 seconds later. Nothing here is "never" any more. The game
changes above are included.

| Game | CPU | Steps before | Steps after | Mean ms before | Mean ms after |
|---|---|---|---|---|---|
| Crazy Golf 3D | 4x | never | 2.2 s, 9.7 s | 102 | 56 |
| Crazy Golf 3D | 6x | never | 2.3 s, 6.0 s | 114 | 29 |
| Tilt 3D | 4x | 1.4 s, 4.5 s | 2.5 s, 5.6 s | 19 | 17 |
| Tilt 3D | 6x | never | 2.5 s, 5.6 s | 95 | 24 |
| Cue Ball 3D | 4x | 3.3 s | 2.6 s | 18 | 17 |
| Cue Ball 3D | 6x | never | 2.6 s, 5.7 s | 102 | 17 |
| Downhill 3D | 4x | never | 0.5 s, 3.6 s | 280 | 40 |
| Downhill 3D | 6x | never | 0.3 s, 3.4 s | 333 | 56 |
| Top Bins 3D | 4x | never | 2.3 s, 5.4 s | 92 | 20 |
| Top Bins 3D | 6x | never | 2.3 s, 5.4 s | 116 | 28 |
| Apex 3D | 4x | never | -0.1 s, 3.0 s | 567 | 26 |
| Apex 3D | 6x | never | -0.1 s, 2.9 s | 671 | 44 |
| Slipstream 3D | 4x | never | 1.5 s, 4.6 s | 197 | 31 |
| Slipstream 3D | 6x | never | 1.6 s, 4.7 s | 228 | 44 |
| Curl Champ 3D | 4x | never | 2.7 s, 5.8 s | 176 | 24 |
| Curl Champ 3D | 6x | never | 2.8 s, 5.9 s | 194 | 34 |
| Home Run 3D | 4x | never | 2.2 s | 250 | 17 |
| Home Run 3D | 6x | never | 2.1 s | 242 | 17 |
| Apex 2D | 4x | never | 3.0 s, 6.1 s | 176 | 30 |
| Apex 2D | 6x | never | 3.1 s, 6.3 s | 258 | 55 |
| Roofbound 2D | 4x | never | 3.0 s, 7.2 s | 129 | 70 |
| Roofbound 2D | 6x | never | 3.1 s, 7.4 s | 212 | 119 |
| Vertigo 2D | 4x | never | 3.0 s, 6.0 s | 140 | 44 |
| Vertigo 2D | 6x | never | 2.9 s, 6.0 s | 176 | 56 |
| Moon Climb 2D | 4x | never | 2.1 s, 5.2 s | 118 | 18 |
| Moon Climb 2D | 6x | never | 3.2 s, 6.3 s | 153 | 30 |
| Wavefront 2D | 4x | 5.3 s, 9.3 s | 2.0 s, 9.5 s | 19 | 17 |
| Wavefront 2D | 6x | never | 3.2 s, 6.3 s | 162 | 54 |
| Downhill 2D | 4x | never | 2.0 s, 5.1 s | 115 | 37 |
| Downhill 2D | 6x | never | 3.1 s, 6.3 s | 183 | 65 |
| Puck Rush 2D | 4x | 2.6 s, 5.7 s | 10.7 s | 29 | 18 |
| Puck Rush 2D | 6x | never | 2.0 s, 6.8 s | 217 | 17 |
| Hover 2D | 4x | 2.0 s | 2.1 s | 17 | 17 |
| Hover 2D | 6x | never | 3.1 s, 6.2 s | 127 | 29 |
| Curl Champ 2D | 4x | 2.2 s, 5.3 s | 2.1 s, 5.2 s | 24 | 22 |
| Curl Champ 2D | 6x | 9.6 s | 2.1 s, 5.4 s | 62 | 28 |
| High Rise 2D | 4x | 2.8 s, 5.8 s | 3.0 s, 6.1 s | 39 | 30 |
| High Rise 2D | 6x | never | 3.1 s, 6.2 s | 164 | 45 |
| Slipstream 2D | 4x | never | 2.0 s, 5.1 s | 135 | 35 |
| Slipstream 2D | 6x | never | 3.0 s, 6.1 s | 137 | 59 |
| Swerve 2D | 4x | 2.2 s, 5.2 s | 2.1 s, 5.1 s | 22 | 21 |
| Swerve 2D | 6x | never | 3.2 s, 6.4 s | 116 | 33 |

On Crazy Golf the switch itself holds one frame for about a second at 4x and 6x.

## How it was measured

`scripts/frame-rate.ts`, on a production-style build (`scripts/frame-rate-build.sh`). It opens Practice at 390x844 at twice
the pixel density, deals the recorded round, and plays its recorded inputs. Each game is timed at full speed, then with
the CPU slowed 4x (a stand-in for a mid-range phone) and 6x (a cheap one), at three places in the run.

- **Mean / worst / dropped**: the gap between frames in ms, the longest gap, and the share of 60-a-second frames missed.
  At 1x, 17 ms is a full 60 frames a second.
- **Script**: ms of the game's own code a frame at 1x. **Painting**: ms of drawing a frame, measured call by call for the
  games that needed a cause. Timing each call adds a cost to it, so games with many small calls read high (Downhill, Apex).
- Two games were timed at once, on separate cores. The full-effects setting was pinned, so these are the costs before any
  step-down.
- Not exact: a repeat moves a game by about 10 %, more for the 3D views. Neighbours in the table are not reliably in order.
- Circuit Duel is timed nearer the start of its run than the others, because its recorded taps can't be fast-forwarded.
- CPU slowing doesn't slow the software 3D drawing, which runs in another process. Read the 3D table by script, draw calls
  and triangles, not by its frame times.

## Every game, 2D, worst first

Ordered by the 4x and 6x means added together. The nine games with a 3D view are here as their 2D fallback.

| # | Game | 1x mean / worst / dropped | 4x mean / worst / dropped | 6x mean / worst / dropped | Script ms | Painting ms |
|---|---|---|---|---|---|---|
| 1 | Apex (`racing`) | 30 / 50 / 45 % | 164 / 233 / 90 % | 271 / 383 / 94 % | 14.5 | 166 |
| 2 | Vertigo (`vertigo`) | 24 / 34 / 30 % | 122 / 167 / 86 % | 221 / 317 / 92 % | 2.4 | 40 |
| 3 | Roofbound (`flip`) | 27 / 50 / 38 % | 122 / 200 / 86 % | 192 / 267 / 91 % | 16.2 | 32 |
| 4 | Moon Climb (`ricochet`) | 21 / 33 / 20 % | 113 / 167 / 85 % | 179 / 300 / 91 % | 1.7 | 22 |
| 5 | Downhill (`downhill`) | 21 / 33 / 22 % | 106 / 167 / 84 % | 163 / 200 / 90 % | 5.8 | 398 |
| 6 | Wavefront (`wavefront`) | 22 / 50 / 23 % | 92 / 117 / 82 % | 167 / 267 / 90 % | 1.4 | 19 |
| 7 | Puck Rush (`puckrush`) | 19 / 33 / 13 % | 98 / 133 / 83 % | 155 / 217 / 89 % | 0.9 | 78 |
| 8 | Hover (`hover`) | 19 / 33 / 13 % | 75 / 117 / 78 % | 149 / 267 / 89 % | 0.8 | 21 |
| 9 | Curl Champ (`curling`) | 20 / 33 / 18 % | 114 / 167 / 85 % | 109 / 300 / 85 % | 1.2 | 26 |
| 10 | High Rise (`skyline`) | 19 / 33 / 12 % | 85 / 167 / 80 % | 135 / 200 / 88 % | 9.2 | 18 |
| 11 | Slipstream (`slipstream`) | 19 / 34 / 11 % | 80 / 100 / 79 % | 111 / 183 / 85 % | 5.1 | 158 |
| 12 | Swerve (`swerve`) | 17 / 33 / 3 % | 62 / 117 / 73 % | 116 / 283 / 86 % | 1.1 | 16 |
| 13 | Five Hands (`fivehands`) | 17 / 33 / 1 % | 56 / 100 / 70 % | 111 / 250 / 85 % | 3.3 | |
| 14 | Tilt (`tilt`) | 17 / 50 / 2 % | 62 / 83 / 73 % | 104 / 133 / 84 % | 1.2 | 14 |
| 15 | Tempo (`beat`) | 17 / 17 / 0 % | 66 / 100 / 75 % | 98 / 133 / 83 % | 1.6 | 13 |
| 16 | Ringer (`alleyroll`) | 17 / 17 / 0 % | 54 / 117 / 69 % | 102 / 183 / 84 % | 0.9 | |
| 17 | Breaker (`breaker`) | 17 / 33 / 0 % | 54 / 133 / 69 % | 101 / 183 / 83 % | 0.8 | 12 |
| 18 | Spacewalk (`cross`) | 17 / 33 / 1 % | 61 / 83 / 73 % | 93 / 117 / 82 % | 1.8 | 11 |
| 19 | Rally (`rally`) | 18 / 33 / 5 % | 61 / 83 / 73 % | 91 / 133 / 82 % | 1.5 | 11 |
| 20 | Fission (`burst`) | 17 / 17 / 0 % | 56 / 67 / 70 % | 95 / 100 / 82 % | 0.9 | |
| 21 | The Divide (`divide`) | 17 / 17 / 0 % | 51 / 83 / 67 % | 90 / 117 / 82 % | 0.6 | |
| 22 | The Reactor (`reactor`) | 17 / 17 / 0 % | 56 / 83 / 70 % | 82 / 150 / 80 % | 0.9 | |
| 23 | Charge & Bank (`chargebank`) | 17 / 17 / 0 % | 52 / 83 / 68 % | 85 / 133 / 80 % | 1.6 | |
| 24 | Orbit (`orbit`) | 17 / 17 / 0 % | 52 / 133 / 68 % | 84 / 217 / 80 % | 1.4 | |
| 25 | Outpost (`outpost`) | 17 / 17 / 0 % | 50 / 83 / 67 % | 83 / 133 / 80 % | 0.9 | |
| 26 | Night Shift (`nightshift`) | 17 / 17 / 0 % | 51 / 67 / 67 % | 81 / 167 / 79 % | 0.6 | |
| 27 | Rummy Rush (`rummy`) | 17 / 17 / 0 % | 59 / 83 / 72 % | 72 / 100 / 77 % | 0.6 | |
| 28 | Summit (`tripeaks`) | 17 / 50 / 1 % | 48 / 117 / 66 % | 73 / 150 / 77 % | 2.1 | |
| 29 | Top Bins (`freekick`) | 17 / 17 / 0 % | 41 / 67 / 59 % | 80 / 117 / 79 % | 1.7 | |
| 30 | Flightpath (`bullseye`) | 17 / 17 / 0 % | 47 / 83 / 64 % | 68 / 117 / 75 % | 0.6 | |
| 31 | Blockzone (`blockfall`) | 17 / 17 / 0 % | 52 / 117 / 68 % | 58 / 133 / 71 % | 0.6 | |
| 32 | Crazy Golf (`minigolf`) | 18 / 333 / 9 % | 51 / 83 / 67 % | 59 / 100 / 72 % | 2.1 | |
| 33 | Circuit Duel (`circuit`) | 17 / 17 / 0 % | 41 / 83 / 59 % | 62 / 100 / 73 % | 1.1 | |
| 34 | Pinball (`pinball`) | 17 / 17 / 0 % | 36 / 67 / 54 % | 64 / 117 / 74 % | 0.7 | |
| 35 | Free Cell (`freecell`) | 17 / 17 / 0 % | 36 / 67 / 54 % | 60 / 117 / 72 % | 0.9 | |
| 36 | Swish (`bintoss`) | 17 / 17 / 0 % | 35 / 67 / 52 % | 52 / 83 / 68 % | 0.6 | |
| 37 | Cue Ball (`pool`) | 17 / 17 / 0 % | 31 / 50 / 46 % | 56 / 100 / 70 % | 0.7 | |
| 38 | The Storm (`storm`) | 17 / 17 / 0 % | 25 / 67 / 33 % | 61 / 167 / 72 % | 0.7 | |
| 39 | Gold Rush (`goldrush`) | 17 / 17 / 0 % | 30 / 67 / 44 % | 44 / 100 / 62 % | 1.0 | |
| 40 | Grappler (`swing`) | 17 / 17 / 0 % | 26 / 50 / 34 % | 46 / 83 / 64 % | 0.7 | |
| 41 | Meteor (`snake`) | 17 / 17 / 0 % | 27 / 50 / 38 % | 43 / 83 / 62 % | 0.7 | |
| 42 | Touchdown (`touchdown`) | 17 / 17 / 0 % | 22 / 33 / 24 % | 33 / 67 / 50 % | 0.7 | |
| 43 | Mahjong Solitaire (`mahjong`) | 17 / 17 / 0 % | 20 / 67 / 17 % | 34 / 167 / 52 % | 0.5 | |
| 44 | Coral Pop (`bubble`) | 17 / 17 / 0 % | 19 / 83 / 12 % | 35 / 100 / 52 % | 0.4 | |
| 45 | Home Run (`homerun`) | 17 / 17 / 0 % | 19 / 50 / 10 % | 33 / 83 / 50 % | 0.5 | |
| 46 | Gemstone (`matchup`) | 17 / 17 / 0 % | 19 / 83 / 12 % | 27 / 83 / 39 % | 0.5 | |
| 47 | Iron Wall (`bastion`) | 17 / 17 / 0 % | 17 / 17 / 0 % | 25 / 50 / 34 % | 0.5 | |
| 48 | Rainbow Bridge (`inkbridge`) | 17 / 17 / 0 % | 17 / 33 / 1 % | 25 / 50 / 33 % | 0.3 | |

## The nine 3D views, worst first

| # | Game | 1x mean / worst / dropped | 4x mean / worst / dropped | 6x mean / worst / dropped | Script ms | Draw calls | Triangles |
|---|---|---|---|---|---|---|---|
| 1 | Downhill (`downhill`) | 212 / 283 / 92 % | 262 / 300 / 94 % | 315 / 350 / 95 % | 199.6 | 435 | 259k |
| 2 | Apex (`racing`) | 396 / 450 / 96 % | 571 / 633 / 97 % | n/a | 20.0 | 193 | 33k |
| 3 | Home Run (`homerun`) | 198 / 217 / 92 % | 219 / 234 / 92 % | 248 / 300 / 93 % | 1.5 | 56 | 41k |
| 4 | Slipstream (`slipstream`) | 117 / 150 / 86 % | 154 / 183 / 89 % | 199 / 250 / 92 % | 105.0 | 318 | 582k |
| 5 | Curl Champ (`curling`) | 126 / 150 / 87 % | 142 / 183 / 88 % | 164 / 217 / 90 % | 1.7 | 33 | 52k |
| 6 | Crazy Golf (`minigolf`) | 74 / 133 / 78 % | 108 / 317 / 85 % | 111 / 133 / 85 % | 5.1 | 126 | 84k |
| 7 | Top Bins (`freekick`) | 60 / 83 / 72 % | 99 / 150 / 83 % | 104 / 133 / 84 % | 5.1 | 161 | 29k |
| 8 | Cue Ball (`pool`) | 63 / 83 / 74 % | 80 / 100 / 79 % | 109 / 267 / 85 % | 1.9 | 99 | 29k |
| 9 | Tilt (`tilt`) | 59 / 83 / 72 % | 83 / 250 / 80 % | 88 / 100 / 81 % | 1.3 | 101 | 24k |

Apex 3D was measured separately and has no 6x figure. Downhill's 200 ms and Slipstream's 105 ms of script are mostly (138
and 82 ms) one call: copying the finished 3D picture into the strip under the world. Here the page waits for the software
drawing to finish; on a phone it is a copy on the graphics chip.

## Why the ten worst are slow (2D)

1. **Apex**: the whole world painted three times a frame: once on the stage (about 20 ms), and twice for the strip under it.
2. **Vertigo**: sky, sun glow and cloud sea as full-screen gradients turned with the camera, then 74 stars, soft clouds and
   the ball's shading, all new each frame because the camera never rests.
3. **Roofbound**: the cave is built from about 1,400 fills, 1,000 strokes and 390 new gradients a frame, then copied up to size.
4. **Moon Climb**: three very wide lights round the moon (8.9 of 22 ms), then the walls, sky and hills as large pictures.
5. **Downhill**: as Apex. The strip's copy draws every tree again (2,300 fills a frame).
6. **Wavefront**: the two stretched layers of light (9.6 of 19 ms), then the nebula picture (3.7).
7. **Puck Rush**: a table that never moves, painted new each frame: 524 air holes and two blurred glows.
8. **Hover**: two star sheets the size of the screen, almost all empty, each laid down twice as they slide (8 of 21 ms with the sky).
9. **Curl Champ**: while the camera follows a stone the hall and the sheet are painted new each frame, and the surround again on its own timer.
10. **High Rise**: while the camera climbs, the night sky is painted into a kept picture and copied straight out again, every frame.

## The step-down before the fix

The CPU was slowed during play at full speed, and the rule left to itself. "Work" is ms a frame just after the slow-down.

| Game | CPU | Work ms | Stepped down | 3D gone | Mean before | Mean after 6 s |
|---|---|---|---|---|---|---|
| Tilt 3D | 4x | 55 | level 1 at 1.4 s, level 2 at 4.5 s | 1.5 s | 46 | 19 |
| Tilt 3D | 6x | 119 | **never** | **never** | 100 | 95 |
| Crazy Golf 3D | 4x | 118 | **never** | **never** | 104 | 102 |
| Crazy Golf 3D | 6x | 147 | **never** | **never** | 101 | 114 |
| Cue Ball 3D | 4x | 103 | level 1 at 3.3 s | 3.5 s | 89 | 18 |
| Cue Ball 3D | 6x | 145 | **never** | **never** | 127 | 102 |
| Downhill 3D | 4x | 301 | **never** | **never** | 292 | 280 |
| Downhill 3D | 6x | 338 | **never** | **never** | 328 | 333 |
| Top Bins 3D | 4x | 115 | **never** | **never** | 100 | 92 |
| Top Bins 3D | 6x | 131 | **never** | **never** | 112 | 116 |
| Apex 3D | 4x | 607 | **never** | **never** | 578 | 567 |
| Apex 3D | 6x | 759 | **never** | **never** | 700 | 671 |
| Slipstream 3D | 4x | 194 | **never** | **never** | 176 | 197 |
| Slipstream 3D | 6x | 243 | **never** | **never** | 226 | 228 |
| Curl Champ 3D | 4x | 229 | **never** | **never** | 183 | 176 |
| Curl Champ 3D | 6x | 272 | **never** | **never** | 218 | 194 |
| Home Run 3D | 4x | 263 | **never** | **never** | 242 | 250 |
| Home Run 3D | 6x | 281 | **never** | **never** | 257 | 242 |
| Roofbound 2D | 4x | 151 | **never** | – | 137 | 129 |
| Roofbound 2D | 6x | 216 | **never** | – | 197 | 212 |
| Apex 2D | 4x | 191 | **never** | – | 176 | 176 |
| Apex 2D | 6x | 276 | **never** | – | 246 | 258 |
| Moon Climb 2D | 4x | 126 | **never** | – | 111 | 118 |
| Moon Climb 2D | 6x | 163 | **never** | – | 145 | 153 |
| Vertigo 2D | 4x | 157 | **never** | – | 140 | 140 |
| Vertigo 2D | 6x | 204 | **never** | – | 180 | 176 |
| Wavefront 2D | 4x | 101 | level 1 at 5.3 s, level 2 at 9.3 s | – | 87 | 19 |
| Wavefront 2D | 6x | 160 | **never** | – | 144 | 162 |
| Downhill 2D | 4x | 130 | **never** | – | 119 | 115 |
| Downhill 2D | 6x | 210 | **never** | – | 190 | 183 |
| Hover 2D | 4x | 80 | level 1 at 2.0 s | – | 70 | 17 |
| Hover 2D | 6x | 162 | **never** | – | 145 | 127 |
| Puck Rush 2D | 4x | 91 | level 1 at 2.6 s, level 2 at 5.7 s | – | 81 | 29 |
| Puck Rush 2D | 6x | 199 | **never** | – | 180 | 217 |
| Curl Champ 2D | 4x | 50 | level 1 at 2.2 s, level 2 at 5.3 s | – | 38 | 24 |
| Curl Champ 2D | 6x | 107 | level 1 at 9.6 s | – | 83 | 62 |
| High Rise 2D | 4x | 101 | level 1 at 2.8 s, level 2 at 5.8 s | – | 89 | 39 |
| High Rise 2D | 6x | 175 | **never** | – | 161 | 164 |
| Slipstream 2D | 4x | 103 | **never** | – | 90 | 135 |
| Slipstream 2D | 6x | 188 | **never** | – | 167 | 137 |
| Swerve 2D | 4x | 73 | level 1 at 2.2 s, level 2 at 5.2 s | – | 59 | 22 |
| Swerve 2D | 6x | 139 | **never** | – | 119 | 116 |

### Does the switch show?

One recorded moment in each game, held still, pictured in 3D (top) and just after the switch (bottom, about 12 ticks on).

![Tilt, Crazy Golf, Cue Ball, Downhill, Top Bins](switch-1.jpg)
![Apex, Slipstream, Curl Champ, Home Run](switch-2.jpg)

- **Clean:** Tilt, Home Run and Curl Champ keep the same view, size and places. Only the shading changes.
- **Small:** Top Bins keeps the camera and the goal; the players change drawing style.
- **Visible jump:** Crazy Golf goes from a camera behind the ball to a plan of the whole hole. Cue Ball goes from a close
  camera to the whole table. Downhill goes from day to night. Apex and Slipstream change camera and lighting.
- There is no fade: one frame is 3D and the next is 2D. The sim, the score and the inputs carry on unchanged.

Making these five match means changing one of the two looks, or choosing when to switch, so nothing was changed here. The
open look builds redo Downhill, Apex, Slipstream and Top Bins (#876).

## Memory over ten rounds

Ten rounds in a row in one page (65 games and views), read after a forced clean-up. "Heap" is the page's own data;
"process" is the whole browser, and moves with whatever it is caching.

| Game | Heap MB, round 1 → 10 | Process MB, round 1 → 10 | Page nodes |
|---|---|---|---|
| Home Run 3D | 33.0 → 37.0 | 448 → 473 | 896 → 894 |
| Crazy Golf 3D | 34.1 → 37.8 | 446 → 461 | 1087 → 1071 |
| Downhill 3D | 32.3 → 35.9 | 430 → 478 | 807 → 817 |
| Vertigo 3D | 33.8 → 37.4 | 476 → 513 | 810 → 806 |
| Tilt 3D | 33.2 → 36.7 | 430 → 490 | 991 → 952 |
| Cue Ball 3D | 32.3 → 35.8 | 422 → 445 | 886 → 989 |
| Roofbound 3D | 32.8 → 36.2 | 559 → 591 | 944 → 942 |
| Slipstream 3D | 35.3 → 38.6 | 481 → 555 | 805 → 797 |
| Vertigo 2D | 31.0 → 34.3 | 448 → 466 | 798 → 809 |
| Top Bins 3D | 31.6 → 34.9 | 415 → 434 | 1005 → 963 |
| Curl Champ 3D | 33.1 → 36.4 | 460 → 521 | 856 → 859 |
| Iron Wall 3D | 32.5 → 35.8 | 446 → 481 | 813 → 813 |
| Cue Ball 2D | 29.5 → 32.7 | 391 → 406 | 879 → 960 |
| Flightpath 3D | 32.2 → 35.4 | 479 → 477 | 803 → 803 |
| The Reactor 2D | 29.5 → 32.6 | 389 → 401 | 787 → 783 |
| Crazy Golf 2D | 30.0 → 33.1 | 414 → 423 | 904 → 894 |
| Gold Rush 2D | 30.0 → 33.1 | 403 → 580 | 814 → 1118 |
| Orbit 3D | 33.3 → 36.4 | 485 → 517 | 944 → 945 |
| Puck Rush 3D | 32.6 → 35.7 | 437 → 475 | 807 → 807 |
| Hover 2D | 30.0 → 33.1 | 538 → 482 | 809 → 863 |
| Wavefront 2D | 30.3 → 33.4 | 393 → 405 | 788 → 812 |
| Tilt 2D | 30.1 → 33.1 | 400 → 446 | 852 → 817 |
| Top Bins 2D | 29.5 → 32.5 | 471 → 402 | 974 → 942 |
| Free Cell 2D | 29.5 → 32.5 | 427 → 459 | 842 → 842 |
| Swish 3D | 32.9 → 35.9 | 446 → 476 | 816 → 816 |
| Charge & Bank 2D | 29.3 → 32.3 | 412 → 450 | 830 → 830 |
| Fission 2D | 29.3 → 32.2 | 410 → 409 | 760 → 779 |
| Orbit 2D | 30.7 → 33.6 | 474 → 511 | 952 → 951 |
| Gemstone 2D | 29.8 → 32.7 | 380 → 431 | 828 → 817 |
| Moon Climb 2D | 29.7 → 32.6 | 460 → 483 | 915 → 918 |
| Mahjong Solitaire 2D | 29.2 → 32.1 | 408 → 425 | 836 → 874 |
| Summit 2D | 29.7 → 32.6 | 446 → 498 | 818 → 820 |
| Home Run 2D | 29.8 → 32.7 | 437 → 454 | 878 → 924 |
| Grappler 2D | 30.0 → 32.9 | 449 → 468 | 947 → 938 |
| Curl Champ 2D | 30.4 → 33.3 | 432 → 447 | 834 → 835 |
| Pinball 2D | 30.0 → 32.9 | 389 → 407 | 826 → 826 |
| The Storm 2D | 30.0 → 32.9 | 423 → 489 | 845 → 841 |
| Rally 2D | 29.9 → 32.7 | 398 → 430 | 967 → 1000 |
| Outpost 2D | 31.9 → 34.7 | 418 → 448 | 875 → 834 |
| Meteor 2D | 29.7 → 32.5 | 390 → 402 | 810 → 810 |
| Rainbow Bridge 2D | 30.3 → 33.1 | 395 → 444 | 825 → 858 |
| Circuit Duel 2D | 29.3 → 32.1 | 401 → 418 | 782 → 784 |
| Swerve 2D | 29.5 → 32.3 | 439 → 470 | 890 → 891 |
| Downhill 2D | 29.5 → 32.3 | 387 → 432 | 924 → 928 |
| Five Hands 2D | 29.6 → 32.4 | 454 → 464 | 823 → 824 |
| Roofbound 2D | 29.9 → 32.6 | 682 → 700 | 1011 → 1046 |
| Puck Rush 2D | 30.0 → 32.7 | 409 → 447 | 798 → 798 |
| Slipstream 2D | 29.4 → 32.1 | 401 → 418 | 851 → 803 |
| Night Shift 2D | 29.9 → 32.6 | 412 → 447 | 803 → 805 |
| Ringer 3D | 32.5 → 35.2 | 458 → 460 | 799 → 799 |
| Iron Wall 2D | 29.8 → 32.5 | 427 → 429 | 806 → 806 |
| The Divide 2D | 29.3 → 32.0 | 427 → 470 | 821 → 819 |
| Breaker 2D | 30.1 → 32.8 | 418 → 447 | 863 → 861 |
| High Rise 2D | 29.6 → 32.3 | 484 → 475 | 980 → 969 |
| Tempo 2D | 30.1 → 32.7 | 373 → 393 | 783 → 1083 |
| Coral Pop 2D | 29.5 → 32.1 | 399 → 474 | 842 → 803 |
| Touchdown 2D | 30.5 → 33.1 | 415 → 435 | 801 → 792 |
| Apex 3D | 33.1 → 35.7 | 451 → 469 | 980 → 921 |
| Swish 2D | 29.8 → 32.4 | 415 → 430 | 806 → 809 |
| Spacewalk 2D | 29.6 → 32.1 | 386 → 400 | 806 → 842 |
| Ringer 2D | 29.5 → 32.0 | 414 → 417 | 826 → 792 |
| Rummy Rush 2D | 29.2 → 31.7 | 411 → 514 | 810 → 810 |
| Flightpath 2D | 29.6 → 32.0 | 418 → 436 | 794 → 794 |
| Apex 2D | 30.5 → 32.8 | 427 → 438 | 987 → 901 |
| Blockzone 2D | 31.5 → 32.6 | 399 → 409 | 810 → 836 |

**Gold Rush was run again for 25 rounds** because its process kept climbing. The heap levels off at 34 MB, but the process goes from
399 to 716 MB and the page nodes from 785 to 1,507. A heap snapshot shows why. The router (`scrollRestoration` in `src/router.tsx`)
remembers every part of the page that has scrolled until the player changes page. Gold Rush's play area scrolls each round, so
every finished stage, canvases included, stays held. Leaving the page lets go of them. This is not changed here. Rummy
(+103 MB) and Coral Pop (+75 MB) also grew over ten rounds and were not traced.

The eight rebuilt games are measured in their new looks.
