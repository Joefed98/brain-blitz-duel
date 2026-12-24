# Sports part A's 3D models (Flightpath, Swish, Ringer, Puck Rush; Dec 2026)

The four signed looks' own models, from the mock-ups' source, cut down for phones. Display only.

- **Where the models come from:** branch `claude/sports-mockups-a` (commit `e2da3161`),
  `docs/design/mockups-dec-2026/claude/sports/source-a/blender/`. All were modelled for Joulz by those scripts; no outside
  model, texture or picture is in them, so no outside licence applies.
- **To make them again:** in a scratch folder outside the repo, check that folder out, run its scripts with Blender's Python
  (`docs/three-engine.md`), and collect the `.glb` files and pictures they write in one folder, `<assets>`. Then
  `bun scripts/three-art/sports_a/pack.ts <assets> <bullseye|bintoss|alleyroll|puckrush>` (`--check` compares with what is
  committed, byte for byte, and writes nothing).
- **What each file does:** `jobs.ts` lists each game's models, how far each is cut and which pictures it keeps; `pack.ts` joins
  equal points, simplifies (the simplifier that ships inside three.js, MIT), quantizes and writes `public/3d/<game>/` and
  `src/lib/three/games/<name>3d.data.ts` (addresses with a hash, bytes, bounds); `env.py` shrinks the mock-up's panorama to
  the small one the surfaces reflect.
- **Checked by** `scripts/sports-looks-3d-check.ts` (bounds, the sim untouched, bytes, loading).

| Game | Files | Bytes |
| --- | --- | --- |
| Flightpath | `field.glb`, `field-env.webp` | 415,658 |
| Swish | `swishhall.glb` and its pictures | 909,110 |
| Ringer | `ringhall.glb` and its pictures | 645,974 |
| Puck Rush | `puckhall.glb`, `puckhall-light.webp`, `puckhall-env.webp` | 270,864 |
