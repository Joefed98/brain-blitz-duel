# Polypotions

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `tubes` | Puzzles · Logic | `depthRev=3` `puzzleScoreRev=3` `speedPar=1` `tubesRev=3` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Logic**  
**Agreed** · 22 December 2026 · delegated review adopted

## Objective

**Agreed** · Sort all layers into full single-colour flasks. Decide when to use the limited allowance for the special vial.

## Keep

**Agreed** · Keep completely visible layers, matching top colours, empty destinations and automatic pouring of as many matching layers as fit. Cork completed full flasks.

## Cut

**Agreed** · Drop hidden Expert layers and new random restrictions. A covered layer can turn a plan into a guess.

## Change

**Agreed** · One marked spare accepts one incoming pour all game on Normal and above. Pouring out is still legal and costs a normal move. Emptying it does not refill the allowance. A refused pour spends nothing.

## Add

**Agreed** · Give the vial a gold cap with a stud for each use. A stud goes dark once spent. On Expert the second spare's gold cap shows the one colour it takes. A four-layer transfer counts as one pour. Save that use for the colour obstructing two stacks later. Rivals see corked flasks only.

## Controls

**Trial** · 90 seconds on Normal. Tap the source and destination. Undo and Reset restore both liquid and storage allowances.

## Levels

| Status | Difficulty | What changes |
|---|---|---|
| **Trial** | Easy | Six flasks, four colours, two incoming uses |
| **Trial** | Normal | Ten flasks, eight colours, one incoming use |
| **Trial** | Hard | Twelve flasks, ten colours, six layers and a vial best saved for mid-game |
| **Trial** | Expert | Same visible rack plus a second spare accepting only its marked colour |

## Scoring

**Trial** · 150 for a sorted rack, 30 for speed and 20 at or below par in pours, falling to zero at par plus six. Count only pours left after Undo. Undo is exact and does not rewind time.

## At time or failure

**Agreed** · After the last permitted pour check for completion first. Otherwise allow Undo while time remains. Score net progress in full flasks and removal of boundaries between unlike layers, weighted equally.

## Open details

**Agreed** · Require a deal needing the spare and test whether saving it matters. Solve with uses remaining in the state. Check emptying, refilling and restoring the vial on Undo.

**Agreed** · Include remaining vial allowance in the solver state. Try exact par first, including precomputed deals. Reverify after the vial change. Where proof is unavailable use a frozen, verified best-known route. Undo restores liquid, spent vial use and pour count, including at the limit.

**Agreed** · [Existing solver](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/src/lib/duel/tubes.server.ts#L189-L205) · reviewed source.

## Mode fit

**Trial** · **Ranked** · Strong  /  **Best fit** · Knockout  /  Parallel resource planning.
