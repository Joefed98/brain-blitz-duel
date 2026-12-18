# Runbook: deploying by hand, and expired tokens

**When to use it:** every deploy while GitHub Actions is off, and when a deploy fails on a token.

## A normal deploy

`docs/local-deploy.md` is the full guide (setup, the secrets file, the step table). In short, once the captain says
main is ready:

```bash
cd ~/joulz && git checkout main && git pull --ff-only
```

```bash
bash scripts/deploy-local.sh ~/.joulz/deploy.env
```

It checks the checkout, installs, proves every migration on a fresh local PostgreSQL, builds, shows the live migrations
it will apply, and waits for you to **type DEPLOY**. `--rehearse` runs everything short of production. Afterwards
`https://joulz.uk/health` shows the new `build`.

## The Supabase access token expired (the migrations step fails with 401)

The deploy uses a personal access token (`SUPABASE_ACCESS_TOKEN`, `sbp_…`) only to apply migrations. When it expires the
script stops at the live migrations step; nothing changed and the Worker wasn't touched.

1. Supabase → your avatar → **Account preferences → Access Tokens → Generate new token**. Give it a name with the date;
   set an expiry you'll notice (a calendar reminder a week before).
2. Put it in the secrets file (`SUPABASE_ACCESS_TOKEN=sbp_…`, no quotes), keep the file `chmod 600`.
3. Revoke the old token on the same page.
4. Run the deploy again. If GitHub Actions comes back, update the repo secret of the same name too.

## The Cloudflare token expired or lost a permission (the deploy step fails with 10000 / 403)

The migrations have applied (fine: [failed-migration.md](failed-migration.md)).

1. Cloudflare → **My Profile → API Tokens**: roll (re-create) the token with the permissions listed in
   `docs/local-deploy.md` "Cloudflare token".
2. Put it in the secrets file as `CLOUDFLARE_API_TOKEN`, run the deploy again.

## The laptop can't deploy at all

The Worker keeps running the last version; nothing needs to happen in a hurry. A rollback needs only the Cloudflare
dashboard ([rollback.md](rollback.md)). A new deploy needs a machine with bun, node 22 and PostgreSQL 16
(`docs/local-deploy.md` "One-time setup", macOS or Windows through WSL2) and the secrets file.
