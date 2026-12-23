# Joulz · Final platform review

**One design for Joe’s review.** Ranked leads Home. Rooms sits immediately below it, with Create and Join visible on both phones. Games opens on Puzzles with Arcade one tap away.

![Home on both phones, comparing today, A and the final design](compare/home.png)

## Five decisions

| Tab | From A Refined | From today |
| --- | --- | --- |
| [Home](compare/home.png) | Keep the large rating, gap to the next tier, daily trio and recent games so the next match and last practice run are easy to find. | Restore weekly movement, wallet, streak and daily progress for context. Move the grouped room controls above Today so code holders can join immediately. |
| [Games](compare/games.png) | Keep the weekly pick, three complete tiles per row and points to a star so players can compare goals. | Bring the Puzzles and Arcade switch out of All, keep search and show category counts so players can browse directly. |
| [Compete](compare/compete.png) | Keep the two ratings together and list events vertically so times, entry fees and live status fit. | Restore the match selector and Upcoming / Your results so players can check the queue and revisit events. |
| [Shop](compare/shop.png) | Show all six pieces above one try-on button and group collections below the daily picks so the set is easy to inspect. | Keep item types, prices, favourite hearts and access to coin packs so players can save an item or check affordability. |
| [You](compare/you.png) | Keep the equipped card, compact stats, badge grid and points to the next star so the profile leads back to practice. | Restore the wallet, medals, category filter, ratings, separate Friends and Challenges controls and recent matches so records stay accessible. |

## Phone images

Each comparison sheet shows both first views at native size. Full pages show the dock once at the foot. Invite fits in one view and has no dock.

| Screen | 390 × 844 | 390 full | 375 × 667 | 375 full | Today · A · Final |
| --- | --- | --- | --- | --- | --- |
| Home | [First](screens/home-390.png) | [Full](screens/home-390-full.png) | [First](screens/home-375.png) | [Full](screens/home-375-full.png) | [Sheet](compare/home.png) |
| Games | [First](screens/games-390.png) | [Full](screens/games-390-full.png) | [First](screens/games-375.png) | [Full](screens/games-375-full.png) | [Sheet](compare/games.png) |
| Compete | [First](screens/compete-390.png) | [Full](screens/compete-390-full.png) | [First](screens/compete-375.png) | [Full](screens/compete-375-full.png) | [Sheet](compare/compete.png) |
| Shop | [First](screens/shop-390.png) | [Full](screens/shop-390-full.png) | [First](screens/shop-375.png) | [Full](screens/shop-375-full.png) | [Sheet](compare/shop.png) |
| You | [First](screens/you-390.png) | [Full](screens/you-390-full.png) | [First](screens/you-375.png) | [Full](screens/you-375-full.png) | [Sheet](compare/you.png) |
| Guest after a first game | [First](screens/guest-390.png) | [Full](screens/guest-390-full.png) | [First](screens/guest-375.png) | [Full](screens/guest-375-full.png) | — |
| Return to practice | [First](screens/return-390.png) | [Full](screens/return-390-full.png) | [First](screens/return-375.png) | [Full](screens/return-375-full.png) | — |
| Invite friends | [First](screens/invite-390.png) | [Full](screens/invite-390-full.png) | [First](screens/invite-375.png) | [Full](screens/invite-375-full.png) | — |

## Three moments

- **Guest** just finished Ascend on Easy. Play again and Rooms come before optional saving. The guest has no rating or wallet.
- **Return** shows Home when ranked matchmaking is unavailable. Play again starts a fresh Classic Kakuro run. The player’s best of 162 is 13 short of a star.
- **Invite** follows room creation. The host can share a link or read out K7QM. One more player is needed to start. Settings and chat stay in the room.

## Reading the sheets

**Today** uses fresh Chromium captures of main `73e2e2bc2` with the repository’s safe-area harness, fixed clock, reduced motion and sample accounts. **A** is the original 15 December Refined image from [round one](../README.md) at `0744ccf47`. Both references preserve their own artwork, sample values and viewport crops. The final column uses one illustrative account across the tabs. Weekly and daily picks illustrate the layout.

[Display names](../../../../src/lib/duel/gameNames.ts), [catalogue](../../../../src/lib/duel/catalogue.ts) and [registry](../../../../src/lib/duel/registry.ts) on main give 61 puzzles and 48 arcade games. The puzzle categories are Logic 18, Pattern 12, Speed 9, Attention 7, Word 9 and Number 6. The [practice rules](../../../../src/lib/practice/progressRules.ts) give three stars per playable game, or 327 in total.

### Artwork

The new tiles use mid-play crops from the December mockups. The shop uses the app’s cosmetics. The Captain portraits, celebration and flight use the pose exports from the [final Captain Joulz sheet](https://github.com/Joefed98/brain-blitz-duel/blob/f460361c2a34c2cf56e57fe45bb2bc8eb3d95261/docs/design/mockups-dec-2026/claude/captain-joulz/captain-joulz-sheet.png).

- [Number](https://github.com/Joefed98/brain-blitz-duel/tree/b178f7fda8c80a9d62ffbf414be66ded1e25a88b/docs/design/mockups-dec-2026/claude/number) supplies Checkout, Counterweight, Kakuro and Integer Pyramid.
- [Logic](https://github.com/Joefed98/brain-blitz-duel/tree/f5fcbbd794dd4b373150b6e0548c1f4f7036f26d/docs/design/mockups-dec-2026/claude/logic) supplies Loopline and Lamplighter.
- [Cards & Board](https://github.com/Joefed98/brain-blitz-duel/tree/4235a029f075a96bb98422c528326bdbb63003e0/docs/design/mockups-dec-2026/claude/cards-board) supplies Free Cell.
- [Action](https://github.com/Joefed98/brain-blitz-duel/tree/f460361c2a34c2cf56e57fe45bb2bc8eb3d95261/docs/design/mockups-dec-2026/claude/action) supplies Grappler and Night Shift.

### Fit

The smaller phone moves recent games, untried puzzles and individual star rows below the first view. It shows one complete event before scrolling and uses compact Shop rows. The larger phone shows three events and larger product previews. Both use Archivo and the app’s [design tokens](../../../../src/design/tokens.css). Gold marks actions, the player or first place, with one gold button per view. Controls reserve at least 44 × 44 px. Labels use at least 10 px and at most two lines. These are static layout checks. Touch behaviour and navigation remain untested on devices.
