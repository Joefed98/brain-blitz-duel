# Runbook

What to do when something breaks, for Joe, who deploys from his laptop with `scripts/deploy-local.sh`
(`docs/local-deploy.md`). Each page starts with **when to use it**, then steps in order. Nothing here touches stored
results, rounds or logs.

| When | Page |
| --- | --- |
| A deploy made things worse | [rollback.md](rollback.md) |
| The app is down or slow, or rooms say "not found" for everyone | [outage.md](outage.md) |
| The deploy stopped at the migrations, or the database is ahead of the code | [failed-migration.md](failed-migration.md) |
| Deploying by hand, and when the Supabase or Cloudflare token has expired | [deploy-by-hand.md](deploy-by-hand.md) |
| Sentry says a scheduled job is failing, or reports are waiting | [scheduled-jobs.md](scheduled-jobs.md) |
| The offline worker must come off every phone | [service-worker-off.md](service-worker-off.md) |

Where to look first, every time:

1. **https://joulz.uk/health** in a browser. `{"ok":true,"db":"ok","build":"…"}` means the Worker and the database
   answer; `503` with `"db":"down"` means the Worker is up and Supabase isn't; no answer means the Worker or Cloudflare.
   `build` is the commit that is live.
2. **Sentry** (once the DSN is set, `docs/monitoring.md`): new issues from phones (`side: phone`) and the server
   (`side: server`).
3. **Cloudflare → Workers & Pages → joulz → Observability → Logs**: search `[db]` (database failures), `[ops]` (the
   daily watch), `[rate-limit]`.
4. **Supabase → project → Reports** (database CPU, connections) and **Database → Cron Jobs**.
