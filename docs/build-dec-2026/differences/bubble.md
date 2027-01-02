# Coral Pop (`bubble`): differences left

Compared with `docs/design/signed-dec-2026/bubble/` at 390x844 and 375x667, second pass, 24 Dec 2026.
Sheets: `docs/design/build-sheets-dec-2026/bubble/` (`look-*.jpg`, `finish-*.jpg`, `box-*.jpg` made by
`bun scripts/shots/signed-compare.ts bubble` on a played run). Drawing code: `src/lib/arcade/bubbleReef.renderer.ts`,
`src/puzzles/bubbleBox.tsx`. New look from `bubbleRev` 16 on; older rounds keep their own painter.

**2 Jan 2027, `bubbleRev` 17** (the earned shots and swinging clusters). Two of the old list are closed: Normal, Hard and Expert now hang two
clusters from two double roots, and the seats beside the launcher fill. Compared again at both sizes with the signed look
(`look/mid`, `look/close`, `full-set/`), in the real play screen with real touches and keys.

## At both sizes

1. **Each seat's ring fills.** Signed shows only dim or full. The ring now counts the way there (5 matches, 10 dropped, 2 chests), and while you
   aim, white marks and a faint ball show what this shot would add. Added so "how close is the next one" reads at a glance.
2. **A loaded shot leaves a faint ball in its seat**, and the coloured bubble it replaced waits on the arm. No signed picture shows one loaded.
3. **The Mine's reach is a thin circle, the Torpedo's path a run of lit bubbles** while aiming, with faint bubbles where a cluster would swing to. No
   signed picture shows either.
4. **The roots' arms bend to the bubbles they hold** and a cut arm draws back, so you see which root still holds. Signed draws every pair the same.
5. **Easy hangs three sections from single roots**, as the agreed rules say; the signed picture is Normal's.
6. **The reef starts fuller and its colours lie in patches** (big at the tips, small by the roots); signed scatters them.
7. **Rescued chests are smaller (30, signed 38) in one row** starting clear of the Torpedo's seat, so six never cover it during play. On a win they open in
   the signed six places.
8. **The swap arrows** stand over the next bubble. The signed picture has none. They were there before this build and nothing else shows the tap, so they stay.

## At 375x667 only

9. **Bubbles are 31 px across, signed 36.5**, and the launcher is smaller to match: the column of water has a fixed height and the slot is 599 px tall. (Before
   this build they were 32.8, with the roots hidden behind the header. Now 30 px of root shows over each cluster, signed about 65.)
10. **The Mine's seat takes a tap about 41 px tall**; the other two reach further, up and down.

## At 390x844 only

11. **The top row is about 10 px higher** than signed, for the same reason.
12. **The rope** lies on the game's own danger line, about 19 px nearer the launcher than signed (also at 375x667, by a like amount).

## Because a played round differs from the picture

13. **Win finish, first frame.** Signed shows the last bubbles still falling. In the game the finish begins once the reef is
   empty, so it opens on the bare water.
14. **Box line on a loss** says "2 chests rescued.", signed "2 of 6 chests rescued.".
15. **No signed picture for:** Expert's sixth bubble (pearl white, a seahorse), the loss at the clock, and the desktop arena.
16. **The box's shut chest** is slightly soft on a 3x screen for the 0.36 s before the lid opens.

Dropped on purpose, because a build note beats the picture or the brief asks for no words: the "Fast ×2"
badge, the "n pop · n fall" words, the "BIG POP" and "n DROPPED!" pop-ups, and the Bubbles and Treasure strip above the water.

## Struck on the polish pass (third pass, 24 Dec; the sheets show they match)

- ~~Performance box 10 px too high, and too wide at 375x667.~~
- ~~Performance box wood, gold, coins and button flatter than signed.~~ Grained planks, a planked lid, ridged coin stacks, softer rivets and spark, a glint over the button.
- ~~Win light too faint on the open water.~~
- ~~Light from the opened chests crossed in hard grey wedges over the launcher.~~ A soft haze on the win; one warm cone from each on the loss.

## Struck on the second pass (the sheets show they match)

- ~~Rescued chests stand on the launcher's foot.~~ They stand clear of it, in the signed six places.
- ~~Win finish: chests rise, drift, land and open off the signed clip's beats.~~
- ~~Chests' light beams harder than signed; bubbles' rims duller.~~
- ~~Loss finish: how fast it dims differs.~~
- ~~Performance box line.~~ "Reef clear. All 6 chests saved.", from the stored figures.
- ~~Water behind the box not dimmed.~~
- ~~Header timer at 0 after a win.~~ It now holds the time left, as signed (the shared round end, 24 Dec).

Not checked here: a live room, and any phone.
