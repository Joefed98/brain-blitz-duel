# Database follow-ups (audit, 24 Dec 2026: findings 11, 12 and 13)

Nothing here has been changed. Each item says what to measure on the live database first, then the safe way to do it.
A merged migration is never edited: every change is a new file in `supabase/migrations/`.

**How to run an index change.** `scripts/migrate.ts` runs each file in one transaction and refuses `CONCURRENTLY`
(`docs/supabase-move/migrations-ci.md`), and an ordinary `CREATE INDEX` or `DROP INDEX` blocks writes to the table while
it runs. So:

1. By hand, in a quiet hour and outside a transaction: `SET lock_timeout = '3s';`, then the one concurrent statement.
2. Then merge a new migration with the plain, repeatable form (`CREATE INDEX IF NOT EXISTS …` or
   `DROP INDEX IF EXISTS …`). On live it finds the work done and changes nothing; a fresh database gets the same result.
3. A concurrent build that fails leaves an invalid index. Find it with
   `SELECT indexrelid::regclass FROM pg_index WHERE NOT indisvalid;`, drop it concurrently, and start again.

## 11. Two old migrations that hold locks on busy tables

`20261117500300_public_player_ids.sql` fills `public_id` on every old row of `duel_players`, `duel_players_archive`,
`duels` and `room_messages` in one transaction. `20261111101500_practice_progress.sql` adds the
`practice_plays_level_check` rule and checks every stored row at once.

**Measure.** Whether live has already run them:

```sql
SELECT count(*) AS unfilled FROM public.duel_players WHERE public_id IS NULL;
SELECT convalidated FROM pg_constraint WHERE conname = 'practice_plays_level_check';
```

`0` and `true` mean both are done on that database and nothing is left to do there.

**If a database still has to cross them.** Restore a production-size copy, run the two files against it, and note the
time, the WAL written (`pg_current_wal_lsn()` before and after) and what a held-open player update does to them. Then run
the real one in a quiet window with `SET lock_timeout = '3s'` on that connection, so it gives up instead of queueing
rooms behind it.

**For future migrations.**
- Add the column and its trigger first. Fill old rows afterwards in batches of a few thousand by primary key, each its
  own transaction, until none are left.
- Add a check as `NOT VALID` in one migration and `VALIDATE CONSTRAINT` it in a later one. Validating then lets reads and
  writes carry on.

## 12. Two unique indexes that exist twice

`20260909175522_…sql` already makes `UNIQUE (duel_id, player_slot)` on `duel_players` and
`UNIQUE (duel_id, player_slot, round_number)` on `round_results`. `20260909205823_…sql` then adds
`duel_players_duel_slot_key` and `round_results_duel_slot_round_key` on the same columns, so every join and every answer
keeps two equal indexes up to date.

**Measure.** That both of each pair are there, valid and the same, how big they are, and which is used:

```sql
SELECT i.indrelid::regclass AS tab, i.indexrelid::regclass AS idx, i.indisvalid, c.conname,
       pg_size_pretty(pg_relation_size(i.indexrelid)) AS size, s.idx_scan, pg_get_indexdef(i.indexrelid)
FROM pg_index i
JOIN pg_stat_user_indexes s USING (indexrelid)
LEFT JOIN pg_constraint c ON c.conindid = i.indexrelid
WHERE i.indrelid IN ('public.duel_players'::regclass, 'public.round_results'::regclass)
ORDER BY 1, 2;
```

**Do.** Keep the one that has a `conname` (the constraint's own). Only if its twin has the same columns and no
constraint, drop the twin: `DROP INDEX CONCURRENTLY public.duel_players_duel_slot_key;`, then the other, one at a time.
Then the migration with `DROP INDEX IF EXISTS`. A clash will then name the constraint instead of the dropped index: no
app code reads either name, but `room-16-check` and `player-looks-check` use the old one in their stand-in databases.
To undo: `CREATE UNIQUE INDEX CONCURRENTLY` with the old name and columns.

The gain is a little less work on each write, so this can wait for a quiet week.

## 13. A sender's recent messages in a busy room

Sending a chat message first reads that sender's latest messages in the room (`readOwnRecentMessages`,
`src/lib/data/chat.server.ts`). The only fitting index is `(duel_id, created_at DESC)`, so for someone who has said
little the database reads through everyone else's messages first.

**Measure.** In the room with the most messages, for its quietest sender (30 is `MESSAGE_MAX_PER_PLAYER` in
`src/lib/duel/chatConstants.ts`):

```sql
SELECT duel_id, count(*) FROM public.room_messages GROUP BY 1 ORDER BY 2 DESC LIMIT 5;
EXPLAIN (ANALYZE, BUFFERS)
SELECT created_at FROM public.room_messages
WHERE duel_id = '<room>' AND sender_user_id = '<sender>' ORDER BY created_at DESC LIMIT 30;
```

Read "Rows Removed by Filter" and the time. The most a room can hold is players × messages each, so expect it to be small.

**Do.** Nothing unless it takes more than a few milliseconds. If it does:
`CREATE INDEX CONCURRENTLY room_messages_sender_recent_idx ON public.room_messages (duel_id, sender_user_id, created_at DESC);`,
run the `EXPLAIN` again, keep it only if the plan uses it and is clearly faster, then the migration with
`CREATE INDEX IF NOT EXISTS`. Another index is one more thing to update on every message.
