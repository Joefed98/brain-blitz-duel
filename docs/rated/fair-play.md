# Fair play in rated matches (`fairRev: 1`)

What decides a rated game is the play the server saw inside the round's own time, not when or how an answer was sent. Written
for the outside audit of December 2026 (`docs/audit-dec26/game-fairness.md`, "What changes a result"). It applies to matches
dealt by `createDealtMatchRoom` and recorded matches (rated, and the tournament duels dealt there): each puzzle carries the
public stamp `fairRev: 1` (`src/lib/duel/fairRule.ts`). **A round without the stamp reads, closes and grades exactly as it
did**: ordinary rooms, the Daily, challenges, Score Attack, Practice and every match dealt before it. No stored round, result
or log is touched. Check: `scripts/ranked-fairness-check.ts` (`--only=<section>`), `fair-commits-check`, `fair-intro-check`, `room-go-check` (a landing board), `stage-state-reload-check`.

| Finding | Rule | Where |
|---|---|---|
| 1. Answers in the reveal | The server notes when each round began (`round_play`). Play closes at the round's clock plus 1.5 s; a later answer is graded on the last play the phone had already sent. | `fairPlay.server.ts`, `round_commits`, `commitPlayFn`, `playCommits.ts` |
| 2. Runs sent early | An arcade run's own replayed length must fit in the time since the round began (2 s slack). One that doesn't isn't stored: the phone sends it again when it does. | `runStillOwesMs` |
| 3. Match time | A game's time is the fact that places it (`placeFact`), or the full clock with none. Live and recorded sides are timed the same way. It is only the tie-break: a match level on games is rated a draw. | `scoring.ts` `TieRound.verified`, `rated.server.ts` `fairRecordedGames` |
| 4. The phone's history | A step can't be dated more than 22.5 s before the server first saw it, a wrong step the server saw stays in, and a finished board nobody saw growing earns no clean credit. | `fairHistory.server.ts`, `roomGrade.server.ts` `gradeSeen` |
| 5. The deal before play | A match's board is readable from its 3-2-1. Until then the intro reads the round's brief: game, clock, level, stamps. | `20261227110000_round_deal_at_countdown.sql`, `useDuel.ts` |
| 6. Answers to guesses | A guess is stored before its verdict goes back; a final answer that leaves one out is graded on the stored list. | `attempts.server.ts`, `commit_moves` |
| 7. Boards met before | Each round avoids every board any of its players has met: rooms, Daily, challenges, kept Practice (15 days), mirrors included. With nothing new left, the one met longest ago. Recorded runs likewise, looking at five. | `contentKey.ts`, `seenContent.server.ts`, `mm_seen_puzzles` |
| 8. Rejoining | An empty answer after a lost board is graded on the play kept; history and guesses carry over a reload; Word Thief keeps its words. | above, `wordThief.tsx` |

## What an honest player keeps

The dropout allowance (22.5 s: the 20 s a player may be away and one send), the 1.5 s for a slow network and the arcade slack
are each proved in the check: a slow phone, a lost last packet and a 20 s dropout grade as before.

## Known edges

- Play made offline in the last moments counts only if it arrives within 1.5 s of the buzzer.
- A dropout longer than 22.5 s dates the hidden steps at its end less 22.5 s.
- A phone still running the app from before this rule sends no record of play and doesn't ask for its board at the 3-2-1: in
  that round it can wait on the title screen for the intro's 30 s and lose the clean credit. The app updates itself before the
  next round (`appUpdate.ts`), so it is one round, once.
- Seven games stay readable from the start of the intro because the phone builds them then: Tempo, Grappler, Roofbound, Moon
  Climb, Rainbow Bridge, Muggins and Pyramid.
- Practice played as a guest or offline, or longer than 15 days ago, isn't known, so its boards can come back. Word Thief's
  public half names no words, so its deals can't be compared.
- An arcade run lost to a reload starts again, as it did, in the time that is left.

## Not closed

A changed app can still read what the phone must hold to draw the game: a seed, a card order, a mine. Closing that needs the
server to hand the game over step by step. Seventeen of the audit's 44 games need it: Ascend, Don't Break the Chain, Bonk,
Tenfall, Pull!, Snap, Hundred Metres, True Colours, Double Take, Common Ground, Three Cups, Landing Lights, Minefield, Trio,
Summit, Five Hands and Rummy Rush, and Matchmaker's cards. Nor can a program playing at a person's pace be told from a person.
