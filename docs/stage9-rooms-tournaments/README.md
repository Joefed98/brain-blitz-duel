# Stage 9: rooms and tournaments (plan only)

## Status

- **Done:** plan and gallery v1 (1 Dec 2026). PR 1, room formats' rules and stored setting
  (`claude/stage9-pr1-room-formats`, #606, ready for review; switched off by `ROOM_FORMATS_ON`). PR 2, the veto flow, as a
  draft on `claude/stage9-pr2-veto` (built on PR 1's branch; full-suite batch, not to be merged on its own). PR 3, the
  underdog's pick and the Mystery round, as a draft on `claude/stage9-pr3-underdog-mystery` (#642, built on PR 2's branch;
  full-suite batch).
- **Next:** PR 4 (knockout), PR 5 (draft), then PR 6 (the commentator, on main, client only), each on Joe's word.
- **Current head:** see `git log -1` on `claude/stage9-pr3-underdog-mystery`.

### Joe's answers (4 Dec 2026)

- Agreed as recommended: questions 1, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 19 and 20.
- **Question 2, changed:** a tie at the veto cut goes to a spinning wheel holding the tied games; the game it lands on
  stays in. Seeded from the room, the same for everyone; the Mystery wheel component (`FormatWheel`, built in PR 2).
- **Question 9:** agreed, but the settings page doesn't spell out the drop schedule. Each knockout round's title says
  how many go out that round ("2 players knocked out this round", PR 4). PR 1's settings line ("The lowest scores drop
  out each round until one player is left.") gives no schedule, so it stays.
- **Question 14 and PR 6, the commentator:** yes, with the gallery's nine lines and questions 14 and 19 as
  recommended: never during play, on by default under Settings → Sound, following the voice volume. Built after PR 5,
  on main (client only), leaving out any line whose format isn't on main yet. Placeholder sound slots only, then the
  voice line list for Joe to record.
- Tournament questions 15–18 and 21: wait for a separate discussion.

### PR 1's split, changed from the plan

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
