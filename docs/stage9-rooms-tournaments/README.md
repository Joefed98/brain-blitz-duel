# Stage 9: rooms and tournaments (plan only)

## Status

- **Done:** plan and mock-up gallery, version 1 (1 Dec 2026, from main e295fed3). Published for Joe:
  https://claude.ai/artifact/QYeiao1ViH5n2ruWh3wH6P. Its source is `gallery.html` in this folder. No code changed.
- **Next:** Joe reviews the gallery and answers its 21 open questions. Each has one recommendation. After his
  approval, PR 1 (room formats: rules and storage) starts on a fresh branch.
- **Current head:** see `git log -1` on `claude/eloquent-edison-fc97wy` (plan-only branch; no PR opened).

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
