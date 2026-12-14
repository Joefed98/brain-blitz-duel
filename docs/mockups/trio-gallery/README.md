# Trio gallery round (mockups only)

14 Dec 2026, before Trio's second half. Nothing under `src/` or `supabase/` changed, `bun.lock` is untouched, and the rules,
deal and scoring are the first half's (`trioRev 1`). Bar: the signed-off Pattern gallery (#720).

- **Open:** serve the repo root (`python3 -m http.server 8123`), then `docs/mockups/trio-gallery/sheet.html` (the contact sheet)
  or one phone: `trio.html?lv=easy|normal&s=play|select|found|lock|late|win|loss|reveal|legend` (any window size).
- **Real data:** every table is dealt by the first half's `generateTrio` (seed 10003, proved to hold a trio) and the claims are
  the real kit runs (`bun docs/mockups/snap-gallery/tools/data.ts` rewrites `assets/data.json` for both games).
- **Pictures:** `screenshots/trio-gallery/*.png` (390×844 and 375×667 @2x) and `sheet-trio.png`. Redraw with
  `node docs/mockups/trio-gallery/tools/shoot.mjs` (also fails on any card under 44 px). "Today" (`today/`) is the first half's
  real, unregistered stage drawn in the app's own game frame by `../snap-gallery/tools/today.mjs`.

## What the mockup shows

| Screen | What it does |
|---|---|
| Play | The Pattern gradient behind; one big figure, trios found against the goal (with ten pips); the table of twelve centred between the figure and the dock, filling the width (Easy 84 % of it, as in the Pattern gallery); cards of lit navy lacquer, none under 44 px (the smallest is about 76 × 95). A dock shows the three picked cards and a line of status. |
| Wrong claim | The three cards that did not fit are marked × in red, the rest of the table is greyed under a red veil, and the dock turns red with a draining bar for the 3 s lock. |
| Found | The trio lights gold with a tick, "Trio! +1" is a small word above the table. |
| Past the goal | The figure turns gold; "n beyond the goal"; play goes on. |
| WIN | Every card on the table lit, and a gold thread through the trio that cleared the goal. |
| LOSS | The table dims and the trio still on it is outlined in red dashes. |
| Reveal | Score, four numbers and a picture of the run: a 90-second track with a gold bar per trio (taller is quicker), a red mark for each wrong claim and its lock, and the goal as a dashed line. |

**Colour-blind safe:** shape (bolt, wedge, crest), fill and count carry the difference; colour only repeats it. The fills are drawn
**solid, hollow and striped** (today's third fill is a double outline, which is hard to tell from hollow at a glance): display
only, the same card ids, so no rule or deal change. The `legend` screen shows all nine shape and fill cards in one colour.

Trio has Easy and Normal only, so Normal stands for Expert. Real first-half behaviour the pictures show: Easy's 27-card deck is
used up after the fifth claim, so its tables thin out toward the end (drawn as dashed empty slots).
