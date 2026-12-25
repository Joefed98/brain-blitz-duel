# New game ideas: solo mockup galleries (Dec 2026, round 5: The Reactor, more machines)

## Round 5: The Reactor, more machines (19 Dec 2026)

**Joe's note (19 Dec):** The Reactor (signed in round 3) needs more machines to control; three gauges and their pads feel too few. One mockup round, docs and pictures only, then stop for Joe. Nothing under the repo's `src/` or `supabase/`, `bun.lock` unchanged.

- **More systems, scaling with the level:** Easy 3 (as signed, pixel-identical), Normal 4 (+ **turbine**: follow the grid's moving demand; Steam spins it and takes pressure), Hard 5 (+ **coolant reserve**: Coolant drains it; Refill tops it up and costs power), Expert 6 (+ **backup generator**: trips twice; while down the pumps run at half speed; hold Start and let go in the green to restart). Radiation leak and a moving power target were weighed and dropped (reasons on the page).
- **Three layouts, one pick:** **A, machines on the core's conduits, new keys in a fixed top rank (pick)**; B, one tube and one key per system; C, each new machine inside its own key. A keeps the signed tubes and keys, gives each machine its own shape, and keeps every key at least 106×52 px at 375×667 with no instrument under a thumb. Its cost: from Normal up the tubes are about 50 px shorter on the small phone.
- **Scoring proposal (still exactly 200):** Output 100, Systems 60 (an equal share per system on the level: 20 × 3, 15 × 4, 12 × 5, 10 × 6), Emergencies 25, No meltdown 15. Round 3 had Output 120 and Stability 40.

| Option | Sheet (round 3 beside round 4) |
| - | - |
| A, machines on the conduits (**pick**) | [reactor-sheet.png](../../../screenshots/new-games-dec-2026/reactor-sheet.png) · clip [gif](../../../screenshots/new-games-dec-2026/clips/reactor.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/reactor.mp4) |
| B, one tube and one key per system | [reactor-sheet-option-b.png](../../../screenshots/new-games-dec-2026/reactor-sheet-option-b.png) |
| C, machines inside their keys | [reactor-sheet-option-c.png](../../../screenshots/new-games-dec-2026/reactor-sheet-option-c.png) |

Details, trade-offs, the level table and every difference from the signed round 3: [the design page](games/reactor.md). Round 3's pictures, sheet and clip moved to `screenshots/new-games-dec-2026/round-3/reactor/`, `round-3/reactor-sheet.png` and `clips/round-3/reactor.{gif,mp4}`. The pick's pictures are in `screenshots/new-games-dec-2026/reactor/`, B's and C's in `reactor/option-b/` and `reactor/option-c/`. The page takes `?o=a|b|c`; `shoot.mjs` and `sheet.mjs` take `OPTION=b|c`.

### Checks run (round 5)

All run locally from the repo root, for `reactor`:
- **`build.mjs reactor`:** pass.
- **`shoot.mjs reactor`**, once per option (`OPTION=` a, b, c), 60 pictures: pass (no console errors, no network requests, no text under 10 px, no "…", nothing past the screen's edge, and, new for this page, no key under 44 px either way).
- **`sheet.mjs reactor`**, once per option (round 3 beside round 4): pass.
- **`clip.mjs reactor`**, 160 frames (option A): pass.
- **Easy identical to round 3:** the round-4 Easy pictures were diffed against round 3's at both sizes: no pixel differs.

No app checks were run, because no app file changed. Nothing has been tried on a phone; Joe does device testing.

## Round 4: look round (The Divide and Outpost)

**Joe's review of round 3 (18 Dec 2026): signed off as drawn:** True Colours, Landing Lights, Gold Rush, Codebreaker, Blueprint, Untangle, Round Trip, Touchdown, The Reactor, Puck Rush, Vertigo. One fix is noted for Codebreaker's build: tone the brass hot spot down so empty rows and the lit row number stay readable (on [its page](games/codebreaker.md)).

Two games got one more look round, docs only. Their sheets show **round 3 beside round 4**; round 3's pictures, sheets and clips are kept under `screenshots/new-games-dec-2026/round-3/` and `clips/round-3/` ([Divide round 3 clip](../../../screenshots/new-games-dec-2026/clips/round-3/divide.gif), [Outpost round 3 clip](../../../screenshots/new-games-dec-2026/clips/round-3/outpost.gif)).

- **The Divide:** the open field is no longer a flat grid. It is bevelled smoked-glass tiles over faint blue circuitry, lit from the top left (field plates rendered once in Blender, `src/3d/divide.py`; the claim front is drawn live over them). Your land is a raised brushed-gold slab with glowing traces and a soft shadow. The claim front is the hero: a molten gold wave with lightning on its edge, its light spilling onto the open tiles (now 1.9 s, was 1.4 s). Mechanic and controls unchanged. **Nearly premium:** a build should let the spark's light fall on the glass tops too, and add a slow shimmer between claims.
- **Outpost:** the lit diorama now fills the whole field at both sizes: open violet rock runs past every edge, so there is no slab and no dark band. A higher fixed three-quarter camera with a longer lens. At 375×667 a Bolt tower is 63 to 84 px tall (was 33 to 37), the core about 80 px (was 48). Every socket and tower still answers a 48 px touch circle; the closest pair of centres is 56 px (Expert, 375×667), so no two touch. All four levels re-laid (Hard's second portal joins from the left; Expert has a fork). Tower ranges were shortened in metres so they cover the same share of the screen; Freeze reach is 1.4× the Frost's range. Re-rendered at full quality. **Nearly premium:** the rock is one material with scattered props (no cliffs or landmarks), sockets are plain hex plates, the portal reads flat, and on Hard and Expert the second portal is half cropped in the corner.

Proposed scoring and stamps stay proposals until each build.

## Round 3: premium pass

Mockups only. No game code, no registry change, no stamp, nothing under `src/` or `supabase/`.
Round 3 is a premium pass on the thirteen games still in: a clear upgrade in look, one extra layer of mechanics each (kept or dropped, with the reason), and a phone-feel pass on controls. Every game is drawn as a **solo, identical-deal** game.

**Dropped this round:** The Vault and The Haul (their pages, pictures and clips are removed; see the git history of this PR for round 2). The Vault's binding-pin arrow is kept as a noted later idea on [Codebreaker's page](games/codebreaker.md).

**Every page keeps:**
- the shared header (#739 Hybrid A, red digits for the last 10 s) and the answer reveal (#745 option B, score at the top);
- the board or world centred between the header and the controls, on the category or group gradient;
- win and loss finishes drawn in the world, plus a small plaque;
- no text cut with "…", nothing under 10 px.

Each game has 20 pictures (start, play 1, play 2, win, loss, reveal, easy, normal, hard, expert at 375×667 and 390×844), a contact sheet with **round 2 (today) beside round 3** at both sizes, an 8 s clip, and a design page with a "Round 3" section: look, mechanic, controls, honest note. Round 2's pictures, sheets and clips are kept under `screenshots/new-games-dec-2026/round-2/` and `clips/round-2/`.

| Game | Kind / group | Sheet (round 2 vs 3) | Clip | Round 2 clip | Design page |
| - | - | - | - | - | - |
| The Divide | Arcade · Joulz, lead game | [sheet](../../../screenshots/new-games-dec-2026/divide-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/divide.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/divide.mp4) | [round 2](../../../screenshots/new-games-dec-2026/clips/round-2/divide.gif) | [page](games/divide.md) |
| True Colours | Puzzle · Speed | [sheet](../../../screenshots/new-games-dec-2026/truecolours-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/truecolours.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/truecolours.mp4) | [round 2](../../../screenshots/new-games-dec-2026/clips/round-2/truecolours.gif) | [page](games/truecolours.md) |
| Landing Lights | Attention · real time, 75 s | [sheet](../../../screenshots/new-games-dec-2026/landing-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/landing.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/landing.mp4) | [round 2](../../../screenshots/new-games-dec-2026/clips/round-2/landing.gif) | [page](games/landing.md) · [drawing test](landing-test.html) |
| Gold Rush | Arcade · Retro | [sheet](../../../screenshots/new-games-dec-2026/goldrush-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/goldrush.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/goldrush.mp4) | [round 2](../../../screenshots/new-games-dec-2026/clips/round-2/goldrush.gif) | [page](games/goldrush.md) |
| Codebreaker | Puzzle · Logic · 3D | [sheet](../../../screenshots/new-games-dec-2026/codebreaker-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/codebreaker.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/codebreaker.mp4) | [round 2](../../../screenshots/new-games-dec-2026/clips/round-2/codebreaker.gif) | [page](games/codebreaker.md) |
| Blueprint | Puzzle · Pattern · 3D | [sheet](../../../screenshots/new-games-dec-2026/blueprint-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/blueprint.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/blueprint.mp4) | [round 2](../../../screenshots/new-games-dec-2026/clips/round-2/blueprint.gif) | [page](games/blueprint.md) |
| Untangle | Puzzle · Pattern | [sheet](../../../screenshots/new-games-dec-2026/untangle-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/untangle.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/untangle.mp4) | [round 2](../../../screenshots/new-games-dec-2026/clips/round-2/untangle.gif) | [page](games/untangle.md) |
| Round Trip | Puzzle · Logic | [sheet](../../../screenshots/new-games-dec-2026/roundtrip-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/roundtrip.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/roundtrip.mp4) | [round 2](../../../screenshots/new-games-dec-2026/clips/round-2/roundtrip.gif) | [page](games/roundtrip.md) |
| Touchdown | Arcade · Retro | [sheet](../../../screenshots/new-games-dec-2026/touchdown-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/touchdown.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/touchdown.mp4) | [round 2](../../../screenshots/new-games-dec-2026/clips/round-2/touchdown.gif) | [page](games/touchdown.md) |
| The Reactor | Arcade · Joulz | [sheet](../../../screenshots/new-games-dec-2026/reactor-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/reactor.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/reactor.mp4) | [round 2](../../../screenshots/new-games-dec-2026/clips/round-2/reactor.gif) | [page](games/reactor.md) |
| Outpost | Arcade · Strategy (new id) · 3D | [sheet](../../../screenshots/new-games-dec-2026/outpost-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/outpost.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/outpost.mp4) | [round 2](../../../screenshots/new-games-dec-2026/clips/round-2/outpost.gif) | [page](games/outpost.md) |
| Puck Rush | Arcade · Sports · 3D | [sheet](../../../screenshots/new-games-dec-2026/puckrush-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/puckrush.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/puckrush.mp4) | [round 2](../../../screenshots/new-games-dec-2026/clips/round-2/puckrush.gif) | [page](games/puckrush.md) |
| Vertigo | Arcade · Action · 3D | [sheet](../../../screenshots/new-games-dec-2026/vertigo-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/vertigo.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/vertigo.mp4) | [round 2](../../../screenshots/new-games-dec-2026/clips/round-2/vertigo.gif) | [page](games/vertigo.md) |

`index.html` lists every picture and clip. Open a game's `<id>.html` with `?s=<state>` to see one state live; `?s=clip&t=<seconds>` shows one frame of the clip.

## Round 3, game by game

Each line: look · mechanic (kept or dropped) · controls · does it look premium now.

- **The Divide:** electric claim front sweeping out from the closed loop, pulses, bevelled frame, glow. Back-to-back loop chain kept (up to ×3 within 6 s, with a 5% smallest-loop floor so tiny loops don't farm it). One thumb, swipe anywhere; a 62 px swipe strip under the board. **Nearly:** the open field is still a flat grid (redrawn in round 4, above).
- **True Colours:** hand-inked objects of our own, walnut and oxblood felt, gold-foil card. Streak multiplier kept (×2, ×3), on accuracy points only so phone touch-timing wobble isn't amplified. One thumb: card at the top, objects in two rows within reach (tokens 79 px or more). **Yes, nearly there.**
- **Landing Lights:** cinematic night airfield: wet tarmac, approach strobes, fog, plane lights. Low-fuel priority planes kept (+2 landed, −5 if they leave); a hold pattern was dropped (it slowed the game without a choice). One thumb; the line is drawn 42 px above the thumb, 60 px grab areas. The drawing test page has an offset on/off toggle. **Nearly.**
- **Gold Rush:** still Retro pixel art, now with per-pixel lamp light, a lamp cone and a parallax dusk surface. Tool choice kept as two tools (Prop ×2, TNT ×1); a pre-dig loadout was dropped (more taps, no more thought). One right thumb on a 50 px pad, tools beside it. **Nearly:** the digger has one frame.
- **Codebreaker (Blender):** glass pegs with their shapes etched in, brass plate in a walnut case, gold marks on ebony, a padlock that springs on a win. The time-pressure bonus is **dropped** (a draining bonus rewards guessing in a calm logic game); tray notes kept instead (long-press a colour to strike it out or tick it, no effect on score). One thumb on the tray, keys 44 px wide or more (Expert in two rows). **Yes.**
- **Blueprint (Blender):** bevelled ceramic cubes under studio light on a drafting sheet; gold on a win, graphite on a loss. One lamp kept on trial (Normal and Hard: keep one goal view live); it makes the game a little easier. One thumb tapping columns; Undo, Remove, Check in the dock. **Yes for the build view, nearly overall:** the goal shadow cards are still flat. Weak spot: an empty Expert cell is 41×24 px at 375 wide (snap-to-nearest helps).
- **Untangle:** amethyst beads on silk over velvet, ruby knots at crossings. Pre-pinned beads kept (Normal 1, Hard 2, Expert 3); a self-lock move was **dropped** (a button that adds no thought). One thumb; the bead lifts 50 px above it. **Nearly.**
- **Round Trip:** luxe night map, silver frame, medallion towns. Free ferry on Expert kept (the Expert best loop is now 452.041 km, proved). One thumb; the pen rides 46 px above the finger. **Nearly.**
- **Touchdown:** still pixel art, with a dusk planet, a steel pad and parallax. Visible wind kept (gust fronts and a countdown chip). The empty-tank loss is now drawn (Hard). Two thumbs: a springy tilt slider and a big THRUST pad; this needs a new input format if built. **Nearly.**
- **The Reactor:** glass tubes with a meniscus, brushed steel, a bezel core, backlit keys. Overdrive ×2 stripe at the top of the power band kept. Two thumbs: one holds a pad (keys 105×84), the other taps the alarm's steps. **Yes for the world and pads;** the alarm strip is still flat.
- **Outpost (Blender):** a lit 3D diorama: violet rock slab, crystal towers throwing coloured light, glass orbs, a core crystal that turns gold on a win and snaps on a loss. Branching upgrades kept (hold a tower: two paths each); route-blocking rocks dropped (they turn it into a maze builder). One thumb; every socket answers a 48 px circle. **Nearly:** towers are small at 375×667 and a dark band of sky shows on tall screens (both fixed in round 4, above).
- **Puck Rush (Blender):** an arena table: glossy clear-coat top, neon rails (gold on a goal, red on a loss), weighty mallet and puck, low camera, goal-light flash. Spin shots kept (three fixed steps; curled shots a quarter slower so curl isn't free). One thumb, drag anywhere below the puck so it is never covered. **Nearly:** the crowd is points of light and the keeper looks small at the far end.
- **Vertigo (Blender):** a floating course at dusk with a chase camera; the ball is replaced by the Dart, a small white and gold craft. Boost kept as earn-and-spend (ride edge strips to fill three cells, swipe up to spend). One thumb in the bottom strip: drag to steer, tap to hop, swipe up to boost. **Nearly.** It no longer reads as Tilt, but **it still reads plainly as a forward runner** (Rooftop Run, Slope); it differs in play, not at a glance. One playable test, not a commitment.

**Look premium now (round 3):** Codebreaker, True Colours, The Reactor (world and pads), Blueprint (build view).
**Nearly, not yet:** The Divide, Landing Lights, Gold Rush, Untangle, Round Trip, Touchdown, Outpost, Puck Rush, Vertigo. Each design page says what is still missing.

## Honest verdicts carried from round 2

| Game | Against | Verdict |
| - | - | - |
| Vertigo | Tilt | **Keep for one playable test.** The craft fixes the Tilt look; it still looks like a forward runner. |
| Puck Rush | Rally | **Keep, for a test.** Attack against a keeper, where Rally is defence. Risk: one bank or curl that always scores (now a stop rule). |
| The Vault | Charge & Bank | **Dropped** (Joe, round 3). |
| The Haul | Checkout | **Dropped** (Joe, round 3). |

## The 3D pictures (Blender)

Puck Rush, Vertigo, Outpost, Blueprint and Codebreaker are rendered in Blender, standing for what the app's three.js engine would draw live from Blender models (`docs/three-engine.md`).
- One scene description lives in each page (camera, board, objects). Each `src/3d/<id>.py` reads it, so the HTML overlays (rings, labels, thumb targets) land exactly on the render.
- Stills: `assets/3d/<id>/<state>-<w>x<h>.webp` (committed, about 7 MB in all). Clip frames go to `.cache/3d/<id>/clip/` (git-ignored).
- Cycles on CPU, fixed seed, so renders repeat. `src/3d/common.py` holds the shared setup.
- bpy comes from PyPI in a venv **outside the repo**:

```bash
uv venv --python 3.11 /tmp/bpyvenv && uv pip install --python /tmp/bpyvenv/bin/python bpy==5.0.1
/tmp/bpyvenv/bin/python docs/mockups/new-games-dec-2026/src/3d/<id>.py          # stills
/tmp/bpyvenv/bin/python docs/mockups/new-games-dec-2026/src/3d/<id>.py --clip   # clip frames
```

- **Render quality was cut on a busy 4-CPU machine:** Puck Rush (28 samples for most stills, an 80-frame clip shown at 10 a second), Vertigo (40 samples, clip at 10 samples and 1.25×), Outpost (round 3 clip at 10 samples; round 4 is full quality). The clips are softer than the stills. Each design page gives the settings to re-render on a quiet machine.

## Things Joe should know

- **Proposed scoring and stamps** on the design pages are proposals only. New mechanics that would need a new stamp if built: Divide (chain), Reactor (overdrive), True Colours (streak part), Touchdown (tilt-slider input), Round Trip (ferry), Untangle (pins), and the spin, boost and upgrade layers in the arcade games.
- **Codebreaker name clash:** a later rename of the Cryptogrid (`codeword`) challenge title (suggested "Cipher Breaker"); the id never changes. Not done here.
- **Known flaws left in:** Codebreaker's clip, first 3 s: the lit row number "4" almost vanishes on bright brass (the stills are fine; the fix is noted for the build). The diagonal sheen on Outpost's win is the kit's win finish, not the render.

## Checks run (round 4 look round)

All run locally from the repo root, for `divide` and `outpost`:
- **Blender**, `divide.py` (12 field plates) and `outpost.py` (20 stills at full quality, 160 clip frames): pass, no errors.
- **`build.mjs divide outpost`:** pass.
- **`shoot.mjs divide outpost`**, 40 pictures: pass (no console errors, no network requests, no text under 10 px, no "…", nothing past the screen's edge).
- **`sheet.mjs divide outpost`** (round 3 beside round 4): pass.
- **`clip.mjs divide outpost`**, 160 frames each: pass.

## Checks run (picture run, round 3)

All run locally from the repo root:
- **`build.mjs`**, 13 pages: pass.
- **`shoot.mjs`**, 260 pictures (13 games × 10 states × 2 sizes): **pass**. No console errors, no network requests, no text under 10 px, no "…", nothing past the screen's edge; it now waits for every image.
- **`sheet.mjs`**, 13 contact sheets (round 2 beside round 3): pass.
- **`clip.mjs`**, 13 clips of 160 frames (8 s at 20 fps): pass in each game's run (checked every whole second).
- **Blender renders** (`src/3d/<id>.py`, stills and clip frames, five games): pass, no errors.
- **`roundtrip-solve.mjs --all`:** pass. Held–Karp matches a full brute force of every loop on all four maps (Expert with the ferry: 452.041 km).
- **Landing Lights drawing test** (Playwright, synthetic drags): pass.
- **True Colours one-answer deal check:** pass.

No app checks were run, because no app file changed. Nothing has been tried on a phone; Joe does device testing.

## Rebuild

```bash
node docs/mockups/new-games-dec-2026/src/build.mjs <id>
CHROMIUM_PATH=/opt/pw-browsers/chromium node docs/mockups/new-games-dec-2026/src/shoot.mjs <id>
CHROMIUM_PATH=/opt/pw-browsers/chromium node docs/mockups/new-games-dec-2026/src/sheet.mjs <id>
CHROMIUM_PATH=/opt/pw-browsers/chromium node docs/mockups/new-games-dec-2026/src/clip.mjs <id>
node docs/mockups/new-games-dec-2026/src/index.mjs
```

For The Reactor's options add `OPTION=b` or `OPTION=c` before `shoot.mjs` and `sheet.mjs`.
`<id>` is one of `divide truecolours landing goldrush codebreaker blueprint untangle roundtrip touchdown reactor outpost puckrush vertigo`.
The kit is in `src/kit.css` and `src/kit.js`. The fonts are Archivo and Press Start 2P (OFL licences in `assets/`).
