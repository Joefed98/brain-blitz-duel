# Art needed: Speed, part A

Everything in Bonk, Ascend and Don't Break the Chain is drawn in code. Pull! needs one painted piece. The two mockup branches
(`codex/speed-directions-dec26`, `codex/speed-finishes-dec26`) hold finished pictures only: no layers, scripts or scene code.

| Piece | Replaces | Size and format | Signed picture |
| --- | --- | --- | --- |
| Pull!'s range, empty: sky, clouds, hills, trees, fence, two trap houses with flags, mown lawn. No clays, gull, marks, gun, shells or words. | `public/pull/range-placeholder.webp` | 780 x 1584 px, opaque webp, 200 KB at most | `docs/design/signed-dec-2026/clayshoot/look/`, "After", 390x844 panel, from under the header to the foot |

To drop it in: save it as `public/pull/range.webp` and point `RANGE_URL` in `src/lib/arcade/clayRange.renderer.ts` at it with
a fresh `?v=`. The loss lights the houses' windows by position, so keep them centred at (61, 466) and (316, 466) of 390 x 792.
