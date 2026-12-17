# Speed redesign review · draft #734

[Latest three-way visual review and Ascend revision](revision/README.md)

Base `86f2923d3`. The reference frames come from [gallery #718](https://github.com/Joefed98/brain-blitz-duel/pull/718), rounds 2 (Flash), 3 (Ascend, Chain, Bonk, Tenfall) and 4 (Pull!). Each sheet pairs the gallery with Chromium Practice at 390×844 and 375×667, then shows the intro and the reveal rendered with a stored answer at both sizes. Open the image at full size to inspect the text. Reference and build are different runs. The live app keeps its own header, goal, timer, score and level counts. The gallery has no corresponding intro or stored-result frames.

[Flash](flash.jpg) · [Ascend](ascend.jpg) · [Don't Break the Chain](chain.jpg) · [Bonk](bonk.jpg) · [Tenfall](tenfall.jpg) · [Pull!](pull.jpg)

## Changes and evidence

- **Flash** uses the entire dealt puzzle for each replay, including the hit sound, displayed time, miss, early finish and draft. Expert seed 5 opens at 4,690 ms. A hit takes at least 100 ms and must arrive before 5,290 ms. The reported 5,440 ms is a false start. Easy and Normal retain the server's 1,500 ms window and 1,200 ms recorded miss cap. A capped time gets no hit effect. No hits means no lightning. Gold appears at full opacity and the trap artwork stays distinct. The lower row includes both traps and a controlled three-gold finish and timeout.
- **Ascend** measures before paint. Gallery discs take their new positions together when the edge ring resets. Sliding discs had crossed other active targets. Positions, sizes and shuffle periods are preserved. Help now refers to the ring.
- **Chain** deals chainClockRev 1. Rooms sample calibrated time for the initial state, drain, deadline and input. Practice and the local demo use the origin of their own round. Time cannot rewind past the latest frame or restored tap. The last millisecond on the deadline counts, matching grading. Unstamped history keeps its original clock path. The goal follows the deal. The new board lands without sliding through targets.
- **Tenfall** addresses tiles by ID for both inputs. In each lane, 1234 select the lowest reachable tiles, QWER the next, then ASDF, ZXCV, 5678, TYUI, GHJK and BNM-comma. A clipped tile must still be touchable. The previous world-coordinate path remains for older deals.
- **Bonk** maps the rows of the current lawn to 12345, QWERT, ASDFG, ZXCVB, 67890 and YUIOP, using only the holes present. The banner stays above the lawn. Both games use their portrait artwork for current replays.
- **Pull!** reports hits out of the dealt count, identifies groups and distinguishes a zero from a streak. The reload shortcut uses the shared typing, hold and demo guards. The top row uses default rendering and the lower row includes the optional 3D presentation. The short viewport retains the sky's aspect. The stored zero is a graded run.

## Desktop regression

At 1366×768 the shared desktop aspect calculation could collapse both variable-aspect boards to 0×0. The size override now wins only for these two slots. Chromium measured 640×696 for both the Tenfall slot and board, and 640×652 for both Bonk elements. On Expert, W then 2 selected tile IDs 4 then 0 in the same lane, and 1 then P selected holes 0 and 29. [Desktop Tenfall](desktop.png)

## Reproduction and coverage

Run `bun scripts/speed-review.tsx` for the additional focused probe. It mounts the React stages, compares Flash feedback with grading at and around the boundaries on all four levels, checks decoys and all misses, and exercises Chain at offsets of −2000, −400, 0, +400 and +2000 ms. It simulates 40 and 400 ms round trips, a 1300 ms mount delay, the inclusive momentum deadline, a 120 ms rollback and locking. It checks 6,848 reachable Tenfall tile IDs and every Bonk hole centre across levels and phone sizes.

The following targeted scripts passed.

| Check | Result |
| --- | --- |
| speed-redesign-check | 294 |
| speed-redesign-ladder-check | 27 |
| clock-round-check | 20 |
| practice-bests-check | 519 |
| submitted-round-check | 47, local PostgreSQL 17 |
| tap-log-check.tsx | 18 unstamped and 18 stamped, 36 reveals, 381 tampered cases |
| game-catalogue-check / game-guide-check / game-controls-check | 3,460 / 366 / 853 |

A separate local integration run used Chromium touchscreen events in Practice on seeded deals, then passed those encoded answers into real room submission against a migrated disposable PostgreSQL 17 database. The harness installed matching deals and controlled phase times. All 11 logs matched Practice grading, persisted, rejected duplicate scoring and returned through reveal. The 390×844 sample covered all six. The 375×667 reduced-motion run covered five, with Chain timing checked separately. Scores were Flash 17 and 0, Ascend 17, Chain 10, and 0 for each short arcade sample. These are automated inputs, not live multiplayer or physical handset tests. The sheets include scripted scenes, controlled clocks and separate illustrative end states. Only the stored-result frames are database evidence. The standard Tenfall solve driver timed out at both sizes. Its 200-point screenshots show the graded current demo, not a live solve. The Pull! zero-hit 3D scene shows play before the tally. Its tall-screen zero-hit capture timed out. Both stored zero reveals were verified. The standard capture harness supplies illustrative scores in some finish scenes.

## Checks awaiting Joe's review

All three proposals are plain diffs. None is applied.

1. [Arena fill](arena.patch) limits both exceptions to the two current lane games and reports missing or unexpected flags. Measured slot and board matched at 390×676 and 375×499 for Bonk, 390×720 and 375×543 for Tenfall.
2. [Active players](active-players.patch) replaces a stale requirement for two calls to a helper. Phase advance filters answered slots directly, while submission calls the helper. The unchanged room-practice-grade-check failed that source assertion. Its run covered 44,465 cases and preserved 8,366 historical grades.
3. [Demo eligibility](demos.patch) separates historical reconstruction from today's intro rules. The unchanged speed-demos-check passed 51/54. Three source assertions expect old gates. Historical recordings rebuilt and regraded unchanged (Bonk 4, Tenfall 6, Pull! 10). Independently generated current Normal recordings (7, 8, 13) passed eligibility and replayed with scores 200, 200 and 178. Flash, Ascend and Chain accepted their current presentations and rejected pre-redesign samples. Incompatible recordings fall back to the still. No production demo inventory was accessed and no recording was installed.

No existing check, historical fixture, lockfile, shared layout rule or grading function was changed. Bang On remains retired. No full laptop suite, merge or deployment.
