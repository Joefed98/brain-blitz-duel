# Frame 2a PR 2: the score bug (before above, after below)

Made by `bun scripts/shots/score-bug-shots.ts` against main 85329f72 (before) and the branch (after): each game in
practice on its fixed intro example, a skill-band bot's input log played through the dev-only audit hook (as the screenshot
audit does), frames at seconds 4 and 14 of the page clock. The page clock keeps running in real time between the steps, so
two runs reach slightly different scores: compare what is drawn, not the numbers (the Cabinet's before 58 and after 24 are
two runs of Tilt).

Two arcade games whose own canvas HUD has no score: **Tilt** and **Blockzone** (`tilt-phone.jpg`, `blockfall-phone.jpg`): before, the
header block says "Best –"; after, it is the live Score (2, then 24; 20, then 52).
Two arcade games whose canvas HUD already draws the score: **Roofbound** ("SCORE" chip) and **Pinball** (its points count)
(`flip-phone.jpg`, `pinball-phone.jpg`): the bug does not repeat it; in Practice it shows Best, in a room the Total and place.
Two puzzles, **Operator** and **Colour Flood** (`equation-phone.jpg`, `flood-phone.jpg`): no live score exists, so the plate
shows Best (Practice), Total with the place (room) or Daily.

- `<game>-phone.jpg`: 375x667 and 390x844, before and after, seconds 4 and 14, the header and the top of the world.
- `<game>-1366x768.jpg`, `<game>-1920x1080.jpg`: the computer layout (Tilt's Cabinet score card: the big live Score; Roofbound and
  Operator's Best).
- The plate only draws where its content fits (ScoreBug's `data-score-fit`): on a narrow phone, with the avatar slot and menu beside
  it, a three-digit total or a note such as "2nd of 6" can be wider than the bare block, and the block is then drawn bare, as it was
  before; in a one-on-one room (the opponent's avatar beside the score) it is bare too. At 390 px every case in the showcase is plated; at 375 px
  the shorter ones are; at 360 px the ones with a note are bare.
- `showcase-375x667-after.png`, `showcase-390x844-after.png`: `/dev-design` "Score bug": the faces a room and the Daily give
  (those need a server, so they are drawn there with made-up figures): Tilt in a room (live Score, the place), Roofbound in a
  room (Total and place), a puzzle in a room, Tilt and Roofbound in Practice, a puzzle in the Daily, and the Cabinet's card.
