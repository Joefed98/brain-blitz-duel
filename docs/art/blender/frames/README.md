# Card frames in Blender: reference work, parked (S5 lane E, PR D, 30 Nov 2026)

Joe parked PR D (every card frame, the new Founding Supporter frame, the NameplateStrip) for a later art stage. This folder
and `scripts/identity-art/frame_build.py` are the round 2 state, kept so a fresh session can pick it up. **Nothing here is
wired into the app and no PR was opened.** Read the section "Frames: where we left off" at the end of
`docs/identity-art/HANDOVER.md` first: it has Joe's review (what is approved, what to redo) and the steps left.

The branch (`claude/frames-art-reference`) is PR C's branch (#536) plus this folder, the frame scripts and the handover
file, because `frame_build.py` imports `trophy_build.py` and the studio from PRs A–C. It is a reference, not a branch to
merge.

## What is here

| Path | What |
| --- | --- |
| `renders/<frame>.webp` | Round 2: the 18 frames and the Founding Supporter, 960 × 396 RGBA, glow already laid under the frame (about 540 KB in all). |
| `scenes/<frame>.blend` | The Blender scene of each render, compressed (about 100 KB each). Open one in Blender to look at a frame's geometry, materials and lights. They are made by the script, so the script is the source. |
| `today/` | Today's approved drawings: the stills (`<frame>.png`, from `docs/art/wave-2/items/frame/` and the Season 1 placeholders in `docs/art/wave-4/placeholders/frame/`) and `frames-markup.json`, the SVG markup and CSS the app draws for each of the 16 frames in `FRAMES` (`src/design/identity/playerCardArt.data.ts`; `{{p}}` is the id prefix, `{{founder}}` the Founding number). The frame builder follows this markup element for element. |
| `../../../scripts/identity-art/frame_build.py` | The builder: one function per frame (`b_gold`, `b_diamond`, …), the studio, the render and the glow post-pass. |
| `../../../scripts/identity-art/frames_sheet.py` | The sample sheet for Joe (one page: dark and light, small, today and now, close-ups). |

The Championship frame has no drawing today (it draws the Plain card), so it has no `today/` still. Founding Supporter is new.

## How to re-render

Blender runs as a Python module outside the project; the environment, the Archivo 900 font and the pipeline are in
`docs/identity-art/HANDOVER.md` ("The Blender pipeline, step by step"). In short:

```bash
S=<your scratchpad>
python3 -m venv $S/bpyvenv
$S/bpyvenv/bin/pip install bpy pillow numpy fonttools brotli          # bpy 5.3.0, Pillow 13 in S5; Cycles on the CPU
# the Archivo 900 static font (raised text), made from the self-hosted variable font (HANDOVER.md has the command):
#   $S/archivo-900.ttf
$S/bpyvenv/bin/python scripts/identity-art/frame_build.py $S/frames --samples=48 --blend --font=$S/archivo-900.ttf
$S/bpyvenv/bin/python scripts/identity-art/frame_build.py $S/frames gold diamond --samples=24   # a quick look at two
python3 scripts/identity-art/frames_sheet.py $S/frames $S/frames-sheet                             # then publish index.html
```

- `--samples=48` is what the committed renders use (24 for a quick look, 64 for the shipped set). **A re-render at the same
  samples is byte for byte the committed WebP source** (checked for all 18 before this was committed): fixed seed,
  OpenImageDenoise, a procedural studio, no image inputs.
- Output is `<out>/<frame>.png` (960 × 396, RGBA) and, with `--blend`, `<out>/<frame>.blend`. A full run is about three
  minutes on four cores; one frame is 5–15 seconds.
- Frame ids are the `BUILDERS` keys in `frame_build.py`: `plain`, `bronze`, `silver`, `gold`, `obsidian`, `diamond`,
  `founding`, `top-500`, `neon-circuit`, `s1-spark`, `s1-charge`, `s1-volt`, `s1-surge`, `s1-storm`, `s1-lightning`,
  `s1-top-500`, `championship`, `supporter` (a frame id in the app is `frame.<id>`).
- To view a frame on a card, composite the PNG over a navy card in any tool; `frames_sheet.py` does it with a stand-in card.

