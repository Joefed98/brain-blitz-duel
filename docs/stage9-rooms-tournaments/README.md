# Stage 9: rooms and tournaments (plan only)

## Status

- **Done:** plan and gallery v1 (1 Dec 2026). PR 1, room formats' rules and stored setting, on
  `claude/stage9-pr1-room-formats` (draft; switched off by `ROOM_FORMATS_ON`).
- **Next:** Joe reviews PR 1's shots and the open questions; then PR 2 (the veto flow, with the migration).
- **Current head:** see `git log -1` on `claude/stage9-pr1-room-formats`.

### PR 1's split, changed from the plan

The plan put the `room_choices` table, the new room phases and the cast / pick / draft server functions in PR 1. A phase
can't ship without the screen that draws it, so each goes with its own screens: PR 2 (veto, and the migration), PR 3
(underdog's pick and Mystery round), PR 4 (knockout), PR 5 (draft). PR 1 is room setup only: the rules
(`src/lib/duel/roomFormats/`), the stored tokens, the settings sheet's Format and Extras and the lobby line, all off.
No migration, no change to server timing or scoring.

## What the plan covers

- **Room formats:**
  - Veto: 8 games shown, everyone vetoes one at once, the most-vetoed drop out.
  - Underdog's pick: last place chooses the final round's game from three.
  - Mystery wheel: a reveal only. The Mystery round itself is for rooms only.
  - Knockout rooms: the lowest scores drop out each round, down to one player.
  - 1v1 draft: ban, ban, pick, pick, then the wheel shows the decider.
- **Commentator:** placeholder voice slots, with the player's name in a caption in their colour. Only with 3+ players, and only between rounds.
- **Tournaments:**
  - The tonight strip and the TV-guide week.
  - Event posters and the pre-event lobby.
  - The Arena table with streak flames and a ticker.
  - Swiss round cards and the arc bracket.
- **Never a smaller board:** every new screen sits between rounds.

## PRs

| PR | What | Server, data or migration (full suite essential) |
|---|---|---|
| 1 | Room formats: rules, storage, deal stage, phases, server functions | Yes |
| 2 | Veto screens, settings Format and Extras | No |
| 3 | Underdog's pick, Mystery wheel, Mystery round | Yes |
| 4 | Knockout rooms | Yes |
| 5 | 1v1 draft (rooms of two; rated only if Joe agrees) | Yes |
| 6 | Commentator | No |
| 7 | Tonight strip and week guide | No |
| 8 | Event posters and the pre-event lobby (event channel) | Yes |
| 9 | Arena live table: flames and ticker | Yes |
| 10 | Swiss round cards and the lit bracket | No |
| 11 | Spectating (waits for stage 3: Follow, private channels) | Yes |
| 12 | Docs | No |

PR 1 goes first. PRs 7 and 10 can start at any time. The gallery has the details, new checks and open questions.
