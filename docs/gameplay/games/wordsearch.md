# Lookout

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `wordsearch` | Puzzles · Word | `puzzleScoreRev=3` `speedPar=1` `wordSearchRev=7` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Word**  
**Agreed** · 22 December 2026 · delegated review adopted

## Objective

**Agreed** · Find the theme words and read the message their unused letters spell.

## Keep

**Agreed** · Keep the theme, straight searches, overlapping words, length chips and the final leftover line in reading order.

## Cut

**Agreed** · Remove automatic gold highlighting of the secret answer and any need to hunt a second copy on the board.

## Change

**Agreed** · Finding every listed word secures the finish. Offer a separate final challenge to space the leftover line, then confirm it. Done banks the search immediately. Let players correct spacing while time remains.

## Add

**Agreed** · Light confirmed leftovers once the search is complete. For a beach board, RIDETHEWAVES becomes RIDE THE WAVES. Show word count, never the message, to rivals.

## Controls

**Trial** · 120 seconds on Normal. Drag across a straight word in either direction. Tap a gap between leftover letters to add or remove a space.

## Levels

| Status | Difficulty | What changes |
|---|---|---|
| **Trial** | Easy | Five words across or down, show message word lengths, 120 s |
| **Trial** | Normal | Six words in any direction, show number of message words, 120 s |
| **Trial** | Hard | Eight words, shared letters and no spacing guide, 100 s |
| **Trial** | Expert | Ten words, no length chips and misleading starts, 90 s |

**Agreed** · Boards are 7 × 7 on Easy, 7 × 8 on Normal, 8 × 9 on Hard and 9 × 9 on Expert (columns × rows), because every spare letter is part of the message.

## Scoring

**Trial** · 150 for all listed words and up to 30 for time to the last one. Award 20 for the correct message less 5 per failed Check. No message credit until correct. Free gap edits.

## At time or failure

**Agreed** · Before completion count listed words. After completion retain the search and speed points if the message is unfinished.

## Open details

**Agreed** · Curate phrases for a single natural reading. Accept every defensible spacing or drop the line. Ensure every highlighted word occurrence yields the same leftover message.

## Next batch: the message beside the search (`wordSearchRev` 9)

> **Next batch** · 26 December 2026 · Joe agreed the direction after the roster review (branch `codex/roster-review-dec26`, `docs/design/roster-review-dec26/README.md`); the numbers below are Trial until Joe has played them on his phone. Older rounds keep their own stamp's rules (`scripts/puzzles-a-check.ts`).

**Trial** · The message stands under the board as blanks from the start. Each word found lights some of its letters, gold on the board too, and sets one of its spaces (every word on Easy and Normal, every second on Hard, every third on Expert). One space on Easy, two above it, are always left to the player.

**Trial** · It can be spaced and Checked at any time. A right Check before the last word lights the whole message and **uncovers the shortest word still to find**. A wrong one costs 5 of the message's 20, as before.

**Trial** · 90 seconds at every level (it was 120, 120, 100 and 90). Easy and Normal show how many words the message has. Boards, words, finish and the 150 + 30 + 20 are `wordSearchRev` 8's; full speed is still the last word within 40 s (45 on Hard, 60 on Expert).

**Agreed** · Which letters and spaces come next, and every word still to find, stay on the server until they are earned.

Numbers in `src/lib/duel/wordPlay/lookoutClues.ts`.

## Mode fit

**Trial** · **Ranked** · Reserve  /  **Best fit** · Rooms  /  Parallel word search and final reveal.
