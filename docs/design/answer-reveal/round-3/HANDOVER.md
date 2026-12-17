# Game first · Implementation handover

**Design proposal for a separate implementation session.** [Review the comparisons](README.md) before choosing a layout. The recommended default is B. This PR contains only Markdown and rendered PNGs.

## Build one reveal shell

Keep [AnswerReveal](../../../../src/components/duel/AnswerReveal.tsx) responsible for the stored result, waiting states, personal and room views, practice progression and the existing reveal sequence. Use [RevealScreen](../../../../src/components/duel/RevealScreen.tsx) for the shared regions and [ArcadeReveal](../../../../src/components/duel/ArcadeReveal.tsx) for replay pictures and room charts. The game supplies its board, game-specific view controls and a short description of the outcome. The shell owns the header, score, progress line, bottom actions and sheet.

| Region in CSS px | 375 × 667 | 390 × 844 |
| --- | ---: | ---: |
| Hybrid A header | 52 | 56 |
| Score strip with 3 px progress line | 62 | 76 |
| A or B stage | 501 | 650 |
| C combined header | 96 | 104 |
| C stage | 519 | 678 |
| Bottom actions and clearance | 52 | 62 |
| Puzzle stage width | 351 | 366 |

A orders header, board, score and actions. B moves the same strip above the board. C puts the score in the top right and Breakdown below it, with the clock or achievement under the motif. Preserve the reading order for assistive technology. Changing the layout must not remount the game, restart the count or reset the selected stage.

Keep the viewport and safe-area handling in PhoneShell. These are bare viewport measurements. Reserve the home indicator and device insets on real phones. Protect the stage before adding detail. Move secondary facts to Breakdown when space is tight. Keep every interactive control at least 44 × 44, use Archivo for chrome, retain 10 px as a floor and prefer 12 px or larger. Fit long names, allow two lines or move optional metadata. Never truncate. Retest the [stage, boards and cell radii](../../../../scripts/answer-board-size-check.ts) with real renderers, including the lower-score and hero fixtures. A visual study cannot certify live resize behaviour.

## Background and header

Paint the game palette once on the full viewport, including behind safe areas. Carry the light source through header and footer. Use a subtle dark tint, a fine keyline and a local contrast surface under controls. Keep high-contrast foregrounds at 4.5:1 or above. Avoid a second solid footer. Extend scenery at the edges without changing the world scale, puzzle geometry or input coordinates. Keep the actual board unobscured. The opaque navy Championship surface begins only after the reveal phase.

