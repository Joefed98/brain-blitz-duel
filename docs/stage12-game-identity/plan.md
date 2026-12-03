# Stage 12: the PR list (in order)

Every PR: a draft from main, a status note at the top (done, next, head), commit and push after each step, check-line
changes as before/after proposals for Joe (the O2–O4 pattern: a separate "check lines" proposal PR where an assertion
moves), every check listed by name with pass / fail / timeout. "Full suite" = needs the `ready-to-merge` label's
browser run (anything that changes a screen, a canvas or a sim); "no" = docs or scripts only. Days are one session's
working days, review rounds included.

## Lanes

The work runs in five lanes that don't touch the same files, so they can run side by side:

| Lane | PRs | Days |
|---|---|---|
| A, motifs and the identity kit, then the puzzles | 1, 2, 3, 8a, 8b, 13a, 13b, 14, 15a, 15b | 26.5 |
| B, arcade identity | 4, 5, 6, 7, 9, 10, 11, 12 | 21 |
| C, Overcharge | O5–O9 | 16.5 |
| D, tiles and Joe's game notes | T1–T4, N1–N6 | 24.5 |
| E, the art pass (part 2) | A1–A10 | 28.5 |

About 117 session-days in all; with the five lanes in parallel the longest lane (E, 28.5 days) sets it: about six weeks of calendar time, plus review rounds. Lane E
starts at once (it shares no files with part 1, and it must land before the beta); N3 waits for A2.

## Part 1: foundations

