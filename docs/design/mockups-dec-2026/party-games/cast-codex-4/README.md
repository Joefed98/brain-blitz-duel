# Joulz squad · Sign-off and build handoff

[Squad](01-squad.png) · [Finishes](02-finishes.png) · [In play](03-in-play.png) · [Captain overlays](04-envelope.png) · [Moving light](04-dark-matter.webp)

View the 2× sheets at 50%. Veil’s field ring is now a pair of light channels in the brow. All seven wear the Captain’s drape. Projecting packs, fins and aerials are retired for play.

| Model key | Character | Finish | Powered detail |
| --- | --- | --- | --- |
| captain | Captain Joulz | Black and gold | Signed cyan glass and gold bolt |
| switch | Switch | Ruby carbon | Scarlet V under a swept brow |
| bank | Bank | Struck gold | Amber slit between stacked heat sinks |
| luna | Luna | Pearl ceramic | Ice-white horizon behind curved glass |
| relay | Relay | Jade titanium | Mint light under a split brow |
| surge | Surge | Sapphire steel | Electric blue delta |
| veil | Veil | Dark matter | Twin violet arcs over two moving layers of light |

### Files for a build session

- **Models** · [Captain source](../cast/source/captain/), [body builder](../cast/source/heroes.py), [armour](../cast-codex-3/picks.py) and [forge.py](forge.py) build the keyed models in Blender. Keep the sibling mockup directories for their imported geometry and font helpers.
- **Textures and light** · The materials are procedural. Use `finishes`, `finish`, `mantle` and `phase` in [forge.py](forge.py), plus [display.py](display.py) for bloom, the Captain stencil and the game brightness pass. The animated WebP shows a moving strip light on all six. It is a studio preview.
- **Poses** · [poses.py](poses.py) builds `captain.npz`, `swing.npz`, `climb.npz` and `ski.npz` from [pose definitions](../cast-codex-2/pose.py). [Transparent samples](poses-2x.png) use those rows and the table’s column order. Each cell is 112 × 120 image pixels including padding. The atlas covers four sample poses only.
- **Rebuild** · Run `bash build.sh` here with Blender 4.3.2 and [the Python dependencies](../cast-codex-2/README.md). [run.sh](run.sh) runs Cycles. The temporary directory holds intermediate meshes and frames.

### Fair-play rule for every game

The game owns the Captain’s pose, anchor, draw size, collision shape, reach and timing. A skin may change only the appearance inside his mask. Apply the mask **after** lighting. Never derive collisions from a skin, its texture or the padded atlas cell. Use the same inner light and dark edges and per-pixel brightness target for all skins, including future animation frames.

[Grappler](../../../../../src/lib/arcade/swing.renderer.ts) uses the [revision 18 radius](../../../../../src/lib/arcade/swing.ts) of 14 world pixels. Its 26 × 38.64 swing-band projection rounds to 52 × 77 pixels at 2×. [Moon Climb](../../../../../src/lib/arcade/ricochetNinja.renderer.ts) uses the [vine revision’s 26 × 52 box](../../../../../src/lib/arcade/ricochetNinja.ts). Other revisions keep their own Captain settings. Standing and Downhill are 40 px comparisons.

Sheet 04 tests the composited sprites against the signed 3D Captain in the same poses. Each must match every alpha value and stay within one 8-bit luma level of the Captain. This controls contrast on any common backdrop under normal alpha blending. Live collisions, motion and human visibility across all courses still need build testing.
