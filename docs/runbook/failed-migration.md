# Runbook: a migration failed, or the database is ahead of the code

**When to use it:** `deploy-local.sh` stopped at "Apply migrations to the live database", or the migrations applied and
the Worker deploy after them failed.

## The migration step failed

What happened: `scripts/migrate.ts --live` applies each new file in its own transaction, history row first, and stops at
the first error. **The failing file left nothing behind** (its transaction rolled back); **files before it in the same
run stay applied**; the Worker was **not** deployed, so players still run the old code, which works with the older
schema. Nothing is broken for players.

1. Read the error the script printed (the file name and Postgres' message). Warnings from `migration_log.note` print
   under each file.
2. Tell the captain the file and the message. The fix is a PR:
   - a mistake in the failing file: that file may be edited, because it never applied live, with the line
     `-- edited: not applied live, approved by Joe` (the guard refuses edits to applied files);
   - anything else: a new file.
3. Deploy again from main once the fix is merged. The files already applied are skipped (the history table records them).

## The migrations applied, then the deploy failed

The database is ahead of the code. That is safe by design (migrations are additive and the old code ignores what it
doesn't know), but deploy again as soon as possible:

1. Read the wrangler error. Common ones: an expired Cloudflare token ([deploy-by-hand.md](deploy-by-hand.md)), a network
   blip (just run the script again: "Nothing pending" under the migrations, then the deploy).
2. Run `bash scripts/deploy-local.sh <secrets file>` again on the same main.

## A migration applied, and it is wrong

Never edit or delete an applied file. Write a new migration that puts it right (for example `ALTER TABLE … DROP
CONSTRAINT` and re-add it). A destructive statement (DROP TABLE, DROP COLUMN, TRUNCATE, DELETE or UPDATE without WHERE)
needs the line `-- destructive: approved by Joe`. Stored results, rounds and logs are never rewritten.
