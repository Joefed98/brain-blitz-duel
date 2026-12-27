# Lookout (`wordsearch`)

Word · 120 s clock (Hard 100, Expert 90) · Easy, Normal, Hard, Expert · written for `wordSearchRev` 8 and the signed December look

## 1. How to play

**Goal:** Find every hidden word, then read the leftover message.

**Intro line:** Drag in a straight line through a word.

**Controls**
- Drag in a straight line through a word, from either end.
- When every word is found, the unused letters light up as a message.
- Tap the gaps between those letters to space the message, then tap Check.

**Score well**
- The speed points stop counting at the last word, so find the words first.
- The chips show how many letters each word has. Words may run backwards and share letters.
- A wrong drag is free. A wrong Check costs 5 of the message's 20 points.
- Stuck on the message? Done keeps your words and speed points.

**Scoring:** Finish 150 for every word. Speed up to 30, all of it with the last word within 40 s on Normal. Message 20, less 5 for each wrong Check. Not finished: up to 130 for the share of words found.

**Levels**
- Easy: 5 words, across or down only. You see the message's word lengths.
- Normal: 6 words, any direction. You see how many words the message has.
- Hard: 8 words that share letters, no help with the message, 100 s.
- Expert: 10 words, no letter counts, false starts to words, 90 s.

**Lines that change in the app** (`src/lib/duel/wordPlay/lookout.ts`)

1. Out of date: help line "Each chip shows": found words have their own colours, and the number stays.
   - Old: "Each chip shows a word’s letter count until you find it; the found word turns gold on the grid."
   - New: "Each chip shows a word’s letter count and lights up when you find it. The found word gets a coloured band on the grid."
2. Out of date: score text, speed: gives Normal's time at every level.
   - Old: "Speed: find the last word within 40 s for all of it, falling to 0 at the buzzer (on Normal), up to 30."
   - New: "Speed: find the last word within 40 s for all of it (45 s on Hard, 60 s on Expert), falling to 0 at the buzzer, up to 30."
3. Goal: shorter, and true at every level.
   - Old: "Find the hidden theme words (6 on Normal), then read the message their unused letters spell."
   - New: "Find every hidden word, then read the leftover message."
4. Short intro goal (`INTRO_SHORT` in `src/lib/duel/instructions.ts`): it leaves out the message.
   - Old: "Find the hidden words in the category."
   - New: "Find every hidden word, then read the leftover message."

**Checked against:** `src/lib/duel/wordPlay/lookout.ts` (level table, Check, Done, last-word time), `score.ts`; the look branch's `src/puzzles/wordSearch.tsx` (drag, chips, gaps, buttons).

## 2. Intro demo

Normal deal, about 18 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Find | A finger drags along a word: a coloured band stays on it and its chip lights up | Drag along a word | 4 |
| 2. Any way | The finger drags a second word, on a slant and backwards | Words run any way, even backwards | 4 |
| 3. Last word | Cut to one word left: it is found, and the unused letters turn gold and line up under the board | Find them all to light the rest | 4 |
| 4. Message | The finger taps the gaps to split the line into words, then taps Check, and it is right | Tap gaps to space it, then Check | 6 |

**Needs:** one new recording on `wordSearchRev` 8, played in clips (the cut skips the middle words). No demo is bundled for Lookout today. On Easy, stage 2 must use a word that runs across or down. Hard and Expert add shared letters and less help; no stage of their own.

### On `wordSearchRev 9` (26 Dec 2026)

This replaces the table above; recorded in `scripts/staged-demos/games/wordsearch.ts`.

| What the demo does | Caption |
|---|---|
| A word is found; the first letters of the message light | Drag along a word |
| Two more words, more letters and spaces | Each word lights some letters |
| The last spaces are tapped in and Check is right with words still to find | Space it early, then Check |
| A word is uncovered and the last is found | It uncovers a word. Find the rest |

## 3. Rules page lines (`docs/gameplay/games/wordsearch.md`)

1. Levels: missing, the board sizes. Add under the table.
   - Old: none
   - New: "**Agreed** · Boards are 7 × 7 on Easy, 7 × 8 on Normal, 8 × 9 on Hard and 9 × 9 on Expert (columns × rows), because every spare letter is part of the message."

## For Joe

Nothing.
