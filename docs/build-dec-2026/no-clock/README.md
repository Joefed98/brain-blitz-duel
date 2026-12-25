# Practice with no clock

Built 25 December 2026. The rules come from the plan in draft PR 933 (`docs/build-dec-2026/untimed-practice.md` on
`claude/untimed-practice-plan-dec24`) and the look from draft PR 958 (`r2-nc-*` in
`docs/design/mockups-dec-2026/rooms-practice/` on `claude/rooms-practice-mockups-dec25`). Where they differ on
appearance, the sheets win.

## What the player gets

A puzzle that qualifies has two buttons on its page: gold Play, timed as always, and silver **No clock**. Pressing No clock
spreads pale light from the button over the page in about half a second. The header, frame, sheets and buttons then stay
pale until the player leaves, with "No clock, no score" always in the header. There is no countdown, timer, score, star,
best, challenge or pass progress, or coin. **Show answer** is in the header and asks once. The ⋮ menu has "Leave this
puzzle", and Back leaves too.

## Which puzzles

47 qualify, and all 47 were proved first at every level (`no-clock-grade-check`). **None had to be left out.** The list is
`NO_CLOCK_TYPES` in `src/lib/duel/noClock.ts`.

| Not offered | Why |
|---|---|
| Word Thief, Minefield | Later, as the plan says: both need new rules first |
| Ascend, Don't Break the Chain, Bonk, Tenfall, Pull!, Snap, Hundred Metres, True Colours | The clock is the game |
| Common Ground, Three Cups, Landing Lights | Not a puzzle to take your time over |
| Every arcade game, and rooms | Not part of this |

## How a no-clock round can never count

- The deal has its own server call, and its sealed half carries a no-clock mark that the phone can neither read nor remove.
- Every other practice call opens the seal first and refuses a marked deal before it reads, grades or stores anything: the
  score, the offline queue, the round's start, and the same deal again.
- The no-clock end call refuses a timed deal, so it can't be used to look up a timed answer.
- Its reply has no score in it. All it stores is the used deal's fingerprint, the rate limit and one analytics event
  (`no_clock_played`), which has no score.
- Answers leave the server only from that end call: when the player asks, or when the round ends. Turntable's shortest turns
  are worked out on the server at that moment. No solver or solution was added to the app.
- `no-clock-server-check` runs the real server functions on a real database and compares every table before and after.

Timed play keeps its limits. Seven-digit times, move caps and answer lengths change only inside a no-clock round
(`src/lib/duel/longRound.ts`).

## Pictures

| File | What it shows |
|---|---|
| `sheet-375x667.webp`, `sheet-390x844.webp` | Each signed frame beside the built screen |
| `lights-up-*.mp4` | The press, the light and the board coming in |
| `lights-up-reduced-*.mp4` | The same with Reduce Motion on |
| `answers-390x844.webp` | All 47 answers, asked for on an untouched board |
| `other-screens-390x844.webp` | Screens the signed sheets don't draw |
| `frames/` | The built frames on their own |

They are made by `scripts/no-clock/sheets.ts` on the app itself with its real server functions, in Chromium. Nothing here
has been seen on a phone.

## Every difference from the signed sheets

### The page

1. The puzzle's one-line goal is the app's own ("Fill the grid with 1 to 6 so every cage adds to its sum."). The sheet has
   an older line.
2. At 375 × 667 the "Normal · Your level" line shows above the buttons, with the top edge of the two buttons below it. The
   sheet leaves that strip empty.
3. The bar behind the buttons is solid from its top edge, so nothing shows half hidden behind it at 375 × 667.

### The press and the lights

4. The King of the Hill card turns pale with the rest of the page. The sheet leaves it out of the pale page at 390 × 844.
5. "How to play" and "Challenges" keep their raised bottom edge in the pale page. The sheet draws them flat.
6. The lights stay solid until the board is ready, then the board shows faintly through them, as drawn. On a slow connection
   the solid part lasts longer.

### Play

7. The deals are real ones, so the numbers, cars and letters differ. Gridlock and Nucleus are shown before a first move.
8. Box Six's Pencil and Clear sit together in the middle, as in today's timed game. The sheet has them at the two edges.
9. Box Six's strip says "Filled 16 / 36" with no square picked, and "Cage 11 / 14" with one picked, as today.
10. Nucleus has today's purple starry background. The sheet has plain navy.
11. Gridlock's Undo and Restart are dimmed until there is a move to undo, as today.

### The answer

12. Box Six's answer digits are a little darker than drawn (`#7785AA`, not `#7D8BAF`), because the drawn grey was under the
    3:1 contrast limit for large text. The whole square is tinted, not a patch inside it.
13. The answer panel starts 16 px higher in Gridlock and Nucleus, so it is the same height in every game.
14. Nucleus lists every real word for the deal, often 80 to 160, so the list scrolls. Words the room chat masks are left off
    the list.
15. The other 44 games weren't drawn. Each shows its own answer board under the same pale header and panel.

### The end

16. Box Six's board shows its own gold winning finish behind the panel. The sheet shows the plain finished board.
17. The figures are the round's own: "You took", one fact that suits the game, and the level.

### Not on the sheets

18. The ⋮ menu in the pale colours, with "Leave this puzzle" at its foot. How to play keeps its dark panel over the board,
    inside the pale frame and header, and its first line says the times and scores in it are for timed play.
19. A round that is lost or handed in wrong says "Not solved this time", with "See the answer".
20. Ballpark says "Placed, in your own time" with its closeness, because it has no solved or unsolved.
21. Forage and Trio show Done once the goal is reached, because nothing else would end them.
22. "This is taking longer than usual", with Try again and Leave, on a slow connection.
23. On a tablet or computer the round is a phone-shaped column with pale light either side.
24. With Reduce Motion on, the screen changes at once with no spread and no fade. The words still show for a moment.
25. Matchmaker's opening look is still timed, because remembering it is the game. Labyrinth's gates keep moving.

## Checks

- `no-clock-grade-check`: all 47 at every level, up to 23 hours in, with long wandering, and nothing scored in the reply.
- `no-clock-server-check`: the round leaves nothing behind, and the two kinds of deal can't cross over.
- `no-clock-ui-check`: the page, a whole round, Reduce Motion, the endings, leaving and Back, in the running app.
- `scripts/screens/no-clock.ts`: the new screens for `theme-check` and `no-wrap-check`.
