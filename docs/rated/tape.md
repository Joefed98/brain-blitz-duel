# The tale of the tape

Signed Dec 2026 (wave-1-galleries round 3, "tape"), built 2 Jan 2027. Four seconds before a ranked 1v1's first game, in Prepare to
Duel's place: the two players side by side, yours on the left.

| Line | What it is |
| --- | --- |
| Joulz Rating, Tier | The match's own cards: what each had as it was made. A player still in placement has none ("Placement 2 of 5"). |
| Season record, Win rate | Counted ranked matches in the season each is in. With no season running, every match, and the line says "Record". |
| Best game | The highest stored score in any ranked game, any season. |
| Last five | The newest five counted results, newest at the right. |
| Head-to-head | Their live 1v1s, the newest seven drawn and the whole count beside them; "Your first meeting" with none. Against a recorded run its label stands there instead. |

The better of two figures is bright and the other dimmed; level, or one missing, both are bright. A figure that isn't there is a dash.
Figures arrive separately from the page and never hold it: it opens, counts and closes on the room's clock whatever has arrived.

## When it shows

The server stamps the room (`tape:1` in its settings, `momentTimings.ts`), so both phones and the server agree: **four seconds, not
Prepare to Duel's six**. Only a match whose two phones both know it gets it: one both accepted (`accept.md`), a match against a
recorded run, or the rematch of such a match. Older rooms, older pages, tournaments and 4 and 8 players keep what they had.

**Rivals** (three live meetings) keep the rival page signed later, on 27 Dec 2026 (`story.md`), which stands in the same place.

## Who sees what

Asked for by one of the match's own two players, about that match only (`ratedTapeFn`). A live opponent's record, win rate, best game
and last five are shown to the player they are about to play; the career page keeps those private otherwise. A block either way shows
nothing of the other player. A recorded run's owner's figures show only where they aren't hidden outside rooms.

Read only: `rated_tape` (`supabase/migrations/20270102140000_ranked_tape.sql`), `src/lib/rated/tape.server.ts`, `tape.ts`, `tapeApi.ts`,
`src/components/rated/TaleOfTheTape.tsx`, `src/polish-layout/tape.css`. Check: `scripts/ranked-tape-check.ts`.
