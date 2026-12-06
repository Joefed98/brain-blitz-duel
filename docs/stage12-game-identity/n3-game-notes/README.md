# Stage 12 N3: Roofbound, Coral Pop, Gemstone, Iron Wall and the Apex car (5 Dec 2026)

From Joe's game notes (plan row N3, questions 11 and 12). Display only: no stamps, no change to any sim, score, grade,
deal or stored result.

| Game | Change |
|---|---|
| Roofbound | No faint star lines on the live revisions (flipRev 11+ deals no stars; the trails were a guide only). Captain Joulz runs the eight frames of A1's rig (`public/identity/captain-rig/run.webp`, `src/lib/arcade/captainRunSheet.ts`) inside the runner's collision box (24 × 28 px, feet on its floor), a frame every 4 ticks, the stride's mid frame in a flip, frame 0 under reduced motion. Until the sheet loads, and in Bun checks, the code figure draws as before. art-check proves the sheet's hash, every frame's figure inside `CAPTAIN_RUN_BOX` and the placement inside the box. |
| Coral Pop | The bubbles re-rendered brighter (`strategy_art.py`): key 260 → 320, top fill 60 → 80, the window and rim softboxes (taken out by C2.3 on 22 Nov) back at about two thirds of their 15 Nov strength, the coat glossier (0.2 at 0.5 → 0.6 at 0.1) so the window reads as a crescent; the body stays satin. Hashes, intro still and tile re-exported. |
| Gemstone | Sharper: the settled board's layer is painted at the canvas's own scale (up to 3×, a phone's world scale × SIX_ZOOM × pixel ratio) and copied 1:1, where it was a 2× layer stretched every frame; its sockets are painted into it directly; facet edges crisper. A cleaner grid: one fine hairline between cells in place of the 2 px dark groove and its highlight. |
| Iron Wall | A long breached, crenellated wall and a line of ruined forts (keep, towers, a breach, arrow slits) on the skyline, and low dunes on the far field either side of the road, in all three settings, every one clear of the road at its own depth and of the vanishing point. Fixed patterns in world x, so the scene past the world carries them on. |

## The Apex car: a question for Joe

The plan assumed Apex's car was still drawn in code. It isn't: since the Sports overhaul it is a Blender render
(`docs/design/game-art/sports/render_sports.py`, seven yaws, each with a braking copy and a paint mask, in
`public/sports/racing/`), drawn by `drawRacingCarSprite` exactly on the car's box (its width the collision width, its
lowest pixel on the contact line), with C4.8's flatter finish live since 22 Nov. So the plan's "the Apex car as a Blender
sprite sheet on the car's box" already holds in the app, and this PR changes nothing in Apex.

The painted code car is still drawn in two places: in Bun checks (where no image loads), and on a phone for the moment
before the images arrive. `skins-default-check` pins that painted car (`skins-default-frames-overhaul.json`). The new
fixture the plan describes would only come from replacing it. The choices:

1. **Leave it** (recommended). Nothing changes and there's no new fixture.
2. **One sheet.** Pack the 21 files into one sheet (`scripts/apex-car/apex_car.py`), so the car arrives in one request
   and the painted car is seen less often. Nothing on screen changes and there's no new fixture.
3. **The painted car redrawn to match the render.** This changes pinned frames, so it needs a new
   `skins-default-frames-apex-car.json` beside the old one. Joe would see the exact check lines before approving.

## Pictures

`sheets/n3-375x667.webp`, `sheets/n3-390x844.webp`: each game's play screen before and after, with the changed part
shown again larger (`python3 -I scripts/audit/n3-sheets.py <capture dir> <out dir>`; frames from
`scripts/shots/capture.ts --phases=play`, before taken in a worktree of main at 3dbe2338d).
