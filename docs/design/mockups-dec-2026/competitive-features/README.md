# Making Ranked a sport: seasons, rivals, mastery, best moment

Mockups only, for Joe's view (27 Dec 2026). No app code; never merge. Open `index.html`: two directions for each feature at 390 by 844, where each shows on Home, the career page and the match report, what the server and database need, what is earned or could be bought, and the build order.

Round two, one design for each feature from Joe's picks, is in `round-2/`. Joe passed it on 27 Dec 2026; the list of games under Career is the part to build first.

**The final set is in `final/`**: round two with the parts Joe chose from Codex's second opinion, and the facts for the build. Approved by Joe on 27 Dec 2026. Start there.

| Feature | A | B | Suggested |
|---|---|---|---|
| Seasons | The emblem: a season plate, a stud for every ten Ranked wins, struck on the last day | The story: the season as a climb, then five recap cards | A, with B's last card behind Share |
| Rivals | The record: a boxing card before, the whole history after | The bolt: sets of first to five wins, the winner holds it | B, with A's record page behind it |
| Mastery | Five cells for each game, each one thing you did | Your average over the last ten scores | A |
| Best moment | The clip: six seconds from the stored replay | The card: one still, the ball's flight drawn in | A, with the card made first |

Build order: seasons, rivals, best moment, mastery.

## What is real

- The pages around the new pieces are the app's own (Home, the career page), or its own classes and components (Match found, the match report).
- `frames/moment.mp4` and every arcade picture in `frames/` come from stored runs in `scripts/fixtures/replay-runs.json`, drawn by the app's replay drawer (`src/lib/replay/playback.renderer.ts`). The clip is run 406, Top Bins, which the replay scores 200.
- Names, ratings, places and shares of players are made up.

## Files

- `source/seasons.tsx`, `rivals.tsx`, `mastery.tsx`, `moment.tsx`: the pages. `parts.tsx` and `kit.tsx`: shared pieces and the cast. `mock.css`: this round's own styles, on the app's tokens.
- `source/serve.ts <port file>` runs the app's harness; `source/shots.ts <origin> <out> [ids] [--scale=2] [--long]` takes the pictures and reports text under 10 px, cut text, "…" and anything off screen; `--long` swaps in 16-character names.
- `source/film.ts` draws a stored run's frames; `source/clip.ts` puts the score and caption on them (ffmpeg joins the pictures).
- `gallery.ts` writes `index.html`.
