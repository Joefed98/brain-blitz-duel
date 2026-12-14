# Word Thief gallery, round 1 (mockups only)

Joe's review of the first half (draft PR #708): bring Word Thief's look in line with the signed-off Word gallery
(draft PR #716, `docs/mockups/word-galleries/` and its README): the lit tiles, the board centred between the header
and the controls, the category gradient all the way down, one big progress figure, and a finish designed on the
board. **Mockups only:** no sim, rule, grader or stage changed; nothing here ships.

Open `index.html` (it works from `file://`; nothing loads from the network). Contact sheet:
`shots/wordthief-contact-sheet.webp`; every frame on its own in `shots/`.

## What it shows

- **Today beside the new look**, seven moments at 390 × 844 and 375 × 667: the first letters, a word banked, a word
  being grown, the grown word, a refused try, mid-round and the goal reached. Every frame is the real deal today's
  pictures came from (seed 77, Normal: the feed `UNIRARRELKTOTIONNOBLIEST`, a letter every 2.4 s) at the same moment,
  and the mid-round and goal-reached moments are the good kit's own moves (`wordthief-kits.ts`).
- **The finish**, four moments each of a win and a loss at both sizes, beside today's reveal (today has no finish on
  the board), then the same animated (Play again replays it).

## The look

- The Word kit's layout and pieces, copied from the Word gallery (`assets/kit*.{js,css}`, `tokens.css`, the rendered
  tiles in `assets/word-art/`, Archivo under the OFL): header 52 px, the one big figure 48 px, the board centred and
  filling the space between them and the controls, which end 16 px above the bottom; the Word blue runs all the way
  down (round 3's shared fix).
- **One big figure:** points of the goal, gold once reached. Today's four chips become the figure, a small Tries chip
  and the feed's pips over the pool (one a letter, the next one breathing), which replace the Letters count.
- **The empty middle used:** your words in a lacquer well that takes the board's spare height, as lit tiles with their
  points, each word's tiles as large as its rows allow (28 to 46 px); the pool on the turned tray under it, six a row
  (seven past 18 letters), 52 px tiles at 390 wide and 50 at 375 (56 at most).
- **Growing:** the word picked lifts with a gold ring; the word being spelled sits in the well over the buttons,
  letters from your word teal, pool letters plain; letters in use dim where they came from. One hint line above the
  well says what is happening (banked, growing, refused).
- **The finish on the board:** a win lights the banked words gold one by one and the figure turns gold ("Goal
  reached"); a loss closes the pool (its leftovers shrink to one dim row) and drops the best words the letters held
  into the board letter by letter in the loss colour ("Time's up"). No banner over the board.

## Tools

- `NODE_PATH=$(npm root -g) node docs/mockups/wordthief-gallery/tools/shots.cjs [--check]` shoots every frame at
  device scale 2 into `shots/` and fails on a page error, a network request, any text cut off or ending in an
  ellipsis, or the board, tray or controls overflowing. Last run: 30 frames, 0 problems.
- `python3 docs/mockups/wordthief-gallery/tools/sheet.py` converts the frames to webp and draws the contact sheet.
- TODAY is the first half's own picture tool (`scripts/shots/wordthief-shots.ts` on #708); mid-round and goal
  reached were captured the same way for this round (the stage, the real server word check, the kit's moves tapped).

## Build notes (no stamp)

Everything here is display only: the figure, the tiles and wells, the hint line and the finish. The missed words in
the loss are `extra.couldHave`, which the grader already returns. The server's dripped feed (the second half) changes
nothing here: the pips show the letters arrived and the next one only as an empty pip.
