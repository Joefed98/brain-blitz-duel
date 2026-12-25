# Iron Wall's pictures (`public/action/bastion/`)

The signed look's own models and scene code, rendered on bastionRev 8's map and camera. No outside data: every shape,
texture and colour comes from the mockup's scripts or the scripts here.

The mockup's source is on `claude/action-mockups-a-dec22` (commit `810bc8e0ef1b0a3f6ae66c4a607fe4e0ce715e14`),
`docs/design/mockups-dec-2026/claude/action/source/` (`bastion-*.js`, `kit.js`, `art/`). It is not copied here.

In a scratch folder outside the repo, with the mockup's `source/` checked out as `source/`, its `art/*.py` run once for its
own textures, and a Python with numpy, scipy, Pillow and opencv:

1. `bun map.ts out/map.json`: the roads, river and bridge, read from `src/lib/arcade/bastionValley.ts`.
2. `python ground.py source/art out` and `python ground.py source/art outw 2.15`: the ground, to and past the world's sides
   (`source/assets/iron`, `source/assets/ironw`).
3. `python build.py source`: cuts `iron-parts.js` out of the mockup's code.
4. `iron.html` (beside the mockup's files, served by its `serve.mjs`) and `shoot.mjs "<query>" out/<name>.png`:
   - field `mode=plate&ss=2&y1=900`; wide `mode=plate&set=w&ss=1&x0=-600&x1=990&y0=0&y1=812&sx=60`
   - gun `mode=gun&x0=-200&x1=600&y0=440&y1=900&ss=2&show=gun&swing=<8 - 3.75 i>` for i 0 to 8; shields `show=left|right&mag=0|1`
   - tanks `mode=tank&x0=0&y0=0&y1=1620&px=90&ch=6&cw=9&ink=3.2&pitch=5` with, for hulls, `&x1=4050&yaws=0,5,10,16,22&show=hull`;
     turrets `&x1=1620&yaws=0,1&tur=13&lift=4&show=turret`; knocked out `&x1=1620&yaws=0,1&tur=12&lift=2&roll=0.07&gone=1&show=turret`;
     wrecks `&x1=1620&yaws=8,16&tur=40&lift=-10&roll=0.16&gone=1`
   - blasts `mode=fx&x0=75&x1=315&y0=236&y1=476&ss=1&fx=boom|puff|flame|flash&t=…`; bits `mode=fx&fx=bits&x0=-105&x1=495&y0=351&y1=441&ss=2`
   - breach `mode=breach&x0=-85&x1=475&y0=300&y1=900&ss=2&show=heavy|heap`
5. `python pack.py <repo>/public/action/bastion/` then `python data.py <repo>`.
6. The finishes' own pieces and light (24 Dec 2026): `bun turret.ts <repo> <a dev server's address> out` renders the turrets side on
   from the game's own models, `python ends.py out <repo>/public/action/bastion/ends.webp` packs them with the torn bags and flames
   (places in `BASTION_ENDS`), and `python ends.py grade <pack.py's breach.webp> <repo>/public/action/bastion/breach.webp` gives the
   breach the signed finish's grey light (once, on pack.py's own output).

Everything is seeded: the same inputs give the same pictures.
