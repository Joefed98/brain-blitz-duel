# Ranked screens, 2 Jan 2027: signed beside built

The four screens signed for Ranked in December and the duel score bar (docs/mockup-audit-jan2 on its own branch, rows 1.3, 1.6,
1.14, 3.9 and 3.1). Each sheet has the signed picture first and the built screen beside it. How each one works:
[`accept.md`](../rated/accept.md), [`tape.md`](../rated/tape.md), [`ratings-interface.md`](../rated/ratings-interface.md),
[`ghosts.md`](../rated/ghosts.md), [`score-bar.md`](../rated/score-bar.md).

The pictures are drawn in Chromium at 375 x 667 and 390 x 844. Nothing here has been on a phone.

## On every screen, both sizes

- The signed pictures draw a phone's 9:41 status bar; the app has none, so everything stands about 30 px higher.
- The players, card art, tier emblem (the app's winged one, larger than the signed shield), game tiles and backdrops are the
  app's own in place of the drawings'.

## Match found (row 1.3)

`found-375x667.webp`, `found-390x844.webp`: they have accepted, then both in.

- Both sizes: with no status bar to leave room for, the opponent's card stands 24 px lower and Decline about 10 px lower. Your
  avatar stands a little higher on its card.
- 375 x 667: the cards are 2 px wider.
- Both sizes, drawn here but not in the signed pictures: “Waiting for …” before they answer, “You’re in. Waiting for them.” once
  you have, “Recorded run” in place of their answer against a recorded run, and a player still in placement.

## Tale of the tape (row 1.6)

`tape-375x667.webp`, `tape-390x844.webp`.

- A loss’s cross is a lighter red, to be read on the dark card. “Speed demon” stands on one line.
- Not in the signed pictures: a first meeting, a recorded run, a player in placement, and the moment before the figures arrive.

## The roster with a rating for every game (row 1.14)

`roster-375x667.webp`, `roster-390x844.webp`: Puzzles, then Arcade.

- The page is the app's slate with its lit cards, not near black; the tab bar is today's.
- The switch is 44 px tall, the avatar 44 px with its ring, the rating column 68 px (signed 64), the bar's text 13 px.
- Under the rated games is a “Not rated yet” list, which the signed picture doesn't have.
- The games are today's ranked roster, not the picture's.

## The ghost in a race (row 3.9)

`ghost-375x667.webp`, `ghost-390x844.webp`: the signed picture, the built ghost in Grappler (a test page without
the match's own score bar), then the score bar and its line in the room itself, on Apex.

- The figure is the opponent's own character, see-through (62 %) and washed in their colour; the signed one is one flat shape. It
  hangs on a dashed rope in that colour, as signed.
- The seconds stand in the middle of the score bar, counted from you: “2.1 s behind” where the picture says “2.1 s ahead” of them. The picture's own clock digits, thinner bar and
  “· Grappler” are left out, as the score bar signed in row 3.1 has its own.

## The duel score bar (row 3.1)

`bar-375x667.webp`, `bar-390x844.webp`: signed above, built below, for a lead, a combo, Overcharge, their news and no news.
`bar-play-375x667.webp`, `bar-play-390x844.webp`: the same game in Practice and in Ranked.

The bar is 52 px, not the signed 120, on every phone: a ranked game has exactly its Practice size (Joe, 2 Jan 2027), and the signed bar
fits above no ranked game on any phone size measured (`docs/rated/score-bar.md`).

- One row in place of four: the avatars are 28 px (signed 32), the scores 24 px (signed 26).
- The gap is a number too (“+8”), over a gap bar that stands between the players, 84 x 6 px, not across the screen at 12 px.
- “Game 3 of 3” is left to the screen before the game; its dots stay.
- The event slides over the row for 2.6 s and covers the scores while it does; signed, it had a line of its own under them.
- Overcharge is said once the same way, then counts down as “×2 · 8s” over the gap; signed, it held the line throughout.
- The game's three-dot menu is at the right end, so the opponent's side stands about 20 px further left.
- A combo says “Combo ×3” without the “+12”: the app doesn't know what a combo was worth.
- Added: “finished”, a player who is out, and a race's seconds.
