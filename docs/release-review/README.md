# Joulz release review

> [Current approval register and rehearsal results](checkpoint.md) · This page records the earlier baseline.

**Hold the laptop run.** This checkpoint follows `d5e37acce0bee180ceae4f5f9833cbcf9a82dbdf`. No check, assertion, fixture, threshold, live scoring rule or deal generator changed. The seven diffs in this folder are exact review copies only. No recordings were published.

## Decisions implemented

- 4.08–4.16 replace only “Time’s up” with “Time ran out”. TypeScript, production build and the unchanged game identity check passed (74 games, 432,552 assertions). At 375×667 and 390×844 in Chromium I triggered timed losses for Balance, Exact, Checkout, Kakuro, Integer Pyramid, Ballpark, Clay Shoot and Whack. The text fit on both screens. Tenfall showed “22 short” on expiry as its condition requires. I measured the replacement text in that loss node on both screens by substituting it in the browser. This verifies fit only. I did not observe the alternate branch naturally.
- 4.18 adds Kakuro to the Number presentation guard. The server can return the original. The phone rejects that log and falls back to the still. All eight old Number answers still graded correct at 200. All six active old presentations were rejected. Retired recordings remain intact.

## Recording evidence

I captured production pointer input in a local browser harness with current example deals. Number used the recorder and introductory player in a 360×340 host. Playback submitted the saved answer body on each phone, excluding the timeline suffix from the equality check and grading the playback answer at the saved time. Action used controlled game ticks with browser presses, holds, swipes and releases. The submitted runs matched across phones. The table shows Number playback grades and Action submission grades. Each row also passed local example selection, server practice grading, save and readback using isolated PostgreSQL and loopback services. No live data was used.

| Game key | 375×667 | 390×844 | Additional evidence |
|---|---:|---:|---|
| balance | 200 | 200 | New controls, recorded on tall phone |
| target | 200 | 200 | Same first tile on both sizes |
| checkout | 200 | 200 | Direct dart taps |
| kakuro | 200 | 200 | New log eligible and submitted |
| numpyramid | 200 | 200 | All four boards |
| numline | 200 | 200 | All fifteen drags |
| flip | 200 | 200 | Roofbound 15, eight-second score 86 |
| swing | 200 | 200 | Grappler 20, eight-second score 28 |
| ricochet | 200 | 200 | Moon Climb 8, eight-second score 46 |
| skyline | 200 | 200 | High Rise 14, eight-second score 89 |

Action replay checks sampled every seventh tick through the 480-tick window, rendered five distinct frames per game and checked window judgement and every scoring maximum. Roofbound needed an offscreen canvas in the headless renderer. All six historical Action digests and unflagged grades matched. Iron Wall and Orbit keep their existing examples. The new perfect routes use trial index 1 in the humanSeed field. The old bot cannot be relied on to regenerate them.

**Two playback corrections are in the integration code.** Both opt in through attributes on the proposed recordings only. Neither affects playable boards or existing logs.

- Exact, Ballpark and Kakuro use their recorded 375×667 geometry inside the scaled demo. Viewer-relative CSS previously hit 10 instead of 9 on Exact, reduced Ballpark to 188 and prevented Kakuro submission on the tall phone.
- Integer Pyramid and Checkout commit discrete pointer changes before the next hit test. A late frame could deliver down and up before React committed the selection. Both passed a further 390×844 run at 115 ms per frame. An earlier simulation duplicated cancelled callbacks and was discarded after tracing duplicate presses.

## Requests for separate approval

1. [Number recordings](number.diff) replace the earlier 4.03 proposal. [Number checks](number-check.diff) pin the archive, its grades and obsolete presentation rejection.
2. [Action recordings](action.diff) and [Action checks](action-check.diff) retain the six original replays, change current selection and add predecessor and rendering evidence. Each fixture diff first copies the complete original file into an archive. Review the fixtures and checks together. Repeat the actual fixture-driven browser and save checks after approval.
3. [Ballpark sampling](ballpark-sampling.diff) expands the live sample only. It can hide a reversal confined to the original 96 seeds. Keep the separate 4.04 boundary decision open. Do not adopt a historical-only 4.17.
4. [Roster](roster.diff) supersedes 1.01. [Summit and Free Cell adapters](cards.diff) retain independent historical and component checks. Hold the roster until the remaining adapters are reconciled.

## Outstanding release gates

- [Difficulty evidence](difficulty.md) covers all five red comparisons. Preserve the live guards. Investigate a cage-aware player and a bounded Flood player before considering any production revision.
- [Per-game scoring](scoring.md) accounts for [all 97 failures](standard-failures.txt). The unchanged shared check remains red. The 65 card failures and 32 other failures do not justify production scoring changes.
- The [existing register](../consolidated-approval-register.md) and [earlier investigations](../consolidated-investigations.md) still govern other pending work. Carry forward Pattern timing, help and geometry, Flood identities, catalogue and practice expectations, Word recordings, room assertion, Strategy and Retro history and bank paths, Action layout and performance, and separate challenge decisions. Deferred balancing does not waive a red live check.
- Recheck fixture-driven playback and both historical and current guards after approved changes. Recheck the base, lockfile, build and affected checks before referring the laptop decision to Joe’s adviser. No freeze, full suite, merge or deployment.
