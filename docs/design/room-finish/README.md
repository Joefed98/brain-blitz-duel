# Joulz · Who moved, who won?

**[Combined journey · #745 top score, cleaner standings and the championship reveal](journey/README.md)**

**[Open the final polish · Round 2 comparisons and revised trophy timing](polish/README.md)**

**[Open Round 2 · Refined standings, round results and winner storyboard](round-2/README.md)**

## Round 1

**Use Broadcast between rounds and Championship at the finish.** In round three, Sol rises from sixth to fourth. Maya earns 195, jumps three places and leads Kit by four. Broadcast gives Sol a fixed place to look while the other five rows move. At the finish Maya and Kit both add 185. The three-point lead survives. Championship gives that moment to the winner, then tells everyone else where they finished.

![After round three, from left to right, Evolution, Broadcast and Championship. Sol moves up two.](compare/middle-390.png)

![The same close finish from Kit’s phone on the shorter screen.](compare/second-375.png)

[Today](#today-on-729) · [All screens](#full-screen-gallery) · [Motion](#motion-storyboards) · [Future ideas](#optional-future-placements)

## Three directions

| Direction | What to look at | Trade-off |
| --- | --- | --- |
| **A · Evolution** | One continuous navy table, medals, initials, a gold edge for you and the familiar metal steps. A compact round recap connects the biggest gain with the margin. | Least relearning. In the full room the eye still has to find the pinned row. Keep this as the quieter option. |
| **B · Broadcast** | Read your position in the upper left, then the leader’s margin. Player colours stay attached to the names. The thin line fills by the round gain out of 200 in these examples. The right column always holds the total. | Best for a changing order. Six simultaneous fills compete with the final score, so retire them when the winner takes the stage. |
| **C · Championship** | Give the round’s strongest performance a medal. At the end, set the names on the steps, bring in the cup and show your total, final contribution and distance to first. | Strongest finish. The steps replace the first three table rows, so the entire player step needs to open the same round detail as a regular row. |

These are static presentation studies for friendly rooms using **Total score**. Names, scores and round orders in the proposals are illustrative. The same six seats are viewed from different phones. The host can finish anywhere. This gallery uses the project’s Archivo font, player palette, tile art, avatar renders, Captain Joulz, medals, trophy and podium blocks. The menu icon, score lines, recap and step layout are proposals. No new controls are wired.

## Today on #729

![Six-player route captures of round results, standings, winner reveal and podium.](compare/today-390.png)

Captured first from **f2d73cc271d1d49b6712a3d84892215f53ae250d** with the [screen harness](../../../scripts/safe-area-server.ts) and [room fixtures](../../../scripts/theme-screens.ts) in headless Chromium at 1×. These are independent states of the real components with stubbed network calls. The fixture’s short round count, long guest names, clock values and scroll boundaries are visible as rendered. In the [short-screen capture](compare/today-375.png) the commentary covers part of the next-game card. The proposals reserve separate space for the recap and next game.

| Current screen | 2 players | 6 players | 16 players |
|---|---|---|---|
| Round results | — | [390](today/result-6-390.png) · [375](today/result-6-375.png) | — |
| Standings | [390](today/standings-2-390.png) · [375](today/standings-2-375.png) | [390](today/standings-6-390.png) · [375](today/standings-6-375.png) | [390](today/standings-16-390.png) · [375](today/standings-16-375.png) |
| Winner reveal | — | [390](today/winner_reveal-6-390.png) · [375](today/winner_reveal-6-375.png) | — |
| Finished | [390](today/podium-2-390.png) · [375](today/podium-2-375.png) | [390](today/podium-6-390.png) · [375](today/podium-6-375.png) | [390](today/podium-16-390.png) · [375](today/podium-16-375.png) |

### Behaviour to preserve

* **Sequence.** The [room route](../../../src/routes/duel.$code.tsx) separates a single round’s scores from the cumulative table. Between rounds it chooses [DuelOverall](../../../src/components/duel/DuelOverall.tsx) for two or [Standings](../../../src/components/duel/Standings.tsx) for larger rooms. The last result goes to the shared winner scene, then [FinalResult](../../../src/components/duel/FinalResult.tsx) with two scores and a round breakdown, or [Podium](../../../src/components/duel/Podium.tsx) with expandable scores. Awards and eligible highlights can follow. Rated, knockout and series flows have their own overrides.
* **Ranks.** [Standings](../../../src/lib/duel/scoring.ts) provide round score, total, position and previous position. No movement on round one. [Ranking](../../../src/lib/duel/ranking.ts) compares total, then less tie-break time. Placings rooms compare placing points first, then total and time. In that mode retain its label, use round points and points for the main columns and compare the lead in points. Keep raw score separate. A shared place skips the next ordinal. [Tie notes](../../../src/lib/duel/tieDisplay.ts) explain equal figures split on score or time. The two tie studies hold the top totals at 520 and change only the tie-break. A shared round high highlights both players.
* **Identity and capacity.** [Room colours](../../../src/lib/duel/playerLook.ts) follow the seat across Play again. Keep the nameplate and equipped identity where available, falling back to an initial or icon. Keep the player card available from the name. [Sixteen seats](../../../src/lib/duel/types.ts) fit by scrolling. From 11 players, pin your row and collapse the finish to the leaders and your place with See all. The three full-room views are scroll offsets of one list. The pinned row rejoins the list once visible.
* **Departure.** Finn’s example is an inactive seat retaining 324 with no new points. A seat with status `left` is excluded from standings. At the finish [goneAtEnd](../../../src/lib/duel/roomFlow.ts) can also mark a missing rival Left without changing place. An eligible lone player can Finish now. Use the recorded forfeit outcome in that case.
* **Controls.** [Continue](../../../src/components/duel/ContinueFooter.tsx) marks this player ready. The next round starts when all connected active players have continued or the ten-second standings deadline expires. Keep chat beside it. The host normally sees Play again, which requests the room restart. If the host is away, the eligible acting lead can take over. Other players wait and can still share or use the menu to leave for Home. Keep the existing room chat and Share availability rules. No automatic rematch.

## Full-screen gallery

Each link opens a full viewport. **390** is 390×844 and **375** is 375×667. Sheets preserve the original pixels. A dash means there is no separate sheet for that row.

| View | A · Evolution | B · Broadcast | C · Championship | Compare |
|---|---|---|---|---|
| Two players | [390](A/duel-390.png) · [375](A/duel-375.png) | [390](B/duel-390.png) · [375](B/duel-375.png) | [390](C/duel-390.png) · [375](C/duel-375.png) | [390](compare/duel-390.png) · [375](compare/duel-375.png) |
| Six players after round one | [390](A/opening-390.png) · [375](A/opening-375.png) | [390](B/opening-390.png) · [375](B/opening-375.png) | [390](C/opening-390.png) · [375](C/opening-375.png) | — |
| Three rounds played | [390](A/middle-390.png) · [375](A/middle-375.png) | [390](B/middle-390.png) · [375](B/middle-375.png) | [390](C/middle-390.png) · [375](C/middle-375.png) | [390](compare/middle-390.png) · [375](compare/middle-375.png) |
| One left, three points apart | [390](A/close-390.png) · [375](A/close-375.png) | [390](B/close-390.png) · [375](B/close-375.png) | [390](C/close-390.png) · [375](C/close-375.png) | [390](compare/close-390.png) · [375](compare/close-375.png) |
| Shared lead | [390](A/shared-390.png) · [375](A/shared-375.png) | [390](B/shared-390.png) · [375](B/shared-375.png) | [390](C/shared-390.png) · [375](C/shared-375.png) | — |
| Equal scores, faster leader | [390](A/time-390.png) · [375](A/time-375.png) | [390](B/time-390.png) · [375](B/time-375.png) | [390](C/time-390.png) · [375](C/time-375.png) | — |
| Six long names | [390](A/names-390.png) · [375](A/names-375.png) | [390](B/names-390.png) · [375](B/names-375.png) | [390](C/names-390.png) · [375](C/names-375.png) | [390](compare/names-390.png) · [375](compare/names-375.png) |
| Finn has left | [390](A/away-390.png) · [375](A/away-375.png) | [390](B/away-390.png) · [375](B/away-375.png) | [390](C/away-390.png) · [375](C/away-375.png) | [390](compare/away-390.png) · [375](compare/away-375.png) |
| After Continue | [390](A/ready-390.png) · [375](A/ready-375.png) | [390](B/ready-390.png) · [375](B/ready-375.png) | [390](C/ready-390.png) · [375](C/ready-375.png) | — |
| 16 players · top | [390](A/full-390.png) · [375](A/full-375.png) | [390](B/full-390.png) · [375](B/full-375.png) | [390](C/full-390.png) · [375](C/full-375.png) | [390](compare/full-390.png) · [375](compare/full-375.png) |
| 16 players · middle | [390](A/full-mid-390.png) · [375](A/full-mid-375.png) | [390](B/full-mid-390.png) · [375](B/full-mid-375.png) | [390](C/full-mid-390.png) · [375](C/full-mid-375.png) | — |
| 16 players · bottom | [390](A/full-end-390.png) · [375](A/full-end-375.png) | [390](B/full-end-390.png) · [375](B/full-end-375.png) | [390](C/full-end-390.png) · [375](C/full-end-375.png) | — |
| Two-player finish | [390](A/duel-final-390.png) · [375](A/duel-final-375.png) | [390](B/duel-final-390.png) · [375](B/duel-final-375.png) | [390](C/duel-final-390.png) · [375](C/duel-final-375.png) | — |
| You win | [390](A/win-390.png) · [375](A/win-375.png) | [390](B/win-390.png) · [375](B/win-375.png) | [390](C/win-390.png) · [375](C/win-375.png) | [390](compare/win-390.png) · [375](compare/win-375.png) |
| You finish second | [390](A/second-390.png) · [375](A/second-375.png) | [390](B/second-390.png) · [375](B/second-375.png) | [390](C/second-390.png) · [375](C/second-375.png) | [390](compare/second-390.png) · [375](compare/second-375.png) |
| You finish last | [390](A/last-390.png) · [375](A/last-375.png) | [390](B/last-390.png) · [375](B/last-375.png) | [390](C/last-390.png) · [375](C/last-375.png) | [390](compare/last-390.png) · [375](compare/last-375.png) |
| Shared win | [390](A/joint-390.png) · [375](A/joint-375.png) | [390](B/joint-390.png) · [375](B/joint-375.png) | [390](C/joint-390.png) · [375](C/joint-375.png) | [390](compare/joint-390.png) · [375](compare/joint-375.png) |
| 14th of 16 | [390](A/full-final-390.png) · [375](A/full-final-375.png) | [390](B/full-final-390.png) · [375](B/full-final-375.png) | [390](C/full-final-390.png) · [375](C/full-final-375.png) | — |
| Guest waiting for host | [390](A/guest-390.png) · [375](A/guest-375.png) | [390](B/guest-390.png) · [375](B/guest-375.png) | [390](C/guest-390.png) · [375](C/guest-375.png) | — |

## Motion storyboards

![Broadcast shows Sol going from 306 to 492 and moving from sixth to fourth.](compare/B-round-375.png)

**Round three.** Hold the previous order while additions appear, count from each prior total, pause with the totals in, then move each identity to its new place. Sol goes 306 → 399 → 492. Maya goes 325 → 423 → 520. The old rank stays labelled until the rows settle. A uses one table, B synchronises the colour fills with the numbers, C keeps the round high above the movement. The synchronised count is a proposal. [Current motion](../../../src/lib/duel/standingsReveal.ts) lands lower places first, shares the last beat for joint leaders and ends within 2.3 seconds. Stay within that window, keep Continue live and let a tap settle the view.

![Championship reveals the three-point win, then Kit’s second-place finish.](compare/C-finish-375.png)

**Names last.** Follow the [existing plan](../../../src/lib/fx/showTimings.ts) for six players in a close finish. Lower places land first, then the steps and Jo. Counting begins at 3.25 s. Silver stops at 6.25 s, gold at 6.95 s. Maya appears at 7.95 s, Kit at 9.35 s. The shared scene ends at 10.55 s. [Skip](../../../src/components/moments/show/WinnerScene.tsx) settles this phone only. Never surface rematch before the finished phase. For a draw reveal the shared result without a sole winner. With reduced motion show settled values, omit travel and sparks, and retain the shared deadline.

| Direction | Score and order | Winner and finish |
|---|---|---|
| A | [390](compare/A-round-390.png) · [375](compare/A-round-375.png) | [390](compare/A-finish-390.png) · [375](compare/A-finish-375.png) |
| B | [390](compare/B-round-390.png) · [375](compare/B-round-375.png) | [390](compare/B-finish-390.png) · [375](compare/B-finish-375.png) |
| C | [390](compare/C-round-390.png) · [375](compare/C-round-375.png) | [390](compare/C-finish-390.png) · [375](compare/C-finish-375.png) |

| View | A · Evolution | B · Broadcast | C · Championship | Compare |
|---|---|---|---|---|
| Previous order | [390](A/start-390.png) · [375](A/start-375.png) | [390](B/start-390.png) · [375](B/start-375.png) | [390](C/start-390.png) · [375](C/start-375.png) | — |
| Halfway through additions | [390](A/count-390.png) · [375](A/count-375.png) | [390](B/count-390.png) · [375](B/count-375.png) | [390](C/count-390.png) · [375](C/count-375.png) | — |
| Totals before reorder | [390](A/land-390.png) · [375](A/land-375.png) | [390](B/land-390.png) · [375](B/land-375.png) | [390](C/land-390.png) · [375](C/land-375.png) | — |
| Settled ranks | [390](A/middle-390.png) · [375](A/middle-375.png) | [390](B/middle-390.png) · [375](B/middle-375.png) | [390](C/middle-390.png) · [375](C/middle-375.png) | [390](compare/middle-390.png) · [375](compare/middle-375.png) |
| Finalists counting | [390](A/chase-390.png) · [375](A/chase-375.png) | [390](B/chase-390.png) · [375](B/chase-375.png) | [390](C/chase-390.png) · [375](C/chase-375.png) | — |
| Both scores locked | [390](A/gold-390.png) · [375](A/gold-375.png) | [390](B/gold-390.png) · [375](B/gold-375.png) | [390](C/gold-390.png) · [375](C/gold-375.png) | — |
| Winner named | [390](A/champion-390.png) · [375](A/champion-375.png) | [390](B/champion-390.png) · [375](B/champion-375.png) | [390](C/champion-390.png) · [375](C/champion-375.png) | — |
| Runner-up named | [390](A/pair-390.png) · [375](A/pair-375.png) | [390](B/pair-390.png) · [375](B/pair-375.png) | [390](C/pair-390.png) · [375](C/pair-375.png) | — |
| Finished screen | [390](A/second-390.png) · [375](A/second-375.png) | [390](B/second-390.png) · [375](B/second-375.png) | [390](C/second-390.png) · [375](C/second-375.png) | [390](compare/second-390.png) · [375](compare/second-375.png) |

## Optional future placements

The following concept boards are separate from all match screens. Every number on them is illustrative.

| View | A · Evolution | B · Broadcast | C · Championship | Compare |
|---|---|---|---|---|
| Optional treatments | [390](A/future-390.png) · [375](A/future-375.png) | [390](B/future-390.png) · [375](B/future-375.png) | [390](C/future-390.png) · [375](C/future-375.png) | — |

| Idea | Where it could go | What exists today |
|---|---|---|
| Best individual round | A · under the player’s round breakdown. Show the round and game, including equal bests. | Stored round scores support a match maximum. The dedicated highlight is proposed. |
| Perfect 200 | C · an achievement under the steps, after the result has settled. | [Game maxima](../../../src/lib/duel/roundMax.ts) vary. [Perfectionist](../../../src/lib/duel/podiumAwards.ts) already recognises game-specific perfects. Reserve this extra mark for an actual 200. |
| Winner replay | C · below the summary, only for a supported recording. | [Play of the game](../../../src/components/replay/PlayOfTheGame.tsx) can already feature a highlight. A guaranteed winner-specific replay would require an eligible run. |
| Ranked change | B · beside your final place in a rated result only. | [Rated rooms](../../../src/components/rated/multi/MultiScreens.tsx) have separate handling. Only show a confirmed change, never estimate one from friendly totals. |

## Reading and interaction

Mockups use 13 px or larger type, tabular scores and 44×44 px or larger controls. Names remain whole. At greater lengths allow a second line, grow the row and scroll the list above the footer. Use explicit You, Left, shared ranks and direction with movement counts alongside colour. Announce the settled place, gain and lead once. Keep player detail and score expansion accessible with distinct focus actions, a visible focus ring and descriptive names. These are design targets for implementation. The PNGs demonstrate layout at the two specified viewports and do not establish device or assistive-technology behaviour.
