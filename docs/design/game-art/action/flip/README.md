# Roofbound's pictures (`public/action/flip/`)

The signed look's own cave, spikes, pads and Captain, rendered in pieces for the 2D canvas. No outside data: every shape,
texture and colour comes from the mockup's scripts or the scripts here.

The mockup's source is on `claude/action-mockups-b-dec26` (commit `1848f257154ce1e3b6f52995b8c8a5a9387acc1e`),
`docs/design/mockups-dec-2026/claude/action/flip/source/`, with the Captain in `claude/captain-joulz/source/model3d.py`. It is
not copied here.

In a scratch folder outside the repo, with the mockup's source checked out and a Python holding bpy, numpy, scipy,
scikit-image and Pillow:

1. The mockup's `cave.py`, `roof.py` and `FLIP_SOURCE=<its source> python outside_in.py` (its `outside.py` without the cliff,
   which the game never shows), `pads.py` from here, and `model3d.py <out> ROOFKEY ROOF0` to `ROOF7`
   `PUSH TUCK LANDED READY TUMBLE SKID SPENT`: the .glb models.
2. `bake3d.ts`, `bake.mjs` and `jobs.mjs` beside the mockup's files: `node jobs.mjs jobs.json`, then
   `node bake.mjs <models> <raw folder> jobs.json`: each piece as a picture and its cut-out.
3. `python pack.py <raw folder> <repo>/public/action/flip`.

Everything is seeded: the same inputs give the same pictures.
