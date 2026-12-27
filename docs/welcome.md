# The first-time welcome

Signed by Joe, 25 December 2026. The design: branch `claude/rooms-practice-mockups-dec25`,
`docs/design/mockups-dec-2026/rooms-practice/` (final sheets and BUILD-NOTES.md). The build beside it, at 390 x 844 and
375 x 667, and what differs: `docs/build-dec-2026/welcome/`.

## What a brand new player gets

1. **Puzzle or arcade?** Two big cards. Puzzle is Ascend, Arcade is Blockzone, both on Easy. Under them (27 Dec 2026):
   "Got a room code? Join a room" (Rooms; the welcome is still owed), Skip (Home; it is over), and the line that playing means
   being 18 or over and agreeing to the beta terms.
2. **Your go.** The picked game's own play screen with one move lit: tap the lowest number, or drag the bar over the gap. No
   clock, nothing counted, and it waits for the player.
3. **That's it**, with what the round asks, its time, and Go.
4. **The round**: an ordinary practice round, dealt, timed and marked like any other, ending in the game's own result box.
5. **The name**, over that result: one the app made up, kept or typed over. The button reads "Keep this name".
6. **What next?** Friends, the Daily, and Ranked only once rated play is open to that player. Go to Home at the foot.

## Who gets it (`src/lib/firstOpen.ts`)

A device with no history here (Home never opened, no practice played, no name, no account, no player session), opening the
app's front door (`/`) with nothing in the address but advertising tags. A first open through any other address goes where it
points. An invitation (a room, `/c/`, a challenge, a shared `?ref=`) uses nothing up: until its game is really played, the
front door still shows the welcome (27 Dec 2026; a dead link or a full room used to cost it). The Daily or a game's own link
ends it, as before.
With no connection at that moment the app opens as usual and the welcome waits for the next open. It is over the moment a
practice game is dealt. `FIRST_GAME_ON_OPEN` (`src/config/betaConfig.ts`) switches the whole of it off.

## How it is built

- It lives on the Practice screen (`/practice?first=1`, `src/components/welcome/useWelcome.tsx`), over the round Practice
  already deals and marks. Nothing in dealing, stamps, timing or scoring knows about it.
- The lesson never makes a move. Ascend's is the coming round's own board under a clock that stands still; its one tap is no
  part of the round. Blockzone's is a board set up for it (`tryBoard.ts`): the player's drag is the only input, and once the
  bar is over the gap the game's own gravity, run fast, does the rest. The round then starts from its own empty well.
- The launch mark stays up until the choice is drawn (12 seconds at most), and the choice stays, as a picture, until the
  lesson's board is (`held.ts`). While the player looks at the cards, both games, the round's screens and its result box are
  fetched, so from the deal on the first game survives a lost connection.
- The cards' blocks and players are cut from the app's own art by `scripts/welcome-art.ts` (`--check`).

## Checks

`first-impressions-check` (who gets it), `welcome-check` (the whole flow in the running app, frame by frame),
`scripts/screens/welcome.ts` (drawn by theme-check and no-wrap-check). The sheets: `scripts/shots/welcome-sheets.ts`.