## How the frames are built (what to know before changing one)

- **The box never moves.** A frame is the border round a player card: a 300 × 112 unit card with a 10 unit corner. The
  render is an orthographic camera over the box `-10 -10 320 132` (the redrawn frames' own `<image x="-10" y="-10"
  width="320" height="132">`), 3 px a unit, so a render drops into the old drawing's place. `BOX`, `PX` and `f` (the frame
  mapping) are at the top of `frame_build.py`. Anything outside the box is cut: keep plates, bolts, current and glow inside
  it (the current's points are clamped 2 units inside).
- **Each frame is today's drawing in metal.** The builders use the sources' own coordinates (`rect(x, y, w, h, rx, sw, mat)`
  is the SVG `<rect>` stroke as a rounded tube of width `sw`; `stroke(d, sw, mat)` a path; `dots(…)` the dotted edge;
  `fill(d, mat)` a filled path; `plate(…)` a plaque). Compare a builder with its markup in `today/frames-markup.json`.
  Main bars are slimmed from today's widths (Gold 6 → 4.2, Diamond and Founding 10 → 5 and 5.5, Obsidian's 9 → 6, Top 500's
  8 → 5); the rest keep their widths.
- **Materials and the studio** are the identity art's (`scripts/identity-art/identity_art.py`: `metal`, `enamel`, `glow`,
  `_world` the procedural studio, `studio_lights`; the Legendary look and `gold-rich` from `badge_build.py`). The frames'
  one difference is a lower overhead softbox, `OVERHEAD = 1.5` in `frame_build.py` (`ia.world_gain("overhead", …)`; the
  badges and trophies use 3.2), so `gold-rich` reads amber like the Volt emblem and the trophies rather than yellow on a
  long bar. `navy_enamel()` is the plate and liner material (a deep navy that stays navy under the overhead light).
- **Glow is a post-pass.** `BUILDERS[n]()` returns `(colour, radius in card units, strength)`; `glow_under` blurs the
  frame's alpha, tints it and lays it under the frame, outside the card only (the card art is under the frame, its glow is
  not).
- **Live text stays live.** The Founding frame's tab is rendered blank, because the app writes `FOUNDER #…` over it
  (`{{founder}}` in the markup); keep an SVG `<text>` over the `<image>` when it is wired. SEASON 1, TOP 500 and CHAMPION
  are baked in.
- **No sparkles, no rainbow** (Joe, 28–29 Nov 2026). Round 1's rainbow Diamond border, the twinkles and the sheen sweeps in
  today's drawings are not rebuilt.

## Status per frame (Joe's review of round 2, 30 Nov 2026)

| Frame | Verdict |
| --- | --- |
| Gold, Obsidian | Approved as shown. |
| Founding Supporter (`supporter`, crest A) | Approved as shown. |
| Season 1 Lightning | The frame and plate approved; its crackle to redo. |
| Diamond | Redo: icy platinum, not gold; crackle to redo. |
| Founding | Redo: the side bolts (flat, beside real metal) go or become metal; crackle to redo. |
| Championship | Redo: the yellow bolts either side of the plate go or become real metal; crackle to redo. |
| Top 500, Season 1 Top 500 | Redo: one metal, a clearer crown (Top 500), crackle to redo. |
| Bronze, Silver, Plain, Neon Circuit, Season 1 Spark, Charge, Volt, Surge, Storm | Not yet reviewed. |

**The crackle to redo** (Joe): a thin, crisp arc along the rail, inside the bar's width, with one or two short forks, placed
symmetrically, **the same pattern on every frame** that has current. The round 2 `edge_crackle` (random runs and forks
placed round the outline, adapted from the Championship trophy's crackle) reads as white twigs or roots, scattered and
sprouting off the frame, and is the code to replace.

## Rendered by the script, not here

Not written yet: the publish script and the data file with the frames' content hashes (the other pieces have
`publish_*.py` and `*Art.data.ts`), the size budgets (the files are 960 × 396 now; size them to the app's largest draw),
the wiring into `FRAMES` / `redrawnArt.data.ts` / `liveArt.ts`, the `identity-shots.ts --kind=frame` and the checks. The steps
are in the handover's last section.
