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

## Round 2 (Joe, 14 Dec 2026): sharper shape icons

Only the marks changed; every screen, size, colour and finish is round 1's. Each bolt, wedge and crest is now drawn in real pixels
at its own size on whole pixels (cards and marks are even sizes, and the table takes 1 px of padding when the room left over
would split into half pixels): fixed pixel strokes that never scale (`vector-effect: non-scaling-stroke`), mitred corners, stripes
on whole pixels, and no blur, glow or shadow on any mark. Solid is a fill with a light keyline, hollow a 3 px line, striped a 3 px
line with 2 px bars, so the three stay clearly distinct, and the one-colour `legend` screen still tells all nine cards apart. The
contact sheet is now drawn at 2x. Redraw: `node docs/mockups/trio-gallery/tools/shoot.mjs`.

## Round 3 (Joe, 18 Dec 2026): the count as a feature

One to three marks now stack on every card. Normal, Hard and Expert deal all 81 cards (shape, colour, count, fill). Easy keeps
three features, shape, colour and fill, with the count fixed at one (27 cards). The shapes, fills, colours and card look are
round 2's. The proposed levels: Easy 12 cards, goal 6; Normal 12, goal 10; Hard 12, goal 12; Expert a 9-card table, goal 10.
All goals are to be tuned with the kits after sign-off. Open `count.html?lv=easy|normal|hard|expert&s=play|found` or `?s=deck`;
`count-sheet.html` is the sheet. Data: `bun docs/mockups/trio-gallery/tools/count-data.ts`. Pictures:
`node docs/mockups/trio-gallery/tools/count-shoot.mjs` (fails on a card under 44 px, a mark under 20 px or text under 10 px).

**Round 3b (Joe, 18 Dec 2026): the bolt.** The levels are signed off as proposed. The bolt is now a fat bolt (`M7 1h13l-5 8h6L6 23l3-10H3z`),
so its hollow fill has an empty middle and its stripes read. Every shape is drawn to fill its whole box (wedge `M12 1 23 22H1z`,
crest `M3 2h18v10.5c0 4.5-4.5 8-9 10.5-4.5-2.5-9-6-9-10.5z`), and the stripes are four bold bars about a ninth of the mark each.
Marks take 94 % of the card's height with 2 px between them. A three-stack can't get a box a third bigger on a 98 px Normal card
at 375×667 (26 → 28 px), but the shapes fill about a third more of their box than before. Sheet: `screenshots/trio-gallery/sheet-trio-count-3b.png`.
