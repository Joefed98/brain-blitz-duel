# Speed galleries: picture list

**Signed off by Joe, 14 Dec 2026.** All six Speed games are approved as the build reference: Flash as in round 2;
Ascend, Don't Break the Chain, Bonk and Tenfall as in round 3; Pull! as in round 4.

Mockups only (draft PR #718, never merged). Nothing under `src/` or `supabase/` changed. Pages are in
`docs/mockups/speed-galleries/` (open `index.html`). Every phone screen is drawn at 375×667 and 390×844 (device scale 2),
named `<game>-<screen>-375x667.png` and `<game>-<screen>-390x844.png`.

Redraw: `node docs/mockups/speed-galleries/tools/shoot.mjs` (round 1) and
`node docs/mockups/speed-galleries/tools/shoot.mjs --round=2`, then `python3 docs/mockups/speed-galleries/tools/sheets.py`
(round 2's comparisons and galleries). The shoot fails on any text under 10 px or cut with "…".

## Round 4 (`round-4/`, Pull! only: Joe's sign-off of round 3)

Ascend, Don't Break the Chain, Bonk and Tenfall are signed off as in round 3, and Flash as in round 2. Pull!'s two changes:
the scene fills the screen like today's (edge to edge from under the header down to the bottom, the clay count on the sky,
the shells counter moved to the bottom left), and the reload frame draws the same shotgun broken open at the hinge.
Redraw with `node docs/mockups/speed-galleries/tools/shoot.mjs --round=4`, then
`python3 docs/mockups/speed-galleries/tools/sheets3.py --round=4`.

- `sheet-pull.png`: today's Normal frame on the LEFT, then round 4 at 390×844, then the 375×667 shot.
- **Pull!**: `normal`, `reload`, `win`, `loss` (`pull-<screen>-390x844.png`); at 375×667: `normal`

## Round 3 (`round-3/`, Joe's verdict on round 2)

Flash is signed off. The other five, on today's look as in round 2. Every screen is drawn at 390×844 (`<game>-<screen>-390x844.png`), and each game's
first screen also at 375×667. Redraw with `node docs/mockups/speed-galleries/tools/shoot.mjs --round=3`, then
`python3 docs/mockups/speed-galleries/tools/sheets3.py`.

- `sheet-<game>.png`: one picture sheet per game, today's Normal frame on the LEFT, then every round 3 frame at 390×844, then the 375×667 shot.

- **Ascend**: `loss`, `normal`, `win`; at 375×667: `normal`
- **Don't Break the Chain**: `loss`, `normal`, `reverse-1`, `reverse-2`, `reverse-3`, `reverse-4`, `win`; at 375×667: `normal`
- **Bonk**: `flip-1`, `flip-2`, `flip-3`, `flip-4`, `loss`, `normal`, `win`; at 375×667: `normal`
- **Tenfall**: `loss`, `normal`, `over-1`, `over-2`, `over-3`, `win`; at 375×667: `normal`
- **Pull!**: `bird`, `loss`, `normal`, `reload`, `win`; at 375×667: `normal`

## Round 2 (`round-2/`, Joe's review of round 1)

Each game starts from today's game and upgrades it, on Speed's category gradient. Today's frames are enlarged crops of the
December audit sheet (`docs/mockups/speed-galleries/assets/today/levels/`).

- `gallery-<game>.png`: one image per game, today's frame on the LEFT and round 2 beside it at Easy, Normal and Expert, then round 2's moments and finishes.
- `<game>-compare-<easy|normal|expert>-<375x667|390x844>.png`: today | round 2 (both versions where a game has two).

- **Flash**: `easy`, `expert`, `loss`, `normal`, `win`
- **Ascend**: `easy`, `expert`, `loss`, `normal`, `win`
- **Don't Break the Chain**: `bare-easy`, `bare-expert`, `bare-loss`, `bare-normal`, `bare-reverse`, `bare-win`, `ring-easy`, `ring-expert`, `ring-loss`, `ring-normal`, `ring-reverse`, `ring-win`
- **Bonk**: `easy`, `expert`, `flip`, `loss`, `normal`, `win`
- **Tenfall**: `easy`, `expert`, `loss`, `normal`, `over`, `win`
- **Pull!**: `low-easy`, `low-expert`, `low-loss`, `low-normal`, `low-reload`, `low-win`, `side-easy`, `side-expert`, `side-loss`, `side-normal`, `side-reload`, `side-win`

## Round 1 (this folder)

- `gallery-<game>.png` (each gallery page) and `gallery-index.png`.

- **Flash**: `gold`, `loss`, `trap-colour`, `trap-word`, `win`
- **Ascend**: `loss`, `play`, `win`
- **Don't Break the Chain**: `loss`, `play`, `reverse`, `win`
- **Bonk**: `a-easy`, `a-expert`, `a-flip`, `a-hard`, `a-loss`, `a-normal`, `a-win`, `b-easy`, `b-expert`, `b-flip`, `b-hard`, `b-loss`, `b-normal`, `b-win`
- **Tenfall**: `loss`, `over`, `play`, `win`
- **Pull!**: `easy`, `expert`, `hard`, `loss`, `normal`, `reload`, `win`
