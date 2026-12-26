# Captain Joulz · approved portraits

Today is the base at `580bb7eef`. First pass is `c12d04f4e`. Joe selected [Ready B](ready-b.webp) and [Win A](win-a.webp). The two public portraits are byte-for-byte copies of those Cycles renders. Ready A and Win B stay only in review material. The two revised landing frames remain studies. The finish atlas and approved shop are unchanged in this update.

## 3D

![Three views of the Captain](model-375x667.webp)

[390 × 844 comparison](model-390x844.webp)

The cape and collar now use the bolt’s #FFBC18 with a darker gold lining and a lighter sheen across the folds. The helmet, trim, armour and cloth mesh stay intact. The visor has a brighter cyan centre, a higher minimum brightness up to the brow and a wider, stronger additive halo. The software tier retains its emissive glass without a separate halo sprite. The large salute and small landing and salute use the existing finish frames for the first two columns. The ready and stride rows use matched Blender studio renders. Cycles lighting and bloom approximate the live shader.

## Flat portraits

![Ready and Win at two scales](flat-375x667.webp)

[390 × 844 comparison](flat-390x844.webp)

Each option is a transparent 300 × 400 Cycles render from the same helmet, armour, gloves, bones and cape as the 3D model. Visible visor and chest highlights seed the glow. Each column includes a 54 × 72 preview.

| Pose | A | B |
|---|---|---|
| Ready | [Glove raised](ready-a.webp) · shoulders turned, bolt facing the player | [Sprint start](ready-b.webp) · low stance with the cape flying back |
| Win | [Victory punch](win-a.webp) · planted boots and a single raised fist | [Leaping V](win-b.webp) · raised knee, both arms high, trailing cape |

The shipped poses are the sprint start and the planted victory punch. The run and dance sheets are unchanged.

## Collision and outline measurements

![Paired projections at 375](outlines-375x667.webp)

[390 × 844 overlays](outlines-390x844.webp) · [All measured edges in CSS pixels](edges.csv)

Each pair shares its camera, origin and scale. Gold strokes sit just outside today's silhouette and cyan strokes just inside the revised one so coincident outlines remain visible. The stroke widths are for legibility. The numbers come from projecting the posed triangles before drawing the strokes. Dashes mark Downhill’s projected lateral limits.

| Game | Largest edge shift at 375 | At 390 | Contact in the sim |
|---|---:|---:|---|
| Roofbound | 1.27 px | 1.73 px | Face and tick determine contact. There is no rectangular body collider. |
| Downhill | 0.55 px | 0.57 px | The skier disc keeps its radius of 8 sim units (0.4 m). |
| Slipstream | 0.00 px | 0.00 px | Lane and wheel gap determine contact. |
| Crazy Golf | 0.00 px | 0.00 px | The Captain appears in the opening sweep. The ball collides. |

**Downhill’s 2 px rule** applies to the upright body’s lateral reach in standing and tuck. The overlays use the merged batch’s cameras for both models. At 100 m, the standing overhang went from 1.58 to 1.04 px at 375 and from 1.64 to 1.09 px at 390. Tuck stayed inside the disc width at both sizes. The merge retained the batch’s 0.44 standing elbow guide. Full carve reaches as much as 45.81 and 47.66 px beyond the disc in these cameras, identical for both models. The [existing bounds definition](../../../../scripts/three-downhill-check.ts#L11) treats carve lean and ski length separately. An absolute 2 px claim across every pose would be incorrect.

**Scope.** The edge shift is the greatest absolute change in left, right, top or bottom relative to today. It measures outer size and position. Interior contours can move farther in animation. The measurements cover the visible body and cape, excluding light, shadows and separate equipment. No collision constants, sims or game rules changed.

- 656 paired samples across both render tiers at both widths, using the games’ 390 × 720 proportional playfield and Roofbound's 375 × 615 or 390 × 792 chase viewport. Each sheet uses one representative pose per game. The table takes the maximum across all samples.
- Roofbound uses 96 stride frames and five weights for each of eight other poses. The floor camera holds the root fixed, including the spent pose’s half turn. The test isolates pose and cloth changes from world spin and camera shake. It samples motion and does not exhaust all possible camera states. The wrist path now carries most of the follow-through vertically. Cape swing, skid, tumble and landing keys were tightened to keep the outer edges close to today.
- Downhill samples standing and tuck, straight and at both full leans. Slipstream samples 20 and 100 m at three lateral positions, with and without sprint. Golf samples ten points from 0 to 1.2 s. The overlays show run frame 6, standing straight, riding at 20 m and the sweep at 0.35 s.

## Reproduction and checks

Run `bash scripts/shots/captain-shop/joe.sh` from the repository root with Bun, Blender bpy, NumPy, SciPy, Pillow and the two historical commits available. The script writes review files only. Publish the selected pair with `python scripts/identity-art/publish_trophies.py . --captain-only`. The separate rig masters use the same Blender poses through `render_all.py` and its standard master encoding.

| Check | Result |
|---|---|
| captain-final-sheet --check | Pass |
| palette.py --check | Pass |
| publish_trophies.py --captain-only --check | Pass |
| icons-check | Pass |
| art-check | Pass |
| design-lint-check | Pass |

These builders verify the existing public files. No screen layout or public flat asset changed in this round. Battery-check, theme-check and no-wrap-check passed in the [first pass](../README.md) and were not rerun. No check line, limit, stamp or lockfile changed.
