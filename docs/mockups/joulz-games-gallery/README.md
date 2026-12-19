# Joulz games gallery (mockups only)

One gallery round for each of the three Joulz arcade games, The Storm, Charge & Bank and Circuit Duel (first halves in
draft PRs #703, #698 and #701), to the same rules as the Retro and Action redesign galleries Joe signed off (#711,
#712). Nothing here is built into the app: open `index.html` in a browser (it works from `file://`). These are meant to
be Joulz's best games, so they clear the same bar.

## The rules (every game)

- The world fills the screen down to the controls: no dead space.
- Clear item readability.
- A slim HUD with ONE big main figure.
- No big banners over play (small juice words are fine).
- A designed in-world WIN and LOSS finish before RUN BANKED (as #712's finishes page).
- The reveal's run picture is kept (today's RunPicture, upgraded to the same bar where needed).
- No text ever cut with "…".
- The game's look and identity are kept: black and gold, electricity. An upgrade of today's look, not a re-skin.

Every mockup sits beside TODAY (the game branch's real stage, captured with its own screenshot tool) at 375 × 667 and
390 × 844; every mockup is also a PNG at both sizes (device pixel ratio 2), and each game has one contact sheet.

## The three games

| Game | Mockups | README (what changed, open questions) | Contact sheet |
| --- | --- | --- | --- |
| The Storm (`storm`) | [storm/index.html](storm/index.html) | [storm/README.md](storm/README.md) | `screenshots/joulz-games-gallery/storm-sheet.png` |
| Charge & Bank (`chargebank`) | [chargebank/index.html](chargebank/index.html) | [chargebank/README.md](chargebank/README.md) | `screenshots/joulz-games-gallery/chargebank-sheet.png` |
| Circuit Duel (`circuit`) | [circuit/index.html](circuit/index.html) | [circuit/README.md](circuit/README.md) | `screenshots/joulz-games-gallery/circuit-sheet.png` |

Pictures live in `screenshots/joulz-games-gallery/<id>/`, scripts that reproduce them in `scripts/joulz-gallery/<id>-*.ts`.