| # | PR | Includes | Main files | Checks | Full suite | Days |
|---|---|---|---|---|---|---|
| 1 | **Motifs: the system and the first 20** | Style B on a 24 grid, fills only; the build; `GameMotif` (size 16 / 20 / 24, tone = family; light pages take `--jz-motif-<family>`); the ten placements (score bug, round title, intro, reveal header, standings, round results, game page, share card, Daily strip, Home's featured game); games without a motif keep today's tile picture | `docs/design/game-motifs/{motifs.py,svg/}`, `scripts/game-motifs-build.ts`, `src/design/game-motifs/motifs.data.ts`, `src/design/components/GameMotif.tsx`, `src/design/tokens.css` (11 light inks), `src/lib/gameFrame/motif.ts`, `src/components/frame/FrameLabel.tsx`, `src/components/duel/` (round title, standings, round results, reveals), `src/components/puzzles/PuzzleInstructions.tsx`, `src/components/games/GamePage.tsx`, `src/lib/share/resultCard.ts`, `src/components/home/HomeSections.tsx`, `scripts/screens/stage12.ts` | **game-motifs-check** (new, fast: every listed motif on the grid, fills only, ≥ 3:1 on its backgrounds in both themes, no text, data file rebuilt byte for byte), icons-check, design-lint-check, theme-check, no-wrap-check, share-check, brand-assets-check, hud-channel-check, show-kit-check, results-meter-check, answer-board-size-check, reduced-motion-end-check | yes | 3 |
| 2 | **Motifs: the other 63** | Drawn family by family; game-motifs-check switches to "every active game" | `docs/design/game-motifs/`, `motifs.data.ts` | game-motifs-check, icons-check, theme-check, no-wrap-check, share-check | yes | 2 |
| 3 | **The identity kit** (no game wired) | `GAME_IDENTITY` (motif, family, finish template, perfect moments, sound slots, Overcharge flag) for all 83; the eleven finish templates (a DOM piece for puzzles, a canvas painter for arcade, both drawn from the game's own art through a small per-game hook); `src/lib/words/moments.ts`; the feel pilot generalised (`FEEL_PILOT_GAMES` → a per-game look table, switched on game by game); 166 sound slots (`<game>.signature`, `<game>.finish`, `url: null`) and Joe's list | `src/lib/gameIdentity/{identity.ts,families.ts}`, `src/components/finish/`, `src/lib/arcade/finish/*.renderer.ts`, `src/lib/words/moments.ts`, `src/lib/feel/pilot.ts`, `src/lib/fx/manifest.ts`, `docs/sound-cues/stage12-elevenlabs.md`, `docs/sound-cues/cue-sheet.*` | **game-identity-check** (new: an entry for every active game, each wired finish's length within its hold, no "Game over" / "You died" / "Failed" / "Time's up" headline in any player string, moments only from moments.ts), fx-check, feel-check, sound-manifest-check, reduced-motion-end-check, haptics-check | yes | 3 |

## Part 1, wave A: the first 20, family templates proven

Each family PR wires its games: the motif in place, the finish, the named perfect moments with the kit's callout and
particles, the run-end hit-stop (Joe's 29 Nov rule: run end only), combo pitch where the game has combos, the
signature and finish slots, the feel switched on. Display, sound and haptics only: **no stamp**.

| # | PR | Games | Main files | Checks | Full suite | Days |
|---|---|---|---|---|---|---|
| 4 | **Retro A** | Breaker, Meteor, Blockzone | `breaker.renderer.ts`, `snake.renderer.ts`, `blockfall.renderer.ts`, `retroFx.renderer.ts`, `src/lib/fx/gameSounds.ts`, `src/lib/gameIdentity/` | game-identity-check, retro-overhaul-check, arcade-play-check (those three), arcade-fx-check, arcade-self-replay-check, reveal-score-check, feel-check, feel-combo-check, feel-pitch-check, overcharge-check (Breaker), arcade-lowend-check, theme-check | yes | 2.5 |
| 5 | **Action A** | High Rise, Orbit | `skyline.renderer.ts`, `orbit*.renderer.ts`, `orbitEffects.renderer.ts` | game-identity-check, orbit-overhaul-check, highrise-overcharge-check, arcade-play-check, arcade-fx-check, arcade-self-replay-check, play-control-clearance-check, feel-check | yes | 2 |
| 6 | **Strategy A and Cards A** | Gemstone, Coral Pop, Summit, Free Cell | `matchup.renderer.ts`, `bubble.renderer.ts`, `cards/tripeaks.renderer.ts`, `cards/freecell.renderer.ts`, `cards/cardsFx.renderer.ts` | game-identity-check, strategy-overhaul-check, gemstone-overcharge-check, cards-board-overhaul-check, cards-check, arcade-play-check, arcade-fx-check, feel-check | yes | 3 |
| 7 | **Sports A** | Apex, Cue Ball | `racing*.renderer.ts`, `pool.renderer.ts`, `sportsFx.renderer.ts` | game-identity-check, racing-check, pool-check, skins-default-check, arcade-play-check, arcade-fx-check | yes | 2 |
| 8a | **Puzzles A: Word, Number, Speed** | Nucleus, Strikeout, Exact, Ascend, Pull! | `src/puzzles/{wordsmith,strikeout,target,numhunt,clayShoot}.tsx`, `src/components/finish/` | game-identity-check, word-overhaul-check, fx-check, feel-check, answer-board-size-check, first-paint-check, theme-check, no-wrap-check | yes | 2.5 |
| 8b | **Puzzles A: Attention, Pattern, Logic** | Eagle Eye, Gridlock, Box Six, Minefield | `src/puzzles/{symscan,unblock,sudoku,minesweeper}.tsx` | as 8a, plus logic-overhaul checks touched, minefield-logic-check | yes | 2 |

## Part 1, wave B: the other 63, family by family

| # | PR | Games | Checks (beyond game-identity-check, fx-check, feel-check, theme-check, no-wrap-check) | Full suite | Days |
|---|---|---|---|---|---|
| 9 | **Retro B** | Hover, Pinball, Rally, Tempo, Spacewalk, Wavefront, Fission | retro-overhaul-check, retro-summary-check, arcade-play-check, arcade-fx-check, arcade-self-replay-check | yes | 3.5 |
| 10 | **Action B** | Moon Climb, Iron Wall, Roofbound, Grappler | bastion-overhaul-check, flip-overhaul-check, swing-overhaul-check, ricochet-overhaul-check, art-check, arcade-play-check | yes | 2.5 |
| 11 | **Strategy B and Cards B** | Rainbow Bridge, Tilt, Ball Tracker; Mahjong, Five Hands, Thirteen | strategy-overhaul-check, cards-board-overhaul-check, cards-check, cards-solitaire-check, arcade-play-check | yes | 3 |
| 12 | **Sports B** | Home Run, Top Bins, Crazy Golf, Curl Champ | sports-overhaul-fx-check, homerun-innings-check, freekick-layered-check, minigolf-check, curling-check, skins-default-check, arcade-play-check | yes | 2.5 |
| 13a | **Word B** | Interlock, Slider, Forage, Lookout, Roundabout, Cryptogrid, Swapword | word-overhaul-check, answer-board-size-check, first-paint-check | yes | 2.5 |
| 13b | **Number B** | Counterweight, Operator, Integer Pyramid, Brimful, Checkout, Ballpark, Kakuro | number overhaul checks touched, answer-board-size-check, first-paint-check | yes | 2.5 |
| 14 | **Speed B and Attention B** | Flash, Don’t Break the Chain, Bonk, Tenfall; Double Take, Tally, Labyrinth, Bomb Defusal, Matchmaker | speed-levels-check, tap-log-check, attention checks touched, answer-board-size-check | yes | 3 |
| 15a | **Pattern B** | Tessellate, Pipeline, Chroma Lines, Skid, Heave, Lightbender, Topsy-Turvy | pattern checks touched, answer-board-size-check, first-paint-check | yes | 2.5 |
| 15b | **Logic B** | Hanoi, Polypotions, Safe Cracker, Mosaic, Colour Flood, Tents and Trees, Shikaku, Lamplighter, Trail, Loopline, Regions, Island Link | logic-overhaul-2-check, logic-levels-check, answer-board-size-check, first-paint-check | yes | 3.5 |

## Overcharge (lane C): new stamps, one game a commit

Each game: a new stamp one above its live one, dealt at every level (Breaker's precedent); its window from
`ocWindow(seed, runTicks)`; `ocExtra` counted by its own core line, capped by the part's maximum and the 200 total;
the previous stamp's play exactly (states add `oc`); an era pin `<game>PreOvercharge` appended to `DEAL_PINS`; a legacy
fixture recorded on main (`scripts/<game>-overcharge-perfect-record.ts` pattern) proving older stamps replay and score
exactly; every proved deal re-checked at 200 through the server replay (play is unchanged, so the witness scores at least
as before, capped); self-replay entries appended at the end of the list; LIVE_BANDS, help and the reveal's "(n in
Overcharge)"; arcade-standard-check's entry `specFor(rev)`. Each PR is followed by its check-line proposal PR.

| # | PR | Games | Checks | Full suite | Days |
|---|---|---|---|---|---|
| O5 | **Overcharge: Retro A** | Meteor, Blockzone, Hover, Fission, Wavefront | `<game>-overcharge-check` ×5 (new), overcharge-check, overcharge-sounds-check, arcade-standard-check, arcade-self-replay-check, deal-identity-check, scoring-targets-check, the games' ladder checks, arcade-play-check | yes | 4 |
| O6 | **Overcharge: Retro B** | Pinball, Rally, Tempo, Spacewalk | as O5 | yes | 3.5 |
| O7 | **Overcharge: Action and Strategy** | Moon Climb, Iron Wall, Orbit, Coral Pop, Ball Tracker | as O5, plus orbit-ladder-check, bastion-levels-check, bubble-levels-check, balltrack-levels-check | yes | 4.5 |
| O8 | **Overcharge: Cards** | Mahjong, Summit, Thirteen | as O5, plus cards-check, cards-levels-check, cards-nov7-check | yes | 2.5 |
| O9 | **Overcharge: Speed engine games** | Pull!, Bonk (Minefield only if Joe says yes) | as O5, plus speed-levels-check, scoring-batch2-check | yes | 2 |

## The v5 tiles (lane D)

| # | PR | Includes | Main files | Checks | Full suite | Days |
|---|---|---|---|---|---|---|
| T1 | **The tile pipeline, the frame and the first 20** | Layers from each game's own art (the v5 harness: field, pieces, hero) → **one Blender script** (`tiles_v5.py`: each layer a card in depth, the v5 spotlight, contact shadows, vignette and grade from one rig, the hero lit) → `public/tiles/<type>.webp` (208 px) and `<type>-sm.webp` (the art 30 % larger for under 100 px); `GameTile`'s live frame (radius, fine light edge, the name in Archivo wdth 125 / 800, stars, the motif chip top right); v5 notes 1–4 (Gridlock's champagne gold, Breaker's own brick rows, High Rise's warmer floor, Cue Ball's angle) | `scripts/tiles-v5/{scenes.tsx,harness.tsx,export.ts,tiles_v5.py,publish.ts}`, `public/tiles/`, `src/components/app/gameIcons/tileScenes.data.ts`, `src/design/components/GameTile.tsx`, `revealPalette.data.ts` | tile-scenes-check (v5 sizes, both crops, every live game), practice-switch-check, reveal-palette-check (re-run `reveal-palette.ts`), theme-check, no-wrap-check, share-check, offline-media-refresh-check | yes | 4 |
| T2 | **Tiles: Word, Number, Speed, Attention** | the remaining 23 | as T1 | tile-scenes-check, reveal-palette-check, practice-switch-check | yes | 3 |
| T3 | **Tiles: Pattern, Logic** | the remaining 19 | as T1 | as T2 | yes | 3 |
| T4 | **Tiles: Retro, Action, Cards & Board, Sports, Strategy** | the remaining 21 | as T1 | as T2 | yes | 3 |

## Joe's game notes (lane D)

| # | PR | Includes | Main files | Checks | Full suite | Days |
|---|---|---|---|---|---|---|
| N1 | **Retro edges and Tempo's notes** | The ten Retro games' old filled-in bottom and side fills replaced by each game's own world continued past the fixed world (Action's method: scenery repainted only when its `sceneKey` step changes), no seam, no black strip; Tempo's beat note louder (`beat.note8bit.mp3` re-levelled through `scripts/sound-audit-nov-2026/fix.py` to the loops' median + the slot's volume, measured with `measure.py`) | `src/lib/arcade/arenaFills.renderer.ts`, the ten `*.renderer.ts` scenes, `public/sounds/beat.note8bit.mp3`, `src/lib/fx/manifest.ts` | arcade-fill-check (thirds), arcade-device-bottom-check, retro-overhaul-check, bottom-clearance-check, sound-manifest-check, mp3-gapless-check | yes | 2 |
| N2 | **Orbit's unexplained crash** | Step 1: a script replays bot and fixture runs and logs each run end's cause (belt, outside the departure box, flight timeout, figure-eight crossing, orbitRev 17's lost flight) beside whether the thing was on screen in the camera of that frame. Likely cause: the lost flight (`orbitFlightLost`) and the off-view death (`outside()` is measured from the departure planet, not the still camera's view) both play the crash look with nothing hit. Step 2: display fix (the rocket drifts off with a quiet "Out of reach" line; no crash burst unless something solid was hit), no stamp; only if the sim misjudges a reachable flight, `orbitRev 18` with older stamps replaying exactly | `scripts/orbit-crash-causes.ts`, `orbitEffects.renderer.ts`, `src/lib/arcade/orbitRev3.ts` (only if a stamp is needed) | **orbit-crash-check** (new: every run end has a visible cause), orbit-overhaul-check, orbit-ladder-check, arcade-self-replay-check, arcade-play-check | yes | 2 |
| N3 | **Roofbound: no star lines, a real run** | The faint trails gone on flipRev 11+ (display); Captain Joulz's run cycle: eight frames rendered from A2's rig at the shipped size, inside the runner's box (bounds rule, the 1.15 × 1.25 growth kept), stills under reduced motion; jump, flip and land frames | `flipArt.renderer.ts`, `public/identity/captain/run-*.webp`, `src/lib/arcade/hero.renderer.ts` | art-check (hero bounds entry), flip-overhaul-check, flip-levels-check, arcade-play-check, tile-scenes-check | yes | 2 |
| N4 | **Coral Pop and Gemstone looks** | Coral Pop brighter, its big window of light and rim light back on the bubbles and the reef lifted a stop; Gemstone's gems re-cut sharper (crisper facets, 2× source) and a finer, cleaner grid; display only | `docs/design/cosmetics-redraws/blender/strategy_art.py`, `public/strategy/`, `strategyArt.data.ts`, `bubble.renderer.ts`, `matchup.renderer.ts` | strategy-overhaul-check, strategy-art-data `--check`, gemstone-overcharge-check, arcade-play-check, tile-scenes-check | yes | 1.5 |
| N5 | **Iron Wall's background** | More drawing outside the road: layered dunes, a ruined fort line, distant walls and dust, cached per size, all outside `BT_SCENERY`'s road (nothing on the lanes) | `bastionLook.ts`, `bastionTank.renderer.ts` | bastion-overhaul-check, iron-wall-view-check, arcade-fill-check, arcade-play-check, arcade-lowend-check | yes | 1.5 |
| N6 | **Apex's 2.5D car** | The car as a Blender sprite sheet (24 yaw steps × 3 steer, at 2×), picked from heading against the camera and the steer, drawn on the car's box; the three code-drawn paints rendered too | `scripts/apex-car/apex_car.py`, `public/sports/apex-car-*.webp`, `racing*.renderer.ts`, `racing.skins.ts` | racing-check, racing-render-check, skins-check, skins-default-check (a new pinned fixture, Joe's approval), arcade-play-check, arcade-lowend-check | yes | 2.5 |

**Optional (each needs a new stamp, re-measured bands and re-proved deals; recommended after the beta):** wider boards
for Pinball, Wavefront and Blockzone; redesigns of Ball Tracker, Top Bins and Home Run.

## Part 2: the art pass (lane E)

See `art-pass.md` for the direction and the pipeline. Every piece is approved by Joe from a contact sheet before it is
published; the app reads each render through its `*.data.ts` hash and falls back to today's art.

| # | PR | Includes | Main files | Checks | Full suite | Days |
|---|---|---|---|---|---|---|
| A1 | **The studio, locked** | Style sheet 3: the one rig, the material library (metals ladder, navy enamel, black lacquer, glass, gems), the render manifest and one runner (`render_all.py --only=<group> [--check]`), contact sheets | `scripts/identity-art/{studio.py,render_all.py,render-manifest.json}`, `docs/art/blender/style-sheet-3/` | none in the app (scripts and docs) | no | 2 |
| A2 | **Captain Joulz, one rig** | One model posed from `CAPTAIN_POSES`: ready and win (re-rendered to match the approved ones), the run cycle (for N3), dance and victory for the celebrations | `scripts/identity-art/captain_rig.py`, `public/identity/captain/`, `trophyArt.data.ts` | art-check, identity-screens-check, celebrations-check | yes | 2.5 |
| A3 | **Frames and the nameplate strip** (S5 PR D) | The 16 frames, Championship, the 7 season frames, Founding Supporter; the strip veil | `scripts/identity-art/frame_build.py`, `public/identity/frames/`, `src/design/identity/card/frameWindows.data.ts` | player-card-check, card-art-fit-check (halves), identity-motion-check, cosmetics-art-check, theme-check, no-wrap-check | yes | 4 |
| A4 | **Pins** (stage 6 PR 3a) | The 54 badges as enamel pins in their four shapes, one dark navy enamel, the metal setting rim and icon | `badge_build.py`, `public/identity/badges/` | art-check, badges-screens-check, identity-screens-check | yes | 2.5 |
| A5 | **Tier card arts** (3b) | The seven tier arts | `cards_tiers.py` → `scripts/identity-art/card_arts.py`, `public/cosmetics/` | card-art-fit-check, player-card-check, cosmetics-withdrawn-check | yes | 2 |
| A6 | **Card arts** (3c) | The other 14, with Diamond Plate, Frost and Aurora redrawn (no sparkles, no rainbow) | as A5 | as A5 | yes | 4 |
| A7 | **Portrait versions** (3d) | The 11 kept arts in the full card's portrait crop | as A5, `cardArtFocus.data.ts` | card-art-fit-check, player-card-check | yes | 2.5 |
| A8 | **Avatars × finishes** | 32 avatars × 7 finishes as whole renders, the 10 gem swatches as cut stones | `avatar_build.py`, `publish_avatars.py`, `public/identity/avatars/` | art-check, identity-motion-check, identity-screens-check | yes | 3 |
| A9 | **Podium, trophies and emblems, one light** | A consistency pass in the locked studio; the podium scene stage 8's winner reveal stands its cards on | `trophy_build.py`, `public/identity/{podium,trophies,emblems,medals}/` | art-check, show-kit-check, room-extras-check | yes | 2 |
| A10 | **Everything else still flat** (S5 PR E) | 18 emotes, 7 celebrations (on A2's Captain), 5 tile styles, the accessory and special edition; the 78 shop and 27 look pictures re-shot from the renders | `scripts/shop-previews.ts`, `scripts/look-previews.ts`, `public/shop/`, `public/looks/`, `src/config/cosmeticRedraws.ts` | shop-check, customise-looks-check, cosmetics-screens-check, cosmetics-motion-check, identity-motion-check | yes | 4 |
