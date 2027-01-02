#!/bin/sh
# serve.sh <checkout> : the review's dev server (port 5190) on a checkout nobody edits (a worktree of the batch), with a stand-in database that
# says "no such table", so Practice grades without one.
cd "$1" || exit 1
bun -e 'Bun.serve({ port: 54399, hostname: "127.0.0.1", fetch: () => Response.json({ code: "42P01", message: "relation does not exist", details: null, hint: null }, { status: 404 }) })' &
unset CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID SUPABASE_ACCESS_TOKEN SUPABASE_PROJECT_REF SUPABASE_PUBLISHABLE_KEY
export NODE_OPTIONS=--max-old-space-size=6500 PRACTICE_SEAL_KEY=audit SUPABASE_SERVICE_ROLE_KEY=x SUPABASE_URL=http://127.0.0.1:54399
while :; do npx vite dev --port 5190 --strictPort --host 127.0.0.1; sleep 1; done
