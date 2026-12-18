# Sound cues: the Number redesign (14 Dec 2026)

The Number redesign (Joe's gallery, draft #717; `src/lib/duel/numberRedesign.ts`) adds these moments. Each slot is in
`src/lib/fx/manifest.ts` playing a library stand-in until Joe's file arrives: **name the file exactly as the slot**
(`target.chainLit.mp3`), put it in `public/sounds/` and point the slot's `url` at it. Lengths are targets; effects are
trimmed and levelled to the library on the way in (docs/sound-cues/levels-nov-2026.md).

| Cue | Trigger | Length | Stand-in | Line to record |
|---|---|---|---|---|
| target.chainLit | Exact: the target is hit and the chain of steps lights gold, pill by pill | 700 ms | balance.stageClear | Brass plates lighting one after another: a rising run of three bright brass pings ending on a warm chord. |
| target.routeShown | Exact: the buzzer, your closest ringed and a route that worked shown in cyan | 800 ms | moment.stage.fail | A soft falling two-note glass chime, then a quiet shimmer as the route appears; kind, not harsh. |
| numline.marksDrop | Ballpark: a line's fifth number is placed (or the buzzer), and the marks drop onto their true spots | 600 ms | checkout.thud | Five small brass weights sliding down a glass tube in quick succession, each settling with a soft click. |
| numline.wideMiss | Ballpark: a dropped mark lands 20 % or more from its spot (the mark shakes) | 500 ms | moment.stage.fail | A low, soft wooden knock with a short buzz; a gentle no. |
| numpyramid.timeUp | Integer Pyramid: the buzzer, the pyramid shakes and the figure counts its gold seams | 700 ms | moment.stage.fail | A heavy stone block settling with a low grind, then a quiet dust patter. |
| balance.timeUp | Counterweight: the buzzer, the beam shudders and the figure names the short side | 700 ms | moment.stage.fail | A brass beam knocking against its stop with a low, damped clang. |
| kakuro.clueSets | Kakuro: a clue is tapped and its digit sets show in the Runs line | 120 ms | tick | A light paper flick, like a card turned over. |
| kakuro.timeUp | Kakuro: the buzzer, the board shakes and the figure counts the runs that add up | 700 ms | moment.stage.fail | A soft wooden tile click followed by a low muted chord. |
| checkout.gameShot | Checkout: the last board checks out, “Game shot” over the board and the finish ring lit gold | 900 ms | checkout.stageClear | A dart thunking into the board, then a short pub-crowd cheer and a referee’s “Game shot!”. |
| checkout.timeUp | Checkout: the buzzer, “Bust” over the board, the darts drop out and the board dims | 700 ms | moment.stage.fail | A dart clattering off the wire to the floor, then a low muted groan from the crowd. |
