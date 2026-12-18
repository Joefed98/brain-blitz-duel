# Runbook: rolling back a bad deploy

**When to use it:** a deploy is live and something players use is broken (Sentry fills with a new error, `/health`
shows the new `build` and fails, or players report it), and the fix isn't a one-line change you can deploy in minutes.

A rollback puts the **Worker's code** back to an earlier version. It never touches the database: migrations stay
applied (there are no down migrations, and stored data is never rewritten). Every migration is written to be safe with
the code before it (new columns and tables are additive), so rolling the code back over a newer database is the normal
case. If the deploy's migration itself is the problem, see [failed-migration.md](failed-migration.md).

## Steps (about a minute, no GitHub needed)

1. **Cloudflare → Workers & Pages → joulz → Deployments.** The top row is live. Find the version before it (each row
   shows its upload time; the deploy you just ran printed its `Current Version ID`).
2. On that earlier row: **⋯ → Rollback**, then confirm. Or, from the repo on the laptop, with the two Cloudflare values
   from the secrets file in the environment:

   ```bash
   CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… npx wrangler@4.153.0 rollback --name joulz
   ```

   (rolls back to the version before the live one; add a version id to pick another).
3. Check: **https://joulz.uk/health** shows the older `build` and `"ok":true`. Open the app on the phone and join a room.
4. Phones: the updater reloads between screens only, never mid-round, so players pick the rollback up at their next
   screen change. Phones that loaded the bad build's chunks may show "That one's on us" once; Refresh fixes it.
5. Tell the captain the bad commit. **The next deploy from `main` redeploys whatever main holds**, so main needs a fix or
   a revert before anyone runs `deploy-local.sh` again.

## Then fix forward

- A revert: `git revert <merge commit>` on a branch, a PR, the captain's merge, then `bash scripts/deploy-local.sh`
  (about 10 to 15 minutes in all).
- A schema mistake is fixed by a **new** migration file, never by editing a merged one.

## Last resort: restoring the database

Only if data itself is wrong (a migration deleted or changed rows it shouldn't have). Supabase → project → Database →
Backups restores the **whole** database to its last daily backup: everything played since is lost (point-in-time
recovery isn't on; that is Joe's decision, audit L22). Talk to the captain first; roll the Worker back to the matching
build after the restore.
