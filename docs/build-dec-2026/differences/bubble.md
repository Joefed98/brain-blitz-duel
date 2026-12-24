# Coral Pop (`bubble`): differences left

Compared with `docs/design/signed-dec-2026/bubble/` at 390x844 and 375x667 on 24 Dec 2026.
Sheets: `docs/design/build-sheets-dec-2026/bubble/` (`390-play-finish.jpg`, `375-play-finish.jpg`, `box.jpg`,
`desktop-1280x800.jpg`). Drawing code: `src/lib/arcade/bubbleReef.renderer.ts`, `src/puzzles/bubbleBox.tsx`.
New look for `bubbleRev` 16 only; older rounds keep their own painter.

Most visible first.

1. **Clusters.** The signed picture hangs two clusters from two double roots. The real deals hang three (one root each) and
   start fuller, so the reef looks busier. The deal is the game's own and was not touched.
2. **The specials' chamber is empty.** The three seats left of the launcher are drawn and show their dim signs (crown, mine,
   torpedo). Nothing can be earned yet: the game has no earned specials until its Stage 2.
3. **375x667: smaller bubbles and launcher.** Bubbles are 32.8 px across, signed 36.5. The game's column of water has a fixed
   height, and at 667 the slot is 599 px tall. The top row sits almost under the header, so only the roots' feet show.
4. **390x844: the top row is about 10 px higher** than signed, for the same reason.
5. **The rope** lies on the game's own danger line, about 19 px nearer the launcher than signed. Its sag is 2 px at most,
   less than signed, so what you see is where the round ends.
6. **Expert's sixth bubble** has no signed picture. It is pearl white with a seahorse, made with the mockup's own Blender
   icon script.
7. **Win finish, first frame.** Signed shows the last bubbles still falling. In the game the finish begins once the reef is
   empty, so the roots draw back while the chests rise.
8. **Loss finish.** The end brightness matches the signed picture; how fast it gets there differs by a frame or so.
9. **Loss at the clock.** No signed picture of its own. It is the line loss without the ripple and the spark. With no chest
   rescued, the reef only dims.
10. **Rescued chests** stand on the launcher's foot and cover a little of it (signed: just clear of it).
11. **Performance box.** The shut chest shows for 0.36 s before the lid opens, and is slightly soft on a 3x screen.
12. **Desktop arena.** No signed picture. The sand is stretched to the arena's width.

Dropped on purpose, because a build note beats the picture or the brief asks for no words: the swap arrows, the "Fast ×2"
badge, the "n pop · n fall" words, the "BIG POP" and "n DROPPED!" pop-ups, and the Bubbles and Treasure strip above the water.

Finishes and box: played in the real app through the shared round-end sequence, each end reached by a played run
(`scripts/shots/round-ends/bubble.ts`), and laid beside the signed pictures in `finish-*.jpg` and `box-*.jpg` by
`bun scripts/shots/signed-compare.ts bubble`. The box's line is the stored one ("3 of 68 bubbles"; signed "2 of 6 chests rescued."). In the compare tool's box sheets the
chest can be caught before its score and words fade in: the tool stops the page's clock but not its CSS. In a round played in
real time the whole box was there 0.85 s after it arrived, and Continue led to the reveal.

Not checked here: a live room, and any phone.
