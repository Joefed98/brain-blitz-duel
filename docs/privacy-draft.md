# The privacy page: a draft, and where each line comes from

`/privacy` (`src/components/beta/PrivacyScreen.tsx`, 27 Dec 2026) is a plain-English **draft for Joe's adviser**. It is not legal advice, and it says so at the top. Every statement was read out of the code. Change what is stored, shown, kept or deleted, and change the matching line. `scripts/stranger-fixes-check.ts` holds the periods to the code.

| The page says | Where it comes from |
|---|---|
| A random ID, nickname, colour, rooms, moves, scores, chat | `duels`, `duel_players`, `room_messages`, `practice_plays`, the Daily and challenge tables |
| How you came to a room or challenge | the join and share events in `src/lib/data/events.server.ts` |
| Email, date of birth, username, number, country | `supabase/migrations/20261110120000_accounts_profiles.sql`, `src/lib/account/account.server.ts` |
| A refused date of birth is not kept | `checkDateOfBirth`: refused before anything is written; the phone keeps only the time of the refusal (`ageGate.ts`) |
| Scrambled internet address, about 2 days | `rate_limit_hits`, cleaned by `20261211130200_ops_watch.sql` |
| Room chat, 90 days | `20261110150100_chat_retention.sql` |
| Reports, 2 years | `20261110150100_chat_retention.sql` |
| Play counts, 13 months | `20261117200000_csp_reports.sql` |
| An idle guest, 13 months; an account, 30 days after asking | `accounts.run_daily_cleanup`, `DELETION_GRACE_DAYS` |
| What stays after a deletion, as "Deleted player" | `accounts.forget_user` |

## For the adviser and Joe to settle

1. Rooms, results, answers and challenge scores have **no end date**.
2. A guest has **no delete button**; the page says to email.
3. How long Supabase and Cloudflare keep their own logs and backups isn't in the code. The page says "a while longer".
4. The terms say crash reports are recorded. Crash reporting (Sentry) is off, so the privacy page doesn't list it.
5. A country leaderboard shows that a player is from that country. The page says so; the account screen no longer says "Only you see it".
6. There is no named company or postal address on the page: the code has none.
7. Accounts made at 13 to 17 before 27 Dec 2026 still exist; the page says the beta is for 18 and over.
