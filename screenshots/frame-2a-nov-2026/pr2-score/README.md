# Frame 2a PR 2: the score bug, Joe's design "F without the bolt" (before above, after below)

Made by `bun scripts/shots/score-bug-shots.ts` against main 85329f72 (before: Best text, no stripe) and the branch (after): each game
in practice on its fixed intro example, a skill-band bot's input log played through the dev-only audit hook (as the screenshot
audit does), frames at seconds 4 and 14 of the page clock. The page clock keeps running in real time between the steps, so two
runs reach slightly different scores: compare what is drawn, not the numbers (the Cabinet's before 58 and after 24 are two runs
of Tilt). The "after" runs include main ec94823e, so the new timer colours show too.

What is drawn:
- **A 3 x 26 px stripe in the category colour** before the game name and its sub-line (in the gap beside the name, so the name keeps
  its room): red for Arcade, teal for Logic and so on.
- **The live score** (an arcade game that publishes one and whose own canvas HUD does not show the score): a large gold number
  (`--jz-gold-ink`, the Title score role) with a 2 px, 58 px line under it on the `--jz-line` track that fills towards 200 at the score's
  share (24 of 200 is the short gold stub). A subtle tick when the number changes; under reduced motion no tick and the line steps.
- **Where the canvas already shows the score** (Roofbound's SCORE chip, Pinball's points, Gemstone, Five Hands) **and for puzzles**: the
  context in quiet text, no gold and no line: "Best 132" in Practice, the room place ("2nd of 6") in a room. Here Practice has no best
  yet, so nothing is drawn at all.
- No box, background or border, and no bolt.

- `tilt-phone.jpg`, `blockfall-phone.jpg`: the live score and its line (Tilt 2 then 24, Blockzone 20 then 52).
- `flip-phone.jpg`, `pinball-phone.jpg`: the HUD shows the score; the header draws nothing (no best yet) and never repeats it.
- `equation-phone.jpg`, `flood-phone.jpg`: puzzles, nothing (no best yet).
- `<game>-1366x768.jpg`, `<game>-1920x1080.jpg`: the computer layout; Tilt's Cabinet score card has the big gold number with the same line.
- `showcase-360x640-after.png`, `showcase-375x667-after.png`, `showcase-390x844-after.png`: `/dev-design` "Score bug" at the live header's width: a three-digit
  live score (187 of 200) fits at 360 px (clear of the name by 62 px and of the menu by 40 px), a room place, Best, the Daily's place and
  nothing, plus the Cabinet card. The room and Daily faces need a server, so they are drawn there with made-up figures.
