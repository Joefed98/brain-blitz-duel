# Pattern review for draft #731

Base a52e20b0b6780e48289f1ed5c9ec8a94d0f77334. Gallery [#720](https://github.com/Joefed98/brain-blitz-duel/pull/720) at e281b29fe20d5e92261edd2ef22ca4ed1aedd651. Git exposed both PR heads. GitHub refused API access to the discussion and description, so any review instructions present only there remain unverified.

## Visual evidence

Each link opens the Round 4 mockup next to the Chromium Practice build at 390×844 and 375×667. Rows show Normal, Easy, Expert, win and loss, then the build's intro and hosted reveal. The gallery has no equivalent intro or reveal frame in that set. These are CSS viewports. The game deals, counts and progress vary from the illustrations. The shared live goal, timer, figures and bottom controls remain in place.

| Game and sheet | Assessment |
| --- | --- |
| [Heave](../../screenshots/redesign-dec-2026/pattern/final/push.webp) | The room fills the width and the gold target reads through the finish. Replaced the cramped, blocked fallback illustration with a 264 px example solvable with Right, Right, Down. Undo costs one move and Reset retains spent pushes. |
| [Chroma Lines](../../screenshots/redesign-dec-2026/pattern/final/flow.webp) | The dot shapes, bright paths and bridge crossings read against the dark grid. At 375 the Expert grid now ends at y587, 12 px above the buttons. Short help mentions the arrows. |
| [Lightbender](../../screenshots/redesign-dec-2026/pattern/final/laser.webp) | The beam remains visible through the win and the failed path stays visible against the dimmed grid. Tray and Fire stay separate. The live board lacks the mockup's beam before firing, as intended. |
| [Skid](../../screenshots/redesign-dec-2026/pattern/final/iceslide.webp) | Normal fills 370 and 355 px square with 10 px margins. Expert uses 370×437 and 343×405, up from 366 and 333 px wide. Kept the 44 px cell ceiling. The final slide lands at the glowing exit. |
| [Tessellate](../../screenshots/redesign-dec-2026/pattern/final/blockparty.webp) | The tray stays reachable below the ivory grid. A completed board glows and the loss marks uncovered cells. Short help now explains rotate and flip. |
| [Gridlock](../../screenshots/redesign-dec-2026/pattern/final/unblock.webp) | Kept the tall lot. The drive-out leads into the player's solved view on a current win. Opening Solution starts playback, or shows the final position immediately in reduced motion. Corrected drag distance in the scaled intro. |
| [Pipeline](../../screenshots/redesign-dec-2026/pattern/final/pipes.webp) | No remaining Easy overflow. The 328 and 315 px boards fit. On the short phone Easy ends at y537 and Expert at y587, with controls from y599 to y651. The lit network and red leak indicators remain distinct. |
| [Topsy-Turvy](../../screenshots/redesign-dec-2026/pattern/final/gravity.webp) | Kept Easy at full usable width. The 370×356 and 355×342 trays leave the controls clear, ending 16 px above the bottom. The final frame shows board three with all 18 home. Instructions include swipe. |

Capture method used the repository's mockup renderer and the real game components in the local Practice harness with seed 41, simulated network replies and development finish hooks. Some finishes use a prepared position or a held grade to show the effect, including Pipeline and Chroma Lines one action short. These images show the finish artwork, not evidence of a server win. The last row uses RoundIntro and AnswerReveal with local example data and graded answers. No physical phone or live multiplayer session was used.

## Competitive behaviour

New Skid, Topsy-Turvy and Heave deals carry patternTimingRev 1 separately from their scoring revisions. The prePatternDec14 pin bypasses it. Old answers retain their historical limits and replay rules. No difficulty or score curves changed.

| Event | Before | Current |
| --- | --- | --- |
| Skid ordinary square | 100 ms or 45 ms reduced | 100 ms both, plus 20 ms per launch and 32 ms per portal jump |
| Topsy-Turvy between boards | 900 ms or 500 ms reduced | 900 ms both |
| Gridlock solved slide | 420 ms before submission | Submit on the slide |
| Tessellate final drop | 200 ms before submission | Submit on the drop |
| Skid, Topsy-Turvy, Heave log | 300, 300, 800 | 4,000 actions each, submit at the answer limit |

Skid commits the move and draft on landing. Reduced motion holds the ball, then places it at the endpoint. Gridlock and Tessellate retain their visual finishes. Lightbender timestamps placements, turns and Fire against the matching phase clock, local in Practice and server-adjusted in Room.

## Verification

* Chromium controlled-clock keyboard and touchscreen runs on Normal gave identical direction logs in both motion modes. Skid's 18 slides took 3,692 ms of movement including the portal. With 40 ms after each input the harness finished at 4,412 ms. Topsy-Turvy took 2,520 ms including two 900 ms holds. Heave took 3,640 ms for 91 steps. The pad stayed locked through the millisecond before each landing or board change. A separate pointer swipe run produced the same 18 Topsy-Turvy directions with 3D active and with reduced motion on the 2D fallback.
* All 32 seed-41 routes scored 200 in both gradeAnswer and gradeRoomAnswer. These are modeled input schedules using the game's solutions and encoders. They include walking between pushes, portal costs, board holds, grid slides, drags, mirror turns and Fire, tray poses and flips, and clockwise taps or reverse holds. They establish reachability for this seed only. Twelve extended logs with 302 or 802 prefixed actions solved on current deals and failed on the old limits.
* Seven original demo rows matched their pinned public deals and stored score, correctness and time. Four [current rows](../../scripts/fixtures/pattern-dec14-demos.json) also matched. PuzzleIntroDemo playback produced 200 for Chroma Lines at 12,542 ms, Skid at 19,908 ms, Topsy-Turvy at 12,418 ms and Gridlock at 16,605 ms. All four graded 200 through sealed Practice calls, saved and served back in disposable local PostgreSQL. The save command overlays these rows by game. Original files and live data are untouched.

### Checks and release gates

Passed TypeScript (tsc --noEmit), git diff --check, pattern-redesign-blockparty-check (67), pattern-redesign-flow-check (159), pattern-redesign-laser-check (50), pattern-redesign-unblock-check (6,488), standard-pattern-check (212), practice-stamps --check (104 games) and game-guide-check (366).

| Check | Outstanding result |
| --- | --- |
| pattern-redesign-gravity-check | Three failures. Two expect the smaller Easy size and one requires identical bytes before the timing revision. |
| pattern-redesign-iceslide-check | 42 passed, one source scan forbids mentioning Skid in the stamp module. |
| pattern-redesign-push-check | 651 passed, 16 live comparisons omit the timing field. |
| pattern-overhaul-demos-check | 431 passed, two failures. Expects flowRev 3 and replays without the bridge and one-way rules. |
| pattern-demos-check | 188 passed, 34 failures with local PostgreSQL. The archived set is still compared to live deals and saves for four games. The offline run had 18 failures. |
| pattern-redesign-gravity-browser-check | Server route passed. The Practice warm-up timed out at 300 seconds waiting for Ready. Stopped during retry. Direct stage runs above do not cover all browser fallback cases. |
| demo-intro-check | Cross-category run stopped before completion. Pattern intro captures and scoped playback are reported separately. |

Joe's review is required before any check edits. The [exact timing and demo proposals](pattern-final-checks.patch) supersede the earlier demo-stop proposal. Also pending from the reviewed head are [Easy sizing](pattern-topsy-cells-check-diffs.patch), [the era count](pattern-era-count-check-diffs.patch) and [phone gap](pattern-phone-gap-check-diffs.patch). The last two checks were not rerun here. All four patches passed git apply --check together. None were applied or run as modified tests. Approval wording in inherited patch comments does not establish approval.

Keep the draft open for review. Resolve the outstanding expectations and rerun the interrupted browser coverage before release. No full laptop suite, merge or deployment.
