# Orbit's fuel as a bar in the panel (lane F, desktop size, 4 Dec 2026)

**Status: PROPOSAL, built on `polish/f-orbit-fuel-bar` (from main `0ef76c11`), no PR yet.** The lane A lines below are
held for Joe's yes/no. Presentation only: no stamp, sim, deal, timing or scoring change; phones and the upright board
are untouched (the row exists only where Orbit already notes its Fuel row, on the turned board, `spriteTurn() !== 0`).

Joe, 30 Nov 2026: "Orbit's fuel in the panel should be a bar". Today the turned board's panel row is the text
"Fuel 51%" (gold at a quarter or less). It becomes the same row with a thin bar under it; the percentage stays as the
row's own text, so the bar is never the only signal. With the panels hidden the corner tools' `FocusHud` draws the same
`HudRows`, so the bar shows there too.

## The lines (each lane A or shared file)

1. `src/lib/arcade/hudPlacement.ts` — `HudItem` gains `bar?: number | undefined` (a 0–1 level); `noteHud` copies it clamped:
   `if (item.bar !== undefined && Number.isFinite(item.bar)) out.bar = Math.max(0, Math.min(1, item.bar));`
2. `src/lib/rated/liveHud.ts` — `LiveHudItem` gains `bar?: number | undefined`; `same()` compares it:
   before `…|| !x.main !== !y.main) return false;` → after `…|| !x.main !== !y.main || x.bar !== y.bar) return false;`
3. `src/components/duel/ArenaGamePanel.tsx` — `HudRows` draws, after the value span, only when `item.bar !== undefined`:
   `<span className="arena-hud-bar" aria-hidden="true" style={{ "--arena-hud-bar": item.bar } as CSSProperties} />`
   (the import gains `type CSSProperties`).
4. `src/polish-layout/game-fx.css` — `.arena-hud-bar` (6 px track on `--jz-well` with `--jz-well-shadow`, fill `--jz-win`, gold
   via `.arena-hud-row[data-gold]`), and `.arena-hud-row:has(.arena-hud-bar) { flex-wrap: wrap }`. Tokens only, no new colour.
5. `src/lib/arcade/orbit.renderer.ts` (not lane A) — the turned board's note adds `bar: share`.

No check line changes. Gemstone, Ricochet and every other game note no `bar`, so their rows are unchanged.

Shots: `screenshots/desktop-size-orbit-fuel/` (turned board, 1366×768 and 1920×1080, panels shown and hidden, before from
main, after from this branch).
