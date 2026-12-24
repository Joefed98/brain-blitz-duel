# The tab pages, from the platform Final (24 Dec 2026)

Home, Games, Compete, Shop and You, with the guest, return and invite moments, built from the FINAL column of the
platform round (PR 847, `docs/design/platform-round-one/final/`) with Joe's changes of 24 Dec: the same structure, with
colour and depth. Presentation only: no rating, coin, streak, price, purchase, matchmaking, room or server call changed.

- `<tab>.jpg`: the first view at 390×844 and 375×667, Today, Final mockup, Built. `<tab>-full.jpg`: the whole page.
- Make them again: `bun scripts/shots/tabs-final-shots.ts --out=<dir>`, then `python3 -I scripts/shots/tabs-final-sheet.py`.
- The background is one shared class, `.jz-slate` (`src/design/slate.css`; DESIGN.md "The slate page"). The results session's
  branch (`claude/results-build-dec24`) wasn't on GitHub when this was built, so the class was made here for both to use.
- `check-lines.patch`: the five check lines still waiting for a yes (a size, a picture, a button's look, a behaviour, and
  a line of the closed `THEME_SCREENS` list). **Not applied**: until then those checks fail. Lines that only followed the
  moved, renamed or regrouped layout were approved on 24 Dec 2026 and are in the checks.
  To try them: `git apply docs/design/tabs-final-build/check-lines.patch`.

## Differences from the mockup

The mockup's names, numbers and game pictures are samples; the app shows its own (games, tiles, counts, set, events).

**Every tab.** The slate page, lit cards and pills (Joe's change). The app's tab bar height. The Shop tab only where the
Shop switch is on.

**Home.** The jigsaw is the app's own puzzle-piece art. The rival line, share welcome and Add to Home Screen hint stay when due. A
long name shrinks (10 px at least). One closing row: Friends, or a guest's Save your progress. A computer keeps six in Jump back in.

**Return.** "Normal", the app's word for the level, not "Classic". No "Ranked · Compete" row under the banner. **Guest.** The banner shows the game's own tile.

**Games.** Categories and moods in the app's order. One game of the week for both sides. See all only when a shelf holds
more than three. The play icon is the app's bolt. The page always opens on its front; the side (Puzzles, Arcade) is remembered.

**Compete.** The player's tier still colours the top of the page and the rating box's edge; over it "Tiers" is white, not
cyan, so it can be read. Events sit in one lit panel. Boards keep their medals and card bands.

**Shop.** Items are drawn from the app's own item art, large, filling their tile. Today's cards are larger than the mockup's
at 375×667, so they start lower. Collections rows show real items and counts. The shelves are behind Browse all, Collections and Get
coins. The light sweep and glow run twice each time an item scrolls in, then stop (battery), and never under Reduce Motion or Battery saver.

**You.** The player's own card, not the mockup's Captain. Badges in a lit panel. Levels say Normal, where
the mockup says Classic. The ratings keep their tier and match counts. The brain profile, matches and medals open from rows.

**Invite.** The app's Captain (arms up): the mockup's flying one isn't in the app. Copy link and the ⋯ menu stay (Show on a TV,
Disband). Leave asks before it closes the room. "1 of 16" is not a link. Shown while the host is alone; the lobby after that is as
before, on the slate.