Use [Hybrid A](https://github.com/Joefed98/brain-blitz-duel/pull/739) with a 46 px ring, a 28 px [game motif](../../../../src/design/components/GameMotif.tsx), name, context and menu. Practice has a static ring. These reveal studies keep the motif visible and put white remaining seconds alongside it. This adapts the live header’s numerical countdown so the short reveal retains the game identity. Use a single clock source for ring, text and footer. Suppress any on-stage live total or Overcharge hold that could compete with the earned score.

## Score and motion

Use the authoritative result once it arrives. A missing score is distinct from zero. Reserve the strip while pending. Give the confirmed number the strongest type weight. Its underline fills by the fraction of 200 awarded. The [existing tier thresholds](../../../../src/lib/results/tiers.ts) remain authoritative. Coral below 100 and cyan from 100 are proposed colour treatments only. Use the game outcome as the label. Charged begins at 150, Supercharged at 175, Overload at 190 and Lightning at 200. Give 200 the cut gold plate, warm highlights and a quiet resting spark. Never infer a win from the colour.

[Storyboard at 375 px](sheets/celebration-375x667.png) · [Storyboard at 390 px](sheets/celebration-390x844.png)

| Exact example | Intended motion |
| --- | --- |
| 0–550 ms | Count towards the confirmed 200. The 128 at 320 ms is an animation frame only. Keep the board still. Announce the final award once. |
| 550–700 ms | Land on 200. A narrow shimmer crosses the plate. Keep the digits legible. |
| 700–850 ms | Sparks travel along the progress line. Leave hit targets active and clear of decorative layers. |
| 850–1,050 ms | A brief gold pulse reaches the target rings. Two side sparks frame the target. The tiles and equation remain visible. |
| By 1,250 ms | Return to the resting plate and normal board lighting. Reopening a sheet or reconnecting does not trigger an encore. |
| Reduced motion | Crossfade from the reserved strip to the final value over 120 ms. No rolling digits, moving highlights, pulsing rings, travelling particles or haptic sequence. Keep the board and actions fixed. |

These times illustrate the puzzle beat. Keep the existing landing time for each game, including arcade. Bind the celebration to the current sequence and shared deadline. Do not introduce a new pause. With battery saving, omit travelling effects. Decorative frames must never be written to storage, used for standings or announced as scores.

## Practice

Keep Back, Challenge and Play again in fixed positions. Show one concise milestone using the same game, level and compatible revision. Read the previous best before applying this result. For the illustrated 188 → 200, the improvement is **New best +12**. Missing history means unknown until the read succeeds. First attempt requires a confirmed empty history. First 200 requires confirmed prior history at the intended scope. If that history is unavailable, use Lightning alone.

Respect the [practice rules](../../../../src/lib/practice/progressRules.ts). A newly earned star requires a qualifying Easy, Normal or Hard result of at least 175. Expert earns a crown instead. A repeat qualifying score alone cannot establish a new achievement. Suggested priority is first 200, newly earned crown or star, best delta, first attempt. Retain other earned details in the sheet. Offer the next level only when the current progression logic and level list allow it. The invitation can be dismissed without losing the result or actions.

## Submitted answers, privacy and room progression

1. **Waiting.** Render only the player's own locally submitted or acknowledged entries plus public givens. Use one neutral style for all entries, including mistakes. The proposed overlay never mounts a solution, correctness layer, opponent answer or hidden game state, even off-screen or in accessibility labels. For secret or memory games, preserve only the last legally visible snapshot. If none exists, show the game motif and submission status. The two waiting frames deliberately show no score. If a result is confirmed before solution release, keep solution access gated independently.
2. **Own answer.** Use the [room route](../../../../src/routes/duel.$code.tsx) and [shared deadlines](../../../../src/lib/duel/catalogue.ts). Rooms allow 9 seconds for puzzles and 10.5 seconds for arcade. Practice waits for the player. A sheet, selector, network retry or animation never extends the clock. Reconnect to the current phase. Room Challenge is eligible only when submissions close.
3. **Comparison.** Keep the existing automatic switch three seconds after score landing where eligible. Selecting a view manually stops the automatic switch. The two-player arcade comparison retains the folded track. Two-player puzzles stay personal. Three to sixteen players use [race lanes](../../../../src/lib/duel/raceLanes.ts) with authorised markers, identity rings and a gold You outline. Keep names with avatars. Use an initial if artwork is unavailable. Keep opponent scores unprinted during comparison. A pending seat has no score-derived position. Compact markers are display only. Preserve 44 px controls for view changes.
4. **Between rounds.** Follow the [Broadcast and Championship hybrid](https://github.com/Joefed98/brain-blitz-duel/pull/744). Round results order players by the current round only. Standings show cumulative totals and the gap. Keep the live format's tie-breaks, placings and Continue rules. [Room flow](../../../../src/lib/duel/roomFlow.ts) allows up to 8 seconds for results and 10 for standings. In the example Sol is second on Box Six, then third overall, five behind Jo.
5. **Final round.** Remove all comparison controls, opponent markers and winner hints. Keep the player's own answer and award. [Scores are in](../../../../src/components/duel/ScoresAreIn.tsx) lasts 3.5 seconds with completion status in seat order, no rival scores and no Continue. Hold finalists behind identical anonymous artwork. Suppress identity, position, colour, accessibility and sound clues until the announcement. Only then show the winner and final order. Respect joint winners. The gallery samples key frames, without adding phases or replay controls.

## Breakdown and historical data

Tapping the confirmed score or the labelled Breakdown button opens the same sheet. Anchor it below the persistent header. Leave the clock visible, preserve the underlying board and return focus on close. Keep the close control reachable. Allow internal scrolling for longer lists. Use the game accent on the upper border, earned values and bars. State the gap in words, such as “60 points short of 200”. Omit the gap at 200. Use a single progress line when that is all the result supports.

**The saved award and the saved revision travel together.** Use the room row or confirmed practice result, with its own puzzle stamp, level, answer, time and available parts. Render puzzle parts from stored detail and arcade lines through [the existing formatter](../../../../src/lib/duel/revealBreakdown.ts). Do not grade in the client, add a missing component, assume a zero penalty or apply today's maxima to a historical record. Retain signed adjustments, caps and costs when actually supplied. When details are missing, show the confirmed award alone. A historical replay that cannot be drawn keeps its stored result.

For Gemstone revision 15, clearing is **89/108**, with 83 base and 6 already included for Overcharge. Eighteen of the 247 gems counted twice. The colour line awards nine per goal up to four on this deal, so four of six earns 36/36. The total is 89 + 0 + 36 + 10 + 5 = 140. Do not repeat the bonus in a separate additive row or generalise this threshold to other levels.

### Cards and Board revision check

[Side-by-side examples](sheets/cards-390x844.png) · [#741](https://github.com/Joefed98/brain-blitz-duel/pull/741) at `f37abc36d`. The Normal seed 3 proof runs below were replayed and graded locally using that branch's own witness inputs, with 24 ticks between actions. All six returned 200 without a replay flag. They show why the total cannot identify the scoring rules.

| Game | Earlier result | New result |
| --- | --- | --- |
| Free Cell | Rev 6 · cards 105, par 50, speed 45 | Rev 7 · cards 120, par 50, speed 30 |
| Summit | Rev 5 · cards 105, peaks 30, run 10, clear 10, stock 20, speed 25 | Rev 6 · cards 120, run 30, stock 25, speed 25 |
| Mahjong | Rev 4 · pairs 150, no shuffles 20, speed 30 | Rev 5 · same split on the proof deal. Respect the new deal stamp. |

The comparison gallery retains the actual earlier Free Cell 191 and Summit revision 3 play. The new score sheets use distinct #741 proof runs. Do not transfer a best, practice signature or offline cache entry between incompatible stamps.

## Integration by game family

Recheck branch heads when implementation begins. Share the shell and retain each game's own presenter. Use the completed renderer or stored summary as appropriate. Maintain one selector per independent view group. Avoid constructing a solution for a game that never exposes one.

| Draft work | What must survive the integration |
| --- | --- |
| [Logic #730](https://github.com/Joefed98/brain-blitz-duel/pull/730) and [small fixes #740](https://github.com/Joefed98/brain-blitz-duel/pull/740) | Box Six keeps Compare, Yours and Solution. Show corrections and blanks with distinct marks. Polypotions retains flask order, actual pours and the numbered shortest route. Keep both fixture paths. |
| [Pattern #731](https://github.com/Joefed98/brain-blitz-duel/pull/731) and [Attention #732](https://github.com/Joefed98/brain-blitz-duel/pull/732) | Retain the game's scaled surface, tray and panel groups, and first missed view. Matchmaker distinguishes unmatched pairs without exposing covered cards early. |
| [Number #733](https://github.com/Joefed98/brain-blitz-duel/pull/733) | Preserve each stage, exact route order and solution. Ballpark pairs submitted markers with true positions. Integer Pyramid retains separate stage and answer controls. A valid submitted route may differ from the stored solution. |
| [Speed #734](https://github.com/Joefed98/brain-blitz-duel/pull/734) and [Word #735](https://github.com/Joefed98/brain-blitz-duel/pull/735) | Preserve timed sequence summaries, engine-backed puzzle views, word order and given letters. Keep private words sealed until release. |
| [Cards #736](https://github.com/Joefed98/brain-blitz-duel/pull/736) and [stamps #741](https://github.com/Joefed98/brain-blitz-duel/pull/741) | Show the last legal table. For a cleared Summit, caption the original layout, mute it and mark it cleared. Preserve the real stock and final discard. Keep the historical grader and renderer paired. |
| [Strategy #737](https://github.com/Joefed98/brain-blitz-duel/pull/737) and [Action #738](https://github.com/Joefed98/brain-blitz-duel/pull/738) | Keep Gemstone's replayed board and capped parts. High Rise extends the city down to the street. Roofbound keeps the correct finish pose. Reuse the final frame without advancing the simulation or replaying the whole finish hold. |
| [Retro #742](https://github.com/Joefed98/brain-blitz-duel/pull/742) and [#743](https://github.com/Joefed98/brain-blitz-duel/pull/743) | Preserve pixel geometry, HUD-free final boards and existing timelines. Keep game fonts inside the artwork. Sports and other engines use their existing final state, event summaries or score-only fallback. |
| [Header #739](https://github.com/Joefed98/brain-blitz-duel/pull/739), [results #744](https://github.com/Joefed98/brain-blitz-duel/pull/744) and [portrait study #746](https://github.com/Joefed98/brain-blitz-duel/pull/746) | Coordinate one header and one clock. Fit the competitive view uniformly. Extend only non-interactive scenery. Hand off player colours, seats, room phase and privacy state to the next screen. |

## Evidence

- Round 2 reference panels are the [original PNGs](../round-2/README.md). Eleven main plays retain those server-graded fixtures and their [source notes](../README.md#capture-notes), including the diagnostic caveat for compact replay inputs. The background, placements, interaction cues, names, clocks, practice history and room membership are illustrative. No live user data was used.
- Roofbound uses #738 at `5e4d4bc53`, Normal, seed 8, revision 15. The alternating gate route from its action proof reached the end with zero saves and a confirmed 200. The gallery captures `drawCorridor` 460 ms into that finish. High Rise uses the same branch's `drawRise` with the historical 18-floor geometry and the street visible. Its loss overlay was withheld to show the city. That frame is a presentation study, not a newly graded run.
- The previous Exact best of 188 uses the same seed 41 solution with 29 seconds left. The new result is 200. The Expert crown uses seed 1, all three stored routes joined in order, and 14 seconds left for 180. First attempt, first 200 and newly earned status are illustrative history flags. The storyboard's intermediate count is decorative.
- The six-player journey combines local [server grades](../../../../src/lib/duel/gradeAnswer.server.ts) for Exact, Polypotions, Box Six, Exact, Polypotions and Summit. Sol's six awards are 185, 166, 110, 200, 198 and 200. Maya's are 199, 180, 178, 200, 200 and 117. The last round uses the complete or shortened Summit route. Room totals are sums of those grades. Other lane positions come from graded seed 41 submissions. These are hypothetical rooms, not a live multiplayer recording.
- Before rollout, exercise all active and historical games, both phone sizes, safe areas, long names, screen readers, reduced motion, battery saving, phase expiry, rejoin, late arrivals and ties. Run existing board-size, no-wrap, reveal-score, replay, privacy and room-flow checks without weakening their assertions. This study changes none of them.
