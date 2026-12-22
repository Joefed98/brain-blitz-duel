# Snap gallery round (mockups only)

14 Dec 2026, before Snap's second half. Nothing under `src/` or `supabase/` changed, `bun.lock` is untouched, and the rules,
deal and scoring are the first half's (`snapRev 1`). Bar: the signed-off Speed gallery (#718).

- **Open:** serve the repo root (`python3 -m http.server 8123`), then `docs/mockups/snap-gallery/sheet.html` (the contact sheet)
  or one phone: `snap.html?s=play&at=early|late`, `?s=sweep&p=0.5`, `?s=win`, `?s=loss`, `?s=reveal` (any window size).
- **Real data:** every card is dealt by the first half's `generateSnap` (seed 10003) and the numbers come from the real
  server grade of the great kit player (`bun docs/mockups/snap-gallery/tools/data.ts` rewrites `assets/data.json`).
- **Pictures:** `screenshots/snap-gallery/*.png` (390×844 and 375×667 @2x) and `sheet-snap.png`. Redraw with
  `node docs/mockups/snap-gallery/tools/shoot.mjs snap` (fails on a page error, an outside request, text under 10 px,
  text cut with an ellipsis, text off the screen). "Today" (`today/`) is the first half's real, unregistered stage drawn in the
  app's own game frame by `tools/today.mjs` (needs the Vite dev server).

## What the mockup shows

| Screen | What it does |
|---|---|
| Play | The Speed gradient behind; the board fills down to a big TAP pad. One big figure: matches caught, with the reaction in ms after each catch. The deck gauge (60 pips, three rule stretches) sits inside the board. The cards are lit navy lacquer; what the rule looks at lights up on them (the number glows, the colour band, the sum chip). Late in the run the table tints cyan and speed streaks trail the card. |
| The rule change | A **sweep**, never a banner: a light band carries the next rule's tint across the table while the rule rail (Number, Colour, Make 10) lights the new rule. Three frames in the sheet. |
| WIN | The deck lights up: all 60 cards, each match you caught lit gold, a light band crossing, and the average reaction large beneath. |
| LOSS | The missed card frozen red: cracked, red rim, the card before it beside it, "Missed it" and why. The gauge shows the misses in red. |
| Reveal | The score, four numbers and a picture of the run: one bar per match (taller is faster), grouped by rule, the average as a dashed line, missed matches as dashed stubs, and how the cards sped up. |

Snap has no levels, so the slow start (card 8, 1.3 s a card) and the fast finish (card 53, 0.7 s a card) stand in for Easy and
Expert. The tap target is the whole width of the screen, the cards are a colour **and** a shape (bolt, ring, diamond, wedge),
and there are no banners over the cards.
