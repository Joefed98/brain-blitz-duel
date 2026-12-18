# Rummy Rush gallery (mockups only, Dec 2026)

A gallery round before Rummy Rush's second half, to the rules of the signed-off Cards & Board gallery (draft PR #713,
`docs/mockups/cards-board-gallery/`, signed off by Joe on 14 Dec 2026): start from today's game and upgrade it on the
same card table. **Mockups only**: nothing under `src/` or `supabase/` changes; rules, deal and scoring are unchanged
(`rummyRev` 1, still unregistered, draft PR #699).

Open `index.html` in a browser (add `?size=375x667` or `?size=390x844`). `sheet.html` is the contact sheet.

- The kit (`source/lib.js`, `source/style.css`) is copied from the Cards & Board gallery: the table, the real card atlas
  and felt from `public/cards-board/`, the game frame, the RUN BANKED marquee and the no-"…" fit rule. The font is
  Archivo from `public/fonts/` (OFL). Nothing loads from the network.
- Today's frames (`assets/today/`) are the first half's own pictures (`screenshots/new-games-dec-2026/`, drawn by
  `bun scripts/shots/rummy-shots.ts`).
- Build: `python3 docs/mockups/rummyrush-gallery/source/build.py`. Pictures and checks:
  `bun scripts/shots/new-games-gallery.mjs --gallery=rummyrush` loads the page in headless Chromium at both sizes,
  fails on any error, network request, text under 10 px, "…", text cut or clipped by its box or outside its phone, and
  writes `screenshots/rummyrush-gallery/rummy-<nn>-<frame>-<size>.png` and `sheet.png`.

## The pictures

| Picture | What it shows |
|---|---|
| `01-today-play` | Today: the hand as one row along the bottom (66 px cards on 390 × 844, 56 px on 375 × 667), melds marked by a thin gold line, a wide empty band in the middle of a flat blue world. |
| `02-new-start` | The Cards & Board table: lit green felt, wood rail, lamp light, shadows, top-down. The stock (its depth drawn) and the discard at the top, the melds as tagged spreads in the middle ("RUN · 4–6 ♠"), the loose cards along the bottom edge. Loose cards 76 px on 390 × 844 (+15 % on today's hand, +38 % on the signed-off card games' 55 px), 72 px on 375 × 667 (+29 % / +36 %). One figure, the header's score; brass plaques for turn, stock and melded. A small prompt pill under the piles. |
| `03-new-drawn` | After a draw: the 7♠ lands on the run it extends, lifted in gold, the tag grows to 4–7 ♠; the prompt asks for a discard. |
| `04-one-away` | One away: a small pill names the cards that would take you out; the discard glows when it is one of them. |
| `05-win-1-rummy` | **Win** on the table: the last discard flies to the pile, the spreads open up into a row each, lit gold, with sparks, and one small juice line "RUMMY! · OUT IN 9 TURNS". |
| `06-win-2-run-banked` | Then RUN BANKED with today's four parts (melded, went out, quick out, speed); the score shown once. |
| `07-loss-1-buzzer` | **Loss** (the buzzer): the melds stay lit, the cards left over dim on the felt under a red outline, their row headed "LEFT IN HAND · 2 CARDS · 19 PTS", a small "TIME · ONE CARD SHORT". |
| `08-loss-2-run-banked` | Then RUN BANKED: melded counts the six; no out, quick out or speed. |
| `09-today-reveal` | Today's reveal: four numbers and a still of the final table. |
| `10-reveal-win` | The reveal as a picture of the run: the big score, one line, the final table on a small felt (spreads tagged), and the turns as a strip: each turn's thrown card, a dot for where you drew (stock or pile), a gold bar for the cards in melds after it, the last turn lit. Three numbers under it. |
| `11-reveal-loss` | The same after the buzzer: the leftover cards dimmed with their points, the strip ending short of seven. |

## Notes for the second half

- Display and layout only; no stamp. On Hard and Expert (no melds shown today) every card stays in the bottom row in
  suit order and the middle shows the table's lamp only.
- The reveal's turn strip needs the replay's per-turn figures (draw source, card thrown, cards in melds after the turn)
  in the stored breakdown: worked out by the server's replay, so nothing is trusted from the phone and no stamp changes.
