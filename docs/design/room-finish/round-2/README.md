# Joulz · Round 2

**Recommendation.** Use the hybrid table for three to sixteen players, a dedicated versus layout for two, and the Championship reveal and podium at the finish. Keep each screen focused on one question. Sol spots a mistake, places third in Box Six, climbs to fourth overall, then goes into Lightbender knowing Jo is 39 points ahead.

![Round 1 Broadcast and Championship beside the proposed hybrid, with the same personal place and four-point lead](compare/directions-390.png)

[Round 1 gallery](../README.md) · [Journeys](#two-journeys) · [Standings](#standings) · [Head to head](#head-to-head) · [Winner storyboard](#winner-storyboard) · [Final results](#final-results) · [Comparison sheets](#comparison-sheets) · [Scope and compromises](#scope-and-compromises)

## Two journeys

![Box Six correction, this round’s comparison, cumulative standings and the next game](compare/journey-375.png)

**Between rounds.** [Game first, direction B in #745](https://github.com/Joefed98/brain-blitz-duel/pull/745) puts the correction on the board. On Box Six, Sol entered 1 instead of 3. The score strip shows 110. Round results replace the board with six scores, ordered by this round alone. The expandable detail explains Sol’s score. Only standings show running totals, movement and the gap to the next place. Lightbender’s tile then becomes the actual round-four intro.

![Summit, the private final-round receipt, anonymous finalists, announcement and Sol’s fourth-place finish](compare/last-round-390.png)

**Final round.** Sol clears Summit for 200. The board stays personal. The room comparison is absent. Scores are in shows Sol first and the other seats in seat order with completion status only. No rival score, running total, medal, leader cue, replay, cumulative order or Continue button. The gold and silver steps stay anonymous until the reveal. After the announcement, Sol’s perfect round gets its own credit despite missing third by five.

The two answer frames reuse the original B board and verdict artwork from [83fa42c](https://github.com/Joefed98/brain-blitz-duel/tree/83fa42c15dab8fdd2ceb52dd39a9a13a1c7aaea5/docs/design/answer-reveal), with mock room context, timing and final-round privacy treatment. Lightbender is a [room harness](../../../../scripts/safe-area-server.ts) capture of the existing intro at the base revision. Other new frames are static designs with illustrative seats and scores. The timer in a frame is the time remaining.

### Individual round results

Use the score column for this game’s award. Time and outcome explain the order. Preserve the available answer summary, timing, tiers, nameplate actions and eligible round highlight. Score-only games can omit the puzzle verdict. Keep a scrollable list above chat and Continue. With Placings, show the points earned separately from the game score. Sol gets five points for third, then sees 12 cumulative points on the next screen.

| View | Full screen |
|---|---|
| Game first · Box Six | [390 × 844](answer-390.png) · [375 × 667](answer-375.png) |
| Six players · this round | [390 × 844](results-390.png) · [375 × 667](results-375.png) |
| Sol’s expanded answer | [390 × 844](detail-390.png) · [375 × 667](detail-375.png) |
| Two players | [390 × 844](result2-390.png) · [375 × 667](result2-375.png) |
| Sixteen players · top plus your seat | [390 × 844](result16-390.png) · [375 × 667](result16-375.png) |
| Equal score and time · shared win | [390 × 844](result-tie-390.png) · [375 × 667](result-tie-375.png) |
| Placings · score and points | [390 × 844](result-points-390.png) · [375 × 667](result-points-375.png) |
| Lightbender · round four | [390 × 844](next-390.png) · [375 × 667](next-375.png) |
| Game first · Summit | [390 × 844](last-answer-390.png) · [375 × 667](last-answer-375.png) |
| Scores are in · six | [390 × 844](held-390.png) · [375 × 667](held-375.png) |
| Scores are in · two | [390 × 844](held2-390.png) · [375 × 667](held2-375.png) |
| Scores are in · sixteen | [390 × 844](held16-390.png) · [375 × 667](held16-375.png) |


## Standings

![Counting in the previous order, placing the cards and settling on Sol’s climb](compare/movement-375.png)

Keep Championship’s navy stage, softly lit rounded cards and medal art. The rows are 57 px high with 5 px gaps on the tall screen and 46 px with 3 px gaps on the short one. Broadcast supplies the cut header, round progress, position, leader and next game. The gold outline and You label travel with the current seat. Keep the avatar, player colour and name together. An initial or equipped icon can stand in for a missing avatar.

**Reading the bars.** Each player’s colour identifies that row. Length shows this round’s addition against the same maximum for everyone. The halfway mark is 100 for Box Six and five placing points in this six-player room. Sol’s 110 fills 55% of the track. The rightmost number is always cumulative. Use the game maximum or the room’s first-place award, never the leader’s result. For an unknown next game retain the existing hidden-card behaviour.

**Suggested motion within the current 2.3-second budget.** Hold the old order at 0 ms. Count Sol from 306 through 361 at 320 ms to 416 at 640 ms. The bar fills in sync. Move whole cards for 320 ms, then mark the two-place gain with a cyan outline at 1.2 seconds. Maya rises from fourth to first with 195, taking the lead from Jo. Give the new leader one light pass and leave the other movement counts readable by 2 seconds. Preserve tap to settle, Continue and the room clock. Reduced motion goes straight to the settled order. The synchronised count replaces the current stagger in this proposal only.

From 11 players, keep your card visible while the rest scroll. The three 16-seat frames are offsets, with the pinned row returning to the list when in view. Finn’s Left tag means an inactive seat retaining its previous 324. A removed seat with status `left` is excluded by the existing ranking rules. At the finish a missing rival may be marked Left without a rank change.

| View | Full screen |
|---|---|
| First round · no movement | [390 × 844](opening-390.png) · [375 × 667](opening-375.png) |
| Old order | [390 × 844](prior-390.png) · [375 × 667](prior-375.png) |
| Halfway through the additions | [390 × 844](adding-390.png) · [375 × 667](adding-375.png) |
| Totals landed before the move | [390 × 844](loaded-390.png) · [375 × 667](loaded-375.png) |
| Movement emphasis | [390 × 844](climb-390.png) · [375 × 667](climb-375.png) |
| Settled · Total Score | [390 × 844](hybrid-390.png) · [375 × 667](hybrid-375.png) |
| One round remaining | [390 × 844](close-390.png) · [375 × 667](close-375.png) |
| After Continue | [390 × 844](ready-390.png) · [375 × 667](ready-375.png) |
| Long names | [390 × 844](names-390.png) · [375 × 667](names-375.png) |
| Shared lead | [390 × 844](tie-390.png) · [375 × 667](tie-375.png) |
| Same score · time decides | [390 × 844](time-390.png) · [375 × 667](time-375.png) |
| Inactive player | [390 × 844](inactive-390.png) · [375 × 667](inactive-375.png) |
| Placings · six | [390 × 844](placings-390.png) · [375 × 667](placings-375.png) |
| Sixteen · leaders | [390 × 844](sixteen-390.png) · [375 × 667](sixteen-375.png) |
| Sixteen · middle | [390 × 844](middle16-390.png) · [375 × 667](middle16-375.png) |
| Sixteen · bottom | [390 × 844](bottom16-390.png) · [375 × 667](bottom16-375.png) |


## Head to head

![Two players, four standings states](compare/versus-375.png)

Keep each person on the same side throughout the match. The large total and written margin do the precise work. A split band shows the share of combined points. Very close scores can occupy almost identical widths. When both are zero, leave the band neutral. On completion, replace the next game with all six round scores. Cyan marks the higher score in each round, with both lit for a tie.

In the comeback, Kit trails 843 to 865 going into Summit and adds 186 against Maya’s 154 to win 1029 to 1019. The two-player scene goes straight to the anonymous finalists. A true draw gives both players equal gold treatment. Equal score alone does not establish a draw.

| View | Full screen |
|---|---|
| Close · standings | [390 × 844](duel-tight-390.png) · [375 × 667](duel-tight-375.png) |
| Clear lead · standings | [390 × 844](duel-wide-390.png) · [375 × 667](duel-wide-375.png) |
| New leader · standings | [390 × 844](duel-flip-390.png) · [375 × 667](duel-flip-375.png) |
| Level · standings | [390 × 844](duel-draw-390.png) · [375 × 667](duel-draw-375.png) |
| Two hidden finalists | [390 × 844](show-dark-duel-390.png) · [375 × 667](show-dark-duel-375.png) |
| Kit’s comeback | [390 × 844](show-duel-390.png) · [375 × 667](show-duel-375.png) |
| Shared result | [390 × 844](show-draw-390.png) · [375 × 667](show-draw-375.png) |
| Close · finish | [390 × 844](end-tight-390.png) · [375 × 667](end-tight-375.png) |
| Clear lead · finish | [390 × 844](end-wide-390.png) · [375 × 667](end-wide-375.png) |
| Comeback · finish | [390 × 844](end-flip-390.png) · [375 × 667](end-flip-375.png) |
| Draw · finish | [390 × 844](end-draw-390.png) · [375 × 667](end-draw-375.png) |


## Winner storyboard

![The steps appear, bronze lands and two anonymous cards charge together](compare/build-375.png)

![A held beat, lights, winner, second place and final results](compare/reveal-375.png)

Times start at the room’s winner scene. The [existing scene plan](../../../../src/lib/fx/showTimings.ts) supplies the deadlines. The frame samples inside those intervals are proposed art direction. The close six-player scene lasts **10.55 seconds**.

| Time | Picture and motion | Frames |
|---|---|---|
| 0–1.35 s | Land sixth through fourth every 450 ms. Leave the stage above them clear for the podium. | [390 × 844](show-seats-390.png) · [375 × 667](show-seats-375.png) |
| 1.35–2.25 s | Lift the bevelled blocks. Place a neutral bolt on each face. The trophy catches the first spotlight. | [390 × 844](show-steps-390.png) · [375 × 667](show-steps-375.png) |
| 2.25–3.25 s | Jo takes bronze. Reveal only third and the lower places. Keep gold and silver blank. | [390 × 844](show-third-390.png) · [375 × 667](show-third-375.png) |
| 3.25–6.25 s | Show two identical anonymous panels. Charge both together. Use neither player’s actual score, colour, avatar, initials nor name. | [390 × 844](show-charge-390.png) · [375 × 667](show-charge-375.png) |
| 6.25–6.95 s | Hold the two fills at the same level. The gold step catches the existing final beat. No numerical count or relative lengths. | [390 × 844](show-peak-390.png) · [375 × 667](show-peak-375.png) |
| 6.95–7.95 s | Let the room go quiet. Dim the beams and keep the question open for one second. | [390 × 844](show-hold-390.png) · [375 × 667](show-hold-375.png) |
| 7.88 s | Bring the spotlights together behind the trophy. Do not introduce player-specific light or sound yet. | [390 × 844](show-flash-390.png) · [375 × 667](show-flash-375.png) |
| 7.95 s | Reveal Maya’s avatar, name, gold step and 1048 together. A single burst frames her avatar. The dark title band keeps the announcement readable. | [390 × 844](show-win-390.png) · [375 × 667](show-win-375.png) |
| 9.35 s | Reveal Kit and 1045. Let the particles settle. The gold and silver difference is three. | [390 × 844](show-silver-390.png) · [375 × 667](show-silver-375.png) |
| 10.55 s | The finished phase enables rematch and sharing. Show the viewer’s result and the full breakdown affordances. | [390 × 844](final-fourth-390.png) · [375 × 667](final-fourth-375.png) |

**No early clues.** The current [scene](../../../../src/components/moments/show/WinnerScene.tsx) counts the two totals before their names. Round 2 substitutes decorative, identical progress. Suppress identity colours, descriptive labels, accessible score announcements, score-derived fill lengths and player-specific haptics until the relevant cue. A player can still know their own earlier scores. The protection applies to what the presentation discloses.

**Skip and reduced motion.** A tap anywhere intentionally jumps this phone to the completed announcement and cancels outstanding local cues. It does not move the shared deadline or expose Play again early. Reduced motion holds a still anonymous stage, reveals the winner on the same cue and adds second on its cue. No moving rays, particles, travel, scale, flash or count. The calm frame shows the settled state. A late arrival joins the current beat.

**Other finishes.** Six players normally take 9.55 seconds. A winning margin of one to five adds one second. Two take 6.30 or 7.30 seconds and sixteen take 10 or 11. For a comfortable win Maya leads by 46. In the comeback she starts the last round third on 813, passes Jo and Kit, and wins by eight. On a genuine tie give both winners the same height, light and simultaneous name cue. Keep the remaining time as a shared hold. For equal scores split by time, name only the actual winner.

| View | Full screen |
|---|---|
| Comfortable victory | [390 × 844](show-wide-390.png) · [375 × 667](show-wide-375.png) |
| Third to first | [390 × 844](show-back-390.png) · [375 × 667](show-back-375.png) |
| Joint winners | [390 × 844](show-joint-390.png) · [375 × 667](show-joint-375.png) |
| Placings announcement | [390 × 844](show-points-390.png) · [375 × 667](show-points-375.png) |
| Reduced motion · anonymous hold | [390 × 844](show-still-390.png) · [375 × 667](show-still-375.png) |
| Reduced motion · settled | [390 × 844](show-calm-390.png) · [375 × 667](show-calm-375.png) |
| After local skip | [390 × 844](show-skip-390.png) · [375 × 667](show-skip-375.png) |


## Final results

![The same six-player game from first, second, fourth and last](compare/views-390.png)

The three metal cards are whole tap targets. **Rounds** and the chevron open the selected player’s breakdown. The expanded view names Maya and shows each addition and running total. Your statistics remain labelled separately. Close returns to the same scroll position. Keep chat, Share and the rematch footer available. The menu retains Leave to Home.

Normally only the host sees Play again. The eligible acting lead can take over if the host is away. Other players see Waiting for the host. Keep forfeit outcomes, absent-player handling, room restart, optional challenge and series actions under their existing conditions. Sixteen-player results start with the podium, your place and See all.

**Total Score and Placings.** Use [the established ranking](../../../../src/lib/duel/ranking.ts). Total Score compares totals then time used. Placings compares accumulated points, then raw total, then time. In these examples the same six rounds produce Maya’s 1048-point win by three in Total Score and Sol’s 39–37 win over Kit in Placings. Jo and Bea both earn 29 placing points. Jo ranks higher on 985 versus 943. Equal scores in one round share the higher placing award. A truly shared first skips second.

**Rewards.** Sol’s 200 earns Perfectionist and Maya’s rise from fourth to first qualifies for Comeback Kid in this example. Only surface [awards](../../../../src/lib/duel/podiumAwards.ts) returned for the match. The highlight example assumes the existing [Play of the game](../../../../src/components/replay/PlayOfTheGame.tsx) selects an eligible Summit moment. Keep its automatic playback and Skip. Omit it if unavailable. Best round is the highest score in this match. The separate device-best example is conditional and proposed.

| View | Full screen |
|---|---|
| You win · host | [390 × 844](final-first-390.png) · [375 × 667](final-first-375.png) |
| Second | [390 × 844](final-second-390.png) · [375 × 667](final-second-375.png) |
| Fourth · host | [390 × 844](final-fourth-390.png) · [375 × 667](final-fourth-375.png) |
| Sixth | [390 × 844](final-last-390.png) · [375 × 667](final-last-375.png) |
| Fourth · guest | [390 × 844](final-guest-390.png) · [375 × 667](final-guest-375.png) |
| Fourteenth of sixteen | [390 × 844](final-full-390.png) · [375 × 667](final-full-375.png) |
| Shared first | [390 × 844](final-joint-390.png) · [375 × 667](final-joint-375.png) |
| Tie-break on time | [390 × 844](final-time-390.png) · [375 × 667](final-time-375.png) |
| Placings | [390 × 844](final-points-390.png) · [375 × 667](final-points-375.png) |
| Maya’s expanded rounds | [390 × 844](final-rounds-390.png) · [375 × 667](final-rounds-375.png) |
| Eligible awards and highlight | [390 × 844](final-awards-390.png) · [375 × 667](final-awards-375.png) |
| Proposed device-best treatment | [390 × 844](final-records-390.png) · [375 × 667](final-records-375.png) |


## Comparison sheets

The two sizes are native pixels. The original mockups remain unchanged, including the historical game tile. All new next-game examples use Lightbender. Round 1 used different illustrative scores. Compare layout and emphasis rather than deltas between drafts.

| View | Full screen |
|---|---|
| B and C beside the hybrid | [390 × 844](compare/directions-390.png) · [375 × 667](compare/directions-375.png) |
| Full round journey | [390 × 844](compare/journey-390.png) · [375 × 667](compare/journey-375.png) |
| Final-round journey | [390 × 844](compare/last-round-390.png) · [375 × 667](compare/last-round-375.png) |
| Score accumulation and movement | [390 × 844](compare/movement-390.png) · [375 × 667](compare/movement-375.png) |
| Storyboard · build | [390 × 844](compare/build-390.png) · [375 × 667](compare/build-375.png) |
| Storyboard · announcement | [390 × 844](compare/reveal-390.png) · [375 × 667](compare/reveal-375.png) |
| Four winning moments | [390 × 844](compare/outcomes-390.png) · [375 × 667](compare/outcomes-375.png) |
| Motion and skip | [390 × 844](compare/access-390.png) · [375 × 667](compare/access-375.png) |
| Two-player standings | [390 × 844](compare/versus-390.png) · [375 × 667](compare/versus-375.png) |
| Two-player finishes | [390 × 844](compare/head-to-head-390.png) · [375 × 667](compare/head-to-head-375.png) |
| Two-player reveal | [390 × 844](compare/duel-reveal-390.png) · [375 × 667](compare/duel-reveal-375.png) |
| Four personal results | [390 × 844](compare/views-390.png) · [375 × 667](compare/views-375.png) |
| Breakdown and rewards | [390 × 844](compare/explore-390.png) · [375 × 667](compare/explore-375.png) |
| Placings journey | [390 × 844](compare/modes-390.png) · [375 × 667](compare/modes-375.png) |
| Sixteen players | [390 × 844](compare/room-390.png) · [375 × 667](compare/room-375.png) |
| Ties and tie-breaks | [390 × 844](compare/ties-390.png) · [375 × 667](compare/ties-375.png) |
| Round 1 vs 2 · podium | [390 × 844](compare/podium-390.png) · [375 × 667](compare/podium-375.png) |
| Round 1 vs 2 · announcement | [390 × 844](compare/winner-390.png) · [375 × 667](compare/winner-375.png) |
| Round 1 vs 2 · head to head | [390 × 844](compare/duel-compare-390.png) · [375 × 667](compare/duel-compare-375.png) |
| Current vs Round 2 · round results | [390 × 844](compare/results-compare-390.png) · [375 × 667](compare/results-compare-375.png) |
| Round 1 vs 2 · winning and last | [390 × 844](compare/before-after-390.png) · [375 × 667](compare/before-after-375.png) |


## Scope and compromises

* **Existing clocks stay in force.** [Answer review](../../../../src/lib/duel/catalogue.ts) lasts 9 seconds for puzzles and 10.5 for arcade. [Ordinary results and standings](../../../../src/lib/duel/roomFlow.ts) wait up to 8 and 10 seconds respectively, advancing early when connected active players continue. Final results before the reveal use [Scores are in](../../../../src/components/duel/ScoresAreIn.tsx) for exactly 3.5 seconds. No new phase or additional time is requested.
* **Proposed presentation and interactions.** Synchronous fills, gap to the next player, temporary movement emphasis, anonymous charge, simultaneous joint announcement, tappable podium steps, running breakdown totals and personal summary are mockups. They use existing match facts. Device-best comparison requires a valid previous local best for the same game and compatible version. Do not infer a personal record from the current match or a missing value.
* **Small screens.** Short cards leave less space for identity details. Preserve the full name with a two-line wrap before shrinking type. Allow additional scrolling if needed. Keep touch areas at least 44 × 44 px and text at least 10 px. Icons, ranks, labels and numeric gains complement colour. The competitive footer takes priority over secondary rewards. The longer team list scrolls and the pinned row consumes one visible slot.
* **Limits.** These studies cover friendly rooms. Keep [the room route’s](../../../../src/routes/duel.$code.tsx) separate rules for rated, knockout, hidden-game and series flows. Timings are illustrated by stills. Physical devices, real-time playback, accessibility services and live network transitions have not been tested. No production feature, score, check or stored value changes here.
