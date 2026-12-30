# High Rise

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `skyline` | Arcade · Action | `puzzleScoreRev=3` `skylineRev=14` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Arcade · Action**  
**Agreed** · 21 December 2026 · gameplay decision

## Objective

**Agreed** · **Build the tallest tower you can in 60 seconds.** A narrow floor can leave room for steel supports on one side. Land it towards the opposite edge to give the next wide floor more room. The tower stays upright. The skill is reading the pair in advance, then timing both drops.

## Keep

**Agreed** · Gameplay agreed 21 December 2026. Ranked deferred. Keep the tower upright, with a visible overlap and readable steel supports.

## Cut

**Agreed** · Structural lean, hidden weights, toppling, balance meter, streak points, separate gold points, automatic rescue floors after repeated trims and Overcharge.

## Change

**Agreed** · Narrow and wide floors form a planned pair. Before the first tap, show the folding steel supports on the narrow floor and the wide floor coming next. Give accurate edge placements a small, consistent snap tolerance.

**Agreed** · Start with a roof eight windows wide. The incoming floor is six windows wide and carries supports on the left. A wide floor follows.

| Status | First drop | What the player sees | Next drop |
|---|---|---|---|
| **Agreed** | Flush right | Two windows of roof remain exposed on the left. The supports cover both. | An accurate drop can keep all eight windows. |
| **Agreed** | Centred | One window remains exposed on each side. Only the left one gets support. | At most seven windows can stay. |
| **Agreed** | Too far right | The unsupported part breaks off immediately. | The supports cannot save the overhang on the right. |

**Agreed** · Reverse the aim for right-hand supports. The wide floor still needs an accurate tap. Ordinary floors keep the normal overlap rule. A perfect ordinary drop gradually restores lost width up to the original cap.

## Add

**Agreed** · Supports alternate between left and right. They unfold only on their marked side and only over exposed roof beneath them. The next wide floor can land on that temporary platform. Once it lands, it becomes the new roof. Supports never float or award points.

## Controls

**Agreed** · Tap or click once to drop, or press Space, Down or S. Start with three lives, shown as the crane’s three red lamps. Floors slide faster as the tower grows. The next two floors hang small under the crane, and its windsock fills a second before each gust. Trim unsupported overhangs. Pull the camera back for the final tower reveal.

## Levels

| Status | Level | Challenge |
|---|---|---|
| **Agreed** | Easy | Start wide and slow. Teach the two drops with a simple pair. |
| **Agreed** | Normal | Include both support directions, alternating placements and forecast wind. |
| **Agreed** | Hard | Start narrower and put pairs closer together. |
| **Agreed** | Expert | Combine fast movement, gusts and demanding changes of side. |

**Trial** · Introduce the first pair within 20 seconds. Keep the support rules and preview information consistent at every level.

## Scoring

**Trial** · Each landed floor, including a trimmed one, earns 5 points. Forty floors reach 200. Perfect placements and supports help by preserving width. The earlier 85/55/35/25 and 160/40 scoring splits are superseded.

## At time or failure

**Agreed** · A complete miss earns zero and costs one life. Keep the last supported roof. Retry the same floor while the clock runs. If the wide floor misses, leave the braces in place for the retry.

**Agreed** · Scale pairs to very narrow roofs and keep a usable landing tolerance. Give players a chance to recover enough width late on to reach the final floors.

**Agreed** · End at 200, on the last life lost or at timeout. Resolve a drop committed before the buzzer. Accept no new drop after time expires.

## Open details

**Agreed** · **Still to test** — Check whether rushing tiny overlaps beats careful placement, whether the edge tolerance feels fair on narrow roofs, and whether 40 floors is demanding but achievable without Overcharge. Test the target first before considering extra scoring categories. Verify a route to 200 by replay at every difficulty.

**Trial** · **Design history** — The [18 December mockup](https://github.com/Joefed98/brain-blitz-duel/pull/755) showed lean, a projected balance outline and reinforcement. Its original visual sign-off stands. The later visual pass needs to show the exposed roof, unfolding steel and supported landing area clearly. The revised gameplay has no lean or balance indicator. No new artwork or implementation has been approved.

**Agreed** · The [revision 14 simulation](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/src/lib/arcade/skyline.ts) already allowed a narrow floor wholly inside the roof to land off-centre intact, a centred wide floor to grow the roof and perfect ordinary drops to recover width. A running centre of mass would make each placement less influential as the tower grew. The visible supports let players predict the effect of their next tap.

**Trial** · Compare rapid edge drops with deliberate placement. 40 floors in 60 seconds allow 1.5 seconds per floor including recovery. Test width scoring only if rushing consistently wins.

**Agreed** · The balance illustration is superseded. Show an upright stack and the supports under the wide floor.

## Mode fit

**Agreed** · **Ranked** · Deferred by Joe  /  **Best fit** · Rooms  /  Parallel towers, possible side-by-side race later.

**Agreed** · **Competition** — Players build independently with the same seeded floor types, support sides, movement and wind. Show rival height milestones in the feed and keep the landing area clear. Rooms, Score Attack and open cups are suggested fits. A side-by-side race is a future idea. Joe has deferred the Ranked decision.

## 30 December · display only

The revision 15 picture shows the held crane and tower lighting on a win, or the stepped-back view of the finished tower on a loss. The diagram keeps the silver rooms, orange supports and missed floors in view when the answer is resized. No change to the 60-second run, the pairs or the points. [Measurements and pictures](../../audit-dec30/perfect/skyline.md).
