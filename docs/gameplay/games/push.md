# Heave

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `push` | Puzzles · Pattern | `patternTimingRev=1` `pushRev=4` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Pattern**  
**Agreed** · 21 December 2026 · gameplay decision

## Later decision · 26 December 2026 (`pushRev` 6)

**Agreed** · Joe, from the roster review: the crates are the puzzle, so walking must not be the work. This replaces the walking in Controls, "Undo reverses the last step" and the 120-second clock below; the boards, shutters, par and scoring stand.

**Agreed** · Tap an empty square and the worker walks there by the shortest open way. Swipes push. A swipe with no crate beside the worker still walks one square, and the arrow keys work as before.

**Agreed** · A tapped walk is stored as its plain steps, so the server replays it like any other. It never pushes a crate and never passes a shut shutter. A tap on a wall, a crate or a square that can't be reached does nothing.

**Trial** · Undo takes back the last push with the walking after it, for one move. Walking alone has nothing to undo: it is free, and any walk can be walked back.

**Agreed** · Normal runs 90 seconds. **Trial** · Easy 75, Hard 100, Expert 110. Full speed stays at 45 seconds.

**Agreed** · The boards are the ones already proved for `pushRev` 5, dealt by the same seed. Every one is proved again with taps and swipes (`scripts/push-walk-check.ts`): 200 in a room and in practice, and a finish inside the clock at an ordinary pace.

## Objective

**Agreed** · Within 120 seconds, push every crate onto a marked square. The gold crate holds a shutter open until the player has finished moving other crates through. Decide which crates to park temporarily, which destinations to leave empty and when it is safe to close a route. The [approved pressure-plate rules](https://github.com/Joefed98/brain-blitz-duel/blob/6e0f8b9454ac0a0b2fa64b2839ab62542859aaa9/docs/mockups/puzzle-twists-dec-2026/push/README.md) guide gameplay. The example warehouse illustrates the idea and still needs a proved solution before use.

## Keep

**Agreed** · **Recovery** — Keep the warning for a crate trapped in a corner off a mark. Use an amber ring and an exclamation mark. Allow immediate Undo. Mark correctly parked crates clearly.

## Cut

**Agreed** · Remove the gold crate’s dedicated destination and standalone 10-point bonus. Keep the gold crate. Any crate can finish on any destination, and every crate must finish on one.

## Change

**Agreed** · **Pressure plates** — Only the gold crate activates the gold plate. Any crate can activate the standard plate on Expert. A linked shutter is open floor while its plate is active and a wall otherwise. Players can push a parked crate off a destination to reopen a route. The round ends when every crate is on a destination at the same time.

**Agreed** · **Blocked shutters** — Refuse any push that would close a shutter on the worker or a crate. Keep the board unchanged. Nothing is crushed or pushed aside.

**Agreed** · Keep both compartments visible throughout, with one clock, move count and par. Players can move between them whenever the shutters allow, even with empty destinations in the first compartment. A finished section can be revisited and a parked crate can be moved again. All destinations across both compartments must be occupied simultaneously to finish.

## Add

**Agreed** · Clearly connect each plate to its shutter. Use green lights for open shutters and red for closed ones. Briefly highlight the obstructing worker or crate when a push is refused so the player can see what to move first.

**Trial** · Show rivals’ current number of parked crates without exposing their route. Use the same board for all players, solved independently. On Normal, aim for the first plate activation in 4–8 pushes and a first parked crate inside 20 seconds. Playtest these targets.

**Agreed** · Replay the verified par route after the round, showing each shutter opening and closing in step with the crates.

**Agreed** · **Normal example** — The far side has three destinations and only two crates. Sending the gold crate directly to a nearby destination can leave the far side one crate short. Park it on the plate, push a spare crate through the opening, clear the doorway and return to finish with the gold crate.

**Trial** · **Hard example** — Transfer one crate, move the gold crate off its plate to clear the staging lane, line up a second crate, then put the gold crate back to reopen the same shutter.

**Trial** · **Expert example** — Start with five crates including gold and three destinations in A, and two crates and four destinations in B. The gold plate in A opens the main route to B. A plate in B opens a second crossing from A into a separate loading bay. Two crates must travel from A to B overall. Filling all three A marks early can mean moving a parked crate again. Leaving one available for gold saves pushes.

## Controls

**Agreed** · **Board and controls** — Keep the brick warehouse, worker, wooden crates with steel corners, gold crate and diamond destination marks. Swipe to walk one square at a time, or use the arrow keys on a computer. No arrows are drawn. Walk into a crate to push it one square into clear space. Push only one crate at a time. No pulling.

**Agreed** · Show counted moves and par. Walking is free. Undo reverses the last step. Count surviving pushes plus successful Undos plus surviving pushes banked by previous resets. One push followed by Undo counts as one, because that push leaves the surviving count. Reset banks surviving pushes and restores the deal. It adds no extra charge.

## Levels

| Status | Level | Crates | Agreed challenge |
|---|---|---:|---|
| **Agreed** | Easy | 3 | A single room with one simple shutter guarding a destination. Move one crate through it. |
| **Agreed** | Normal | 5 | One warehouse with a divided section and one pressure plate. Hold the shutter open while transferring a crate. Bring the gold crate home last. |
| **Agreed** | Hard | 6 | Transfer multiple crates between two connected compartments. The gold crate must leave the plate during the solve and come back to open the shutter a second time. |
| **Agreed** | Expert | 7 | Two interdependent compartments with separate plates and shutters. The gold plate in A opens access to B. The standard plate in B opens a second passage from A. Choose which crate to use and when to release it. |

## Scoring

| Status | Component | Maximum | Rule |
|---|---|---:|---|
| **Agreed** | Completion | 150 | All crates are on marks before time runs out. |
| **Agreed** | Speed | 30 | Full points within **Trial** 45 seconds. |
| **Agreed** | Move efficiency | 20 | Full credit at or below par, falling to zero at twice par. Include Undo and Reset history. |
| **Agreed** | **Total** | **200** | Finish at or below par within **Trial** 45 seconds. |

**Agreed** · At or below the frozen target earns all 20 efficiency points. A better route never lowers the award or changes a played deal.

## At time or failure

**Agreed** · At time expiry, an unfinished board earns 24 per additional crate parked beyond the starting count plus up to 2 each for early placement. Apply the existing reduction for wasted moves and cap at 130. Validate that moving the same crate on and off a mark cannot earn repeated credit.

## Open details

**Agreed** · Allow **one build session for this game** to find exact par, including precomputed solutions. If the minimum is still unproved, freeze a verified best-known par for the deal. Replay the legal route before accepting it. Label the target “Par”.

**Agreed** · **Validation** — Use pushRev 5. Preserve earlier replays and their gold bonus. Replay the movement log on the server. Verify the reference route with the actual changing walls and occupied doorways. Test that the required shutters cannot be bypassed, Hard needs two activations and Expert requires both mechanisms. Check that optimal solutions finish with the gold crate leaving the plate as intended. Prove a human-feasible 200 for every deal, particularly on the harder layouts.

**Trial** · The Expert split above is an example. Test both layouts for solvability and phone readability. Keep the 120-second limit and existing scoring while testing whether the 45-second target is achievable on both difficulties.

**Agreed** · [Push accounting](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/src/lib/duel/push.ts#L187-L226) · reviewed source.

## Mode fit

**Trial** · **Ranked** · Strong  /  **Best fit** · Knockout  /  Parallel crate and shutter planning.

**Trial** · Strong Ranked candidate, very good for Rooms, excellent for Knockout and Score Attack. Ranked selection remains open.
